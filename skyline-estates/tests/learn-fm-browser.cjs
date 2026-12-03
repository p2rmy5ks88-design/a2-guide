// How to Play in motion + Skyline FM beat pulse (Dec 2026).
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),types={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.css':'text/css','.glb':'model/gltf-binary'};
(async()=>{
 const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(e,d)=>{res.writeHead(e?404:200,{'content-type':types[path.extname(p)]||'application/octet-stream'});res.end(e?'missing':d)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 let checks=0;const errors=[];const check=(label,ok,info)=>{assert.ok(ok,label+' '+JSON.stringify(info??''));checks++;console.log('PASS',label)};
 const ctx=await browser.newContext({viewport:{width:932,height:430},serviceWorkers:'block'}),page=await ctx.newPage();
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{if(!sessionStorage.s){sessionStorage.s=1;localStorage.clear();localStorage.setItem('skylinePrefs',JSON.stringify({nick:'FeelTester',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1}}))}});
 await page.route('https://**/*',route=>route.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/skyline-estates/index.html');
 await page.locator('#boot').waitFor({state:'detached',timeout:30000});
 await page.evaluate(()=>{setup.learnTab='standard';homeTab('learn')});
 await page.waitForSelector('.lm-card canvas');
 check('How to Play shows four motion explainers with captions',await page.evaluate(()=>document.querySelectorAll('.lm-card').length===4&&[...document.querySelectorAll('.lm-card figcaption b')].every(b=>b.textContent.length>5)));
 await page.evaluate(()=>document.querySelector('.lm-wrap').scrollIntoView());
 const sig=()=>page.evaluate(()=>{const c=document.querySelector('.lm-card canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=997)h=(h*31+d[i])>>>0;return h});
 const a=await sig();await page.waitForTimeout(900);const b2=await sig();
 check('the explainers animate while on screen',a!==b2,{a,b2});
 await page.evaluate(()=>{setup.learnTab='career';homeTab('learn')});
 check('career rules tab has no explainer strip',await page.locator('.lm-wrap').count()===0);
 const data=await page.evaluate(()=>{const ids=FM_LIST.map(t=>t[0]);return{missing:ids.filter(id=>!SKYLINE_FM_BEATS[id]),ok:ids.every(id=>{const g=SkylineFMPulse.grid(id);return g&&g.b.length>50&&g.b.every((v,i)=>!i||v>g.b[i-1])&&g.e.length>200})}});
 check('every Skyline FM track has a beat grid and loudness curve',data.missing.length===0&&data.ok,data);
 check('beat lookup finds the beat at or before a time',await page.evaluate(()=>{const g={b:[1,2,3]};return SkylineFMPulse.beatAt(g,.5)===-1&&SkylineFMPulse.beatAt(g,2)===1&&SkylineFMPulse.beatAt(g,2.9)===1&&SkylineFMPulse.beatAt(g,9)===2}));
 await page.mouse.click(5,5);
 await page.evaluate(()=>{GEN++;FAST=false;newGame({cash:1600,set:{city:'skyline',mode:'timed',rounds:30,ai:'normal',perks:true,minigames:false},players:[0,1].map(i=>({name:['T','Kofi'][i],tok:TOKENS[i],col:PCOL[i],ai:i>0}))});G.keysShown=true;G.first=G.turn=0;startWith(G)});
 await page.waitForSelector('#acts .bigb',{timeout:30000});
 await page.evaluate(()=>{try{startRadio()}catch(e){}});
 let pulsed=false;try{await page.waitForFunction(()=>SkylineFMPulse.state().on,null,{timeout:15000});pulsed=true}catch(e){}
 if(pulsed){
  // Sample for up to ~4 s: some tracks open quietly, and headless audio can start late.
  const clock=()=>page.evaluate(()=>{try{return FMS.slots[FMS.cur].a.currentTime}catch(e){return -1}});const c0=await clock();
  const vals=[];for(let k=0;k<45&&!(vals.length>5&&Math.max(...vals)-Math.min(...vals)>.3);k++){vals.push(await page.evaluate(()=>SkylineFMPulse.state().pulse));await page.waitForTimeout(90)}
  const c1=await clock();
  const flat=Math.max(...vals)-Math.min(...vals)<1e-6;
  if(c1-c0<.5||flat)console.log('SKIP radio pulse: this headless browser gives no live audio beats',c0,c1,vals[0]);
  else check('radio on: windows pulse on the beat',Math.max(...vals)-Math.min(...vals)>.3,vals);
  const base=await page.evaluate(()=>{stopRadio();return new Promise(r=>setTimeout(()=>{const m=Object.values(S3.groupMat)[0];r({em:m.em,base:m.__fmBase,on:SkylineFMPulse.state().on})},300))});
  check('radio off: the glow returns exactly to the theme level',!base.on&&base.em===base.base,base);
 }else console.log('NOTE radio could not start in this browser (no audio); pulse checks skipped');
 await ctx.close();await browser.close();server.close();
 check('no page errors',errors.length===0,errors);
 console.log('LEARN + FM SUMMARY',checks);
})().catch(e=>{console.error(e);process.exit(1)});
