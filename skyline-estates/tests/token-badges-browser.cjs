// Token Badges: three tasks per token, old matches and wins count, one-time coins, never a power.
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
  const start=async(w,h,x={})=>{const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:process.env.SHOT?3:1,hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.route('https://**/*',r=>r.abort());
   await p.addInitScript(x=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Ada',nickSet:true,welcomed:1,tutDone:1,xp:90000,coins:1000,rig:false,flat2d:true,coach:{on:false},stats:{games:50},ui:'dark',...x}))},x);
   await p.goto(`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`);await p.locator('#boot').waitFor({state:'detached',timeout:90000});await p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());
    window.match=(lcOn,extra={})=>{GEN++;FAST=false;newGame({cash:1600,lc:lcOn,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',...extra},players:['Ada','Kofi','Mei'].map((x,k)=>({name:x,tok:TOKENS[k],col:PCOL[k],ai:k>0}))});G.first=G.turn=0;G.phase='post';G.owner=0;renderRoster();document.querySelectorAll('#modals .ov').forEach(o=>o.remove());achQ.length=0;P(0).cash=90000};
    window.own=(l,h=0)=>l.forEach(i=>{G.houses-=h;G.own[i]={...G.own[i],o:0,h,m:false}});window.visit=async i=>{const q=P(1);q.cash=90000;q.pos=i;await land(q,[3,4])};window.B=SkylineTokenBadges;window.g2=GROUPS[Object.keys(GROUPS)[0]]});return{ctx,p}};
  const E='🦅',old={tok:E,tokTierV:1,tokWins:{[E]:2,'🚌':30},tokBadge:{'🚌':600},tokenMastery:{version:1,tokens:{[E]:{xp:900,games:19},'🚌':{xp:9,games:60}},receipts:{}}};
  {const {ctx,p}=await start(844,390,old);
   let r=await p.evaluate(E=>[B.progress(E),B.badge('🚌'),B.badge('🍲')],E);assert.deepEqual([r[0].s,r[0].badge,r[1],r[2]],[[1,0,0],0,3,0]);ok('matches and wins from before count');
   r=await p.evaluate(E=>{match(false);const q=P(0);q.tok=E;st(q).aucWins=3;const power=JSON.stringify(tokenPower(E,2));G.over=true;const c0=PREF.coins,o=grantTokenMastery(G,q,0),gain=PREF.coins-c0-0,again=grantTokenMastery(G,q,0);return{n:B.progress(E),coins:o.badge.coins,up:o.badge.up,gain,again,html:B.results(o),same:power===JSON.stringify(tokenPower(E,2))}},E);
   assert.deepEqual([r.n.n,r.n.s,r.n.badge,r.coins,r.up,r.again,r.same],[[20,3,3],[2,1,1],1,250+100+100,1,null,true]);assert.ok(r.gain>=450);assert.match(r.html,/Bronze badge/);assert.doesNotMatch(r.html,/undefined/);ok('one finished match moves all three tasks once, pays each new step once and never changes the token\'s power');
   assert.equal(await p.evaluate(()=>{const seen=Object.keys(TOKEN_INFO).map(t=>B.tasks(t)[2].n);return seen.every(Boolean)&&new Set(seen).size===5}),true);
   await p.evaluate(()=>{match(false);P(0).tok='🚌';$('#title').hidden=true;$('#ui').hidden=false;renderRoster()});assert.equal(await p.locator('#roster .tb-m').count(),1);assert.match(await p.locator('#roster .tb-m').getAttribute('class'),/b3/);await p.waitForTimeout(300);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'-match.png'});ok('your badge shows on your own seat in a match');await ctx.close()}
  for(const [w,h,x] of [[568,320,{}],[667,375,{lang:'de',langSet:1}],[844,390,{}],[844,390,{ui:'light'}],[844,390,{lang:'fr',langSet:1}],[844,390,{lang:'ja',langSet:1}],[1194,834,{}]]){const {ctx,p}=await start(w,h,{...old,...x}),tag=[w,x.lang||'en',x.ui||''].join('-');
   await p.evaluate(()=>{setup.colTab='tokens';homeTab('collection')});const b=p.locator('.tb-open');if(!await b.count())await p.evaluate(()=>{[...document.querySelectorAll('#pane button')].find(b=>/tokens/i.test(b.dataset.colTab||b.dataset.tab||b.textContent))?.click()});await b.waitFor({timeout:9000});await p.evaluate(E=>document.querySelector(`.rf-token-card[data-token="${E}"]`).click(),E);await p.waitForFunction(()=>/1 \/ 9/.test(document.querySelector('.tb-open small')?.textContent||''));await b.scrollIntoViewIfNeeded();assert.ok((await b.boundingBox()).height>=43.5);if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}-col-${tag}.png`});await b.click();await p.locator('.tb-modal .bm-tasks').waitFor();await p.waitForTimeout(500);if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}-${tag}.png`});
   const f=await p.evaluate(()=>{const m=document.querySelector('.tb-modal'),r=m.getBoundingClientRect();return{t:m.innerText.replace(/\s+/g,' '),wide:[...m.querySelectorAll('.bm-task,.bm-task>div,.bm-left,.bm-head,.tb-note')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),off:r.bottom>innerHeight+1||r.top<-1,btn:[...m.querySelectorAll('button')].every(b=>{const c=b.getBoundingClientRect();return c.height>=43.5&&c.bottom<=innerHeight+1})}});assert.deepEqual([f.wide,f.off,f.btn],[[],false,true],tag+JSON.stringify(f));if(!x.lang)assert.match(f.t,/Token Badge Eagle.*19 \/ 20.*2 \/ 3.*0 \/ 3/);else assert.doesNotMatch(f.t,/No badge|steps|Coins|Winner|with this/i,tag+f.t);await ctx.close()}
  ok('opens from Collection and fits small phones, Daylight, three languages and iPad');
  assert.deepEqual(errors,[]);ok('no browser errors');
 }finally{await browser.close();server.close()}
 console.log(`TOKEN BADGES ${n} checks`);
})().catch(e=>{console.error(e);process.exit(1)});
