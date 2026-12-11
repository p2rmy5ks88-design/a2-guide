'use strict';
// Growth features: iOS rating prompt after wins (throttled), "Share my win" button and share text with the
// App Store link, Rate button in Settings, and online invite text with the App Store link.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const errors=[];
 async function open(nativeIOS){
  const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'}),p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
  await p.addInitScript(native=>{
   if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Growth QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}));
   window.__reviews=0;window.__shared=[];
   if(native)window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'ios',isPluginAvailable:n=>n==='SkylineReview'||n==='SkylineShare',
    Plugins:{SkylineReview:{request:async()=>{window.__reviews++;return{requested:true}}},SkylineShare:{shareImage:async o=>{window.__shared.push(o.text);return{completed:true}}}}};
  },nativeIOS);
  await p.goto(url);await p.waitForFunction(()=>!!window.SkylineGrowth&&!!window.SkylineShowcase&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(400);
  await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));
  return p;
 }
 // Finish a 2-player classic match; humanWins decides who ends first.
 const play=(p,humanWins)=>p.evaluate(win=>{GEN++;FAST=true;applyCity('skyline');
  newGame({cash:1600,set:{city:'skyline',mode:'classic',ai:'normal',speed:'fast',perks:false,minigames:false},players:[{name:'Growth QA',tok:TOKENS[0],col:PCOL[0],ai:false,owner:true},{name:'AI rival',tok:TOKENS[1],col:PCOL[1],ai:true}]});
  G.first=G.turn=0;G.round=25;G.phase='post';const [me,ai]=G.players;if(win){me.cash=2450;ai.cash=0;ai.bankrupt=true}else{me.cash=0;me.bankrupt=true;ai.cash=2450}
  G.keysShown=true;FAST=false;document.querySelector('#title').hidden=true;document.querySelector('#ui').hidden=false;window.__fin=finish();},humanWins);
 const closeResults=p=>p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove())});

 // ---------- pure throttle rules
 let p=await open(true);
 const rules=await p.evaluate(()=>{const s=SkylineGrowth.shouldAsk,D=864e5,n=Date.now();return[s({wins:1,last:0},n),s({wins:2,last:0},n),s({wins:5,last:n-10*D},n),s({wins:5,last:n-61*D},n)]});
 check('rating rules: not on 1st win, yes on 2nd, not within 60 days, yes after 60 days',JSON.stringify(rules)==='[false,true,false,true]');

 // ---------- native iOS: 1st win no prompt, 2nd win prompts, 3rd win within 60 days no prompt, loss never
 await play(p,true);await p.locator('.endgrid').waitFor();
 check('win shows gold "🏆 Share my win" button',await p.locator('.sh-results-button.sh-win').innerText()==='🏆 Share my win');
 await p.waitForTimeout(4200);check('1st win: no rating prompt',await p.evaluate(()=>__reviews)===0);
 // Share my win → Share → native sheet text carries the App Store link
 await p.locator('.sh-results-button').click();await p.locator('#skyline-showcase [data-share]:not(:disabled)').waitFor({timeout:30000});
 await p.locator('#skyline-showcase [data-share]').click();await p.waitForFunction(()=>__shared.length>0);
 const text=await p.evaluate(()=>__shared[0]);
 check('share text says I won and includes the App Store link',text.startsWith('I just won a match in Skyline Estates')&&text.includes('https://apps.apple.com/app/id6828220714'));
 await p.evaluate(()=>document.querySelector('#skyline-showcase [data-close]')?.click());await closeResults(p);
 await play(p,true);await p.locator('.endgrid').waitFor();await p.waitForTimeout(4200);
 check('2nd win: rating prompt requested once',await p.evaluate(()=>__reviews)===1);
 check('ask is remembered in prefs',await p.evaluate(()=>PREF.reviewAsk.wins===2&&PREF.reviewAsk.asks===1&&PREF.reviewAsk.last>0));
 await closeResults(p);await play(p,true);await p.locator('.endgrid').waitFor();await p.waitForTimeout(4200);
 check('3rd win within 60 days: no second prompt',await p.evaluate(()=>__reviews)===1);
 await closeResults(p);await play(p,false);await p.locator('.endgrid').waitFor();await p.waitForTimeout(4200);
 check('loss: no prompt, wins not counted, "Share my skyline" label',await p.evaluate(()=>__reviews===1&&PREF.reviewAsk.wins===3&&document.querySelector('.sh-results-button').textContent==='Share my skyline'));
 await p.close();

 // ---------- web (no native plugin): wins counted, never prompts, no crash
 p=await open(false);await play(p,true);await p.locator('.endgrid').waitFor();await closeResults(p);await play(p,true);await p.locator('.endgrid').waitFor();await p.waitForTimeout(4200);
 check('web build never requests a rating',await p.evaluate(()=>__reviews===0&&PREF.reviewAsk.wins===2));

 // ---------- settings Rate button + invite text
 const html=fs.readFileSync(path.join(root,'skyline-estates/game.html'),'utf8');
 check('Settings has a Rate on the App Store button',html.includes('⭐ Rate on the App Store')&&html.includes("RATE_URL=APPSTORE_URL+'?action=write-review'"));
 check('online invite text includes the App Store link',html.slice(html.indexOf('async function inviteFriends'),html.indexOf('async function inviteFriends')+400).includes('${APPSTORE_URL}'));
 check('no page errors',errors.length===0||(console.log(errors),false));
 console.log(`growth-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
