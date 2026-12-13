// Skyline Duel power-ups on the authoritative server engine: a legal Lightning Strike sent as a {kind:'power'} asset op
// is applied by the server (shared puApply); without a card, on your own street, or while leading it is rejected.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {createEngine}=require('../online/lc-engine.cjs');
let n=0;const ok=m=>{n++;console.log('PASS',m)};
(async()=>{
  const eng=createEngine(path.resolve(__dirname,'..'));
  const st=await eng.create({seed:'pu-duel-1',set:{city:'skyline',duel:1,mode:'timed',rounds:15,maxRounds:15},seats:[{uid:'alice',name:'Alice'},{uid:'bob',name:'Bob'}]});
  const b=st.boundary;assert.equal(b.type,'actions');const pid=b.pid,rid=1-pid,uid=st.G.players[pid].uid;
  const G0=JSON.parse(st.turnStart);const theirs=G0.own.map((o,i)=>i).filter(i=>G0.own[i].o===rid),mine=G0.own.map((o,i)=>i).find(i=>G0.own[i].o===pid);
  assert.ok(theirs.length&&mine!=null,'duel deal gives both players streets');const target=theirs[0];
  const rig=(hand,cashMe,cashThem)=>{const g=JSON.parse(st.turnStart);g.own[target].h=2;g.pu={hand,closed:{}};g.players[pid].cash=cashMe;g.players[rid].cash=cashThem;return{...st,turnStart:JSON.stringify(g)}};
  const go=(s,square)=>eng.act(s,uid,{revision:s.revision,answer:{value:'roll',assets:[{kind:'power',square}]}});
  await assert.rejects(go(rig({},100,5000),target),e=>e.status===400);ok('rejected: power move without a card');
  await assert.rejects(go(rig({[pid]:'bolt'},100,5000),mine),e=>e.status===400);ok('rejected: striking your own street');
  await assert.rejects(go(rig({[pid]:'bolt'},9000,100),target),e=>e.status===400);ok('rejected: the leader using an attack');
  await assert.rejects(go(rig({[pid]:'shield'},100,5000),target),e=>e.status===400);ok('rejected: a Shield is not an attack');
  const after=await go(rig({[pid]:'bolt'},100,5000),target);
  const G1=JSON.parse(after.turnStart===st.turnStart?JSON.stringify(after.G):JSON.stringify(after.G));
  assert.equal(G1.own[target].h,1,'building dropped one level');assert.ok(!(G1.pu&&G1.pu.hand&&G1.pu.hand[pid]),'card used up');ok('server applies a legal Lightning Strike and uses up the card');
  const blocked=await go(rig({[pid]:'bolt',[rid]:'shield'},100,5000),target);
  assert.equal(blocked.G.own[target].h,2);assert.ok(!blocked.G.pu.hand[rid]&&!blocked.G.pu.hand[pid]);ok('server applies Shield: strike blocked, both cards used');
  console.log(`duel-powerups-engine: ${n} checks passed`)})().catch(e=>{console.error(e);process.exitCode=1});
