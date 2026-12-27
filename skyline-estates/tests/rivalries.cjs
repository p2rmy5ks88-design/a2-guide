'use strict';
// Rivalries server: friend Duels only, counted once per match, mirrored for both friends, nothing else touched.
const assert=require('node:assert/strict');
const {createLivingCityService,DUEL_TURN_MS}=require('../competition/living-city-service.cjs');
const {createSocialService}=require('../competition/social-service.cjs'),R=require('../competition/rivalries.cjs');
let n=0;const ok=m=>{n++;console.log('PASS',m)};
function memoryDb(){const data={};const get=p=>p.split('/').reduce((o,k)=>o&&o[k],data);const set=(p,v)=>{const ks=p.split('/'),last=ks.pop();let o=data;for(const k of ks)o=o[k]=o[k]||{};if(v==null)delete o[last];else o[last]=v};
 return{data,set,ref(p){return{async transaction(fn){const cur=get(p),next=fn(cur==null?null:JSON.parse(JSON.stringify(cur)));if(next!==undefined)set(p,next);return{committed:true,snapshot:{val:()=>next}}}}}}}
(async()=>{let now=1_800_000_000_000;const db=memoryDb();db.set('skylineV2/flags',{lcOnline:true,social:true,duelRanked:true});
 const users={tA:'alice',tB:'bob',tC:'cara'},client={rules:[1,2],lc:1},verifyIdToken=async t=>{if(!users[t])throw Error('bad');return{uid:users[t]}};
 const svc=createLivingCityService({db,clock:()=>now,verifyIdToken}),soc=createSocialService({db,clock:()=>now,verifyIdToken});
 const A=await soc.view('tA',{name:'Ada'}),B=await soc.view('tB',{name:'Bob'});await soc.view('tC',{name:'Cara'});
 const befriend=async()=>{await soc.act('tA',{action:'request',code:B.code});await soc.act('tB',{action:'accept',code:A.code})};
 const start=async(t1,t2,mode='duel')=>{const r=await svc.create(t1,{name:'One',client});await svc.join(t2,{code:r.code,name:'Two',client});await svc.start(t1,{code:r.code,mode,...(mode==='duel'?{}:{rounds:10})});return r.code};
 // Ends a match through the real timer rule: the idle player forfeits after three missed turns.
 const forfeit=async(code,t1,t2)=>{const tok=Object.fromEntries(Object.entries(users).map(([t,u])=>[u,t]));let idle=null;
  for(let k=0;k<60;k++){const v=(await svc.state(t1,{code})).game;if(v.over)return v;idle??=v.waitingFor;if(v.waitingFor===idle){now+=DUEL_TURN_MS+1;await svc.timeout(v.G.players[idle].uid===users[t1]?t2:t1,{code,revision:v.revision});continue}
   const who=tok[v.G.players[v.waitingFor].uid],d=(await svc.state(who,{code})).game.decision,o=d.options||{};const value=d.type==='actions'?(o.keys.includes('roll')?'roll':o.keys.includes('end')?'end':o.keys[0]):d.type==='modal'?(o.keys.includes('pass')?'pass':o.keys[0]):d.type==='bid'?0:d.type==='trade'?false:d.type==='lc:review'?(o.can?'permit':'standard'):d.type==='lc:landmark'?'i'+o.opts[0]:(o.choices||[]).filter(x=>x.ok)[0].k;
   await svc.act(who,{code,revision:v.revision,answer:{value}})}throw Error('match did not end')};
 let code=await start('tA','tB');await forfeit(code,'tA','tB');assert.equal(db.data.skylineV2.lc[code].status,'finished');assert.equal(db.data.skylineV2.social.rivals,undefined);ok('a private Duel between people who are not friends is not recorded');
 await befriend();code=await start('tA','tB');const end=await forfeit(code,'tA','tB'),winner=end.G.players.find(p=>!p.bankrupt).uid;
 const seen=async()=>[(await soc.view('tA',{})).friends[0].rival,(await soc.view('tB',{})).friends[0].rival];let [a,b]=await seen();
 assert.equal(a.total,1);assert.deepEqual([a.wins,a.losses,a.draws],[b.losses,b.wins,b.draws]);assert.equal((winner==='alice'?a:b).wins,1);assert.equal(a.last[0].r,winner==='alice'?'w':'l');assert.equal(b.last[0].r,winner==='alice'?'l':'w');ok('a finished friend Duel counts, a forfeit is a loss, and both friends see mirrored numbers');
 for(let i=0;i<3;i++){await svc.state('tA',{code});await svc.state('tB',{code})}await assert.rejects(()=>svc.timeout('tA',{code,revision:end.revision}));assert.equal((await seen())[0].total,1);
 const room=structuredClone(db.data.skylineV2.lc[code]),root={social:{}};assert.equal(R.contribute(root,room,{winner,order:[{uid:'alice',worth:2},{uid:'bob',worth:1}]},now),false);ok('reconnects, polling and repeated settlement never count a match twice');
 code=await start('tA','tB','timed');assert.equal(db.data.skylineV2.lc[code].friendDuel,undefined);ok('other friend modes are not counted');
 const base={code:'X',friendDuel:true,duel:true,status:'finished',seats:[{uid:'alice'},{uid:'bob'}]},res={winner:'alice',order:[{uid:'alice',worth:9},{uid:'bob',worth:5}]};
 for(const [name,over] of [['ranked queue',{queued:true}],['test room',{test:true}],['AI seat',{seats:[{uid:'alice'},{ai:true}]}],['unfinished',{status:'playing'}],['same account',{seats:[{uid:'alice'},{uid:'alice'}]}]])assert.equal(R.contribute({social:{}},{...base,...over},res,now),false,name);ok('ranked, test, AI, unfinished and same-account matches are refused');
 assert.equal(R.contribute({social:{}},{...base},{winner:'mallory',order:res.order},now),false);assert.equal(R.contribute({social:{}},{...base},{winner:'alice',order:[{uid:'alice'},{uid:'mallory'}]},now),false);ok('a result naming someone else is refused');
 {const root={social:{}};for(let i=0;i<8;i++)R.contribute(root,{...base,code:'R'+i},i%2?{winner:'bob',order:res.order}:res,now+i);R.contribute(root,{...base,code:'D'},{winner:'alice',order:[{uid:'alice',worth:5},{uid:'bob',worth:5}]},now+9);const x=R.summary(root.social,'alice','bob');assert.deepEqual([x.wins,x.losses,x.draws,x.total,x.last.length,x.last[0].r],[4,4,1,9,5,'d']);
  root.social.rivals['alice~bob'].last=Object.fromEntries(Object.entries(root.social.rivals['alice~bob'].last));assert.equal(R.summary(root.social,'bob','alice').last.length,5);ok('draws are kept separate and only the last five results are stored')}
 const cv=await soc.view('tC',{});assert.equal(cv.friends.length,0);assert.ok(!JSON.stringify(cv).includes('rival'));ok('nobody else can see the record');
 await soc.act('tA',{action:'remove',code:B.code});assert.equal((await soc.view('tB',{})).friends.length,0);await befriend();assert.equal((await seen())[0].total,1);await soc.act('tB',{action:'block',code:A.code});assert.equal((await soc.view('tA',{})).friends.length,0);ok('removing or blocking hides the record; adding each other again brings it back');
 assert.equal(db.data.skylineV2.duel,undefined);assert.equal(db.data.skylineV2.social.badges,undefined);ok('no ranking, rewards or crew points change');
 console.log('RIVALRIES',n,'checks')})().catch(e=>{console.error(e);process.exitCode=1});
