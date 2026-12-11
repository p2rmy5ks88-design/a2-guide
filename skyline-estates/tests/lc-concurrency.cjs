'use strict';
const assert=require('node:assert/strict');
const {createLivingCityService}=require('../competition/living-city-service.cjs');
let data={skylineV2:{flags:{lcOnline:true}}};
const db={ref(path){return{async transaction(fn){const keys=path.split('/');let p=data;for(const k of keys.slice(0,-1))p=p[k]??={};const key=keys.at(-1),next=fn(structuredClone(p[key]??null));if(next!==undefined)p[key]=next;return{committed:true}}}}};
const svc=createLivingCityService({db,verifyIdToken:async uid=>({uid})}),client={rules:[1,2],lc:1};
(async()=>{const rooms=[];for(let i=0;i<4;i++){const a='a'+i,b='b'+i;const r=await svc.create(a,{name:'Ada',client});await svc.join(b,{code:r.code,name:'Bob',client});rooms.push({code:r.code,a,b})}
 const started=await Promise.all(rooms.map(r=>svc.start(r.a,{code:r.code,mode:'duel'})));
 started.forEach((v,i)=>assert.deepEqual(v.game.G.players.map(p=>p.uid),[rooms[i].a,rooms[i].b],'concurrent room must retain its own roster'));
 const moved=await Promise.all(rooms.map((r,i)=>svc.act(r.a,{code:r.code,revision:started[i].game.revision,answer:{value:'roll'}})));moved.forEach((v,i)=>assert.deepEqual(v.game.G.players.map(p=>p.uid),[rooms[i].a,rooms[i].b],'concurrent moves stay in their own room'));
 const states=await Promise.all(rooms.map(r=>svc.state(r.a,{code:r.code})));states.forEach((v,i)=>assert.deepEqual(v.game.G.players.map(p=>p.uid),[rooms[i].a,rooms[i].b]));
 console.log('PASS concurrent authoritative room starts retain isolated players and committed states');
})().catch(e=>{console.error(e);process.exitCode=1});
