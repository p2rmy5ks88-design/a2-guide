'use strict';
// Career Boards 7–10: Skyline Monsoon, Ember Isle, Orbit and Crown (skins, rules and Career registry).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),path=require('path'),http=require('http'),fs=require('fs');
let n=0;const check=(name,ok,info)=>{assert.ok(ok,name+(info?' '+JSON.stringify(info).slice(0,700):''));n++;console.log('PASS',name)};
const root=path.join(__dirname,'..','..');
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>server.listen(0,r));const base='http://127.0.0.1:'+server.address().port+'/skyline-estates/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:932,height:430}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'QA',nickSet:true,welcomed:1,tutDone:1,coachOff:1,coach:{on:false}})));
await page.goto(base+'index.html');await page.waitForFunction(()=>window.SkylineCrown&&typeof newGame==='function',null,{timeout:60000});
const start=layout=>page.evaluate(async layout=>{GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',perks:true,layout,career:layout},players:[0,1,2,3].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:i<3}))});G.keysShown=true;G.first=G.turn=3;startWith(G);
 await new Promise(r=>setTimeout(r,1800));const chip=document.getElementById('boardKitChip');return{skin:(boardSkin()||{}).id,theme:CUR_THEME,centre:!!(S3.centers&&S3.centers['skin:'+layout]),chip:!!chip&&!chip.hidden&&chip.textContent}},layout);
const reset=()=>page.evaluate(()=>{FAST=true;G.own.forEach(o=>{o.o=-1;o.h=0;o.m=false});G.players.forEach(p=>{p.cash=1500;p.inJail=false;p.jail=0})});
// Monsoon
let s=await start('monsoon');check('Monsoon: jade skin, rain theme, Lotus Whirlpool and its chip',s.skin==='monsoon'&&s.theme==='rainy'&&s.centre&&/Storm/.test(s.chip),s);await reset();
let r=await page.evaluate(async()=>{const M=SkylineMonsoon,p=G.players[1],out={};G.round=2;const side=M.stormSide();
 let st=side*10+1;while(!(SQ[st+2]&&SQ[st+2].t==='prop'&&(st+2)%10!==0))st++;p.pos=st;await land(p,[1,2]);out.swept={to:p.pos,want:st+2,count:p.monsoonSweeps};
 p.pos=side*10;await land(p,[2,2]);out.corner=p.pos===side*10&&p.monsoonSweeps===1;
 const f=PROP_IDX.find(i=>Math.floor(i/10)===M.fertileSide()),o=PROP_IDX.find(i=>Math.floor(i/10)!==M.fertileSide());G.own[f].o=0;G.own[o].o=0;const rf=rentFor(f);G.round=3;const rn=M.isFertile(f)?null:rentFor(f);G.round=2;out.rent={rf,rn};return out});
check('Monsoon: the storm side sweeps you 2 spaces forward (corners are calm)',r.swept.to===r.swept.want&&r.swept.count===1&&r.corner,r);
check('Monsoon: the fertile side pays +25% rent',r.rent.rn!=null&&r.rent.rf===Math.round(r.rent.rn*1.25),r.rent);
// Ember Isle
s=await start('ember');check('Ember Isle: obsidian skin, Ember Peak and its chip',s.skin==='ember'&&s.centre&&/Eruption/.test(s.chip),s);await reset();
r=await page.evaluate(async()=>{const E=SkylineEmber,out={};const side=E.sideFor(4),props=PROP_IDX.filter(i=>Math.floor(i/10)===side);const a=props[0],b=props[1],st=side*10+5;
 G.own[a].o=0;G.own[a].h=2;G.own[b].o=1;G.own[b].h=5;G.own[st].o=1;const houses=G.houses;G.emberGems=[];
 G.round=3;G.turn=G.players.length-1;G.first=0;advanceTurn();out.round=G.round;out.a=G.own[a].h;out.b=G.own[b].h;out.houses=G.houses-houses;out.gems=G.emberGems.slice();out.onSide=G.emberGems.every(i=>Math.floor(i/10)===side);
 G.own[st].o=-1;G.own[a].h=0;G.own[b].h=5;const hh=G.houses;E.erupt(4);out.b2=G.own[b].h;out.hotelHouses=hh-G.houses;
 const p=G.players[2],gem=G.emberGems[0];p.pos=gem;if(G.own[gem])G.own[gem].o=2;const before=p.emberGems||0;await land(p,[1,2]);out.gem={gain:(p.emberGems||0)>before?60:0,count:p.emberGems,left:G.emberGems.includes(gem)};return out});
