'use strict';
const assert=require('node:assert/strict');
const {createLivingCityService}=require('../competition/living-city-service.cjs');
let data={skylineV2:{flags:{lcOnline:true,duelRanked:true,weekendTournament:true}}},now=Date.UTC(2026,11,11,18),failFinish=false;
const db={ref(path){return{async transaction(fn){const keys=path.split('/');let parent=data;for(const k of keys.slice(0,-1))parent=parent[k]??={};const key=keys.at(-1),next=fn(structuredClone(parent[key]??null));
 if(failFinish&&path==='skylineV2'&&Object.values(next?.lc||{}).some(r=>r.status==='finished')){failFinish=false;throw Error('fixture persistence interruption')}
 if(next!==undefined)parent[key]=next;return{committed:true}}}}};
const svc=createLivingCityService({db,clock:()=>now,verifyIdToken:async uid=>({uid})}),client={rules:[1,2],lc:1};
(async()=>{await svc.queue('alice',{name:'Ada',client});const {code}=await svc.queue('bob',{name:'Bob',client});const room=data.skylineV2.lc[code],st=JSON.parse(room.match);st.strikes={[st.boundary.pid]:2};room.match=JSON.stringify(st);now+=26000;
 failFinish=true;await assert.rejects(()=>svc.timeout('bob',{code,revision:st.revision}),/fixture persistence interruption/);
 assert.equal(data.skylineV2.lc[code].status,'playing','failed final projection must not leave a finished room without its result');
 await svc.timeout('bob',{code,revision:st.revision});assert.equal(data.skylineV2.lc[code].status,'finished');
 const records=Object.values(data.skylineV2.duel.live)[0];assert.ok(records.m[code].result.alice);assert.equal(records.r.alice.games,1);assert.equal(records.r.bob.games,1);
 console.log('PASS room finish, both ratings and event projection commit atomically; interrupted final move retries once');
})().catch(e=>{console.error(e);process.exitCode=1});
