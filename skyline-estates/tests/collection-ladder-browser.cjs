'use strict';
// Collection · Tokens: A-style grid cards (rarity pill, power, 6-step level bar) beside the B-style perk ladder.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Ladder QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineCollectionLadder&&!document.querySelector('#boot'),null,{timeout:60000});
 await p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());setup.tab='tokens';showTitle()});await p.waitForTimeout(900);
 const g=await p.evaluate(()=>{const c=[...document.querySelectorAll('#title .rf-token-card')];const L=document.querySelector('#title .rf-token-list').getBoundingClientRect(),D=document.querySelector('#title .rf-token-detail').getBoundingClientRect();
  return{n:c.length,pow:c.every(x=>x.querySelector('.cl-pow')&&x.querySelector('.cl-pow').textContent.length>2),seg:c.every(x=>x.querySelectorAll('.cl-seg i').length===6),
   h:Math.min(...c.map(x=>x.getBoundingClientRect().height)),side:D.left>=L.right-1&&Math.abs(D.top-L.top)<40}});
 check('every token card shows its power and a 6-step level bar',g.n>=16&&g.pow&&g.seg);
 check('cards keep their full height',g.h>=70);
 check('the perk ladder sits beside the grid',g.side);
 const lad=await p.evaluate(()=>{const b=document.querySelector('#title .cl-ladder');const rows=[...b.querySelectorAll('.cl-rows li')];return{rows:rows.length,here:rows.filter(r=>r.classList.contains('here')).length,names:rows.map(r=>r.querySelector('.cl-pill').textContent),
  equip:!!b.querySelector('.cl-equip'),up:!!b.querySelector('.cl-up'),power:/Power:/.test(b.textContent)}});
 check('the ladder lists all six rarities with one "you are here"',lad.rows===6&&lad.here===1&&lad.names.join()==='Common,Rare,Epic,Legendary,Mythic,Chaotic');
 check('the ladder has the power, Equip and Upgrade',lad.power&&lad.equip&&lad.up);
 await p.locator('#title .rf-token-card[data-token="🛺"]').click();await p.waitForTimeout(500);
 check('picking another token updates the ladder',await p.evaluate(()=>/Tuk-tuk/.test(document.querySelector('#title .cl-ladder h2').textContent)&&/Second Chance/.test(document.querySelector('#title .cl-ladder').textContent)));
 check('the perks shown are the game’s own',await p.evaluate(()=>document.querySelector('#title .cl-rows li:nth-child(2) .cl-perk').textContent===tokenPower('🛺',2).txt.split(' · ').slice(1).join(' · ')));
 check('no page errors',errors.length===0);
 console.log(`collection-ladder-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
