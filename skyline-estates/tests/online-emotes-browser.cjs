'use strict';
// Online emotes and chat stickers: 💬 button only in online games, preset stickers (no free text), per-player PATCH
// path, rate limit, incoming stickers shown over the sender, stale/invalid ignored, mute.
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
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Emote QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineEmotes&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));

 const limits=await p.evaluate(()=>{const a=SkylineEmotes.allowed,n=1e6;return[a([],n),a([n-1000],n),a([n-3000],n),a([n-25e3,n-20e3,n-15e3,n-10e3,n-6e3,n-3e3],n),a([n-40e3,n-35e3,n-31e3],n)]});
 check('rate limit: 1 per 2.5 s and 6 per 30 s',JSON.stringify(limits)==='[true,false,true,false,true]');
 check('12 preset stickers, no free text',await p.evaluate(()=>SkylineEmotes.STICKERS.length===12&&SkylineEmotes.STICKERS.every(s=>s.length===2&&s[1].length<=20)));

 // offline game: no button
 await p.evaluate(()=>{GEN++;FAST=true;applyCity('skyline');newGame({cash:1600,set:{city:'skyline',mode:'classic',ai:'normal',speed:'fast',perks:false,minigames:false},players:[{name:'A',tok:TOKENS[0],col:PCOL[0],ai:false},{name:'B',tok:TOKENS[1],col:PCOL[1],ai:true}]});FAST=false;document.querySelector('#title').hidden=true;document.querySelector('#ui').hidden=false});
 await p.waitForTimeout(900);check('no sticker button in offline games',!(await p.locator('#emoBtn.on').count()));

 // online game: button, panel, send writes only emo/<uid>
 await p.evaluate(()=>{GEN++;FAST=true;newGame({cash:1600,set:{city:'skyline',mode:'classic',ai:'normal',speed:'fast',perks:false,minigames:false},players:[{name:'Me',tok:TOKENS[0],col:PCOL[0],ai:false,uid:'me-uid'},{name:'Friend',tok:TOKENS[1],col:PCOL[1],ai:false,uid:'friend-uid'}]});
  G.online=true;G.code='ABCDE';FAST=false;NET.on=true;NET.me='me-uid';NET.code='ABCDE';window.__patches=[];NET.ref={update:async d=>{__patches.push(d)}};document.querySelector('#title').hidden=true;document.querySelector('#ui').hidden=false});
 await p.locator('#emoBtn.on').waitFor({timeout:3000});check('sticker button shows in online games',true);
 await p.locator('#emoBtn').click();await p.locator('#emoPanel button.st').first().waitFor();
 check('panel lists 12 stickers and a mute control',(await p.locator('#emoPanel button.st').count())===12&&(await p.locator('#emoPanel [data-mute]').count())===1);
 await p.locator('#emoPanel button.st',{hasText:'Good luck!'}).click();await p.waitForTimeout(200);
 const patch=await p.evaluate(()=>__patches[0]);
 check('send writes only emo/<my uid> with k, n and at',patch&&Object.keys(patch).join()==='emo/me-uid'&&patch['emo/me-uid'].k===1&&patch['emo/me-uid'].n===1&&Number.isFinite(patch['emo/me-uid'].at));
 check('my sticker shows over my token',await p.evaluate(()=>[...document.querySelectorAll('.rx .cap')].some(e=>e.textContent==='Good luck!')));
 check('a second sticker right away is blocked',await p.evaluate(async()=>!(await SkylineEmotes.send(2))&&__patches.length===1));

 // receiving
 const got=await p.evaluate(async()=>{document.querySelectorAll('.rx').forEach(e=>e.remove());const now=Date.now(),R=SkylineEmotes.receive;
  R({code:'ABCDE',emo:{'friend-uid':{k:4,n:1,at:now}}});// first snapshot after joining: remembered, not shown
  const first=document.querySelectorAll('.rx').length;
  R({code:'ABCDE',emo:{'friend-uid':{k:5,n:2,at:now}}});await new Promise(r=>setTimeout(r,100));
  const shown=[...document.querySelectorAll('.rx .cap')].map(e=>e.textContent);
  document.querySelectorAll('.rx').forEach(e=>e.remove());
  R({code:'ABCDE',emo:{'friend-uid':{k:99,n:3,at:now},'x':{k:'<b>',n:1,at:now}}});R({code:'ABCDE',emo:{'friend-uid':{k:1,n:4,at:now-60000}}});
  const junk=document.querySelectorAll('.rx').length;
  PREF.emoMute=true;R({code:'ABCDE',emo:{'friend-uid':{k:2,n:5,at:Date.now()}}});const mutedCount=document.querySelectorAll('.rx').length;PREF.emoMute=false;
  return{first,shown,junk,mutedCount}});
 check('first snapshot after joining does not replay old stickers',got.first===0);
 check('a friend’s new sticker shows over their token',got.shown.includes('On fire!'));
 check('out-of-range, malformed and stale stickers are ignored',got.junk===0);
 check('mute hides others’ stickers',got.mutedCount===0);
 check('no page errors',errors.length===0||(console.log(errors),false));
 console.log(`online-emotes-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
