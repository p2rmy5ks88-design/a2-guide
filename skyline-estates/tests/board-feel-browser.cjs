// Classic board feel (Dec 2026): AI personalities, dice shake / hot dice / Speeding, gestures on-off,
// haptic patterns and the match-highlights replay before results.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),types={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'content-type':types[path.extname(p)]||'application/octet-stream'});res.end(e?'missing':d)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 let checks=0;const errors=[];const check=(label,ok,info)=>{assert.ok(ok,label+' '+JSON.stringify(info??''));checks++;console.log('PASS',label)};
 const ctx=await browser.newContext({viewport:{width:932,height:430},serviceWorkers:'block'}),page=await ctx.newPage();
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{if(!sessionStorage.s){sessionStorage.s=1;localStorage.clear();localStorage.setItem('skylinePrefs',JSON.stringify({nick:'FeelTester',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1}}))}});
 await page.route('https://**/*',route=>route.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/skyline-estates/index.html');
 await page.locator('#boot').waitFor({state:'detached',timeout:30000});
 await page.evaluate(()=>{GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:30,ai:'normal',perks:true,minigames:false},players:[0,1,2].map(i=>({name:['FeelTester','Kofi','Mei'][i],tok:TOKENS[i],col:PCOL[i],ai:i>0}))});G.keysShown=true;G.first=G.turn=0;startWith(G)});
 await page.waitForSelector('#acts .bigb[aria-label="Roll dice"]',{timeout:30000});
 const tags=await page.evaluate(()=>[1,2].map(i=>({tag:document.querySelector('#pc'+i+' .tag.persona')?.textContent||'',em:document.querySelector('#pc'+i+' .persona-em')?.textContent||'',style:SkylineAIStyles.styleOf(G.players[i]),persona:SkylinePersona.of(G.players[i])?.name})));
 check('each AI card shows its personality with its playing style',tags.every(t=>/^AI · /.test(t.tag)&&t.em&&t.persona),tags);
 check('personality voices match the AI playing style',await page.evaluate(()=>{const p=G.players[1],s=SkylineAIStyles.styleOf(p),l=SkylinePersona.line(p,'cheer');return SkylinePersona.list.includes(s)&&typeof l==='string'&&l.length>2}));
 check('people have no personality voice',await page.evaluate(()=>SkylinePersona.line(G.players[0],'cheer')===null));
 check('haptic patterns are available',await page.evaluate(()=>['rentPaid','rentGot','passGo','bankrupt','hot','hotel','jail'].every(k=>SkylineFeel.patterns.includes(k))));
 // Hold to shake, then hot dice on doubles.
 await page.evaluate(()=>{window.__rnd=Math.random;Math.random=()=>0.01});
 const r=await page.locator('#acts .bigb[aria-label="Roll dice"]').boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.waitForTimeout(600);
 check('holding ROLL shakes the dice button',await page.evaluate(()=>{const b=document.querySelector('#acts .bigb');return b.classList.contains('bf-shaking')&&+b.style.getPropertyValue('--shake')>0}));
 await page.mouse.up();
 await page.waitForFunction(()=>document.querySelector('#ui').classList.contains('bf-hot'),null,{timeout:15000});
 check('doubles light up hot dice',true);
 await page.evaluate(()=>{Math.random=window.__rnd;document.querySelectorAll('#modals .ov').forEach(o=>o.remove())});
 // Speeding moment on a real third double.
 const speed=await page.evaluate(async()=>{const p=P(G.turn);G.doubles=3;const pr=sendToJail(p);await new Promise(r=>setTimeout(r,400));const t=document.querySelector('.bf-flash.bf-speed')?.innerText||'';await pr;return{t,jail:p.inJail}});
 check('third double plays the Speeding moment before the Lockup',/SPEEDING/.test(speed.t)&&speed.jail,speed);
 // Gestures on/off.
 check('board toolbar has a gestures switch',await page.locator('#bGest').count()===1&&await page.getAttribute('#bGest','aria-pressed')==='true');
 await page.evaluate(()=>document.querySelector('#bGest').click());
 await page.evaluate(()=>figG(1,'pump',2));await page.waitForTimeout(250);
 check('gestures off stops token gestures and avatar bubbles',await page.evaluate(()=>PREF.reactions===false&&document.querySelectorAll('#reactLayer .rx').length===0&&document.querySelector('#bGest').getAttribute('aria-pressed')==='false'));
 await page.evaluate(()=>document.querySelector('#bGest').click());
 await page.evaluate(()=>figG(1,'pump',2));await page.waitForTimeout(250);
 check('gestures on brings reactions back',await page.evaluate(()=>PREF.reactions===true&&document.querySelectorAll('#reactLayer .rx').length===1));
 // Highlights replay, then results.
 await page.evaluate(async()=>{G.round=12;const i=PROP_IDX[5];G.own[i].o=1;G.players[0].pos=i;await pay(G.players[0],900,G.players[1],'rent');G.players[2].cash=0;bankrupt(G.players[2],G.players[1])});
 const picked=await page.evaluate(()=>SkylineBoardFeel.pick().map(m=>m.type));
 check('highlights pick the knockout, Speeding and biggest rent',['out','speed','rent'].every(k=>picked.includes(k))&&picked.length<=3,picked);
 page.evaluate(()=>finish()).catch(()=>{});
 await page.waitForSelector('#bfReplay .bf-hl',{timeout:10000});
 const card=await page.evaluate(()=>({text:document.querySelector('#bfReplay').innerText,focus:document.activeElement?.className}));
 check('replay card names the moment and focuses Next',/Match highlights/i.test(card.text)&&card.focus==='bf-next',card);
 const nb=await page.locator('#bfReplay .bf-next').boundingBox();check('replay buttons are touch-sized',nb.height>=44,nb);
 await page.evaluate(()=>document.querySelector('#bfReplay .bf-skip').click());
 await page.waitForSelector('.endres',{timeout:15000});
 check('Skip goes straight to the results',await page.locator('#bfReplay').count()===0);
 await ctx.close();await browser.close();server.close();
 check('no page errors',errors.length===0,errors);
 console.log('BOARD FEEL SUMMARY',checks);
})().catch(e=>{console.error(e);process.exit(1)});
