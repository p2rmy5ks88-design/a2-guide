'use strict';
// Career Board 6, Skyline Aurora: Polar Night skin, the Aurora Prism lighting one colour a round (×1.5 rent with
// lightning), Frost at half rent, shards and the Northern Wish.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),path=require('path'),http=require('http'),fs=require('fs');
let n=0;const check=(name,ok,info)=>{assert.ok(ok,name+(info?' '+JSON.stringify(info).slice(0,500):''));n++;console.log('PASS',name)};
const root=path.join(__dirname,'..','..');
const server=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>server.listen(0,r));const base='http://127.0.0.1:'+server.address().port+'/skyline-estates/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:932,height:430}});const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'QA',nickSet:true,welcomed:1,tutDone:1,coachOff:1,coach:{on:false}})));
await page.goto(base+'index.html');await page.waitForFunction(()=>window.SkylineAurora&&typeof newGame==='function',null,{timeout:60000});
await page.evaluate(()=>{GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:24,ai:'normal',perks:true,layout:'aurora',career:'aurora'},players:[0,1,2,3].map(i=>({name:'P'+i,tok:TOKENS[i],col:PCOL[i],ai:i<3}))});G.keysShown=true;G.first=G.turn=3;startWith(G)});
await page.waitForTimeout(2500);
const r=await page.evaluate(async()=>{const A=SkylineAurora,out={};
 // Look: skin, polar night, the prism centre, the town hidden, the forecast chip.
 out.skin=(boardSkin()||{}).id;out.theme=CUR_THEME;const c=S3.centers&&S3.centers['skin:aurora'];out.centre=!!c&&c.visible&&!!c.aurora;
 out.scene=window.SkylineScenes&&SkylineScenes.shown().join();out.townHidden=Object.values(S3.towns||{}).every(t=>!t.visible);const chip=document.getElementById('auroraChip');out.chip=!!chip&&!chip.hidden&&chip.textContent;
 // The aurora moves through the colours, one per round, with a forecast.
 out.cycle=[0,1,2,9].map(k=>{G.round=k;return[A.litGroup(),A.nextGroup()]});
 // Rent ×1.5 on a lit street only.
 const k3=A.ORDER.findIndex(x=>GROUPS[x]&&GROUPS[x].length>=3),g=A.ORDER[k3],i=GROUPS[g][0],other=GROUPS[A.ORDER[(k3+1)%8]][0];out.sizes=A.ORDER.map(x=>(GROUPS[x]||[]).length);G.own[i].o=0;G.own[other].o=0;
 G.round=k3+1;const unlit=rentFor(i);G.round=k3;const lit=rentFor(i);out.rent={lit,unlit,isLit:A.isLit(i),otherLit:A.isLit(other)};
 // Frost: the side opposite the lit colour pays half rent.
 const fs=A.frozenSide(),fi=PROP_IDX.find(x=>Math.floor(x/10)===fs);G.own[fi].o=0;const fFrozen=rentFor(fi);let fNormal=null;for(let k=0;k<8&&fNormal==null;k++){G.round=k;if(!A.isLit(fi)&&!A.isFrozen(fi))fNormal=rentFor(fi)}G.round=k3;
 out.frost={fs,litSide:Math.floor(i/10),frozen:fFrozen,normal:fNormal,isFrozen:A.isFrozen(fi),litNotFrozen:!A.isFrozen(i),tiles:document&&1};
 // Paying rent on a lit street strikes it with aurora lightning.
 const rival=G.players[3],owner=G.players[0];owner.auroraShards=0;rival.pos=i;const b0=A.bolts(),c0=rival.cash;await pay(rival,lit,owner,'rent');out.bolt={before:b0,after:A.bolts(),paid:c0-rival.cash,ownerShard:owner.auroraShards};owner.auroraShards=0;
 FAST=true;
 // Shards: landing on your own lit street; buying a lit street; a rival's rent on your lit street. Not for the rival, not on an unlit street.
 const p1=G.players[1];GROUPS[g].forEach(j=>{G.own[j].o=1;G.own[j].h=0});p1.auroraShards=0;p1.pos=GROUPS[g][1];await land(p1,[2,2]);out.shard1=p1.auroraShards||0;p1.auroraShards=0;
 const p2=G.players[2];p2.auroraShards=0;p2.pos=GROUPS[g][2];const p2c=p2.cash;await land(p2,[2,2]);out.rivalShard=p2.auroraShards||0;out.rentShard=p1.auroraShards||0;p2.cash=p2c;p1.auroraShards=0;
 const g2=A.ORDER[(k3+2)%8];G.own[GROUPS[g2][0]].o=1;p1.pos=GROUPS[g2][0];await land(p1,[2,2]);out.unlitShard=p1.auroraShards;
 const buyAt=GROUPS[g][2];G.own[buyAt].o=-1;p2.auroraShards=0;p2.cash=3000;p2.pos=buyAt;await land(p2,[2,2]);out.buyShard={owner:G.own[buyAt].o,shards:p2.auroraShards};G.own[buyAt].o=1;p2.auroraShards=0;
 // Northern Wish with a whole colour: a free house. Without one: SC 150M.
 p1.auroraShards=A.WISH_AT-1;p1.pos=GROUPS[g][0];const houses=G.houses,cash1=p1.cash,h=GROUPS[g].map(j=>G.own[j].h).reduce((a,b)=>a+b,0);await land(p1,[2,2]);
 out.wishHouse={shards:p1.auroraShards,wishes:p1.auroraWishes,houses:houses-G.houses,built:GROUPS[g].map(j=>G.own[j].h).reduce((a,b)=>a+b,0)-h,cash:p1.cash-cash1};
 const gx=A.ORDER[(k3+3)%8];G.round=k3+3;const j=GROUPS[gx][0];G.own[j].o=2;p2.auroraShards=A.WISH_AT-1;p2.pos=j;const cash2=p2.cash;await land(p2,[2,2]);
 out.wishCash={shards:p2.auroraShards,wishes:p2.auroraWishes,gain:p2.cash-cash2};
 FAST=false;
 // Career registry: Board 6 unlocks after Apex.
 const B=SkylineCareerCore.BOARDS.find(b=>b.id==='aurora');out.career=B&&{tier:B.tier,ruleset:B.alpha.ruleset,req:B.requires.map(q=>q.board+':'+q.kind)};
 return out});
