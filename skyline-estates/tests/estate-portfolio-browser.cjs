// Estate Portfolio (Dec 2026): collection-first Portfolio, property sheet, perks, milestones, weekly challenge and match hooks.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),types={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.css':'text/css'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'content-type':types[path.extname(p)]||'application/octet-stream'});res.end(e?'missing':d)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--disable-webgl'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 let checks=0;const errors=[];const check=(label,ok,info)=>{assert.ok(ok,label+' '+JSON.stringify(info??''));checks++;console.log('PASS',label)};
 const out=path.join(__dirname,'..','test-results');fs.mkdirSync(out,{recursive:true});
 for(const vp of [{width:1920,height:1080},{width:844,height:390},{width:667,height:375}]){
  const tag=vp.width+'x'+vp.height,ctx=await browser.newContext({viewport:vp,serviceWorkers:'block'}),page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'EstateTester',nickSet:true,welcomed:1,tutDone:1,flat2d:true,rig:false,riders:false,coins:2500,trophies:10}))});
  await page.route('https://**/*',route=>route.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/skyline-estates/index.html');
  await page.locator('#boot').waitFor({state:'detached',timeout:25000});
  await page.evaluate(()=>{setup.city='skyline';homeTab('portfolio')});
  // Empty collection
  const empty=await page.evaluate(()=>({estate:!!document.querySelector('[data-estate-portfolio]'),text:document.querySelector('.ep2-next')?.innerText||'',match:!!document.querySelector('.ep2-match'),showcase:!!document.querySelector('.showcase-history'),overflow:document.documentElement.scrollWidth>innerWidth+1}));
  check(tag+' Portfolio opens on My Estate',empty.estate);
  check(tag+' empty collection explains how to start, with no match figures or empty Showcases',/Start your collection/.test(empty.text)&&!empty.match&&!empty.showcase,empty);
  check(tag+' no horizontal overflow',!empty.overflow);
  // Seed a collection
  await page.evaluate(()=>{const ids=PROP_IDX.slice(0,20);SkylineSCWallet.create(localStorage).record('estate-test',40000,'test','Test SC');PREF.tokWins[TOKENS[0]]=20;PREF.estateOwned={skyline:ids};const r={};ids.forEach((i,k)=>r[i]=k<6?5:k<9?4:k<12?3:k<15?2:1);PREF.estateRarity={skyline:r};PREF.estateMastery={skyline:{[ids[0]]:16,[ids[1]]:9,[ids[2]]:4}};savePref();homeTab('portfolio')});
  const stats=await page.locator('.ep2-stats').innerText();
  check(tag+' header counts the permanent collection',/20\s*\/22/.test(stats.replace(/\n/g,''))&&/6\s*\/22/.test(stats.replace(/\n/g,'')),stats);
  check(tag+' collected counts survive with no saved match',await page.evaluate(()=>!loadSave()||!!loadSave().over));
  const before=await page.evaluate(()=>{const i=+document.querySelector('.ep2-next [data-ep-upgrade]').dataset.epUpgrade;return{sc:SkylineCollectionSC.balance(),coins:PREF.coins,i,price:SkylineCollectionSC.status('estate',i,'skyline').price}});
  const lv0=await page.evaluate(i=>propertyRarity('skyline',i),before.i);
  await page.locator('.ep2-next [data-ep-upgrade]').click();await page.getByRole('button',{name:'Upgrade',exact:true}).click();
  await page.waitForFunction(([i,l])=>propertyRarity('skyline',i)===l+1,[before.i,lv0]);
  const after=await page.evaluate(()=>({sc:SkylineCollectionSC.balance(),coins:PREF.coins}));
  check(tag+' best next upgrade spends saved SC once and never Coins',after.coins===before.coins&&before.sc-after.sc===before.price,{before,after,lv0});
  // Blocked reason is explicit
  await page.evaluate(()=>{PREF.tokWins={};savePref();homeTab('portfolio')});
  check(tag+' a blocked upgrade says exactly why',/career win/.test(await page.locator('.ep2-next').innerText()));
  await page.evaluate(()=>{PREF.tokWins[TOKENS[0]]=20;savePref();homeTab('portfolio')});
  // District grid + property sheet
  await page.locator('[data-ep-group]').first().click();
  check(tag+' district opens its streets',await page.locator('.ep2-street').count()>=2);
  const mythic=await page.evaluate(()=>PROP_IDX.slice(0,20).find(i=>propertyRarity('skyline',i)===5));
  await page.evaluate(i=>SkylineEstatePortfolio.openSheet(i),mythic);
  await page.locator('.ep2-sheet').waitFor();
  check(tag+' sheet shows the five-step ladder with Mythic extras',await page.locator('.ep2-ladder li').count()===5&&/Rent Shield/.test(await page.locator('.ep2-ladder').innerText()));
  const box=await page.locator('.ep2-sheet .ep2-x').boundingBox();check(tag+' sheet close is touch-sized',box.width>=44&&box.height>=44,box);
  await page.locator('[data-ep-perk="2"]').click();
  check(tag+' Mythic perk choice is saved and packed for the next match',await page.evaluate(i=>PREF.estatePerk.skyline[i]===2&&(estatePerkMap('skyline')[i]>>2)===2,mythic));
  check(tag+' non-Mythic streets cannot hold a perk',await page.evaluate(()=>{const i=PROP_IDX.slice(0,20).find(i=>propertyRarity('skyline',i)<5);PREF.estatePerk.skyline[i]=1;const ok=!(estatePerkMap('skyline')[i]>>2);delete PREF.estatePerk.skyline[i];return ok}));
  check(tag+' mastery levels pack Gold, Silver and Bronze',await page.evaluate(()=>{const m=estatePerkMap('skyline'),ids=PROP_IDX.slice(0,20);return (m[ids[0]]&3)===3&&(m[ids[1]]&3)===2&&(m[ids[2]]&3)===1}));
  await page.locator('[data-ep-fav]').click();
  check(tag+' favourite joins the header spotlight',await page.evaluate(i=>PREF.estateFavourites.skyline.includes(i),mythic));
  await page.keyboard.press('Escape');
  check(tag+' Escape closes the sheet',await page.locator('#ep2Sheet').count()===0);
  // Milestones and weekly challenge
  const c0=await page.evaluate(()=>PREF.coins);
  await page.locator('[data-ep-mile="5"]').click();
  check(tag+' 5-Mythic milestone pays once and sets a title',await page.evaluate(c=>PREF.coins===c+5000&&PREF.estateTitle==='Mythic Investor'&&!document.querySelector('[data-ep-mile="5"]'),c0));
  await page.evaluate(()=>{PREF.estateWeek={key:SkylineEstatePortfolio.weekKey(),g:Object.keys(GROUPS)[0],count:5,claimed:false};savePref();homeTab('portfolio')});
  const c1=await page.evaluate(()=>PREF.coins);await page.locator('[data-ep-week]').click();
  check(tag+' weekly estate challenge pays once',await page.evaluate(c=>PREF.coins===c+4000&&PREF.estateWeek.claimed&&!document.querySelector('[data-ep-week]'),c1));
  // Older match-report views stay reachable
  await page.locator('.ep2-foot [data-ep-classic]').click();
  check(tag+' Match & detail views open with a way back',await page.locator('.ep2-back').count()===1&&await page.locator('.rf-estate').count()===1);
  await page.locator('.ep2-back').click();check(tag+' back returns to My Estate',await page.locator('[data-estate-portfolio]').count()===1);
  await page.screenshot({path:path.join(out,'estate-portfolio-'+tag+'.png')});
  await ctx.close();
 }
 // Match hooks: rent ledger, weekly count, rent bonus and mastery receipts (one viewport is enough).
 {const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'}),page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'EstateTester',nickSet:true,welcomed:1,tutDone:1,flat2d:true,rig:false,riders:false,coins:2500,trophies:10})));
  await page.route('https://**/*',route=>route.abort());
  await page.goto('http://127.0.0.1:'+server.address().port+'/skyline-estates/index.html');await page.locator('#boot').waitFor({state:'detached',timeout:25000});
  const r=await page.evaluate(async()=>{const sq=PROP_IDX[0],g=SQ[sq].g;PREF.estateWeek={key:SkylineEstatePortfolio.weekKey(),g,count:0,claimed:false};
   newGame({cash:1600,set:{mode:'classic',city:'skyline',perks:true,rounds:20,ai:'normal'},players:[{name:'Me',tok:TOKENS[0],col:PCOL[0],ai:false,estate:{[sq]:5},ep:{[sq]:3}},{name:'Bot',tok:TOKENS[1],col:PCOL[1],ai:true}]});
   G.own[sq].o=0;G.players[1].pos=sq;const rent=rentFor(sq,7),base=SQ[sq].r[0];await pay(G.players[1],rent,G.players[0],'rent');
   const L=PREF.estateLedger;return{rent,base,expect:Math.round(base*1.30),n:L?.n,bonus:L?.bonus,week:PREF.estateWeek.count}});
  check('match rent includes Mythic +25% and Gold mastery +5%',r.rent===r.expect,r);
  check('collected rent is recorded in the estate ledger with its bonus part',r.n===1&&r.bonus===r.rent-Math.round(r.rent/1.30),r);
  check('rent in the weekly district advances the weekly challenge',r.week===1,r);
  const m=await page.evaluate(()=>{const sq=PROP_IDX[0];G.over=true;G.round=5;const before=PREF.estateMastery?.skyline?.[sq]|0;grantTokenMastery(G,G.players[0]);const once=PREF.estateMastery?.skyline?.[sq]|0;grantTokenMastery(G,G.players[0]);return{before,once,twice:PREF.estateMastery?.skyline?.[sq]|0}});
  check('a finished match adds one mastery count per owned street, once per receipt',m.once===m.before+1&&m.twice===m.once,m);
  await ctx.close()}
 await browser.close();server.close();
 check('no page errors',errors.length===0,errors);
 console.log('ESTATE PORTFOLIO SUMMARY',checks);
})().catch(e=>{console.error(e);process.exit(1)});
