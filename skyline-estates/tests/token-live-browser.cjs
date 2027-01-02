// Living tokens on the player card: every token has its own movement, the marble stays still, and Reduce Motion keeps the plain picture.
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),path=require('node:path'),http=require('node:http'),fs=require('node:fs');
const root=path.resolve(__dirname,'..','..');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2'};
let n=0;const ok=m=>{n++;console.log('PASS',m)};
(async()=>{
 const server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)){r.writeHead(403);return r.end()}fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(e?'':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:844,height:390}});p.on('pageerror',e=>errors.push(String(e)));await p.route('https://**/*',r=>r.abort());
  await p.addInitScript(()=>localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Ada',nickSet:true,welcomed:1,tutDone:1,flat2d:true,rig:false,coach:{on:false}})));
  await p.goto(`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`);await p.locator('#boot').waitFor({state:'detached',timeout:90000});
  const slugs=fs.readdirSync(path.join(root,'skyline-estates/items/board')).filter(f=>f.startsWith('tok-')&&!f.startsWith('tok-road-')).map(f=>f.slice(4,-5));assert.ok(slugs.length>=20);for(let n=1;n<=8;n++)slugs.push('evo-'+n);
  assert.deepEqual(await p.evaluate(S=>S.filter(s=>!SkylineTokenLive.has(s)||SkylineTokenLive.step(s,1,0).length>8||SkylineTokenLive.step(s,1,1).flat().some(n=>!Number.isFinite(n))),slugs),[]);ok('every token and every evolved hotel has its own movement');
  const r=await p.evaluate(async S=>{const out=[],box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:150px;height:150px;z-index:9999';document.body.append(box);
   for(const s of S){box.innerHTML='<img style="width:100%;height:100%" src="items/board/'+(s.startsWith('evo')?'':'tok-')+s+'.webp">';const im=box.firstChild;await im.decode();if(!SkylineTokenLive.start(im,s)){out.push(s+' did not start');continue}
    const shot=()=>new Promise(done=>requestAnimationFrame(()=>{const c=document.createElement('canvas');c.width=c.height=100;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(box.querySelector('.tl-cv'),0,0,100,100);const d=x.getImageData(0,0,100,100).data,base=[...x.getImageData(0,97,100,3).data];done({d,base})}));
    await new Promise(f=>setTimeout(f,150));const a=await shot();SkylineTokenLive.poke();await new Promise(f=>setTimeout(f,350));const b=await shot();let diff=0;for(let i=0;i<a.d.length;i++)diff+=Math.abs(a.d[i]-b.d[i]);const base=a.base.reduce((n,v,i)=>n+Math.abs(v-b.base[i]),0)/a.base.length;
    if(diff/a.d.length<.15)out.push(s+' still');if(!s.startsWith('ascendant')&&base>6)out.push(s+' base moved '+base.toFixed(1));if(im.style.opacity!=='0')out.push(s+' double')}
   SkylineTokenLive.stop();return{out,left:document.querySelectorAll('.tl-cv,.tl-fx').length,img:box.firstChild.style.opacity}},slugs);
  assert.deepEqual(r,{out:[],left:0,img:''});ok('all of them move, react to a tap and keep their base still; closing cleans up');
  assert.equal(await p.evaluate(()=>{document.documentElement.classList.add('calm');const im=document.createElement('img');document.body.append(im);return SkylineTokenLive.start(im,'eagle')}),false);ok('Reduce Motion keeps the plain picture');
  assert.deepEqual(errors,[]);ok('no browser errors');
 }finally{await browser.close();server.close()}
 console.log(`TOKEN LIVE ${n} checks`);
})().catch(e=>{console.error(e);process.exit(1)});