check('Skyline Aurora uses the Polar Night skin at night with the Aurora Prism in the middle',r.skin==='aurora'&&r.theme==='night'&&r.centre,r);
check('Its own winter city stands around the board (owner choice, 27 Dec 2026)',r.townHidden&&r.scene==='aurora',r);
check('The chip shows the lit colour, the next one and your shards',typeof r.chip==='string'&&/Next/.test(r.chip)&&/Shards/.test(r.chip),r.chip);
check('The aurora lights one colour per round and forecasts the next',JSON.stringify(r.cycle)===JSON.stringify([['pink','sky'],['sky','green'],['green','orange'],['sky','green']]),r.cycle);
check('Rent on a lit street is ×1.5; other streets pay normal rent',r.rent.isLit&&!r.rent.otherLit&&r.rent.lit===Math.round(r.rent.unlit*1.5),r.rent);
check('Frost: the side opposite the aurora pays half rent',r.frost.fs===(r.frost.litSide+2)%4&&r.frost.isFrozen&&r.frost.litNotFrozen&&r.frost.normal!=null&&r.frost.frozen===Math.max(1,Math.round(r.frost.normal*.5)),r.frost);
check('Paying rent on a lit street strikes it with aurora lightning',r.bolt.after>r.bolt.before&&r.bolt.paid===r.rent.lit,r.bolt);
check('Shards: landing on your own lit street, buying a lit street and a rival\'s rent on your lit street each earn one; a rival\'s street or an unlit street does not',r.shard1===1&&r.rivalShard===0&&r.rentShard===1&&r.unlitShard===0&&r.buyShard.owner===2&&r.buyShard.shards===1&&r.bolt.ownerShard===1,r);
check('Two shards make a Northern Wish: a free house on a whole colour',r.wishHouse.shards===0&&r.wishHouse.wishes===1&&r.wishHouse.houses===1&&r.wishHouse.built===1&&r.wishHouse.cash===0,r.wishHouse);
check('Without a whole colour the Northern Wish pays SC 150M',r.wishCash.shards===0&&r.wishCash.wishes===1&&r.wishCash.gain===150,r.wishCash);
check('Career Board 6 is Skyline Aurora and unlocks after Skyline Apex',r.career&&r.career.tier===6&&r.career.ruleset==='aurora-v1'&&r.career.req.join()==='empire:qualifiedWins,empire:challenges',r.career);
check('No page errors',errors.length===0,errors);
await browser.close();server.close();console.log('AURORA SUMMARY',n)})().catch(e=>{console.error(e);process.exit(1)});
