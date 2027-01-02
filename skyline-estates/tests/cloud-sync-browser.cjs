// Real game page + real player HTTP handler (in-memory Firestore, fixture ID tokens).
// Proves the glue: migration choice, sync of earning/spending, one balance on a
// second device, backups, and that the default build keeps cloud sync off.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {createPlayerHandler,createRateLimiter}=require('../security/service/player-http.cjs');
const {createFakeFirestore}=require('../security/service/firestore-fake.cjs');
const {createProfileService}=require('../security/service/profile-service.cjs');
const root=path.resolve(__dirname,'../..'),shots=process.env.SKYLINE_SHOTS||'';let browser,server,api;const errors=[];
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
(async()=>{
 server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(p,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'});res.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,url=origin+'/skyline-estates/index.html';
 const db=createFakeFirestore(),profile=createProfileService({db,environment:'sandbox',verifyIdToken:async t=>{if(!/^[a-z]+$/.test(t))throw Error('bad');return{uid:t,auth_time:0,firebase:{sign_in_provider:'apple.com'}}}});
 api=http.createServer(createPlayerHandler({profile,allowedOrigins:new Set([origin]),limiter:createRateLimiter({perMinute:10000})}));await new Promise(r=>api.listen(0,'127.0.0.1',r));const service='http://127.0.0.1:'+api.address().port;
 const useWebkit=process.env.SKYLINE_BROWSER==='webkit';
 browser=await(useWebkit?webkit:chromium).launch({headless:true,...(!useWebkit?{args:['--disable-webgl'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}:{})});
 const check=(name,ok)=>{assert.ok(ok,name);console.log('PASS',name)};
 async function device(prefs,{uid='alice',cloud=true,viewport={width:956,height:440}}={}){
  const ctx=await browser.newContext({serviceWorkers:'block',viewport,hasTouch:true}),page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(p=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify(p))},{nickSet:true,welcomed:1,tutDone:1,flat2d:true,rig:false,riders:false,...prefs});
  await page.route('https://**/*',r=>r.abort());
  if(cloud){await page.route('**/lib/cloud-config.js',r=>r.fulfill({contentType:'text/javascript',body:`window.SKYLINE_CLOUD=Object.freeze({enabled:true,purchases:false,service:${JSON.stringify(service)}});`}));
   await page.route('**/lib/accounts.js',r=>r.fulfill({contentType:'text/javascript',body:`window.SkylineAccounts={open(){},close(){},enabled:()=>true,player:async()=>window.__uid?{uid:window.__uid,token:window.__uid}:null,subscribe:async()=>()=>{}};window.__uid=${JSON.stringify(uid)};`}))}
  await page.goto(url);await page.waitForFunction(()=>typeof PREF==='object'&&typeof addCoins==='function');return{ctx,page};
 }
 // 1. Default build: cloud stays off, nothing contacts a service.
 {const {ctx,page}=await device({coins:321},{cloud:false});await page.waitForTimeout(2500);
  check('default build keeps cloud sync and purchases off',await page.evaluate(()=>window.SKYLINE_CLOUD.enabled===false&&window.SKYLINE_CLOUD.purchases===false&&!window.SkylineCloud&&PREF.coins===321&&!PREF.cloudOwner));await ctx.close()}
 // 2. First device: choice prompt, then progress moves once.
 const A=await device({coins:900,xp:400,inv:{tok:{bus:1}},tokLv:{bus:2}});
 await A.page.getByRole('button',{name:'Move my progress'}).waitFor({timeout:8000});
 if(shots)await A.page.screenshot({path:path.join(shots,'cloud-first-device.png')});
 await A.page.getByRole('button',{name:'Move my progress'}).click();
 await A.page.waitForFunction(()=>PREF.cloudOwner==='alice');
 let p=await profile.get('alice');check('first device moved coins, XP and collection to the account',p.coins===900&&p.xp===400&&p.inv.tok.bus===true&&p.max.tokLv.bus===2);
 check('a full device backup was kept',await A.page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('skylinePrefs.backup.'))));
 // 3. Earning and spending through the game's own functions reach the server.
 await A.page.evaluate(async()=>{addCoins(150,'Browser test');spendCoins(50);await new Promise(r=>setTimeout(r,50));await SkylineCloud.sync()});
 p=await profile.get('alice');if(p.coins!==1000)console.log('SYNC DIAGNOSTIC',JSON.stringify({serverCoins:p.coins,client:await A.page.evaluate(()=>({coins:PREF.coins,status:SkylineCloud.status()}))}));check('earning and spending synced to one balance',p.coins===1000);
 // 4. Second device: merge prompt, device coins stay in backup, ONE balance shown.
 const B=await device({coins:5000,xp:10,inv:{tok:{eagle:1}}},{viewport:{width:390,height:844}});
 await B.page.getByRole('button',{name:"Add this device's collection"}).waitFor({timeout:8000});
 if(shots)await B.page.screenshot({path:path.join(shots,'cloud-second-device-portrait.png')});
 await B.page.getByRole('button',{name:"Add this device's collection"}).click();
 await B.page.waitForFunction(()=>PREF.cloudOwner==='alice');
 const b=await B.page.evaluate(()=>({coins:PREF.coins,toks:Object.keys(PREF.inv.tok).sort(),xp:PREF.xp}));
 check('second device shows the account balance, not the sum',b.coins===1000);check('second device collection merged',JSON.stringify(b.toks)==='["bus","eagle"]'&&b.xp===400);
 await A.page.evaluate(()=>SkylineCloud.sync());check('first device receives the merged collection',await A.page.evaluate(()=>!!PREF.inv.tok.eagle));
 // 5. Spending on device B is visible on device A.
 await B.page.evaluate(async()=>{spendCoins(200);await new Promise(r=>setTimeout(r,50));await SkylineCloud.sync()});await A.page.evaluate(()=>SkylineCloud.sync());
 check('spend on one device appears on the other',await A.page.evaluate(()=>PREF.coins)===800&&(await profile.get('alice')).coins===800);
 // 6. Reload keeps owner and state; no double counting.
 await A.page.reload();await A.page.waitForFunction(()=>typeof SkylineCloud==='object');await A.page.evaluate(()=>SkylineCloud.sync());
 check('reload keeps the same balance',await A.page.evaluate(()=>PREF.coins)===800&&(await profile.get('alice')).coins===800);
 // 6b. Streets (collected, rarity, Building Mastery and claimed rewards) follow the account, highest value wins.
 {await A.page.evaluate(async()=>{PREF.estateOwned={skyline:[1,2,4]};PREF.estateRarity={skyline:{1:4,2:2}};PREF.estateMastery={skyline:{1:15,2:15,4:3}};PREF.estateDeeds={skyline:{1:{b:12,r:100},2:{b:5,r:41}}};PREF.estateMilestones={skyline:[5]};PREF.estateDistricts={skyline:['navy']};savePref();await new Promise(r=>setTimeout(r,50));await SkylineCloud.sync()});
  const srv=(await profile.get('alice')).max.contract;check('streets are saved to the account',srv['e.skyline.1.l']===4&&srv['e.skyline.4.l']===1&&srv['e.skyline.1.b']===12&&srv['e.skyline.2.r']===41&&srv['e.skyline.m5']===1&&srv['e.skyline.dnavy']===1);
  const seen=await B.page.evaluate(async()=>{PREF.estateMastery={skyline:{4:7}};savePref();await new Promise(r=>setTimeout(r,50));await SkylineCloud.sync();return{own:PREF.estateOwned.skyline.slice().sort(),lv:PREF.estateRarity.skyline,full:SkylineBuildingMastery.mastered('skyline',1),o:PREF.estateMastery.skyline,claimed:PREF.estateMilestones.skyline,d:PREF.estateDistricts.skyline,coins:PREF.coins}});
  check('a second phone shows the same streets and cannot claim their rewards again',JSON.stringify(seen)===JSON.stringify({own:[1,2,4],lv:{1:4,2:2},full:true,o:{1:15,2:15,4:7},claimed:[5],d:['navy'],coins:800}));
  await A.page.evaluate(()=>SkylineCloud.sync());check('the higher count comes back to the first phone',await A.page.evaluate(()=>PREF.estateMastery.skyline[4]===7&&PREF.estateDeeds.skyline[2].b===5));
  await A.page.evaluate(()=>SkylineBuildingMastery.unpack({'e.nowhere.1.o':5,'e.skyline.3.o':5,'e.skyline.1.x':5,'e.skyline.m6':1,'e.skyline.dfoo':1,'e.skyline.1.l':99,'x.skyline.1.o':5}));check('unknown street data is ignored',await A.page.evaluate(()=>!PREF.estateMastery.nowhere&&!PREF.estateMastery.skyline[3]&&PREF.estateMilestones.skyline.length===1&&PREF.estateDistricts.skyline.length===1&&PREF.estateRarity.skyline[1]===5));
  await A.page.evaluate(()=>{PREF.estateRarity.skyline[1]=4;savePref()});
  const C=await device({coins:7,cloudOwner:'someone',estateOwned:{skyline:[21,23]},estateMastery:{skyline:{21:15}}},{uid:'carol'});await C.page.getByRole('button',{name:'Use this account',exact:true}).click();await C.page.waitForFunction(()=>PREF.cloudOwner==='carol');await C.page.evaluate(()=>SkylineCloud.sync());
  check('another account on the same phone starts without the first one\'s streets',await C.page.evaluate(()=>!PREF.estateMastery&&!PREF.estateOwned)&&!(await profile.get('carol')).max.contract);await C.ctx.close()}
 // 6a. Tokens (stored under emoji) reach the account, survive every sync and follow the player.
 {const T=await device({coins:50,xp:0,tokTierV:1,inv:{tok:{'🚕':1}},tokBadge:{'🦅':11},tokLv:{'🦅':4},tokWins:{'🦅':9},tokenMastery:{version:1,tokens:{'🦅':{xp:900,games:12}},receipts:{}}},{uid:'tess'});await T.page.getByRole('button',{name:'Move my progress'}).click();await T.page.waitForFunction(()=>PREF.cloudOwner==='tess');
  await T.page.evaluate(async()=>{grantItem('tok','🚀');await new Promise(r=>setTimeout(r,60));await SkylineCloud.sync()});await T.page.reload();await T.page.waitForFunction(()=>typeof SkylineCloud==='object');await T.page.evaluate(()=>SkylineCloud.sync());
  check('owned tokens stay after moving to an account, buying, syncing and restarting',await T.page.evaluate(()=>!!PREF.inv.tok['🚕']&&!!PREF.inv.tok['🚀']&&PREF.tokLv['🦅']===4));
  const m=(await profile.get('tess')).max.contract;check('tokens, levels, wins and matches are on the account',m['t.taxi.u']===1&&m['t.rocket.u']===1&&m['t.eagle.l']===4&&m['t.eagle.w']===9&&m['t.eagle.g']===12&&m['t.eagle.x']===900);
  const U=await device({coins:0,tokTierV:1},{uid:'tess'});await U.page.getByRole('button',{name:'Use my account progress only'}).click();await U.page.waitForFunction(()=>PREF.cloudOwner==='tess');check('a new phone gets the tokens and their progress',await U.page.evaluate(()=>!!PREF.inv.tok['🚀']&&!!PREF.inv.tok['🚕']&&PREF.tokLv['🦅']===4&&PREF.tokWins['🦅']===9&&PREF.tokenMastery.tokens['🦅'].games===12&&PREF.tokBadge['🦅']===11));
  // A device whose tokens an older version removed gets them back once.
  await U.page.evaluate(()=>{const P=JSON.parse(localStorage.getItem('skylinePrefs'));P.inv.tok={};delete P.tokBack;P.tokWins['🐎']=2;P.tokWins['🎆']=0;P.hol={...(P.hol||{id:'winter',gifts:0,last:'',snow:0}),claimed:[9]};Object.keys(localStorage).filter(k=>k.startsWith('skylinePrefs.backup.')).forEach(k=>localStorage.removeItem(k));localStorage.setItem('skylinePrefs.backup.5',JSON.stringify({at:5,reason:'moved-to-account',prefs:{inv:{tok:{'👑':1,'junk':1}}}}));window.__skip=1;localStorage.setItem('__P',JSON.stringify(P))});
  await U.page.addInitScript(()=>{const v=localStorage.getItem('__P');if(v){localStorage.setItem('skylinePrefs',v);localStorage.removeItem('__P')}});await U.page.reload();await U.page.waitForFunction(()=>typeof SkylineCloud==='object');
  check('removed tokens come back from the backup, the holiday reward and their own progress',await U.page.evaluate(()=>JSON.stringify(['👑','🐎','🎆','⛵','junk'].map(t=>!!PREF.inv.tok[t]))==='[true,true,true,false,false]'&&PREF.tokBack===1));
  await T.ctx.close();await U.ctx.close();
  const V=await device({coins:1,tokTierV:1,cloudOwner:'someone',inv:{tok:{'👑':1}},tokLv:{'🥁':5}},{uid:'vera'});await V.page.getByRole('button',{name:'Use this account',exact:true}).click();await V.page.waitForFunction(()=>PREF.cloudOwner==='vera');await V.page.evaluate(()=>SkylineCloud.sync());check('another account does not inherit tokens',await V.page.evaluate(()=>!PREF.inv.tok['👑']&&!PREF.tokLv['🥁']));await V.ctx.close()}
 // 7. Real account-section Restore handler, with the old page saving as Safari
 // backgrounds it. The restored local test resources must never become cloud deltas.
 async function recoveryPanel(page){await page.evaluate(()=>{
  document.querySelector('#restore-test-panel')?.remove();
  const box=document.createElement('div');box.id='restore-test-panel';box.style='position:fixed;inset:8px;overflow:auto;z-index:30;background:#102b37;color:white;padding:16px';document.body.append(box);
  const el=(tag,text,attrs={})=>{const e=document.createElement(tag);if(text)e.textContent=text;Object.assign(e,attrs);return e};
  const button=(parent,text,fn,disabled=false)=>{const b=el('button',text,{disabled});b.onclick=fn;parent.append(b);return b};
  SkylineCloud.accountSection(box,{uid:'alice'},{el,button,act:async fn=>fn()});
 })}
 await A.page.evaluate(()=>{
  localStorage.setItem('skylinePrefs.backup.123',JSON.stringify({at:Date.now(),reason:'before-account',prefs:{...PREF,coins:1001245,xp:500400,localTestReward:'test-receipt',promos:{'test-receipt':1}}}));
  addEventListener('beforeunload',()=>savePref());
 });
 await recoveryPanel(A.page);
 await A.page.locator('.sky-account-actions').filter({hasText:'1,001,245'}).getByRole('button',{name:'Restore',exact:true}).click();
 await Promise.all([A.page.waitForEvent('domcontentloaded'),A.page.getByRole('button',{name:'Restore backup',exact:true}).click()]);
 await A.page.waitForFunction(()=>typeof PREF!=='undefined'&&PREF.cloudLocalOnly===true&&PREF.coins===1001245);
 await A.page.evaluate(async()=>{dispatchEvent(new Event('online'));document.dispatchEvent(new Event('visibilitychange'));await SkylineCloud.sync({refresh:true})});
 check('manual restore survives reload and automatic sync with exact local coins/XP',await A.page.evaluate(()=>PREF.coins===1001245&&PREF.xp===500400&&SkylineCloud.status().localOnly&&PREF.promos['test-receipt']===1));
 check('restoring does not change the cloud account', (await profile.get('alice')).coins===800&&(await profile.get('alice')).xp===400);
 check('selected backup is retained',await A.page.evaluate(()=>JSON.parse(localStorage.getItem('skylinePrefs.backup.123')).prefs.coins===1001245));
 await recoveryPanel(A.page);
 check('recovery UI clearly shows local mode and selected backup as restored',await A.page.getByText(/Local backup active/).isVisible()&&await A.page.getByRole('button',{name:'Restored',exact:true}).isDisabled());
 if(shots){await A.page.locator('#boot').waitFor({state:'hidden',timeout:15000});await A.page.screenshot({path:path.join(shots,'cloud-restored-local-landscape.png')});}
 await A.page.evaluate(async()=>{addCoins(50,'Local restored game');await SkylineCloud.sync()});await A.page.reload();
 await A.page.waitForFunction(()=>typeof SkylineCloud==='object');await A.page.evaluate(()=>SkylineCloud.sync());
 check('playing and another restart preserve local-only rewards without uploading',await A.page.evaluate(()=>PREF.coins===1001295&&PREF.xp===500400&&PREF.cloudLocalOnly)&&(await profile.get('alice')).coins===800);
 await recoveryPanel(A.page);await A.page.getByRole('button',{name:'Use account progress',exact:true}).click();
 await A.page.getByRole('button',{name:'Use this account',exact:true}).click();await A.page.waitForFunction(()=>PREF.cloudOwner==='alice'&&!PREF.cloudLocalOnly);
 check('only an explicit choice restores the separate cloud balance',await A.page.evaluate(()=>PREF.coins===800&&PREF.xp===400)&&(await profile.get('alice')).coins===800);
 check('switching back to cloud kept the local reward save as a backup',await A.page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('skylinePrefs.backup.')).some(k=>JSON.parse(localStorage.getItem(k)).prefs.coins===1001295)));
 check('no page errors',errors.length===0);
 console.log('CLOUD SYNC BROWSER PASS');
})().catch(e=>{console.error(e,errors);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();for(const s of [server,api])if(s)await new Promise(r=>s.close(r))});