check('Ember Isle: round 4 erupts, knocking a house off each built street on that side',r.round===4&&r.a===1&&r.houses===1,r);
check('Ember Isle: holding that side’s station shields your streets; unshielded hotels drop to 4 houses',r.b===5&&r.b2===4&&r.hotelHouses===4,r);
check('Ember Isle: eruptions leave 3 gems on that side; landing on one pays SC 60M',r.gems.length===3&&r.onSide&&r.gem.gain===60&&r.gem.count===1&&!r.gem.left,r);
// Orbit
s=await start('orbit');check('Orbit: deep-space skin at night, ringed planet and its chip',s.skin==='orbit'&&s.theme==='night'&&s.centre&&/oon/.test(s.chip),s);await reset();
r=await page.evaluate(async()=>{const O=SkylineOrbit,out={};const p=G.players[1];
 let rr=0;for(;rr<30;rr++){G.round=rr;const m=O.moonAt();if(SQ[(m+3)%40].t!=='gojail'&&SQ[(m+1)%40].t!=='gojail')break}
 const m=O.moonAt();p.pos=(m+1)%40;const tgtF=(m+2)%40,tgtB=m%40;const prefersBack=O.score(p,tgtB)>O.score(p,tgtF);await land(p,[1,2]);out.pull={pos:p.pos,want:prefersBack?tgtB:tgtF,count:p.orbitPulls};
 // a computer player avoids being pulled onto the Go To Jail corner
 const gj=SQ.findIndex(q=>q.t==='gojail');let r2=0;for(;r2<60;r2++){G.round=r2;if(O.inZone((gj+39)%40)&&O.inZone((gj+38)%40))break}
 p.pos=(gj+39)%40;p.inJail=false;await land(p,[1,2]);out.avoid=p.pos!==gj&&!p.inJail;
 let r3=0;for(;r3<60;r3++){G.round=r3;if(O.fullMoon()&&SQ[O.moonAt()].t==='prop')break}const i=O.moonAt();G.own[i].o=0;const full=rentFor(i);G.round=r3+1;const plain=O.inZone(i)&&O.fullMoon()?null:rentFor(i);out.rent={full,plain};return out});
check('Orbit: landing under the moon pulls a computer player to the better square',r.pull.pos===r.pull.want&&r.pull.count===1,r.pull);
check('Orbit: a computer player is never pulled onto the Go To Jail corner',r.avoid,r);
check('Orbit: streets under a full moon pay double rent',r.rent.plain!=null&&r.rent.full===r.rent.plain*2,r.rent);
// Crown
s=await start('crown');check('Crown: royal skin, Crown Vault and its chip',s.skin==='crown'&&s.centre&&/Vault/.test(s.chip),s);await reset();
r=await page.evaluate(async()=>{const Cr=SkylineCrown,out={};G.crownVault=200;G.set.pot=false;const p=G.players[0];const tax=SQ.findIndex(q=>q.t==='tax');
 p.pos=tax;await land(p,[1,2]);out.vault=G.crownVault;out.taxAmt=SQ[tax].amt;
 const gs=Object.keys(GROUPS),bySide={};gs.forEach(g=>{const sd=Math.floor(GROUPS[g][0]/10);(bySide[sd]=bySide[sd]||[]).push(g)});const sides=Object.keys(bySide);
 const q=G.players[1];bySide[sides[0]].slice(0,1).forEach(g=>GROUPS[g].forEach(j=>G.own[j].o=1));out.oneSide=Cr.tryClaim(q);
 bySide[sides[1]].slice(0,1).forEach(g=>GROUPS[g].forEach(j=>G.own[j].o=1));const c0=q.cash,v=G.crownVault;G.turn=0;G.first=0;advanceTurn();out.claim={turn:G.turn,gain:q.cash-c0,v,after:G.crownVault,claims:q.crownClaims};
 // Royal Decrees
 const d0=(G.round=0,Cr.decree()),g0=d0.g,i0=GROUPS[g0][0];G.own[i0].o=2;const lit=rentFor(i0);G.round=1;const dec1=Cr.decree();out.dec={d0:d0.k,d1:dec1.k,d2:(G.round=2,Cr.decree().k)};
 let plain=null;for(let k=1;k<30&&plain==null;k++){G.round=k;if(Cr.decreeX(i0)===1)plain=rentFor(i0)}out.aur={lit,plain};return out});
