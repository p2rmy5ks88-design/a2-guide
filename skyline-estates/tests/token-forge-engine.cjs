// Token Forge online: casual rooms play your token, rarity and fused donor with perks on (including the server-asked
// re-roll); ranked Duels carry the look with perks off; bad looks from a device are cleaned by the server.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {createEngine}=require('../online/lc-engine.cjs');
const {look,FAMILY}=require('../competition/token-look.cjs');
const fs=require('node:fs');
let n=0;const ok=m=>{n++;console.log('PASS',m)};
(async()=>{
  const game=fs.readFileSync(path.resolve(__dirname,'../game.html'),'utf8');const m=game.match(/const TOKEN_FAMILY=(\{[^}]*\})/);
  assert.ok(m,'game defines TOKEN_FAMILY');assert.deepEqual(Function('return '+m[1])(),FAMILY);ok('server families match the game');

  assert.deepEqual(look({tok:'🚌',tl:6,fx:'🛺'}),{tok:'🚌',tl:6,fx:'🛺'});
  assert.deepEqual(look({tok:'🚌',tl:6,fx:'🦅'}),{tok:'🚌',tl:6});
  assert.deepEqual(look({tok:'🚌',tl:5,fx:'🛺'}),{tok:'🚌',tl:5});
  assert.deepEqual(look({tok:'🚌',tl:9}),{tok:'🚌',tl:1});
  assert.equal(look({tok:'💣',tl:6}),null);assert.equal(look('x'),null);
  ok('server keeps only valid looks: same-family fusions of Chaotic tokens');

  const eng=createEngine(path.resolve(__dirname,'..'));
  const seats=[{uid:'alice',name:'Alice',look:{tok:'🛺',tl:6,fx:'🚌'}},{uid:'bob',name:'Bob',look:{tok:'🦅',tl:3}}];
  const duel=await eng.create({seed:'tf-duel',set:{city:'skyline',duel:1,mode:'timed',rounds:15,maxRounds:15},seats});
  const da=duel.G.players.find(p=>p.uid==='alice');
  assert.equal(da.tok,'🛺');assert.equal(da.tl,6);assert.equal(da.fx,'🚌');assert.equal(duel.G.set.perks,false);
  ok('ranked Duel shows the Ascendant look with perks off');

  let seen=null;
  for(let k=0;k<40&&!seen;k++){const st=await eng.create({seed:'tf-casual-'+k,set:{city:'skyline',mode:'classic',perks:true},seats});
    assert.equal(st.G.set.perks,true);const me=st.G.players[st.boundary.pid];if(me.uid!=='alice')continue;
    const after=await eng.act(st,'alice',{revision:st.revision,answer:{value:'roll'}}).catch(()=>null);
    if(after&&after.boundary&&after.boundary.type==='actions'&&after.boundary.options.keys.includes('rr'))seen=after}
  assert.ok(seen,'a casual room offers the fused token re-roll');ok('casual room: the server asks to re-roll (Second Chance + Safe Passage)');
  const rr=await eng.act(seen,'alice',{revision:seen.revision,answer:{value:'rr'}});
  assert.equal(rr.G.players.find(p=>p.uid==='alice').rrUsed,1);ok('the re-roll is applied by the server and counted');
  console.log(`token-forge-engine: ${n} checks passed`)})().catch(e=>{console.error(e);process.exitCode=1});
