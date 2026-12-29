// After building you see the rent you now collect, the Build button promises that same figure, and a rival's landing says what you get.
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('node:path'),http=require('node:http'),fs=require('node:fs');
const root=path.resolve(__dirname,'..','..');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2'};
let n=0;const ok=m=>{n++;console.log('PASS',m)};
(async()=>{
 const server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)){r.writeHead(403);return r.end()}fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(e?'':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--disable-webgl'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const errors=[];
 try{
  for(const [v2,w,h] of [[false,844,390],[true,859,395],[true,568,320]]){const name=v2?'Living City '+w:'Classic';
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:process.env.SHOT?3:1,hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.route('https://**/*',r=>r.abort());
  await p.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Ada',nickSet:true,welcomed:1,tutDone:1,xp:90000,rig:false,flat2d:true,coach:{on:false},stats:{games:50},ui:'dark'})));
  await p.goto(`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`);await p.locator('#boot').waitFor({state:'detached',timeout:90000});
  await p.evaluate(async v2=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());GEN++;FAST=false;PREF.estateOwned={skyline:PROP_IDX.slice()};PREF.estateRarity={skyline:Object.fromEntries(PROP_IDX.map(i=>[i,5]))};
   newGame({cash:1600,lc:v2,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal'},players:['Ada','Kofi','Mei'].map((x,k)=>({name:x,tok:TOKENS[k],col:PCOL[k],ai:k>0}))});G.first=G.turn=0;G.phase='post';renderRoster();document.querySelectorAll('#modals .ov').forEach(o=>o.remove());achQ.length=0;
   const g=Object.keys(GROUPS)[1];window.__g=GROUPS[g];__g.forEach(i=>G.own[i]={...G.own[i],o:0,h:0,m:false});P(0).cash=5000;window.__toasts=[];const t=toast;toast=x=>{__toasts.push(x);return t(x)}},v2).catch(e=>{throw e});
  const isV2=await p.evaluate(()=>lc());assert.equal(!!isV2,v2,name+' rules');
  await p.evaluate(()=>{openAssets(P(0))});const row=p.locator('.pfm-row').first(),i=+await row.getAttribute('data-square');
  for(let n=0;n<2;n++){const btn=p.locator(`.pfm-row[data-square="${i}"] .pfm-btn.gold`);await btn.waitFor();await p.waitForTimeout(400);
   const said=(await btn.innerText()).match(/rent → (.*)/)[1].trim(),before=await p.evaluate(i=>fmt(rentFor(i,7)),i);await btn.click();await p.waitForTimeout(400);
   const now=await p.evaluate(i=>fmt(rentFor(i,7)),i);assert.equal(said,now,name+' button promises the real rent');assert.notEqual(now,before);
   const line=(await p.locator(`.pfm-row[data-square="${i}"] .pfm-rent`).innerText()).replace(/\s+/g,' ');assert.equal(line,`Rent ${before} → ${now}`);assert.match(await p.evaluate(()=>__toasts.filter(t=>/visitors now pay you/.test(t)).pop()),new RegExp(now.replace(/[.]/g,'\\.')));
   if(n===0&&process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}-${v2?w:'c'}.png`});
   await p.evaluate(i=>{__g.forEach(j=>{if(j!==i)G.own[j].h=G.own[i].h});document.querySelectorAll('#modals .ov').forEach(o=>o.remove());openAssets(P(0))},i)}
  assert.equal(await p.locator('.pfm-rent s').count(),0);assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('.pfm-row .pfm-info,.pfm-row .pfm-rent')].filter(e=>e.scrollWidth>e.clientWidth+1).length),0);ok(name+': the button promises, the card shows and the notice says the same real rent');
  assert.equal(await p.evaluate(i=>{const h=G.own[i].h;SkylineRent.at(i,h===5?3:5);return G.own[i].h===h},i),true);
  if(v2){await p.evaluate(i=>{__g.forEach(j=>G.own[j].h=3);document.querySelectorAll('#modals .ov').forEach(o=>o.remove());openAssets(P(0))},i);await p.waitForTimeout(300);assert.match(await p.locator('.pfm-why').first().innerText(),/Only a Landmark street/);ok(name+': a High-rise that cannot grow says why')}
  const t=await p.evaluate(async i=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());__toasts.length=0;const q=P(1);q.cash=9000;q.pos=i;const c=P(0).cash;await land(q,[3,4]);return{t:__toasts.find(x=>/You collect/.test(x)),got:fmt(P(0).cash-c)}},i);
  assert.ok(t.t&&t.t.startsWith('Kofi landed on ')&&t.t.endsWith('You collect '+t.got),JSON.stringify(t));ok(name+': a rival landing on your street says exactly what you collect');
  await ctx.close()}
  assert.deepEqual(errors,[]);ok('no browser errors');
 }finally{await browser.close();server.close()}
 console.log(`RENT NOTES ${n} checks`);
})().catch(e=>{console.error(e);process.exit(1)});
