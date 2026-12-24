'use strict';
// Casual Living City online rooms (rule version 2), server-authoritative via online/lc-engine.cjs.
// Feature flag: skylineV2/flags/lcOnline (default OFF) — turning it off immediately stops new rooms; rooms in progress
// keep their pinned rules. Clients must declare rules capability 2 (capability negotiation); older apps never send it
// and cannot create or join these rooms. No ranked/competition scoring, wallet, SC ledger, Coins or purchases here.
const crypto=require('node:crypto'),path=require('node:path');
const {ServiceError,identityVerifier}=require('../security/service/admission.cjs');
// Test access (flag skylineV2/flags/lcTest = {on:true,until:<ms>,testers:{<sha256 of lower-case email>:true}}): only
// listed signed-in accounts (verified email, not anonymous) may create or join, rooms are marked test, and access
// expires by itself at 'until' (max 24 h after it is set). The list is never exposed; capabilities say only test:true.
const {createEngine,EngineError}=require('../online/lc-engine.cjs');
const DR=require('./duel-rating.cjs');
const SC=require('./season-content.cjs');
const INBOX=require('./inbox.cjs');
const {look:tokenLook}=require('./token-look.cjs');
const {createRankedDuel}=require('./ranked-duel.cjs');
const Rivals=require('./rivalries.cjs');
const fail=(s,c)=>{throw new ServiceError(s,c)};
const CODE=/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$/,LC_CLIENT_MIN=1,MAX_SEATS=4;
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const {nickname:cleanName}=require('./nickname.cjs');
function requireClient(c){if(!plain(c)||!Array.isArray(c.rules)||!c.rules.includes(2)||!Number.isInteger(c.lc)||c.lc<LC_CLIENT_MIN)fail(426,'client-upgrade-required')}
const DUEL_TURN_MS=25000;
function createLivingCityService({db,verifyIdToken,root=path.resolve(__dirname,'..'),clock=Date.now,randomBytes=crypto.randomBytes,flagTtlMs=15000}){
  if(!db||typeof verifyIdToken!=='function')throw Error('Privileged store and verified auth required');
  const identity=identityVerifier(verifyIdToken);
  async function claims(token){const uid=await identity(token);let c={};try{c=await verifyIdToken(token,true)||{}}catch{}return{uid,c}}
  const emailHash=c=>{const prov=c.firebase&&c.firebase.sign_in_provider;if(!c.email||prov==='anonymous'||prov==='custom')return null;if(prov==='password'&&c.email_verified!==true)return null;return crypto.createHash('sha256').update(String(c.email).trim().toLowerCase()).digest('hex')};let engine=null;const eng=()=>{if(engine)return engine;const raw=createEngine(root);let tail=Promise.resolve();engine={...raw};for(const key of ['create','act','timeout','result'])engine[key]=(...args)=>{const task=tail.then(()=>raw[key](...args));tail=task.catch(()=>{});return task};return engine};
  let flagCache={at:-1e12,on:false,test:null,ranked:false};let seasonCache={at:-1e12,v:null},inboxCache={at:-1e12,v:null};
  async function read(p){let v=null;await db.ref('skylineV2').transaction(cur=>{v=p.split('/').slice(1).reduce((a,k)=>a&&a[k],cur)||null;return cur});return v}
  async function flags(){if(clock()-flagCache.at<flagTtlMs)return flagCache;let on=false,test=null,ranked=false;try{const f=await read('skylineV2/flags');on=!!(f&&f.lcOnline===true);ranked=!!(f&&f.duelRanked===true);const t=f&&f.lcTest;
      if(plain(t)&&t.on===true&&Number.isSafeInteger(t.until)&&t.until>clock()&&t.until-clock()<=864e5&&plain(t.testers))test={until:t.until,testers:Object.keys(t.testers).filter(k=>t.testers[k]===true&&/^[0-9a-f]{64}$/.test(k))}}catch{on=false;test=null}
    flagCache={at:clock(),on,test,ranked};return flagCache}
  async function flag(){return(await flags()).on}
  async function admit(token,roomTest){const f=await flags();if(f.on&&!roomTest)return{uid:await identity(token),test:false};
    if(!f.test)fail(403,'living-city-online-disabled');const {uid,c}=await claims(token);const h=emailHash(c);if(!h||!f.test.testers.includes(h))fail(403,'living-city-online-disabled');return{uid,test:true}}
  const roomPath=code=>'skylineV2/lc/'+code;
  async function commit(code,expectRevision,next){let ok=false;await db.ref(roomPath(code)).transaction(cur=>{ok=false;if(expectRevision===null?cur!=null:!cur||cur.revision!==expectRevision)return cur;ok=true;return next});if(!ok)fail(409,expectRevision===null?'code-collision':'stale-revision');return next}
  const code5=()=>Array.from(randomBytes(5),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
  const lobbyView=(r,uid)=>({code:r.code,status:r.status,test:!!r.test,host:r.host===uid,seats:r.seats.map(s=>({name:s.name,you:s.uid===uid,ai:!!s.ai})),revision:r.revision,rules:2});
  function tally(a,kind,key,assets){a=JSON.parse(JSON.stringify(a||{}));const k=String(key||'none').replace(/[^a-z0-9_-]/gi,'_').slice(0,40);a[kind]=a[kind]||{};a[kind][k]=(a[kind][k]||0)+1;
    if(Array.isArray(assets))for(const o of assets){const ak='asset_'+String(o&&o.kind).replace(/[^a-z]/g,'').slice(0,10);a[kind][ak]=(a[kind][ak]||0)+1}return a}
  async function bump(code,kind,key){try{await db.ref(roomPath(code)).transaction(cur=>{if(!cur)return cur;return{...cur,audit:tally(cur.audit,kind,key)}})}catch{}}
  async function member(code,uid){if(typeof code!=='string'||!CODE.test(code))fail(400,'invalid-code');const r=await read(roomPath(code));if(!r)fail(404,'room-not-found');if(!r.seats.some(s=>s.uid===uid))fail(403,'not-a-member');return r}
  // Ranked Skyline Duel (matchmade rooms only): rating, season record and rewards, written once per match.
  const duelBase=(test,season)=>'skylineV2/duel/'+(test?'test':'live')+'/s'+season;
  const today=()=>new Date(clock()).toISOString().slice(0,10);
  const ranked=createRankedDuel({db,clock,engine:eng,code5,admit,identity,cleanName,requireClient,fail,turnMs:DUEL_TURN_MS});
  const settleDuel=(room,st)=>ranked.settle(room,st);
  const rivals=Rivals.createRivalries({db,clock,engine:eng,fail});
  // A finished match is saved with whatever it counts towards, in one write: the ranked ladder, a friends' rivalry, or nothing.
  const finish=(next,st,rev)=>next.queued?ranked.commitFinished(next,st,rev):Rivals.eligible(next)?rivals.commitFinished(next,st,rev):commit(next.code,rev,next);
  return{
    // Owner-edited Season content (skylineV2/seasons/s<N>), checked and cached for a minute. Never blocks the app.
    async seasonContent(){if(clock()-seasonCache.at<60000)return seasonCache.v;let all=null;try{all=await read('skylineV2/seasons')}catch{}
      seasonCache={at:clock(),v:SC.content(all,clock())};return seasonCache.v},
    // Owner-published inbox messages (skylineV2/inbox), checked and cached for a minute.
    async inbox(){if(clock()-inboxCache.at<60000)return inboxCache.v;let all=null;try{all=await read('skylineV2/inbox')}catch{}
      inboxCache={at:clock(),v:INBOX.messages(all,clock())};return inboxCache.v},
    async capabilities(){const f=await flags();return{livingCity:{version:2,online:f.on,test:!!f.test,minClient:LC_CLIENT_MIN,ranked:false,rankedOnline:f.on&&f.ranked}}},
    async me(token){const f=await flags();if(!f.test)return{tester:false,on:f.on};const {c}=await claims(token);const h=emailHash(c);return{tester:!!(h&&f.test.testers.includes(h)),on:f.on}},
    async audit(token,b){const {uid}=await claims(token);const r=await member(b&&b.code,uid);if(!r.test)fail(403,'not-a-test-room');const m=r.match?JSON.parse(r.match):null,G=m&&m.G;
      return{code:r.code,test:true,status:r.status,revision:r.revision,audit:r.audit||{},match:G?{round:G.round,over:!!m.over,rv:G.rv,seats:G.players.map(p=>({human:!p.ai,bankrupt:!!p.bankrupt,cash:p.cash,underReview:!!p.cr})),
        landmarks:Object.keys(G.lm||{}).length,built:G.own.filter(o=>o.o>=0&&o.h>0).length,event:G.ev2?{id:G.ev2.id,from:G.ev2.from}:null,lcStats:G.lcStats||{},waitingFor:m.boundary?m.boundary.type:null}:null}},
    async create(token,b){requireClient(b&&b.client);const {uid,test}=await admit(token,!!(b&&b.test));
      const name=cleanName(b.name),city=typeof b.city==='string'&&/^[a-z][a-z0-9_]{1,23}$/.test(b.city)?b.city:'skyline';
      for(let i=0;i<6;i++){const code=code5();try{const r=await commit(code,null,{v:1,rules:2,code,host:uid,city,status:'lobby',seats:[{uid,name,...(tokenLook(b.look)?{look:tokenLook(b.look)}:{})}],created:clock(),revision:1,...(test?{test:true}:{})});return lobbyView(r,uid)}catch(e){if(e.code!=='code-collision')throw e}}
      fail(503,'temporarily-unavailable')},
    async join(token,b){requireClient(b&&b.client);const name=cleanName(b.name);if(typeof b.code!=='string'||!CODE.test(b.code))fail(400,'invalid-code');
      const r0=await read(roomPath(b.code));const {uid}=await admit(token,!!(r0&&r0.test));const r=r0;if(!r)fail(404,'room-not-found');if(r.seats.some(s=>s.uid===uid))return lobbyView(r,uid);
      if(r.status!=='lobby')fail(409,'already-started');if(r.seats.length>=MAX_SEATS)fail(409,'room-full');
      const lk=tokenLook(b.look);const next={...r,seats:r.seats.concat({uid,name,...(lk?{look:lk}:{})}),revision:r.revision+1};await commit(r.code,r.revision,next);return lobbyView(next,uid)},
    async start(token,b){const uid=await identity(token);const r=await member(b&&b.code,uid);if(r.host!==uid)fail(403,'host-only');if(r.status!=='lobby')fail(409,'already-started');
      const ai=Number.isInteger(b.ai)?b.ai:0;if(ai<0||r.seats.length+ai>MAX_SEATS||r.seats.length+ai<2)fail(400,'invalid-seat-count');
      const seats=r.seats.map(s=>({uid:s.uid,name:s.name,...(s.look?{look:tokenLook(s.look)}:{})})).concat([...Array(ai)].map((_,k)=>({ai:true,name:['Kofi','Mei','Lucas'][k]})));
      const duel=b.mode==='duel';if(duel&&(r.seats.length!==2||ai!==0))fail(400,'duel-needs-two-players');
      const friendDuel=duel&&!r.test&&(await read('skylineV2/flags/social'))===true&&Rivals.mutual(await read('skylineV2/social/profiles'),r.seats[0].uid,r.seats[1].uid);
      let st;try{const timed=duel?{mode:'timed',rounds:15,duel:1}:{...(b.mode==='timed'&&[10,20,30].includes(b.rounds)?{mode:'timed',rounds:b.rounds}:{mode:'classic'}),perks:true};
      st=await eng().create({seats,set:{city:r.city,...timed},seed:crypto.randomBytes(12).toString('hex'),scenario:r.test&&b.scenario==='lc-test'?'lc-test':null})}catch(e){if(e instanceof EngineError)fail(e.status,e.code);throw e}
      const next={...r,status:'playing',match:JSON.stringify(st),revision:r.revision+1,...(duel?{duel:true,deadline:clock()+DUEL_TURN_MS,...(friendDuel?{friendDuel:true}:{})}:{})};await commit(r.code,r.revision,next);return{...lobbyView(next,uid),game:eng().view(st,uid)}},
    async act(token,b){const uid=await identity(token);const r=await member(b&&b.code,uid);if(r.status!=='playing')fail(409,'not-playing');
      if(!plain(b.answer)||!Number.isSafeInteger(b.revision))fail(400,'invalid-action');let st;
      const prev=JSON.parse(r.match);
      try{st=await eng().act(prev,uid,{revision:b.revision,answer:b.answer})}catch(e){if(e instanceof EngineError){if(r.test)await bump(r.code,'rejected',e.code);fail(e.status,e.code)}throw e}
      const audit=r.test?tally(r.audit,'answered',prev.boundary&&prev.boundary.type,b.answer.assets):r.audit;
      const next={...r,match:JSON.stringify(st),status:st.over?'finished':'playing',...(st.over?{finishedAt:clock()}:{}),revision:r.revision+1,...(audit?{audit}:{}),...(r.duel?{deadline:clock()+DUEL_TURN_MS}:{})};if(st.over)await finish(next,st,r.revision);else await commit(r.code,r.revision,next);return{game:eng().view(st,uid)}},
    // Skyline Duel matchmaking (Stage 4, first come first served; ratings come in Stage 5). One waiting slot per pool
    // (test or live). Calling again refreshes your place and returns your match once paired. Entries expire after 60 s.
    async queue(token,b){return ranked.queue(token,b)},
    async queueCancel(token){return ranked.cancel(token)},
    // Ranked ladder: your record, the season leaderboard (top 50 plus your own row) and one-time reward claims.
    async duelMe(token){const {uid,test}=await admit(token,false);const season=DR.seasonOf(clock()),rec=await read(duelBase(test,season)+'/r/'+uid);
      return{season,endsAt:DR.seasonEnds(season),placement:DR.PLACEMENT,rec:rec?{r:rec.r,games:rec.games,wins:rec.wins,losses:rec.losses,streak:rec.streak,tier:DR.tierOf(rec),placementLeft:Math.max(0,DR.PLACEMENT-rec.games)}:{games:0,tier:'Placement',placementLeft:DR.PLACEMENT}}},
    async duelBoard(token){const {uid,test}=await admit(token,false);const season=DR.seasonOf(clock()),all=await read(duelBase(test,season)+'/r')||{};
      const rows=Object.entries(all).filter(([,v])=>v&&v.games>=DR.PLACEMENT).map(([u,v])=>({u,name:v.name,r:v.r,wins:v.wins,games:v.games,tier:DR.tierOf(v)})).sort((a,b)=>b.r-a.r||b.wins-a.wins);
      const view=(x,i)=>({rank:i+1,name:x.name,tier:x.tier,rating:Math.round(x.r/25)*25,wins:x.wins,games:x.games,you:x.u===uid});const mine=rows.findIndex(x=>x.u===uid);
      return{season,endsAt:DR.seasonEnds(season),top:rows.slice(0,50).map(view),you:mine>=0?view(rows[mine],mine):null,players:rows.length,active:Object.values(all).filter(v=>v&&v.games>0).length}},
    async duelClaim(token,b){const {uid,test}=await admit(token,false);if(typeof b.code!=='string'||!CODE.test(b.code))fail(400,'invalid-code');
      const r=await read(roomPath(b.code));if(!r||!r.queued||!r.seats.some(s=>s.uid===uid))fail(404,'not-a-ranked-duel');const path=duelBase(!!r.test,DR.seasonOf(r.created||clock()))+'/m/'+b.code;
      await settleDuel(r,JSON.parse(r.match));
      let got=null;await db.ref('skylineV2').transaction(root=>{const parts=path.split('/').slice(1);let parent=root;for(const k of parts.slice(0,-1)){if(!parent?.[k]){got=null;return root}parent=parent[k]}const key=parts.at(-1),cur=parent[key];got=null;if(!cur||!cur.result||!cur.result[uid])return root;if(cur.claimed&&cur.claimed[uid]){got={already:true,...cur.result[uid]};return root}got=cur.result[uid];parent[key]={...cur,claimed:{...(cur.claimed||{}),[uid]:clock()}};return root});
      if(!got)fail(409,'not-finished');return got.already?{...got,reward:{coins:0,xp:0},alreadyClaimed:true}:got},
    // Skyline Duel turn timer: once the deadline has passed, either player may ask the server to let the AI play the idle
    // player's turn; the third timeout in a row forfeits. The server's clock decides, never the caller's.
    async timeout(token,b){const uid=await identity(token);const r=await member(b&&b.code,uid);if(!r.duel)fail(400,'not-a-duel');if(r.status!=='playing')fail(409,'not-playing');
      if(!Number.isSafeInteger(b.revision))fail(400,'invalid-action');const prev=JSON.parse(r.match);if(b.revision!==prev.revision)fail(409,'stale-revision');
      if(clock()<r.deadline)fail(409,'not-yet');let st;try{st=await eng().timeout(prev)}catch(e){if(e instanceof EngineError)fail(e.status,e.code);throw e}
      const next={...r,match:JSON.stringify(st),status:st.over?'finished':'playing',revision:r.revision+1,deadline:clock()+DUEL_TURN_MS};if(st.over)await finish(next,st,r.revision);else await commit(r.code,r.revision,next);return{game:eng().view(st,uid),forfeit:st.forfeit??null}},
    async state(token,b){const uid=await identity(token);const r=await member(b&&b.code,uid);if(r.status==='finished')await settleDuel(r,JSON.parse(r.match));return{...lobbyView(r,uid),game:r.match?eng().view(JSON.parse(r.match),uid):null,...(r.duel&&r.status==='playing'?{duel:true,turnMsLeft:Math.max(0,r.deadline-clock())}:{})}}}}
module.exports={createLivingCityService,LC_CLIENT_MIN,DUEL_TURN_MS};
