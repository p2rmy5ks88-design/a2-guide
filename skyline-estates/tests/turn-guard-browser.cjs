'use strict';
// Turn guard: a turn that throws or a computer turn that hangs no longer freezes an offline match.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),path=require('path'),http=require('http'),fs=require('fs');
let n=0;const check=(name,ok,info)=>{assert.ok(ok,name+(info?' '+JSON.stringify(info).slice(0,600):''));n++;console.log('PASS',name)};
const root=path.join(__dirname,'..','..');
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>server.listen(0,r));const base='http://127.0.0.1:'+server.address().port+'/skyline-estates/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:932,height:430}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.addInitScript(()=>{localStorage.setItem('skylinePrefs',JSON.stringify({nick:'QA',nickSet:true,welcomed:1,tutDone:1,coachOff:1,coach:{on:false}}));localStorage.removeItem('skylineProblems')});
await page.goto(base+'index.html');await page.waitForFunction(()=>window.SkylineTurnGuard&&typeof newGame==='function',null,{timeout:60000});
// All computer players on Skyline Aurora; the first computer roll throws once.
await page.evaluate(()=>{window.__thrown=0;const td=throwDice;throwDice=async function(){if(!window.__thrown){window.__thrown=1;throw new Error('test: dice failed')}return td.apply(this,arguments)};
 GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',perks:true,layout:'aurora',career:'aurora'},players:[0,1,2,3].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:true}))});G.keysShown=true;G.first=G.turn=0;startWith(G)});
await page.waitForFunction(()=>window.__thrown===1&&G.turn!==0,null,{timeout:60000});
const a=await page.evaluate(()=>({turn:G.turn,rec:G.turnRecoveries,report:SkylineProblems.report()}));
check('A turn that throws is recorded and the match moves to the next player',a.turn===1&&a.rec===1&&/Turn error: test: dice failed/.test(a.report),a);
// The next computer roll never finishes: the watchdog skips the stuck turn after 40 s.
await page.evaluate(()=>{window.__hung=0;const td=throwDice;throwDice=function(){if(!window.__hung&&G.turn===2){window.__hung=1;window.__hungAt=Date.now();return new Promise(()=>{})}return td.apply(this,arguments)}});
await page.waitForFunction(()=>window.__hung===1,null,{timeout:90000});
await page.waitForFunction(()=>G.turn===3,null,{timeout:70000});
const b=await page.evaluate(()=>({waited:Date.now()-window.__hungAt,rec:G.turnRecoveries,report:SkylineProblems.report()}));
check('A hung computer turn is skipped by the watchdog and recorded with its step',b.rec===2&&b.waited>=35000&&/stalled for 40 s.*step [^ ]*rollDice/.test(b.report),b);
await page.waitForFunction(()=>G.turn===0||G.round>0&&G.turn!==3,null,{timeout:60000});
check('Play continues normally after both recoveries',(await page.evaluate(()=>G.turnRecoveries))===2);
check('No page errors',errors.length===0,errors);
await browser.close();server.close();console.log('TURN GUARD SUMMARY',n)})().catch(e=>{console.error(e);process.exit(1)});
