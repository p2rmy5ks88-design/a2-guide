// Sharing your profile is one account's own choice. Another account on the same device must never inherit it (found 29 Dec 2026).
'use strict';
const run=require('./online-feature-harness.cjs'),fs=require('node:fs');
run(async({app,db,clock,assert})=>{let n=0,t=Date.now();const ok=m=>{n++;console.log('PASS',m)},later=()=>clock(t+=2*36e5);clock(t);
 const legacy=process.env.LEGACY_RANKINGS; // optional: an older rankings.js, to prove the server protects installed apps
 const p=await app('alice',{nick:'Ada',xp:90000,stats:{games:60,wins:21}});
 if(legacy){const src=fs.readFileSync(legacy,'utf8');await p.route('**/lib/rankings.js*',r=>r.fulfill({status:200,contentType:'text/javascript',body:src}))}
 const card=u=>db.data.skylineCommunity?.c?.[u],mem=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('skylineRankings')||'{}'));
 // The stand-in for sign-in is there before any game code runs, and the real account module cannot replace it.
 await p.addInitScript(()=>{window.__who=sessionStorage.getItem('__who')||null;window.__subs=[];const A={enabled:()=>true,player:async()=>{if(window.__off)throw Error('offline');return window.__who?{token:window.__who,uid:window.__who}:null},subscribe:async f=>{window.__subs.push(f);return()=>{}}};Object.defineProperty(window,'SkylineAccounts',{get:()=>A,set(){}})});
 const as=async u=>{await p.evaluate(u=>sessionStorage.setItem('__who',u),u);await p.reload();await p.locator('#boot').waitFor({state:'detached',timeout:30000})};
 const stale=()=>p.evaluate(()=>{const v=JSON.parse(localStorage.getItem('skylineRankings')||'{}');localStorage.setItem('skylineRankings',JSON.stringify({...v,at:0,shared:0}))});
 const home=async()=>{await p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(x=>x.remove());homeTab('play')});await p.waitForTimeout(3600)};
 const settings=async()=>{await p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(x=>x.remove());setup.stCat='help';homeTab('settings')});await p.locator('#stShare').waitFor();await p.waitForTimeout(500)};
 const shows=()=>p.locator('#stShare').getAttribute('aria-checked'),tap=async want=>{await p.locator('#stShare').click();await p.waitForFunction(w=>document.querySelector('#stShare').getAttribute('aria-checked')===w&&!document.querySelector('#stShare').disabled,want)};

 // A says yes. In the older app this needs the old server, so it is written straight into the records there.
 const {createRankingsService}=require('../competition/rankings-service.cjs');assert.ok(createRankingsService);
 await as('alice');
 if(legacy){db.data.skylineCommunity={c:{alice:{name:'Ada',xp:90000,at:t}}};await p.evaluate(()=>localStorage.setItem('skylineRankings',JSON.stringify({joined:true,rank:1,total:1,sharing:true,shared:0,who:'alice',at:0})))}
 else{await settings();assert.equal(await shows(),'false');await tap('true');assert.equal(card('alice').name,'Ada');assert.equal(card('alice').opt,undefined);ok('A turns sharing on for A')}
 later();await stale();await as('bob');await home();await p.evaluate(()=>{SkylineRankings.open('friends')});await p.waitForTimeout(900);
 assert.equal(card('bob'),undefined);assert.ok(card('alice'));const m=await mem();assert.equal(!!m.sharing,false);ok('B signs in on the same device: B is not shared and A is untouched');
 if(legacy){console.log(`RANKINGS CONSENT (older app) ${n} checks`);return}
 assert.equal(m.who,'bob');assert.equal(m.rank,null);await settings();assert.equal(await shows(),'false');ok('B sees sharing off, and not A\'s place');

 await as('alice');await settings();assert.equal(await shows(),'true');await p.waitForFunction(()=>window.__subs.length===1);await p.evaluate(()=>{window.__who='bob';window.__subs.forEach(f=>f({user:{uid:'bob',anonymous:false},busy:false}))});assert.equal(!!(await mem()).sharing,false);later();await p.waitForTimeout(2200);assert.equal(card('bob'),undefined);ok('switching account without closing the game clears it at once');
 await p.evaluate(()=>{window.__who=null;window.__subs.forEach(f=>f({user:null,busy:false}))});assert.equal(!!(await mem()).sharing,false);ok('signing out clears it too');

 await as('bob');await settings();await tap('true');assert.equal(card('bob').wins,21);const first=card('bob').at;later();await p.waitForTimeout(3000);await p.evaluate(()=>{PREF.stats.wins=22});await stale();await home();assert.equal(card('bob').wins,22);assert.ok(card('bob').at>first);ok('B says yes, and later play keeps B\'s card up to date');

 delete db.data.skylineCommunity.c.bob;later();await stale();assert.equal((await mem()).sharing,true);await as('bob');await home();assert.equal(card('bob'),undefined);assert.equal((await mem()).sharing,false);ok('stopped on another device: this device does not turn it back on');

 await settings();await tap('true');await tap('false');assert.equal(card('bob'),undefined);later();await stale();await home();assert.equal(card('bob'),undefined);ok('stopping here stays stopped');

 await tap2();async function tap2(){await settings();await tap('true');await stale();await p.evaluate(()=>{window.__off=1});await home();assert.equal((await mem()).sharing,true);assert.ok(card('bob'))}ok('being offline is not a sign-out: nothing is forgotten');
 console.log(`RANKINGS CONSENT ${n} checks`);
}).catch(e=>{console.error(e);process.exit(1)});
