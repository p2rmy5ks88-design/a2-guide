'use strict';
// Accessibility pack: colour-blind streets (palette + band shapes), text size Normal/Large/Extra large, reduce motion
// (setting or phone) stops confetti and fireworks. Uses the existing PREF.a11y format {text, motion} plus cb.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
(async()=>{
 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 async function open(a11y,reduce){const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block',reducedMotion:reduce?'reduce':'no-preference'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
  await p.addInitScript(a=>{if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('skylinePrefs',JSON.stringify({nick:'A11y QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false,a11y:a}))}},a11y);
  await p.goto(url);await p.waitForFunction(()=>!!window.SkylineA11y&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));return{p,errors,ctx}}

 // ---------- defaults: nothing changes for existing players
 let {p,errors,ctx}=await open({text:'std',motion:false},false);
 const base=await p.evaluate(()=>({gc:GC.red,cls:document.documentElement.className,cb:SkylineA11y.cbOn(),red:SkylineA11y.CB.red}));
 check('defaults: classic street colours, no accessibility classes',base.gc!==base.red&&!base.cb&&!/a11y-cb|xltext|bigtext|calm/.test(base.cls));

 // ---------- settings panel: text size, colour-blind switch
 await p.evaluate(()=>{setup.tab='settings';showTitle()});await p.waitForTimeout(400);
 await p.getByRole('button',{name:'Accessibility',exact:true}).first().click();await p.locator('#stText button').first().waitFor();
 check('Text size offers Normal, Large and Extra large',(await p.locator('#stText button').allInnerTexts()).join('|')==='Normal|Large|Extra large');
 await p.locator('#stCb').click();
 const on=await p.evaluate(()=>({gc:GC.red,cls:document.documentElement.className,pref:PREF.a11y.cb,sw:document.querySelector('.a11y-swatch')?.textContent||''}));
 check('Colour-blind switch: safe palette, class and saved preference',on.gc===base.red&&/a11y-cb/.test(on.cls)&&on.pref===true);
 check('Settings preview shows the shapes',on.sw.includes('▲')&&on.sw.includes('★'));
 await p.locator('#stText button',{hasText:'Extra large'}).click();
 check('Extra large text adds bigtext and xltext',await p.evaluate(()=>{const c=document.documentElement.classList;return c.contains('bigtext')&&c.contains('xltext')&&PREF.a11y.text==='xl'}));
 await p.locator('#stText button',{hasText:'Normal'}).click();
 check('Normal text removes both',await p.evaluate(()=>{const c=document.documentElement.classList;return!c.contains('bigtext')&&!c.contains('xltext')}));

 // ---------- board: colour bands carry shapes (pixel check on the 2D street texture)
 const shapes=await p.evaluate(()=>{const cv=document.createElement('canvas');cv.width=W;cv.height=W;const x=cv.getContext('2d');
  const i=SQ.findIndex(s=>s.t==='prop'&&s.g==='brown');x.fillStyle='#000';x.fillRect(0,0,W,W);drawCell(x,i);
  const q=rect(i);let white=0;const d=x.getImageData(Math.round(q.x),Math.round(q.y),Math.round(q.w),Math.round(q.h)).data;for(let k=0;k<d.length;k+=4)if(d[k]>245&&d[k+1]>245&&d[k+2]>245)white++;return white});
 check('colour band of a street shows a white shape',shapes>40);

 // ---------- turning it off restores the classic palette
 await p.locator('#stCb').click();
 check('Colour-blind off restores the classic colours',await p.evaluate(b=>GC.red===b&&!document.documentElement.classList.contains('a11y-cb'),base.gc));

 // ---------- reduce motion via setting: no confetti/fireworks
 await p.locator('#stCalm').click();
 const calm=await p.evaluate(()=>{const c=document.querySelector('#confetti');const before=c.width;c.width=1;confetti();fireworks();return{calm:document.documentElement.classList.contains('calm'),untouched:c.width===1,reduced:SkylineA11y.reduced()}});
 check('Reduce motion: calm class and no confetti or fireworks',calm.calm&&calm.untouched&&calm.reduced);
 check('no page errors',errors.length===0||(console.log(errors),false));await ctx.close();

 // ---------- phone Reduce Motion is followed even with the setting off
 ({p,errors,ctx}=await open({text:'std',motion:false},true));
 check('phone Reduce Motion turns on calm without the setting',await p.evaluate(()=>SkylineA11y.reduced()&&document.documentElement.classList.contains('calm')&&PREF.a11y.motion===false));
 await ctx.close();
 console.log(`a11y-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
