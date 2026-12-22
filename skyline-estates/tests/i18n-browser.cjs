'use strict';
// Languages: every shipped dictionary is complete and placeholder-safe, the Settings picker works,
// a chosen language translates menus and in-game text, names stay in English, and English is untouched.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..'),est=path.join(root,'skyline-estates');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const CODES=['es','pt-BR','fr','de','it','tr','id','ja','ko','zh-Hans','sv'];
(async()=>{
 // 1. Source lists and generated dictionaries agree, with no missing phrases or broken placeholders.
 const keys=JSON.parse(fs.readFileSync(path.join(est,'i18n-src/keys.json'),'utf8')),ph=s=>(s.match(/\{[#@]\d+\}/g)||[]).sort().join();
 for(const c of CODES){
  const box={window:{}};vm.runInNewContext(fs.readFileSync(path.join(est,'lib/i18n',c+'.js'),'utf8'),box);const d=box.window.SKYLINE_I18N[c];
  const missing=keys.filter(k=>!(k in d)),bad=keys.filter(k=>k in d&&ph(d[k])!==ph(k)),empty=keys.filter(k=>d[k]==='');
  check(`${c}: all ${keys.length} phrases translated with matching placeholders`,!missing.length&&!bad.length&&!empty.length);
 }
 const sw=fs.readFileSync(path.join(est,'offline-assets.js'),'utf8');
 check('every dictionary ships in the offline bundle',CODES.every(c=>sw.includes(`lib/i18n/${c}.js`)));

 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const open=async(lang,locale)=>{const ctx=await browser.newContext({viewport:{width:1180,height:640},serviceWorkers:'block',locale:locale||'en-US'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
  await p.addInitScript(l=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify(Object.assign({nick:'Lang QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false},l?{lang:l}:{})))},lang);
  await p.goto(url);await p.waitForFunction(()=>!!window.SkylineI18n&&!document.querySelector('#boot'),null,{timeout:60000});
  await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));await p.waitForTimeout(600);return{ctx,p,errors}};
 const bodyText=p=>p.evaluate(()=>document.body.innerText);

 // 2. English stays exactly as written and loads no dictionary.
 {const {ctx,p,errors}=await open('en');const t=await bodyText(p);
  check('English shows the original text',/Play solo/i.test(t)&&await p.evaluate(()=>!window.SKYLINE_I18N||!Object.keys(window.SKYLINE_I18N).length));
  check('English loads no dictionary',await p.evaluate(()=>!document.querySelector('script[src*="lib/i18n/"]')&&SkylineI18n.active()==='en'));
  check('no page errors in English',!errors.length);await ctx.close()}

 // 3. A chosen language translates menus, settings and in-game text; names stay English.
 {const {ctx,p,errors}=await open('de');
  check('German menu text is translated',/Solo spielen/.test(await bodyText(p))&&await p.evaluate(()=>document.documentElement.lang==='de'));
  await p.evaluate(()=>{setup.tab='settings';showTitle()});await p.waitForTimeout(900);
  const row=await p.evaluate(()=>{const r=[...document.querySelectorAll('.strow,.sRow,.row')].find(x=>/Sprache/.test(x.textContent));return r?r.textContent:''});
  check('Settings has a translated Language row showing Deutsch',/Sprache/.test(row)&&/Deutsch/.test(row));
  await p.evaluate(()=>{setup.tab=null;showTitle();startFromSetup(null)});await p.waitForTimeout(2500);
  const g=await bodyText(p);
  check('in-game text is translated with numbers kept',/Runde \d+/.test(g));
  check('street names stay in English',/Kenyatta Avenue|Fifth Avenue|Park Avenue/.test(await p.evaluate(()=>document.body.textContent)));
  const w=await p.evaluate(()=>({fest:SkylineI18n.tr('Sponsor Eko Lights'),dir:SkylineI18n.tr('🪐 Moon gravity: back one space'),
   core:SkylineI18n.tr('Lunar Fox needs to reach Chaotic first.'),pulse:SkylineI18n.tr('street rent in Lagos Island'),review:SkylineI18n.tr('Ava, your file is under review since round 4. While it is open you collect'),lock:SkylineI18n.tr('Net worth SC 1.2M'),num:SkylineI18n.tr('Your next build costs 50% less. Expires after next round. Building rules unchanged.'),
   free:SkylineI18n.tr('Hello there, a chat line nobody translated')
   ,ms:(()=>{const t=performance.now();for(let i=0;i<400;i++)SkylineI18n.tr('An unknown line '+String.fromCharCode(97+i%26,97+(i/26|0))+' for timing');return(performance.now()-t)/400})()}));
  console.log(JSON.stringify(w));
  check('looking up an unknown line stays fast',w.ms<3);
  check('words inside a sentence do not stop its translation',/Eko Lights sponsern/.test(w.fest)&&/ein Feld zurück/.test(w.dir)&&/^Lunar Fox muss zuerst Chaotisch/.test(w.core)&&/Lagos Island/.test(w.pulse)&&!/street rent/.test(w.pulse)&&/50%/.test(w.num)&&/weniger/.test(w.num));
  check('an English full stop is not left in the middle of a sentence',/seit Runde 4 in Prüfung/.test(w.review));
  check('unknown text is left as written',w.free==='Hello there, a chat line nobody translated');
  check('no page errors in German',!errors.length);await ctx.close()}

 // 4. "System" follows the device language, and falls back to English for languages we do not ship.
 {const {ctx,p}=await open(null,'ja-JP');check('System picks Japanese on a Japanese device',await p.evaluate(()=>SkylineI18n.active()==='ja')&&/ソロでプレイ/.test(await bodyText(p)));await ctx.close()}
 {const {ctx,p}=await open('en','ja-JP');check('an old automatic English setting from before 1.0.3 still follows the device',await p.evaluate(()=>SkylineI18n.active()==='ja'));await ctx.close()}
 {const ctx=await browser.newContext({locale:'ja-JP',serviceWorkers:'block'}),p=await ctx.newPage();await ctx.route('https://**/*',r=>r.abort());
  await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Lang QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,lang:'en',langSet:1}))});
  await p.goto(url);await p.waitForFunction(()=>!!window.SkylineI18n&&!document.querySelector('#boot'),null,{timeout:60000});
  check('English chosen in the picker stays English on a Japanese device',await p.evaluate(()=>SkylineI18n.active()==='en'));await ctx.close()}
 {const {ctx,p}=await open(null,'pt-PT');check('Portuguese (Portugal) uses Portuguese (Brazil)',await p.evaluate(()=>SkylineI18n.active()==='pt-BR'));await ctx.close()}
 {const {ctx,p}=await open(null,'ar-EG');check('an unsupported device language falls back to English',await p.evaluate(()=>SkylineI18n.active()==='en'));await ctx.close()}

 // 5. The picker saves the choice.
 {const {ctx,p}=await open('en');await p.evaluate(()=>{setup.tab='settings';showTitle()});await p.waitForTimeout(700);
  await p.evaluate(()=>SkylineI18n.picker());await p.waitForTimeout(400);
  const nav=p.waitForNavigation({timeout:20000});await p.locator('#modals button',{hasText:'Svenska'}).first().click();await nav;
  await p.waitForFunction(()=>!!window.SkylineI18n&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(800);
  check('choosing Svenska saves it and reloads in Swedish',await p.evaluate(()=>PREF.lang==='sv'&&PREF.langSet===1&&SkylineI18n.active()==='sv'));await ctx.close()}

 console.log(`\n${passed} language checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server)server.close()});
