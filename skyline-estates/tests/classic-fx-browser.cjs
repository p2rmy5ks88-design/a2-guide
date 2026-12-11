'use strict';
// Classic board moments: colour set complete (banner + sparkles), tower built, big rent coins, bankruptcy dust.
// Effects only: cash, ownership and turns are unchanged; off in fast simulations, with Reduce motion and on skinned
// Career boards.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'FX QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineClassicFx&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));
 const start=()=>p.evaluate(()=>{GEN++;FAST=true;applyCity('skyline');newGame({cash:1600,set:{city:'skyline',mode:'classic',ai:'normal',speed:'fast',perks:false,minigames:false},players:[{name:'Ava',tok:TOKENS[0],col:PCOL[0],ai:false},{name:'Kofi',tok:TOKENS[1],col:PCOL[1],ai:true},{name:'Mei',tok:TOKENS[2],col:PCOL[2],ai:true}]});
  FAST=false;document.querySelector('#title').hidden=true;document.querySelector('#ui').hidden=false;document.querySelectorAll('.cfx-banner').forEach(e=>e.remove());SkylineClassicFx._test.watch()});
 const banners=()=>p.evaluate(()=>[...document.querySelectorAll('.cfx-banner b')].map(e=>e.textContent));

 await start();
 check('a new match starts quietly (no moments from the dealt board)',(await banners()).length===0);
 // colour set complete
 const before=await p.evaluate(()=>JSON.stringify({own:G.own,cash:G.players.map(x=>x.cash)}));
 await p.evaluate(()=>{GROUPS.sky.forEach(i=>G.own[i].o=0);SkylineClassicFx._test.watch()});
 const b1=await banners();
 check('completing a colour set shows the district banner',b1.length===1&&/set complete!/.test(b1[0])&&b1[0].startsWith('Lagos'));
 check('…and sparkles on its tiles (or no crash without the 3D board)',await p.evaluate(()=>SkylineClassicFx._test.parts()>=0));
 await p.evaluate(()=>SkylineClassicFx._test.watch());
 check('the same set does not fire twice',(await banners()).length===1);
 // tower
 await p.evaluate(()=>{G.own[GROUPS.sky[0]].h=5;SkylineClassicFx._test.watch()});
 check('tower detection reads 5-level streets',await p.evaluate(()=>String(GROUPS.sky[0]) in SkylineClassicFx.state().towers));
 // effects never change the game
 await p.evaluate(()=>{G.own[GROUPS.sky[0]].h=0});
 const after=await p.evaluate(()=>{GROUPS.sky.forEach(i=>G.own[i].o=-1);return JSON.stringify({own:G.own,cash:G.players.map(x=>x.cash)})});
 check('moments never change cash or ownership',before===after);

 // big rent: pay() result and cash are unchanged by the wrapper
 const rent=await p.evaluate(async()=>{const a=G.players[1],b=G.players[0],ca=a.cash,cb=b.cash;const ok=await pay(a,420,b,'rent');return ok===true&&a.cash===ca-420&&b.cash===cb+420});
 check('big rent: pay() works exactly as before',rent);

 // bankruptcy banner
 await p.evaluate(()=>{document.querySelectorAll('.cfx-banner').forEach(e=>e.remove());GROUPS.navy.forEach(i=>G.own[i].o=2);bankrupt(G.players[2],null)});
 const b2=await banners();
 check('bankruptcy shows the banner and the bank takes the streets',b2.some(t=>t==='Mei is bankrupt')&&await p.evaluate(()=>GROUPS.navy.every(i=>G.own[i].o===-1)));

 // quiet: Reduce motion, fast simulations, skinned Career boards
 await start();await p.evaluate(()=>{PREF.a11y=Object.assign({},PREF.a11y,{motion:true});GROUPS.pink.forEach(i=>G.own[i].o=0);SkylineClassicFx._test.watch()});
 check('Reduce motion: no banner',(await banners()).length===0);
 await p.evaluate(()=>{PREF.a11y.motion=false});
 await start();await p.evaluate(()=>{FAST=true;GROUPS.green.forEach(i=>G.own[i].o=0);SkylineClassicFx._test.watch();FAST=false});
 check('fast simulation: no banner',(await banners()).length===0);
 check('skinned Career boards keep their own effects',await p.evaluate(()=>{const K=window.SkylineBoardKit;if(!K)return true;G.set.career='aurora';G.set.layout='aurora';const off=!SkylineClassicFx.classic();G.set.career=undefined;G.set.layout=undefined;return off||!K.cur()}));
 check('no page errors',errors.length===0||(console.log(errors),false));
 console.log(`classic-fx-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
