'use strict';
const assert=require('node:assert/strict');
const {createTransactionStore}=require('../competition-functions/transaction-store.cjs');
const {createSocialService}=require('../competition/social-service.cjs');
const {createWeekendService}=require('../competition/weekend-tournament.cjs');
let data={flags:{social:true}},etag=0,conflicts=0;
const db=createTransactionStore({databaseURL:'https://eko-estates-default-rtdb.europe-west1.firebasedatabase.app',getAccessToken:async()=>'fixture',maxAttempts:32,fetchImpl:async(url,o)=>{
 assert.ok(url.endsWith('/skylineV2.json'));
 if(o.method==='GET')return new Response(JSON.stringify(data),{headers:{etag:String(etag)}});
 if(o.headers['if-match']!==String(etag)){conflicts++;return new Response(JSON.stringify(data),{status:412,headers:{etag:String(etag)}})}
 data=JSON.parse(o.body);etag++;return new Response(JSON.stringify(data));
}});
const verifyIdToken=async uid=>{if(!uid)throw Error('fixture-auth');return{uid}},social=createSocialService({db,verifyIdToken}),weekend=createWeekendService({db,verifyIdToken});
(async()=>{
 await assert.rejects(()=>social.view('',{name:'Ada'}),e=>e.status===401);
 await social.view('owner',{name:'Ada'});const c=(await social.act('owner',{action:'createCrew'})).crew;
 for(let i=0;i<20;i++)await social.view('u'+i,{name:'Player'});
 const results=await Promise.allSettled(Array.from({length:20},(_,i)=>social.act('u'+i,{action:'joinCrew',code:c.code})));
 assert.equal(results.filter(r=>r.status==='fulfilled').length,19);assert.equal(Object.keys(data.social.crews[c.code].members).length,20);assert.ok(conflicts>0);
 await assert.rejects(()=>social.act('owner',{action:'claimCrew',score:999}),e=>e.status===400);
 await assert.rejects(()=>weekend.view('owner',{score:999}),e=>e.status===400);
 await assert.rejects(()=>weekend.claim('owner',{key:'w2026-12-11',coins:999}),e=>e.status===400);
 assert.equal(data.weekend,undefined);assert.equal(data.wallet,undefined);
 data.flags.social=false;await assert.rejects(()=>social.view('owner',{}),e=>e.status===403);
 console.log('PASS production REST adapter: concurrent last crew seat, ETag conflicts, unauthenticated access, forged score/reward fields, fail-closed flag; no wallet data');
})().catch(e=>{console.error(e);process.exitCode=1});
