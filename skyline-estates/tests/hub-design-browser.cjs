'use strict';
// Collection & Progress hubs: one tidy shell (tab row in flow, scrollable content above the dock), progress summaries,
// pill filters, readable in Dark and Daylight, no page errors. Pure presentation: no game state is touched.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Hub QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineHubDesign&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));
 const open=async k=>{await p.evaluate(k=>{setup.tab=k;showTitle()},k);await p.waitForTimeout(500);await p.evaluate(()=>SkylineHubDesign.mark())};
 const geo=()=>p.evaluate(()=>{const t=document.querySelector('#title'),st=t.querySelector('#pane .subtabs'),dock=t.querySelector('.hd-dock nav,.hd-dockbar,nav.dock,.dock')||null,
  pane=t.querySelector('#pane'),r=st&&st.getBoundingClientRect(),pr=pane&&pane.getBoundingClientRect();
  return{hub:t.dataset.hub||'',stPos:st?getComputedStyle(st).position:'',stTop:r?r.top:-1,paneTop:pr?pr.top:-1,paneBottom:pr?pr.bottom:-1,
   sum:(t.querySelector('.hub-sum')||{}).textContent||''}});

 await open('tokens');let g=await geo();
 check('Collection is marked as a hub',g.hub==='collection');
 check('its tab row sits in the page flow, not floating',g.stPos==='static'&&g.stTop>=g.paneTop-1);
 check('it shows a collection summary (n / total)',/\d+\s*\/\s*\d+/.test(g.sum));
 check('the pane ends above the bottom of the screen',g.paneBottom<=390);
 await open('frames');g=await geo();
 check('Landmarks uses the same hub shell and summary',g.hub==='collection'&&/landmarks/.test(g.sum));
 check('Landmarks filters are compact pills like Tokens',await p.evaluate(()=>{const b=[...document.querySelectorAll('#title .lmk-filters>button')];return b.length>0&&b.every(x=>x.getBoundingClientRect().height<=34&&x.getBoundingClientRect().width<200)}));

 await open('season');g=await geo();
 check('Progress is marked as a hub',g.hub==='progress');
 check('its tab row sits in the page flow',g.stPos==='static');

 await p.evaluate(()=>{setup.tab='play';showTitle()});await p.waitForTimeout(400);
 await p.evaluate(()=>SkylineHubDesign.mark());
 check('leaving the hubs clears the marker',await p.evaluate(()=>!document.querySelector('#title').dataset.hub));

 await p.evaluate(()=>document.documentElement.classList.add('light'));await open('tokens');
 check('Daylight still marks the hub',(await geo()).hub==='collection');
 await p.waitForTimeout(900);
 const fills=await p.evaluate(()=>[...document.querySelectorAll('#title .xpbar i,#title .hub-xpbar i')].filter(i=>i.offsetParent).map(i=>Math.abs(i.getBoundingClientRect().left-i.parentElement.getBoundingClientRect().left)));
 check('the level bar shows on Collection and its fill starts at the left edge',fills.length>0&&fills.every(d=>d<1.5));
 await open('season');await p.waitForTimeout(300);
 const f2=await p.evaluate(()=>[...document.querySelectorAll('#title .xpbar i,#title .hub-xpbar i')].filter(i=>i.offsetParent).map(i=>Math.abs(i.getBoundingClientRect().left-i.parentElement.getBoundingClientRect().left)));
 check('on Progress the level bar fill starts at the left edge',f2.length>0&&f2.every(d=>d<1.5));
 await p.evaluate(()=>{PREF.trophies=1037;document.documentElement.classList.remove('light');setup.tab='play';showTitle()});await p.waitForTimeout(1000);
 const tp=await p.evaluate(()=>{const e=document.querySelector('#tbLeague'),c=document.querySelector('#tbCoins'),g=document.querySelector('#hdGear');if(!e)return null;const r=e.getBoundingClientRect(),rc=c.getBoundingClientRect(),rg=g?g.getBoundingClientRect():{left:9999};return{t:e.textContent.trim(),w:r.width,clear:r.left>=rc.right-1&&r.right<=rg.left+1}});
 check('Home shows the trophy count beside the coins',!!tp&&tp.w>40&&/1,037/.test(tp.t)&&tp.clear);
 check('no page errors',errors.length===0);
 console.log(`hub-design-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
