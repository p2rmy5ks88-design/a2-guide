'use strict';
// Season tab polish: big reward amounts, Claim / Claimed / Locked states, next-reward line, season-complete card.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Season QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineSeasonDesign&&!document.querySelector('#boot'),null,{timeout:60000});
 await p.evaluate(()=>{const S=season();S.sxp=3*TIER_XP+120;savePref();document.querySelectorAll('#modals .ov').forEach(o=>o.remove());setup.tab='season';showTitle()});await p.waitForTimeout(900);
 const mid=await p.evaluate(()=>{const c=[...document.querySelectorAll('#title #track .scell')];return{amt:c.filter(x=>x.querySelector('.sd-amt')).length,comma:c.some(x=>/^\d{1,3},\d{3}$/.test(x.querySelector('.sd-amt')?.textContent||'')),
  claim:c.filter(x=>x.dataset.sdState==='claimable').map(x=>x.querySelector('em').textContent),locked:c.filter(x=>x.dataset.sdState==='locked').length,line:document.querySelector('#title .web-season-total').textContent}});
 check('reward cells show the amount large with a thousands separator',mid.amt>20&&mid.comma);
 check('reached tiers say Claim, the rest stay locked',mid.claim.length>=3&&mid.claim.every(t=>t==='Claim')&&mid.locked>0);
 check('the banner says how many rewards are ready',/3 rewards ready to claim/.test(mid.line));
 check('no season-complete card mid-season',await p.evaluate(()=>!document.querySelector('#title .sd-complete')));
 const spill=()=>p.evaluate(()=>{const C=[...document.querySelectorAll('#title #track .scell')];return C.filter((c,i)=>{const r=c.getBoundingClientRect(),nx=C[i+2]&&C[i+2].getBoundingClientRect(),in1=[...c.querySelectorAll('small,small *,em')].every(x=>{const k=x.getBoundingClientRect();return !k.width||k.left>=r.left-1&&k.right<=r.right+1&&k.top>=r.top-1&&k.bottom<=r.bottom+1}),a=c.querySelector('small').getBoundingClientRect(),e=c.querySelector('em').getBoundingClientRect();return !in1||e.width&&a.right>e.left+1&&a.bottom>e.top+1||[...c.querySelectorAll('.iart,.iart *')].some(x=>{const k=x.getBoundingClientRect();return k.width&&k.right>a.left+1&&k.left<a.right-1&&k.bottom>a.top+3&&k.top<a.bottom-1})||nx&&r.right>nx.left+1}).map(c=>c.dataset.tier+c.innerText)});
 await p.evaluate(()=>{const S=season();S.sxp=3*TIER_XP+120;for(let t=1;t<=3;t++)S.cf[t]=1;savePref();showTitle()});await p.waitForTimeout(700);
 check('the banner counts the XP to the next tier correctly',/^130 XP to Tier 4/.test(await p.evaluate(()=>document.querySelector('#title .web-season-total').textContent)));
 for(const [w,h] of [[844,390],[667,375],[568,320],[1024,768],[390,844],[1280,589],[900,560]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(500);assert.deepEqual(await spill(),[],w+'x'+h)}
 await p.setViewportSize({width:844,height:390});check('no reward text leaves its card on any phone size',true);
 await p.evaluate(()=>{const S=season();S.sxp=41*TIER_XP;S.prem=true;savePref();showTitle()});await p.waitForTimeout(700);for(const [w,h] of [[1280,589],[1024,768],[844,390]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(500);if(w===1280&&process.env.SHOT)await p.screenshot({path:process.env.SHOT});assert.deepEqual(await spill(),[],'claim '+w)}check('nor when every tier can be claimed',true);
 await p.evaluate(()=>{const S=season();S.sxp=41*TIER_XP;S.prem=true;for(let t=1;t<=40;t++){S.cf[t]=1;S.cp[t]=1}savePref();showTitle()});await p.waitForTimeout(900);
 const done=await p.evaluate(()=>{const k=document.querySelector('#title .sd-complete');const c=[...document.querySelectorAll('#title #track .scell')];return{next:seasonDisplay(seasonNo())+1,card:k&&k.textContent,claimed:c.every(x=>x.dataset.sdState==='claimed'&&/Claimed/.test(x.querySelector('em').textContent))}});
 check('a finished season shows the complete card with the next season',!!done.card&&/SEASON COMPLETE/.test(done.card)&&/Starts/.test(done.card)&&done.card.includes('SEASON '+done.next));
 check('every cell reads ✓ Claimed',done.claimed);
 check('no page errors',errors.length===0);
 console.log(`season-design-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
