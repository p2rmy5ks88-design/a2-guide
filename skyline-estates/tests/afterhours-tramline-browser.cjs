'use strict';
// Career Boards 3 and 4 on the classic board: Skyline After Hours (Night Markets) and Skyline Tramline (tram rides).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),path=require('path'),http=require('http'),fs=require('fs');
let n=0;const check=(name,ok,info)=>{assert.ok(ok,name+(info?' '+JSON.stringify(info).slice(0,400):''));n++;console.log('PASS',name)};
const root=path.join(__dirname,'..','..');
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>server.listen(0,r));const base='http://127.0.0.1:'+server.address().port+'/skyline-estates/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:932,height:430}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'QA',nickSet:true,welcomed:1,tutDone:1,coachOff:1,coach:{on:false}})));
await page.goto(base+'index.html');await page.waitForFunction(()=>window.SkylineAfterHours&&window.SkylineTramline&&typeof newGame==='function',null,{timeout:60000});
const classic=await page.evaluate(()=>JSON.stringify(GROUPS));
const start=(layout,career)=>page.evaluate(([layout,career])=>{GEN++;FAST=true;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',perks:true,layout,career},players:[0,1,2,3].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:i>0}))});G.keysShown=true;G.first=G.turn=0;startWith(G);G.players.forEach(p=>p.ai=false);return true},[layout,career]);
// ---------- After Hours ----------
await start('afterhours','crossroads');
const ah=await page.evaluate(()=>({pairs:SkylineAfterHours.PAIRS.map(([a,b])=>[SQ[a].g,SQ[b].g,Math.floor(a/10)===Math.floor(b/10),b-a]),sizes:Object.values(GROUPS).map(x=>x.length).sort().join()}));
check('After Hours: one neighbouring pair per side, always two different colours',ah.pairs.every(([a,b,same,gap])=>a&&b&&a!==b&&same&&gap===1),ah.pairs);
check('After Hours: same colour sets as classic',ah.sizes===Object.values(JSON.parse(classic)).map(x=>x.length).sort().join());
const bonus=await page.evaluate(async()=>{const [a,b]=SkylineAfterHours.PAIRS[0];const owner=G.players[1],rival=G.players[2];
 G.own[a].o=1;const closed=SkylineAfterHours.ownerOf(0);G.own[b].o=1;const open=SkylineAfterHours.ownerOf(0);
 const c0=owner.cash,r0=rival.cash;rival.pos=a;const rent=rentFor(a,7);await pay(rival,rent,owner,'rent');const first=owner.cash-c0,paid=r0-rival.cash;
 const c1=owner.cash;rival.pos=b;const rent2=rentFor(b,7);await pay(rival,rent2,owner,'rent');const second=owner.cash-c1;
 G.round++;const c2=owner.cash;rival.pos=a;await pay(rival,rent,owner,'rent');const third=owner.cash-c2;
 return{closed,open,rent,paid,first,rent2,second,third,landmark:SkylineAfterHours.markets().filter(m=>m.owner===1).length}});
check('After Hours: a market opens only when one owner holds both streets',bonus.closed===-1&&bonus.open===1,bonus);
check('After Hours: the rival pays normal rent; the owner gets +15% from the city once per round',bonus.paid===bonus.rent&&bonus.first===bonus.rent+Math.max(1,Math.round(bonus.rent*.15))&&bonus.second===bonus.rent2&&bonus.third===bonus.rent+Math.max(1,Math.round(bonus.rent*.15)),bonus);
// ---------- Tramline ----------
await start('tramline','dominion');
check('Tramline: the classic street layout is kept',await page.evaluate(()=>JSON.stringify(GROUPS))===classic);
const tl=await page.evaluate(async()=>{const T=SkylineTramline,p=G.players[0];p.ai=true;G.own[5].o=-1;
 const ex=T.exitOf(5),pv=T.preview(p,5,[2,3]);p.pos=5;G.own[5].o=1;const c0=p.cash,rent=rentFor(5,5);
 await land(p,[2,3]);const after={pos:p.pos,paid:c0-p.cash,rides:p.tramRides||0};
 // A second stop in the same turn does not offer another ride.
 const before=p.pos;p.pos=16;G.own[16].o=1;await land(p,[1,2]);
 return{stops:T.STOPS,next:T.nextStop(5),ex,pv,rent,price:SQ[ex].p,after,secondPos:p.pos,secondRides:p.tramRides||0,owner:G.own[ex].o}});
check('Tramline: the exit is the first street after the next stop',tl.next===16&&tl.ex===17&&tl.pv.kind==='sale',tl);
check('Tramline: a rider pays the fare, rides with no payday and lands on the exit street (and may buy it)',tl.after.rides===1&&tl.after.pos===17&&tl.after.paid===tl.rent+50+(tl.owner===0?tl.price:0),tl);
check('Tramline: one ride per turn',tl.secondPos===16&&tl.secondRides===1,tl);
const rb=await page.evaluate(()=>{const ah=SkylineAfterHours.nodes();return{ah}});
// ---------- back to classic ----------
await start(undefined,undefined);
check('A classic match restores the classic layout',await page.evaluate(()=>JSON.stringify(GROUPS))===classic);
check('No page errors',errors.length===0,errors);
await browser.close();server.close();console.log('AFTER HOURS + TRAMLINE SUMMARY',n)})().catch(e=>{console.error(e);process.exit(1)});
