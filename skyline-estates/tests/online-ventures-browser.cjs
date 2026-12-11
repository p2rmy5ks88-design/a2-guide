'use strict';
// Online board and building choices (11 Dec 2026): the host can pick the City Ventures board and Free-for-all
// building (build once you own any 2 streets). Guests that receive the match directly get the same board.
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
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Online QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineVenturesScatter!==undefined&&typeof cfgSetOnline==='function'&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(400);
 await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));

 // ---------- host settings
 const sets=await p.evaluate(()=>{const out={};PREF.olOpts={board:'classic',build:'sets'};const a=cfgSetOnline();out.classic=[a.layout||'',a.ffa,!!a.ffa2,onlineCfgSummary(a)];
  PREF.olOpts={board:'ventures',build:'ffa'};const b=cfgSetOnline();out.ventures=[b.layout,b.ffa,b.ffa2,onlineCfgSummary(b)];return out});
 check('Classic + Colour sets: no layout, no free-for-all',sets.classic[0]===''&&sets.classic[1]===false&&!sets.classic[2]&&sets.classic[3].includes('Classic board'));
 check('City Ventures + Free-for-all: scatter layout and the 2-street rule',sets.ventures[0]==='scatter'&&sets.ventures[1]===true&&sets.ventures[2]===true&&sets.ventures[3].includes('City Ventures board')&&sets.ventures[3].includes('own any 2 streets'));

 // ---------- host starts a Ventures + FFA room; a guest receives it directly
 const r=await p.evaluate(()=>{PREF.olOpts={board:'ventures',build:'ffa'};const set=cfgSetOnline();
  GEN++;FAST=true;applyCity('skyline');
  newGame({cash:1600,set:Object.assign({},set),players:[{name:'Host',tok:TOKENS[0],col:PCOL[0],ai:false,uid:'host-uid'},{name:'Guest',tok:TOKENS[1],col:PCOL[1],ai:false,uid:'guest-uid'}]});
  G.online=true;G.code='ABCDE';G.seq=1;
  const hostGroups=JSON.stringify(SQ.map(s=>s.g||''));const doc={code:'ABCDE',ed:'sk2',host:'host-uid',status:'playing',seq:1,s:JSON.stringify(G),seatIds:['host-uid','guest-uid']};
  // Guest device: was on the classic board before joining.
  newGame({cash:1600,set:{city:'skyline',mode:'classic',ai:'normal',speed:'fast',perks:false,minigames:false},players:[{name:'A',tok:TOKENS[0],col:PCOL[0],ai:false},{name:'B',tok:TOKENS[1],col:PCOL[1],ai:true}]});
  const classicGroups=JSON.stringify(SQ.map(s=>s.g||''));
  NET.me='guest-uid';const decoded=decodeRemoteGame('ABCDE',doc);const ref={onSnapshot:()=>()=>{},update:async()=>{},get:async()=>({exists:true,data:()=>doc})};
  if(!decoded)return{decoded:false,err:'decode failed'};try{startOnlineFromDoc('ABCDE',ref,doc)}catch(e){return{err:String(e)}}
  const guestGroups=JSON.stringify(SQ.map(s=>s.g||''));
  // free-for-all: guest owns 1 street → cannot build; 2 streets of different colours → can build
  const guest=G.players.find(x=>x.uid==='guest-uid'),props=SQ.map((s,i)=>s.t==='prop'?i:-1).filter(i=>i>=0);
  const a=props[0],b=props.find(i=>SQ[i].g!==SQ[a].g);G.own[a].o=guest.id;const one=canBuild(guest.id,a);G.own[b].o=guest.id;const two=canBuild(guest.id,a)&&canBuild(guest.id,b);
  // a tampered layout is rejected
  const bad=JSON.parse(doc.s);bad.set.layout='aurora';const rejected=decodeRemoteGame('ABCDE',{...doc,s:JSON.stringify(bad)})===null;
  const mistagged=decodeRemoteGame('ABCDE',{...doc,ed:'sk'})===null;
  const tags=[roomNeedsV2({layout:'scatter'}),roomNeedsV2({ffa:true,ffa2:true}),roomNeedsV2({ffa:true}),roomNeedsV2({})];
  netStop&&netStop();
  return{mistagged,tags,decoded:!!decoded,hostGroups,classicGroups,guestGroups,one,two,rejected,layout:G.set.layout}});
 check('guest accepts the Ventures room',r.decoded&&!r.err);
 check('Ventures board differs from the classic board',r.hostGroups!==r.classicGroups);
 check('guest board matches the host Ventures board',r.guestGroups===r.hostGroups&&r.layout==='scatter');
 check('free-for-all: 1 street cannot build, 2 streets of different colours can',r.one===false&&r.two===true);
 check('online room with an unsupported board layout is rejected',r.rejected);
 check('Ventures/2-street rooms are tagged sk2 so older app versions skip them; classic rooms stay sk',JSON.stringify(r.tags)==='[true,true,false,false]');
 check('a Ventures room mis-tagged as an old sk room is rejected',r.mistagged);

 // ---------- host card controls are present
 const html=fs.readFileSync(path.join(root,'skyline-estates/game.html'),'utf8');
 check('host card has Board and Building choices',html.includes('id="olBoard"')&&html.includes('>City Ventures</button>')&&html.includes('id="olBuild"')&&html.includes('>Free-for-all</button>'));
 check('no page errors',errors.length===0||(console.log(errors),false));
 console.log(`online-ventures-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
