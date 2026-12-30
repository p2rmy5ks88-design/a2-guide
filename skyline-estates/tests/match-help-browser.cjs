// The 💡 button, its menu, the Portfolio grouped by colour set, and which tokens leave a trail.
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('node:path'),http=require('node:http'),fs=require('node:fs');
const root=path.resolve(__dirname,'..','..');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2'};
let n=0;const ok=m=>{n++;console.log('PASS',m)};
(async()=>{
 const server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)){r.writeHead(403);return r.end()}fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(e?'':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.route('https://**/*',r=>r.abort());
  await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Ada',nickSet:true,welcomed:1,tutDone:1,xp:90000,rig:false,flat2d:false,coach:{on:false},stats:{games:50},ui:'dark'}))});
  await p.goto(`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`);await p.locator('#boot').waitFor({state:'detached',timeout:90000});
  await p.evaluate(async()=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',layout:'crown',career:'crown'},players:['Ada','Kofi','Mei','Zara'].map((x,k)=>({name:x,tok:['✈️','🚌','🥁','⛵'][k],col:PCOL[k],ai:k>0,tl:[1,3,4,6][k],fx:k===3?'🦅':null}))});G.keysShown=true;G.first=G.turn=0;startWith(G);await new Promise(r=>setTimeout(r,1200));document.querySelectorAll('#modals .ov').forEach(o=>o.remove());achQ.length=0});
  await p.locator('#bAssist').waitFor({timeout:20000});
  const first=await p.evaluate(()=>{const b=document.querySelector('#bAssist').getBoundingClientRect(),o=[...document.querySelectorAll('#tools .tb')].filter(x=>x.id!=='bAssist'&&x.getClientRects().length).map(x=>x.getBoundingClientRect());return{top:o.every(r=>r.top>=b.top),size:b.width>=43.5&&b.height>=43.5,old:document.querySelectorAll('#skyAssist button').length}});
  assert.deepEqual(first,{top:true,size:true,old:0});ok('one bulb button sits at the top of the tool column and the old text buttons are gone');
  for(const[w,h]of[[844,390],[568,320],[390,844]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(900);await p.locator('#bAssist').tap();await p.locator('#saMenu').waitFor();
   assert.deepEqual(await p.evaluate(()=>{const m=document.querySelector('#saMenu'),r=m.getBoundingClientRect(),B=[...m.querySelectorAll('button')];return{n:B.length,inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,covered:B.filter(b=>{const k=b.getBoundingClientRect();return!b.contains(document.elementFromPoint(k.left+k.width/2,k.top+k.height/2))}).length}}),{n:3,inside:true,covered:0},w+'x'+h);
   await p.locator('#bAssist').tap();await p.locator('#saMenu').waitFor({state:'detached'})}
  await p.setViewportSize({width:844,height:390});await p.waitForTimeout(600);ok('its menu opens fully on screen with nothing over it, sideways and upright');
  const hints=()=>p.evaluate(()=>SkylineAssist.mode());assert.equal(await hints(),'hints');await p.locator('#bAssist').tap();await p.locator('[data-sa=hints]').tap();assert.equal(await hints(),'off');assert.equal(await p.locator('#skyAssist .sa-hint').isVisible(),false);await p.locator('#bAssist').tap();await p.locator('[data-sa=hints]').tap();assert.equal(await hints(),'hints');ok('Hints switches off and on');
  await p.evaluate(()=>{G.phase='post';G.turn=0;const K=Object.keys(GROUPS);GROUPS[K[1]].forEach((i,k)=>G.own[i]={...G.own[i],o:0,h:[2,1,1][k],m:false});GROUPS[K[2]].forEach((i,k)=>G.own[i].o=k<GROUPS[K[2]].length-1?0:1);openAssets(P(0))});await p.locator('.pfm-set').first().waitFor();
  const pf=await p.evaluate(()=>{const S=[...document.querySelectorAll('.pfm-set')];return{full:S.map(s=>s.classList.contains('full')),chips:S[1].querySelectorAll('.pfm-chip').length,dead:document.querySelectorAll('.pfm-acts button:disabled').length,why:S[1].querySelectorAll('.pfm-why').length,build:S[0].querySelectorAll('[data-quick-build]').length,badge:/Complete set/.test(S[0].innerText)}});
  assert.deepEqual(pf,{full:[true,false],chips:1,dead:0,why:0,build:2,badge:true});ok('Portfolio groups streets by set, complete sets first, says once what is missing and shows only buttons that work');
  await p.evaluate(()=>{const b=document.createElement('div');b.className='achpop';b.textContent='x';document.body.append(b)});assert.equal(await p.locator('.achpop').last().isVisible(),false);await p.evaluate(()=>document.querySelectorAll('.achpop').forEach(x=>x.remove()));ok('a trophy notice never covers the open Portfolio');
  await p.waitForTimeout(600);await p.locator('.pfm-x').tap();await p.locator('.pfm-set').first().waitFor({state:'detached',timeout:8000}).catch(()=>p.locator('.pfm-x').tap());await p.locator('.pfm-set').first().waitFor({state:'detached'}); // a slow machine can lose the first tap
  assert.deepEqual(await p.evaluate(()=>G.players.map(q=>SkylineTokenTrails.flag(q))),['fast','','','asc']);
  const run=(w,calm)=>p.evaluate(async([w,calm])=>{document.documentElement.classList.toggle('calm',calm);const q=P(w);q.pos=2;placeToken(q);let d=0,f=0;const it=setInterval(()=>{const s=SkylineTokenTrails.shown();if(s){d=Math.max(d,s.dabs);f=f||s.puff}},15);await moveSteps(q,3);clearInterval(it);document.documentElement.classList.remove('calm');return d},[w,calm]);
  const still=()=>p.waitForFunction(()=>SkylineTokenTrails.live()===0);
  const jet=await run(0,false);await still();const bus=await run(1,false);const asc=await run(3,false);await still();assert.ok(jet>0,'jet '+jet);assert.ok(asc>0,'ascendant '+asc);assert.equal(bus,0);assert.equal(await run(0,true),0);ok('Jet and Ascendant tokens leave a trail, the Bus does not; Reduce motion turns it off');
  assert.deepEqual(errors,[]);ok('no browser errors');
 }finally{await browser.close();server.close()}
 console.log(`MATCH HELP ${n} checks`);
})().catch(e=>{console.error(e);process.exit(1)});
