'use strict';
// Career Board 5, Skyline Apex: Civic Works sealed auctions for the Grand Apex (Podium → Tower → Crown).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),path=require('path'),http=require('http'),fs=require('fs');
let n=0;const check=(name,ok,info)=>{assert.ok(ok,name+(info?' '+JSON.stringify(info).slice(0,400):''));n++;console.log('PASS',name)};
const root=path.join(__dirname,'..','..');
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>server.listen(0,r));const base='http://127.0.0.1:'+server.address().port+'/skyline-estates/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:932,height:430}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'QA',nickSet:true,welcomed:1,tutDone:1,coachOff:1,coach:{on:false}})));
await page.goto(base+'index.html');await page.waitForFunction(()=>window.SkylineApex&&typeof newGame==='function',null,{timeout:60000});
const r=await page.evaluate(async()=>{GEN++;FAST=true;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',perks:true,layout:'apex',career:'empire'},players:[0,1,2,3].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:true}))});G.keysShown=true;G.first=G.turn=0;startWith(G);
 const A=SkylineApex,out={civic:A.CIVIC.map(i=>SQ[i].n),tax:A.CIVIC.every(i=>SQ[i].t==='tax')};
 // P0, P1 and P2 own streets on two sides; P3 only on one side.
 const side=k=>PROP_IDX.filter(i=>Math.floor(i/10)===k);const give=(o,list)=>list.forEach(i=>{G.own[i].o=o});give(0,[side(0)[0],side(1)[0]]);give(1,[side(0)[1],side(2)[0]]);give(2,[side(1)[1],side(3)[0]]);give(3,[side(2)[1],side(2)[2]]);
 out.eligible=G.players.map(p=>A.canBid(p,0));
 // A Civic Works landing charges no tax and auctions the Podium.
 const p=G.players[3];p.pos=A.CIVIC[0];const cash=G.players.map(q=>q.cash);await land(p,[2,2]);
 const w0=A.holder(0);out.first={winner:w0&&w0.id,stage:w0&&w0.apexStage,paid:w0?cash[w0.id]-w0.cash:0,bid:w0&&w0.apexBid,lander:cash[3]-p.cash};
 // Next landing auctions the Tower; the Podium holder may not bid again.
 out.podiumHolderCanBid=A.canBid(w0,1);await land(p,[2,2]);const w1=A.holder(1);out.second={winner:w1&&w1.id,distinct:!!w1&&w1!==w0};
 await land(p,[2,2]);const w2=A.holder(2);out.third={winner:w2&&w2.id,distinct:!!w2&&w2!==w0&&w2!==w1};
 // Complete: a fourth landing does nothing.
 const before=G.players.map(q=>q.cash).join();await land(p,[2,2]);out.afterComplete=before===G.players.map(q=>q.cash).join();
 // Payout counts in net worth now and is paid at the end; a bankrupt holder loses it.
 const nw=netWorth(w0);w0.apexPaid=true;out.payoutInWorth=nw-netWorth(w0);w0.apexPaid=false;out.payout=A.payout(w0);out.expected=w0.apexBid+A.STAGES[0].bonus;
 w2.apexPaid=true;const base=netWorth(w2);w2.apexPaid=false;w2.bankrupt=true;out.bankruptPayoutIgnored=netWorth(w2)===base;w2.bankrupt=false;
 return out});
await page.evaluate(()=>{FAST=false});await page.waitForTimeout(1500);r.state=await page.evaluate(()=>SkylineApex.state());
check('Skyline Apex: the two tax squares are Civic Works',r.civic.length===2&&r.tax,r);
check('Only players with streets on two sides can bid',JSON.stringify(r.eligible)==='[true,true,true,false]',r.eligible);
check('Landing on Civic Works charges no tax and sells the Podium in a sealed auction',r.first.winner!=null&&r.first.stage===0&&r.first.paid===r.first.bid&&r.first.bid>=200&&r.first.lander===0,r.first);
check('One stage per player: Podium, Tower and Crown go to three different players',r.podiumHolderCanBid===false&&r.second.distinct&&r.third.distinct,r);
check('Once complete, Civic Works is a free square',r.afterComplete,r);
check('The disclosed payout (bid + stage bonus) counts in net worth',r.payout===r.expected&&r.payoutInWorth===r.payout,r);
check('A bankrupt holder loses the payout',r.bankruptPayoutIgnored,r);
check('The Grand Apex replaces the lighthouse on the marina',r.state.built.every(x=>x>=0)&&r.state.visible,r.state);
check('No page errors',errors.length===0,errors);
await browser.close();server.close();console.log('APEX SUMMARY',n)})().catch(e=>{console.error(e);process.exit(1)});
