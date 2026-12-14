'use strict';
// Token Forge: same-family Chaotic fusions, combined capped perks, one fusion per token, Unfuse refunds, Forge Cores,
// the Collection panel, and the Ascendant look on the player card.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const ctx=await browser.newContext({viewport:{width:1180,height:640},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Forge QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineTokenForge&&!document.querySelector('#boot'),null,{timeout:60000});
 await p.evaluate(()=>{['🚌','🛺','🦅','✈️'].forEach(t=>PREF.tokLv[t]=6);PREF.tokLv['🚕']=4;PREF.coins=200000;PREF.forge={v:1,fused:{},seen:{},cores:3,day:null};savePref()});

 const r=await p.evaluate(()=>{const F=SkylineTokenForge;return{cross:F.reason('🚌','🦅'),notChaotic:F.reason('🚌','🚕'),ok:F.reason('🚌','🛺')}});
 check('only tokens from the same family can fuse',/same family/.test(r.cross));
 check('both tokens must be Chaotic',/Chaotic/.test(r.notChaotic));
 check('a valid pair has no blocker',r.ok==='');

 const f=await p.evaluate(()=>{const c0=PREF.coins,res=SkylineTokenForge.fuse('🚌','🛺');return{res,coins:c0-PREF.coins,cores:SkylineTokenForge.cores(),fx:fusedDonor('🚌'),again:SkylineTokenForge.reason('🛺','🚂')}});
 check('fusing costs 50,000 coins and 3 Forge Cores',f.res.ok&&f.coins===50000&&f.cores===0);
 check('the base now plays with its donor',f.fx==='🛺');
 check('each token can be in one fusion at a time',/already in a fusion/.test(f.again));

 const k=await p.evaluate(()=>{newGame({cash:1500,set:Object.assign(cfgSet(),{mode:'classic'}),players:[{name:'You',tok:'🚌',col:'#e44',ai:false,tl:6,fx:'🛺'},{name:'Rival',tok:'🦅',col:'#44e',ai:true,tl:6,fx:'🚌'}]});G.sim=false;
   const a=perkOf(G.players[0]),bus=tokenPower('🚌',6),tuk=tokenPower('🛺',6);const out={rr:a.rr,pass:a.pass,shield:a.shield,name:a.powerName,asc:a.ascendant,busRr:bus.rr,tukRr:tuk.rr,busPass:bus.pass,tukPass:tuk.pass,crossFx:G.players[1].fx};
   const cap=fusedPower('✈️','🦅');out.capRr=cap.rr;out.capRaw=tokenPower('✈️',6).rr+tokenPower('🦅',6).rr;
   G.set.perks=false;out.off=perkOf(G.players[0]).rr;G.set.perks=true;renderRoster&&renderRoster();out.card=!!document.querySelector('#roster .pt.asc .ptfx');return out});
 check('both powers stay active in one token',k.asc===1&&/Safe Passage/.test(k.name)&&/Second Chance/.test(k.name));
 check('matching perks add up',k.pass===Math.min(3,k.busPass+k.tukPass)&&k.rr===Math.min(3,k.busRr+k.tukRr)&&k.shield>=1);
 check('each perk type is capped at 3',k.capRaw>3?k.capRr===3:k.capRr===k.capRaw);
 check('a cross-family donor is ignored by the game',k.crossFx===null);
 check('perks switched off means no fused perks',k.off===0);
 check('the player card shows the Ascendant token with its donor',k.card);
 await p.evaluate(()=>{G=null});

 const extras=await p.evaluate(()=>seatExtras('🚌').fx);check('online seats carry the fusion',extras==='🛺');

 await p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());setup.tab='tokens';showTitle()});await p.waitForTimeout(900);
 await p.locator('#title .rf-token-card[data-token="🚌"]').click();await p.waitForTimeout(600);
 const ui=await p.evaluate(()=>{const b=document.querySelector('#title .cl-ladder .tf-box');const c=document.querySelector('#title .rf-token-card[data-token="🚌"]');return{box:b&&b.textContent,pill:c.querySelector('.rf-rarity')?.textContent,badge:c.querySelector('.tf-badge')?.textContent,pic:c.querySelector('img')?.getAttribute('src'),donor:!!document.querySelector('#title .rf-token-card[data-token="🛺"] .tf-badge.in')}});
 check('the Collection panel shows the fusion and its family',/Road & Rail/.test(ui.box)&&/Tuk-Tuk Express · City Bus \+ Tuk-tuk/.test(ui.box)&&/asc-tuk-tuk-express/.test(ui.pic));
 check('the token card says Ascendant and shows the donor',ui.pill==='Ascendant'&&ui.badge==='🛺'&&ui.donor);

 const lock=await p.evaluate(()=>{const f=PREF.forge.fused['🚌'],at=f.at;f.at=Date.now()-2*864e5;const r=SkylineTokenForge.unfuse('🚌');f.at=Date.now()-8*864e5;const late=SkylineTokenForge.unfuseWait('🚌');f.at=at;return{blocked:!r.ok&&/locked for 7 days/.test(r.reason),late}});
 check('after the first hour a fusion is locked for 7 days',lock.blocked&&lock.late===0);
 const u=await p.evaluate(()=>{const c0=PREF.coins,res=SkylineTokenForge.unfuse('🚌');return{res,coins:PREF.coins-c0,cores:SkylineTokenForge.cores(),fx:fusedDonor('🚌'),seen:Object.keys(PREF.forge.seen).includes('🚌|🛺')}});
 check('pairs without their own art get the Ascendant name',await p.evaluate(()=>ascName('✈️','🦅')==='Ascendant Plane'||/^Ascendant /.test(ascName('✈️','🦅'))&&ascName('🦅','⛵')==='Tidewing'&&ascName('👑','🥁')==='Crownbeat'));
 check('Unfuse returns 3 Cores and half the coins',u.res.ok&&u.coins===25000&&u.cores===3&&u.fx===null);
 check('the fusion stays in your Forge history',u.seen);

 const c=await p.evaluate(()=>{PREF.forge.cores=0;PREF.forge.day=null;const got=[1,2,3,4].map(()=>SkylineTokenForge.earnCore('duel',1));const s=SkylineTokenForge.earnCore('season',1);return{got,s,total:SkylineTokenForge.cores()}});
 check('ranked Duel wins give up to 3 Forge Cores a day',c.got.join()==='1,1,1,0');
 check('Season tiers give Cores too',c.s===1&&c.total===4&&await p.evaluate(()=>tierReward(8,false).cores===1&&/Forge Core/.test(rewardLabel(tierReward(8,false)))));

 const modal=await p.evaluate(async()=>{PREF.forge.cores=3;savePref();const pr=SkylineTokenForge.open('🚌');await new Promise(r=>setTimeout(r,300));const t=document.querySelector('.tf-modal')?.textContent||'';document.querySelectorAll('#modals .ov').forEach(o=>o.remove());return t});
 check('the Forge lists the family with what each donor adds',/Token Forge/.test(modal)&&/Tuk-tuk/.test(modal)&&/Taxi/.test(modal)&&/Chaotic first/.test(modal));
 const promo=await p.evaluate(async()=>{const before=SkylineTokenForge.cores(),w=SkylineSCWallet.create(localStorage),sc0=w.view().balance,c0=PREF.coins;
   PROMOS.push({h:sha256hex('skyline:FORGEQA1'),coins:1000,sc:500,cores:2,until:Date.now()+864e5,label:'QA bundle'});
   const r1=await redeemPromo('forge-qa-1'),r2=await redeemPromo('FORGEQA1');return{ok:r1.ok,again:r2.ok,cores:SkylineTokenForge.cores()-before,sc:w.view().balance-sc0,coins:PREF.coins-c0}});
 check('a promo code can grant coins, SC and Forge Cores once',promo.ok&&!promo.again&&promo.cores===2&&promo.sc===500&&promo.coins===1000);
 check('no page errors',errors.length===0||(console.log(errors),false));
 console.log(passed+' checks passed');await browser.close();server.close();
})().catch(async e=>{console.error(e);try{await browser.close();server.close()}catch(_){}process.exit(1)});
