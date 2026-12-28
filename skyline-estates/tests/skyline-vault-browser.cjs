'use strict';
// Collection > Vault: shows existing holdings only (Forge Cores, owned dice, Double XP), never a second balance.
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 const engine=process.env.VISUAL_ENGINE==='webkit'?webkit:chromium;
 browser=await engine.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:engine===chromium?['--disable-webgl']:[]});const errors=[];
 const open=async(prefs,vp={width:844,height:390})=>{const ctx=await browser.newContext({viewport:vp,serviceWorkers:'block',hasTouch:true,reducedMotion:'reduce'}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
  await p.addInitScript(x=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify(x))},{nick:'Vault QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false,...prefs});
  await p.goto(url);await p.waitForFunction(()=>!!window.SkylineVault&&!document.querySelector('#boot'),null,{timeout:60000});await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));return{ctx,p}};
 const held={coins:84125,boostGames:4,inv:{dice:{midnight:1,mint:1}},forge:{v:1,fused:{},seen:{},cores:7,day:null}};
 {const {ctx,p}=await open(held);
  const snap=()=>p.evaluate(()=>JSON.stringify({c:PREF.coins,f:PREF.forge,b:PREF.boostGames,i:PREF.inv,e:PREF.eq,t:PREF.tokLv}));const before=await snap();
  await p.evaluate(()=>homeTab('collection'));await p.locator('.subtabs [data-s=vault]').click();
  check('Vault opens from Collection and the bottom menu stays',await p.locator('.vt').isVisible()&&await p.locator('#title .rail').isVisible());
  check('every Collection tab keeps its icon',await p.evaluate(()=>[...document.querySelectorAll('#pane>.subtabs .stab')].every(b=>/^M/.test(b.querySelector('svg path')?.getAttribute('d')||''))));
  check('Forge Cores match the saved balance exactly',/^7$/.test((await p.locator('.vt-card.on strong').innerText()).trim())&&/Owned: 7/.test(await p.locator('.vt-detail').innerText()));
  await p.locator('[data-vt=boost]').click();check('Double XP shows the saved games',/Owned: 4/.test(await p.locator('.vt-detail').innerText()));
  await p.locator('[data-vt=dice]').click();
  const d=await p.evaluate(()=>({shown:SkylineVault.items('dice').map(x=>x.id),own:DICE_SKINS.filter(x=>itemOwned('dice',x.id)).map(x=>x.id)}));
  check('dice list is exactly what the player owns, with no quantities',JSON.stringify(d.shown)===JSON.stringify(d.own)&&d.own.includes('mint')&&!/Owned:/.test(await p.locator('.vt-detail').innerText()));
  check('dice that are not owned cannot be equipped from here',await p.locator('.vt-card.lock').count()>0&&await p.locator('button.vt-card.lock').count()===0);
  const all=await p.evaluate(()=>['res','dice','boost'].flatMap(t=>SkylineVault.items(t).map(x=>x.name)).join('|'));
  check('powers that reset each match are never listed',!/re-?roll|lucky pass|rent shield/i.test(all));
  check('no Blueprint items before that feature exists',!/blueprint/i.test(all+await p.locator('.vt').innerText()));
  check('looking around changes nothing that is saved',await snap()===before);
  await p.locator('[data-it=mint]').click();await p.locator('[data-go=equip]').click();check('Equip uses the normal equipment slot',await p.evaluate(()=>PREF.eq.dice==='mint'&&diceSkin().id==='mint')&&/Equipped/.test(await p.locator('.vt-detail').innerText()));
  await p.reload();await p.waitForFunction(()=>!!window.SkylineVault&&!document.querySelector('#boot'));check('balances and dice are the same after a reload',await p.evaluate(()=>SkylineVault.cores()===7&&SkylineVault.boosts()===4&&PREF.eq.dice==='mint'));
  // earn, spend and refund move the one real balance
  await p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());homeTab('vault')});await p.locator('[data-vt=res]').click();
  await p.evaluate(()=>SkylineTokenForge.earnCore('duel'));await p.waitForFunction(()=>/Owned: 8/.test(document.querySelector('.vt-detail').innerText));check('an earned Core appears while the Vault is open, and today’s Duel count moves',/1\/3 today/.test(await p.locator('.vt-detail').innerText()));
  await p.evaluate(()=>{PREF.tokLv['🚌']=6;PREF.tokLv['🛺']=6;savePref();homeTab('vault')});await p.locator('[data-go=forge]').click();await p.waitForSelector('.tf-modal');check('Token Forge opens over the Vault with token pictures',await p.locator('.tf-modal .tf-ic img').count()>0);
  await p.evaluate(()=>SkylineTokenForge.fuse('🚌','🛺'));check('a fusion takes 3 Cores from the same balance',await p.evaluate(()=>SkylineVault.cores()===5));
  await p.evaluate(()=>SkylineTokenForge.unfuse('🚌'));check('undoing it returns them',await p.evaluate(()=>SkylineVault.cores()===8));
  await p.locator('.tf-modal button').last().click();check('closing the Forge returns to the Vault',await p.locator('.vt').isVisible()&&await p.evaluate(()=>setup.tab==='vault'));
  await p.locator('[data-vt=res]').focus();await p.keyboard.press('ArrowRight');check('tabs work with the arrow keys',await p.evaluate(()=>document.activeElement.dataset.vt==='dice'));
  await ctx.close()}
 {const {ctx,p}=await open({});await p.evaluate(()=>homeTab('vault'));check('a new player sees a real zero, not a sample number',/Owned: 0/.test(await p.locator('.vt-detail').innerText()));
  await p.locator('[data-vt=boost]').click();check('no saved boosts gives an honest empty state',/No boosts saved/.test(await p.locator('.vt-detail').innerText()));
  await p.evaluate(()=>{PREF.boostGames=-3});check('an unreadable value is never shown as zero',await p.evaluate(()=>SkylineVault.boosts()===null));await ctx.close()}
 for(const lang of ['en','de','ja'])for(const [w,h] of [[844,390],[932,430],[667,375],[1194,834],[390,844]]){const {ctx,p}=await open({...held,lang,langSet:1,forge:{...held.forge,cores:12345}},{width:w,height:h});await p.evaluate(()=>homeTab('vault'));
  for(const t of ['res','dice','boost']){await p.locator(`[data-vt=${t}]`).click();await p.waitForTimeout(60);
   const r=await p.evaluate(()=>{const R=e=>e.getBoundingClientRect(),dock=R(document.querySelector('#title .rail')),q=s=>[...document.querySelectorAll(s)],go=document.querySelector('.vt-go');
    return{wide:document.documentElement.scrollWidth>innerWidth+1,small:q('.vt button').filter(b=>R(b).height<43.5).map(b=>b.className+b.textContent),cut:q('.vt-tabs button,.vt-title h2,.vt-title p,.vt-go,.vt-card b,.vt-detail h3').filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.textContent),
     act:innerWidth<=600||(go&&R(go).bottom<=dock.top+1&&R(go).bottom<=R(document.querySelector('.vt-detail')).bottom+1),over:R(document.querySelector('.vt-title')).right>R(document.querySelector('.vt-tabs')).left+1&&R(document.querySelector('.vt-title')).bottom>R(document.querySelector('.vt-tabs')).top+1}});
   if(r.wide||r.small.length||r.cut.length||!r.act||r.over)console.log(lang,w,t,JSON.stringify(r));
   check(`${lang} ${w}×${h} ${t}: fits, 44px targets, action visible above the menu`,!r.wide&&!r.small.length&&!r.cut.length&&r.act&&!r.over)}
  if(process.env.RUNNER_TEMP)await p.screenshot({path:path.join(process.env.RUNNER_TEMP,`vault-${lang}-${w}.png`)});await ctx.close()}
 check('no page errors',errors.length===0||(console.log(errors),false));console.log('SKYLINE VAULT',passed,'checks');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
