// Board visuals: the detailed buildings, the rising tower, tokens sharing a square, the calmer match screen, trophy
// pop-ups that wait, and each Career board's own surroundings. Real 3D board in Chromium (software WebGL), not a GPU test.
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
  const ctx=await browser.newContext({viewport:{width:852,height:393},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  await p.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'QA',nickSet:true,welcomed:1,tutDone:1,xp:3000,flat2d:false,rig:false,ui:'dark',coach:{on:false},stats:{games:5}})));
  await p.route('https://**/*',r=>r.abort());const port=server.address().port;await p.goto(`http://127.0.0.1:${port}/skyline-estates/index.html`);await p.locator('#boot').waitFor({state:'detached',timeout:90000});
  const start=layout=>p.evaluate(async layout=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'classic',ai:'normal',perks:true,...(layout?{layout,career:layout,mode:'timed',rounds:24}:{})},players:['QA','Kofi','Mei','Zara'].map((x,k)=>({name:x,tok:TOKENS[k],col:PCOL[k],ai:k>0,tl:1,ch:'avatar_0'+(k+2)}))});G.keysShown=true;G.first=G.turn=0;startWith(G);await new Promise(r=>setTimeout(r,700));document.querySelectorAll('#modals .ov').forEach(o=>o.remove())},layout);
  await start();
  const b=await p.evaluate(()=>{const props=SQ.map((s,i)=>s.t==='prop'?i:-1).filter(i=>i>=0),out=[];for(let l=0;l<6;l++){const i=props[l];G.own[i]={...G.own[i],o:l%4,h:l,m:false};updateCell(i);const f=S3.plots[i].floors;let n=0;(function w(x){if(x.geo)n++;x.kids.forEach(w)})(f[0]);out.push({n,top:S3.plots[i].top,floors:f.length,draws:SkylineBoardBuildings.draws(l)})}
   const a=props[8],c=props[9];for(const i of[a,c]){G.own[i]={...G.own[i],o:0,h:5,m:false};updateCell(i)}const g=i=>S3.plots[i].floors[0].rise.kids[0].geo;return{out,shared:g(a)===g(c)}});
  assert.ok(b.out.every(x=>x.floors===1&&x.draws>3&&x.n<=26),JSON.stringify(b.out));assert.ok(b.out.every((x,i,a)=>!i||x.top>a[i-1].top),'each level is taller');assert.ok(b.out[5].top<2);ok('six detailed buildings, each level taller, at most 26 draws a plot');assert.ok(b.shared);ok('equal buildings share one mesh');
  const rise=await p.evaluate(async()=>{const i=SQ.findIndex(s=>s.t==='prop');G.own[i].h=4;updateCell(i);G.own[i].h=5;updateCell(i,true);const h=S3.plots[i].floors[0].rise,y0=h.p[1];await new Promise(r=>setTimeout(r,2600));document.documentElement.classList.add('calm');G.own[i].h=4;updateCell(i);G.own[i].h=5;updateCell(i,true);const calm=S3.plots[i].floors[0].rise.p[1];document.documentElement.classList.remove('calm');return[y0,h.p[1],calm]});
  assert.ok(rise[0]<-1&&Math.abs(rise[1])<.01&&rise[2]===0,rise.join());ok('the tower rises out of its base, and simply appears in calm mode');
  const sq=await p.evaluate(async()=>{G.players.forEach(q=>{q.pos=7;placeToken(q)});G.turn=2;await new Promise(r=>setTimeout(r,1500));const s=G.players.map(q=>tok3[q.id].s[0]),pos=G.players.map(q=>tok3[q.id].p);let min=9;for(let a=0;a<4;a++)for(let b=a+1;b<4;b++)min=Math.min(min,Math.hypot(pos[a][0]-pos[b][0],pos[a][2]-pos[b][2]));G.turn=0;await new Promise(r=>setTimeout(r,1200));return{s,min,after:G.players.map(q=>tok3[q.id].s[0])}});
  assert.ok(sq.s[2]===Math.max(...sq.s)&&sq.s[0]<sq.s[2]*.75&&sq.min>.18,JSON.stringify(sq));assert.ok(sq.after[0]===Math.max(...sq.after)&&sq.after[2]<sq.after[0]);ok('four tokens on one square: the player on turn stands in front, and it changes with the turn');
  for(const[w,h]of[[852,393],[667,375],[844,340]]){await p.setViewportSize({width:w,height:h});const v=await p.evaluate(async()=>{renderRoster();$('#acts').innerHTML='<button class="bigb">Roll</button>';await new Promise(r=>setTimeout(r,250));const R=e=>e.getBoundingClientRect(),hit=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,acts=R($('#acts'));return{tools:[...document.querySelectorAll('#tools .tb')].filter(e=>e.offsetParent).filter(e=>hit(R(e),acts)||R(e).height<43.5).map(e=>e.id),cards:[...document.querySelectorAll('#roster .pcard')].map(c=>({cur:c.classList.contains('cur'),h:R(c).height,w:R(c).width,cash:/\d/.test(c.querySelector('.pc').textContent)&&getComputedStyle(c.querySelector('.pc')).position})),round:$('#round').textContent}});
   assert.deepEqual(v.tools,[],w+'x'+h);assert.ok(v.cards.every(c=>c.h>=43.5&&c.cash==='static'),JSON.stringify(v.cards));assert.ok(v.cards.filter(c=>!c.cur).every(c=>c.w<=140));assert.match(v.round,/^Round 1 · /)}
  ok('player cards are slim, and no tool button touches Roll on three phone sizes');await p.setViewportSize({width:852,height:393});
  const lg=await p.evaluate(async()=>{log('A message about rent');await new Promise(r=>setTimeout(r,200));const a=$('#log').classList.contains('calm-log');await new Promise(r=>setTimeout(r,4600));const b=$('#log').classList.contains('calm-log'),h=$('#log').getBoundingClientRect();log('Another message');await new Promise(r=>setTimeout(r,100));return[a,b,h.width>=44&&h.height>=44,$('#log').classList.contains('calm-log')]});assert.deepEqual(lg,[false,true,true,false]);ok('the log line steps aside and returns with the next message');
  const tr=await p.evaluate(async()=>{while(achBusy)await new Promise(r=>setTimeout(r,200));const m=document.createElement('div');m.className='ov';$('#modals').append(m);achQ.push({name:'Test trophy',tier:'b'});achShow();await new Promise(r=>setTimeout(r,900));const during=document.querySelectorAll('.achpop').length;m.remove();await new Promise(r=>setTimeout(r,1300));const e=document.querySelector('.achpop');return[during,!!e,e&&e.getBoundingClientRect().top>innerHeight/2]});assert.deepEqual(tr,[0,true,true]);ok('trophies wait for open windows and appear at the bottom of a match');
  for(const id of await p.evaluate(()=>SkylineScenes.ids())){await start(id);const s=await p.evaluate(()=>({id:SkylineScenes.id(),shown:SkylineScenes.shown(),town:!!S3.town,parts:SkylineScenes.parts(SkylineScenes.id())}));assert.deepEqual([s.id,s.shown,s.town],[id,[id],false]);assert.ok(s.parts>3&&s.parts<60,id+' '+s.parts)}
  ok('each of the 13 Career boards shows its own surroundings, and no town');
  await start();assert.deepEqual(await p.evaluate(()=>SkylineScenes.shown()),[]);ok('a normal match keeps its own city');
  assert.deepEqual(errors,[]);ok('no browser errors');
 }finally{await browser.close();server.close()}
 console.log(`BOARD VISUALS ${n} checks`);
})().catch(e=>{console.error(e);process.exit(1)});
