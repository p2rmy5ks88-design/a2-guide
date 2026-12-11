'use strict';
const assert=require('node:assert/strict');
const {createLivingCityService}=require('../competition/living-city-service.cjs');
const {createTransactionStore}=require('../competition-functions/transaction-store.cjs');
const {settle,ladder,candidate}=require('../competition/ranked-duel.cjs');
const DR=require('../competition/duel-rating.cjs');
let now=Date.UTC(2026,11,11,18),data={flags:{lcOnline:true,duelRanked:true}},rev=0,conflict=false;
const db=createTransactionStore({databaseURL:'https://eko-estates-default-rtdb.europe-west1.firebasedatabase.app',getAccessToken:async()=>'fixture',fetchImpl:async(url,o)=>{
 const path=new URL(url).pathname.replace(/^\//,'').replace(/\.json$/,'').split('/').slice(1);
 const value=()=>path.reduce((v,k)=>v?.[k],data)??null;
 if(o.method==='GET')return new Response(JSON.stringify(value()),{headers:{etag:String(rev)}});
 if(conflict){conflict=false;rev++;data.unrelated={preserved:true}}
 if(o.headers['if-match']!==String(rev))return new Response(JSON.stringify(value()),{status:412,headers:{etag:String(rev)}});
 const next=JSON.parse(o.body);if(!path.length)data=next;else{let p=data;for(const k of path.slice(0,-1))p=p[k]??={};p[path.at(-1)]=next}rev++;return new Response(JSON.stringify(next));
}});
const client={rules:[1,2],lc:1},svc=createLivingCityService({db,clock:()=>now,verifyIdToken:async uid=>({uid})});
(async()=>{
 assert.equal((await svc.capabilities()).livingCity.rankedOnline,true);
 assert.equal((await svc.capabilities()).livingCity.ranked,false,'older clients retain casual access');
 const s=ladder(data,false,DR.seasonOf(now));s.r={alice:{r:2000,rd:100,vol:.06,games:10},bob:{r:1000,rd:100,vol:.06,games:10},cara:{r:2050,rd:100,vol:.06,games:10}};
 assert.ok((await svc.queue('alice',{name:'Alice',client})).waiting);
 assert.ok((await svc.queue('bob',{name:'Bob',client,rating:2000})).waiting,'client cannot choose a rating');
 conflict=true;const m=await svc.queue('cara',{name:'Cara',client});assert.ok(m.matched);assert.ok(data.unrelated.preserved);const seed=JSON.parse(data.lc[m.code].match).seed;assert.match(seed,/^[0-9a-f]{32}$/,'server dice seed has 128 bits of cryptographic randomness');assert.notEqual(seed,m.code+data.lc[m.code].created);
 assert.deepEqual(await svc.queue('alice',{name:'Alice',client}),m,'lost acknowledgement returns same room');
 await svc.queueCancel('alice');assert.deepEqual(await svc.queue('alice',{name:'Alice',client}),m,'cancel cannot discard a paired rival');
 assert.equal(Object.keys(data.lc).length,1);assert.deepEqual(data.lc[m.code].seats.map(x=>x.uid),['alice','cara']);
 assert.ok(data.lcq.live.wait.bob,'incompatible player keeps their place');
 now+=61000;assert.ok((await svc.queue('bob',{name:'Bob',client})).waiting);
 const interrupted=data.lc[m.code];interrupted.status='finished';const final=JSON.parse(interrupted.match);final.over=true;interrupted.match=JSON.stringify(final);
 await svc.queue('alice',{name:'Alice',client});assert.ok(ladder(data,false,DR.seasonOf(interrupted.created)).m[m.code].result.alice,'next search repairs a finished result whose settlement was interrupted');
 const room={code:'ABCDE',created:now,ranked:true,queued:true,status:'finished',seats:[{uid:'d',name:'D'},{uid:'e',name:'E'}]};
 const root={},result={winner:'d',order:[{uid:'d',worth:100,bankrupt:false},{uid:'e',worth:100,bankrupt:false}]};
 assert.equal(settle(root,room,result,now),true);assert.equal(settle(root,room,result,now),false);
 const season=ladder(root,false,DR.seasonOf(now));assert.equal(season.r.d.r,1500);assert.equal(season.r.e.r,1500);assert.equal(season.r.d.draws,1);assert.equal(season.r.d.losses,0);
 assert.equal(candidate({wait:{x:{rating:1950,at:now-60000,seen:now}}},'u',1500,now)[0],'x','search widens with wait');
 console.log('PASS ranked: production adapter, skill selection, forged rating, ETag retry, stable pairing, cancel race, expiry, atomic idempotent draws');
})().catch(e=>{console.error(e);process.exitCode=1});
