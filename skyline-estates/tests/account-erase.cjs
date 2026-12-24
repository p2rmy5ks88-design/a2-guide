'use strict';
// Account removal on the online server: nothing about the player is left anywhere, and other players lose nothing.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {composeCompetition}=require('../competition/compose.cjs'),{DUEL_TURN_MS}=require('../competition/living-city-service.cjs');
let n=0;const ok=m=>{n++;console.log('PASS',m)},hash=s=>crypto.createHash('sha256').update(s).digest('hex'),copy=x=>JSON.parse(JSON.stringify(x));
const uid=k=>k+'0123456789abcdefghijklmn',A=uid('Aaaa'),B=uid('Bbbb'),C=uid('Cccc'),NAME='Zelda.Q',client={rules:[1,2],lc:1};
(async()=>{let now=Date.UTC(2026,11,11,18),fresh=true;const data={skylineV2:{flags:{lcOnline:true,duelRanked:true,weekendTournament:true,social:true}}};
 const db={ref(p){return{async transaction(fn){const keys=p.split('/');let o=data;for(const k of keys.slice(0,-1))o=o[k]??={};const key=keys.at(-1),next=fn(o[key]==null?null:copy(o[key]));if(next!==undefined){if(next===null)delete o[key];else o[key]=copy(next)}return{committed:true,snapshot:{val:()=>next}}}}}};
 const svc=composeCompetition({db,clock:()=>now,verifyIdToken:async t=>{if(![A,B,C].includes(t))throw Error('bad');return{uid:t,auth_time:Math.floor(now/1000)-(fresh?10:9999)}}});
 const call=async(token,path,body={})=>{let status,out;await svc.handler({method:'POST',url:path,headers:{'content-type':'application/json',authorization:'Bearer '+token},body},{setHeader(){},writeHead(s){status=s;return{end(x){out=x?JSON.parse(x):null}}}});if(status!==200)throw Object.assign(Error(out?.error||status),{status});return out};
 const L=svc.livingCity,root=()=>data.skylineV2;
 // Play by the real timer rule until the match ends; the idle player forfeits.
 const finish=async(code,watch)=>{for(let k=0;k<80;k++){const v=(await call(watch,'/v3/lc/state',{code})).game;if(v.over)return v;now+=DUEL_TURN_MS+1;await call(watch,'/v3/lc/timeout',{code,revision:v.revision})}throw Error('did not end')};
 const names={[A]:NAME,[B]:'Bob',[C]:'Cara'},ranked=async(x,y)=>{for(let i=0;i<40;i++){for(const u of [x,y]){const r=await call(u,'/v3/lc/queue',{name:names[u],client});if(r.matched)return r.code}now+=15000}throw Error('no match')};
 const pa=await call(A,'/v3/social/view',{name:NAME}),pb=await call(B,'/v3/social/view',{name:'Bob'}),pc=await call(C,'/v3/social/view',{name:'Cara'});
 await call(A,'/v3/social/act',{action:'request',code:pb.code});await call(B,'/v3/social/act',{action:'accept',code:pa.code});await call(A,'/v3/social/act',{action:'request',code:pc.code});await call(C,'/v3/social/act',{action:'request',code:pa.code});
 const crew=(await call(A,'/v3/social/act',{action:'createCrew'})).crew.code;await call(B,'/v3/social/act',{action:'joinCrew',code:crew});
 const done=await ranked(A,B);await finish(done,B);const ended=await ranked(B,C);await finish(ended,B);
 const mk=async(x,y,mode)=>{const r=await call(x,'/v3/lc/create',{name:names[x],client});await call(y,'/v3/lc/join',{code:r.code,name:names[y],client});if(mode)await call(x,'/v3/lc/start',{code:r.code,mode});return r.code};
 const rivalry=await mk(A,B,'duel');await finish(rivalry,B);assert.ok(Object.keys(root().social.rivals)[0].includes(A));
 const running=await mk(A,B,'duel'),hosted=await mk(A,C),joined=await mk(C,A),live=await ranked(A,C);await call(A,'/v3/social/act',{action:'invite',code:pb.code,room:hosted});
 await svc.competition.getProfile(A,{});root().rooms={ABCDE:{members:{[A]:true,[C]:true},meta:{status:'playing'}}};root().service={...(root().service||{}),results:{ABCDE:{version:1}},operations:{[hash(A)]:{x:1}},limits:{[hash(A)]:{n:1}}};
 // A finished Weekend Cup in which the leaver won.
 root().weekend.live['w2026-12-04']={start:1,end:2,finalized:3,rows:{[A]:{name:NAME,points:90,wins:9,games:9,days:{}},[B]:{name:'Bob',points:50,wins:5,games:5,days:{}}},matches:{},podium:[{rank:1,name:NAME,points:90,wins:9},{rank:2,name:'Bob',points:50,wins:5}],awards:{[A]:'weekend-champion',[B]:'weekend-finalist'},claimed:{[A]:1}};root().weekendBadges={[A]:{'w2026-12-04':'weekend-champion'}};
 const bobRank=copy(Object.values(root().duel.live)[0].r[B]),carol=copy(Object.values(root().duel.live)[0].r[C]),untouched=copy(root().lc[ended]),before=copy(data);
 fresh=false;await assert.rejects(()=>call(A,'/v3/account/erase'),e=>e.message==='recent-sign-in-required');fresh=true;await assert.rejects(()=>call('stranger','/v3/account/erase'),e=>e.status===401);await assert.rejects(()=>call(A,'/v3/account/erase',{uid:B}),e=>e.status===400);
 delete before.skylineV2.v3Rate;const mid=copy(data);delete mid.skylineV2.v3Rate;assert.deepEqual(mid,before);ok('needs a fresh sign-in, and can never name another player');
 assert.deepEqual(await call(A,'/v3/account/erase'),{removed:true});
 const all=JSON.stringify(data);assert.ok(!all.includes(A),'player id left');assert.ok(!all.includes(hash(A)),'hashed id left');assert.ok(!all.includes(NAME),'name left: '+all.slice(Math.max(0,all.indexOf(NAME)-120),all.indexOf(NAME)+60));assert.ok(!all.includes(pa.code),'friend code left');ok('no id, hashed id, name or friend code is left anywhere');
 const b=await call(B,'/v3/social/view',{});assert.deepEqual(b.friends,[]);assert.deepEqual(b.invites,[]);assert.equal(b.crew.owner,true);assert.deepEqual(b.crew.members.map(m=>m.name),['Bob']);assert.deepEqual(root().social.rivals,{});ok('friends, invitations and Rivalries are gone; the crew passes to the next member');
 assert.deepEqual(Object.values(root().duel.live)[0].r[B],bobRank);assert.deepEqual(root().lc[ended],untouched);assert.equal(root().lc[hosted],undefined);assert.deepEqual(root().lc[joined].seats.map(s=>s.name),['Cara']);assert.equal(root().rooms.ABCDE,undefined);assert.equal(root().service.results.ABCDE,undefined);ok('other players’ ranks and matches are untouched; open rooms are left');
 const reward=await call(B,'/v3/duel/claim',{code:done});assert.ok(reward.reward);const old=(await call(B,'/v3/lc/state',{code:done}));assert.deepEqual(old.seats.map(s=>s.name).sort(),['Bob','Former player']);ok('an opponent can still open a finished match and collect its reward');
 const v=await finish(running,B);assert.ok(v.over&&v.G.players.some(p=>p.name==='Former player'));assert.deepEqual(root().social.rivals,{});ok('a running friend Duel can still be finished and starts no new rivalry');
 await finish(live,C);const L2=Object.values(root().duel.live)[0];assert.equal(L2.r[C].games,carol.games+1);assert.ok(!Object.keys(L2.r).some(k=>k.startsWith('gone-')));assert.ok(!Object.values(root().weekend.live).some(e=>!e.finalized&&Object.keys(e.rows).some(k=>k.startsWith('gone-'))));ok('a running ranked Duel counts for the opponent and creates no ghost on the leaderboards');
 const w=await call(B,'/v3/weekend/view',{}),cup=w.hall.find(h=>h.key==='w2026-12-04');assert.deepEqual(cup.podium.map(p=>p.name),['Former player','Bob']);assert.equal(cup.badge,'weekend-finalist');ok('a finished Weekend Cup keeps its places without the name');
 const again=copy(data);delete again.skylineV2.v3Rate;await call(A,'/v3/account/erase');const twice=copy(data);delete twice.skylineV2.v3Rate;assert.deepEqual(twice,again);ok('running it again changes nothing');
 console.log('ACCOUNT ERASE',n,'checks')})().catch(e=>{console.error(e);process.exitCode=1});