check('Crown: taxes paid to the bank fill the Crown Vault',r.vault===200+r.taxAmt,r);
check('Crown: whole colours on one side do not claim; on two sides the vault is claimed at the start of the turn',r.oneSide===false&&r.claim.turn===1&&r.claim.gain===r.claim.v&&r.claim.after===0&&r.claim.claims===1,r.claim);
check('Crown: Royal Decrees cycle Aurora, Monsoon and Ventures; the Aurora decree lights a colour ×1.5',r.dec.d0==='aurora'&&r.dec.d1==='storm'&&r.dec.d2==='chain'&&r.aur.plain!=null&&r.aur.lit===Math.round(r.aur.plain*1.5),r);
// Career registry
const cr=await page.evaluate(()=>['monsoon','ember','orbit','crown'].map(id=>{const B=SkylineCareerCore.BOARDS.find(b=>b.id===id);return B&&[B.tier,B.alpha.ruleset,B.requires.map(q=>q.board+':'+q.kind+(q.tag?':'+q.tag:'')).join()]}));
check('Career Boards 7–10 unlock in order: Monsoon, Ember Isle, Orbit, Crown',JSON.stringify(cr)===JSON.stringify([[7,'monsoon-v1','aurora:qualifiedWins,aurora:challenges:wish'],[8,'ember-v1','monsoon:qualifiedWins,monsoon:challenges:current'],[9,'orbit-v1','ember:qualifiedWins,ember:challenges:gem'],[10,'crown-v1','orbit:qualifiedWins,orbit:challenges:orbit']]),cr);
// Fast full matches on each board finish cleanly.
const sims=await page.evaluate(async()=>{const out={};for(const L of ['monsoon','ember','orbit','crown']){const res=await __sim(4,4,{seed:5,set:{layout:L,career:L,city:'skyline',mode:'timed',rounds:24,perks:true}});out[L]=res.map(x=>x.err?'ERR '+x.err.slice(0,200):x.outcome+(x.houseBank&&x.hotelBank&&x.cashOk?'':' BANK'))}return out});
check('Fast full matches on all four boards finish with the bank and cash consistent',Object.values(sims).every(a=>a.every(x=>!/ERR|BANK/.test(x))),sims);
const cityR=await page.evaluate(async()=>{const out={};for(const L of ['aurora','monsoon','ember','orbit','crown']){GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',perks:true,layout:L,career:L},players:[0,1,2,3].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:true}))});G.keysShown=true;startWith(G);await new Promise(r=>setTimeout(r,300));out[L]=G.set.city}
 GEN++;newGame({cash:1600,set:{city:'night',mode:'timed',rounds:24,ai:'normal',perks:true,layout:'aurora',career:'aurora'},players:[0,1,2,3].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:true}))});G.keysShown=true;startWith(G);out.repaired=G.set.city;out.cityNow=cityNow();
 let threw=null;try{const p=G.players[1],q=G.players[0];await pay(p,10,q,'rent');FAST=true;await finish()}catch(e){threw=String(e)}out.threw=threw;FAST=false;return out});
check('Special boards keep the real match city (sky themes no longer overwrite it), and a damaged save is repaired',['aurora','monsoon','ember','orbit','crown'].every(k=>cityR[k]==='skyline')&&cityR.repaired==='skyline'&&cityR.cityNow==='skyline'&&!cityR.threw,cityR);
const rep=await page.evaluate(async()=>{const out={};
 GEN++;FAST=false;newGame({cash:1700,set:{city:'skyline',mode:'timed',rounds:24,ai:'hard',perks:true,career:'origins',careerLength:'quick',championship:1},players:[0,1,2].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:i>0}))});G.keysShown=true;startWith(G);
 let spec=replaySpec(G);G.over=true;out.careerOk=replayMatch(spec);await new Promise(r=>setTimeout(r,400));out.career={career:G.set.career,layout:G.set.layout,len:G.set.careerLength,rounds:G.set.rounds,over:G.over};
 G.over=true;GEN++;newGame({cash:2100,set:{city:'skyline',mode:'timed',rounds:12,ai:'normal',perks:false,ffa:true,events:true},players:[0,1,2].map(i=>({name:'Q'+i,tok:TOKENS[i+3],col:PCOL[i],ai:i>0}))});G.keysShown=true;startWith(G);
 spec=replaySpec(G);G.over=true;out.localOk=replayMatch(spec);await new Promise(r=>setTimeout(r,400));out.local={rounds:G.set.rounds,ffa:G.set.ffa,events:G.set.events,career:G.set.career||null,cash:G.cash0,n:G.players.length,names:G.players.map(p=>p.name).join(),toks:G.players.map(p=>p.tok).join()===[3,4,5].map(i=>TOKENS[i]).join()};
 G.online=true;out.online=replaySpec(G);G.online=false;G.over=true;return out});
check('Play again replays the same match: a Career board with its length, or a local match with its rules, cash, players and tokens',rep.careerOk&&rep.career.career==='origins'&&rep.career.len==='quick'&&rep.career.rounds===20&&!rep.career.over&&rep.localOk&&rep.local.rounds===12&&rep.local.ffa===true&&rep.local.events===true&&!rep.local.career&&rep.local.cash===2100&&rep.local.n===3&&rep.local.names==='Q0,Q1,Q2'&&rep.local.toks&&rep.online===null,rep);
check('No page errors',errors.length===0,errors);
await browser.close();server.close();console.log('BOARDS 7-10 SUMMARY',n)})().catch(e=>{console.error(e);process.exit(1)});
