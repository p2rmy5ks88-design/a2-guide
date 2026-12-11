'use strict';
const assert=require('node:assert/strict');
const {createSocialService,contribute,nickname}=require('../competition/social-service.cjs');
let root={flags:{social:true}},now=Date.UTC(2026,11,11,18);
const db={ref(p){assert.equal(p,'skylineV2');return{async transaction(fn){const next=fn(structuredClone(root));if(next!==undefined)root=next}}}};
const svc=createSocialService({db,clock:()=>now,verifyIdToken:async uid=>({uid})});
assert.equal(nickname('shit'),'Player','server applies the existing game nickname filter');assert.equal(nickname(' Ada '),'Ada');
(async()=>{const a=await svc.view('alice',{name:'Ada'}),b=await svc.view('bob',{name:'Bob'});
 await svc.act('alice',{action:'request',code:b.code});assert.equal((await svc.view('bob',{})).requests[0].name,'Ada');
 assert.equal((await svc.view('alice',{})).friends.length,0,'request alone reveals no presence');
 await svc.act('bob',{action:'accept',code:a.code});assert.equal((await svc.view('alice',{})).friends[0].online,true);
 root.lc={ABCDE:{status:'lobby',seats:[{uid:'alice'}]}};
 await svc.act('alice',{action:'invite',code:b.code,room:'ABCDE'});assert.equal((await svc.view('bob',{})).invites[0].room,'ABCDE');now+=600001;
 await assert.rejects(()=>svc.act('bob',{action:'acceptInvite',code:a.code}),e=>e.code==='invite-expired');
 await svc.act('bob',{action:'block',code:a.code});assert.equal((await svc.view('alice',{})).friends.length,0);
 await assert.rejects(()=>svc.act('alice',{action:'request',code:b.code}),e=>e.code==='player-unavailable');
 await assert.rejects(()=>svc.act('alice',{action:'request',code:b.code,message:'hello'}),e=>e.code==='invalid-fields');
 const c=await svc.act('alice',{action:'createCrew'});for(let i=0;i<19;i++){await svc.view('user'+i,{name:'Player'});await svc.act('user'+i,{action:'joinCrew',code:c.crew.code})}
 await svc.view('late',{name:'Late'});await assert.rejects(()=>svc.act('late',{action:'joinCrew',code:c.crew.code}),e=>e.code==='crew-full');
 const beforeTest=JSON.stringify(root.social.crews);contribute(root,{test:true,ranked:true,crews:{alice:c.crew.code},seats:[{uid:'alice'}]},{alice:{won:true}},now,true);assert.equal(JSON.stringify(root.social.crews),beforeTest,'test rooms cannot add live crew points');
 const room={ranked:true,crews:{alice:c.crew.code},seats:[{uid:'alice'}]};for(let i=0;i<20;i++){now+=i===10?864e5:1000;contribute(root,room,{alice:{won:true}},now,true)}
 const v=await svc.view('alice',{});assert.ok(v.crew.progress.games>0);await svc.act('alice',{action:'claimCrew'});assert.equal((await svc.view('alice',{})).crew.badge,true);await svc.act('alice',{action:'leaveCrew'});assert.equal((await svc.view('user0',{})).crew.owner,true);assert.equal(Object.keys(root.social.crews[c.crew.code].members).length,19);
 console.log('PASS friends/crews: reciprocal privacy, online presence, expiring invitations, block, no messages, capacity, server progress, owner transfer');
})().catch(e=>{console.error(e);process.exitCode=1});
