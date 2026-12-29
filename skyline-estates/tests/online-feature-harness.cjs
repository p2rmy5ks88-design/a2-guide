'use strict';
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {composeCompetition}=require('../competition/compose.cjs');
module.exports=async function run(check){let data={},now=Date.UTC(2026,11,11,18),browser,server;const root=path.resolve(__dirname,'../..');
 const db={get data(){return data},ref(p){return{async transaction(fn){const keys=p.split('/');let parent=data;for(const k of keys.slice(0,-1))parent=parent[k]??={};const key=keys.at(-1),v=parent[key]??null,next=fn(JSON.parse(JSON.stringify(v)));if(next!==undefined)parent[key]=next;return{committed:next!==undefined,snapshot:{val:()=>next}}}}}};
 data.skylineV2={flags:{lcOnline:true,duelRanked:true,weekendTournament:true,social:true}};
 const svc=composeCompetition({db,clock:()=>now,verifyIdToken:async token=>{if(!['alice','bob','cara'].includes(token))throw Error('fixture-auth');return{uid:token}}});
 try{server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(file,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream'});res.end(e?'':b)})});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  browser=process.env.VISUAL_ENGINE==='webkit'?await webkit.launch():await chromium.launch({args:['--disable-webgl'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});const errors=[];
  async function app(token,prefs={}){const context=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:2,serviceWorkers:'block'});
   await context.addInitScript(prefs=>{localStorage.setItem('skylinePrefs',JSON.stringify({flat2d:true,nickSet:true,nick:'Ada',welcomed:1,tutDone:1,coins:1234,stats:{games:9},...prefs}));localStorage.setItem('skylineSave','LOCAL-SAVE-MARKER')},prefs);
   await context.route('**/*',async r=>{const url=r.request().url();if(url.startsWith(origin))return r.continue();const base='https://europe-west1-eko-estates.cloudfunctions.net/skylineCompetition';if(!url.startsWith(base))return r.abort();
    let status=500,body='',headers={};await svc.handler({method:r.request().method(),url:url.slice(base.length),headers:{'content-type':'application/json',authorization:r.request().headers().authorization||''},body:r.request().method()==='POST'?r.request().postDataJSON():undefined},{setHeader(k,v){headers[k]=v},writeHead(s){status=s;return{end(x){body=x||''}}}});
    return r.fulfill({status,headers:{'content-type':'application/json',...headers},body})});
   const page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));await page.goto(origin+'/skyline-estates/index.html');await page.locator('#boot').waitFor({state:'detached',timeout:30000});
   await page.evaluate(token=>{window.SkylineAccounts={enabled:()=>true,player:async()=>({token,uid:token})}},token);return page}
  const capture=async(page,name)=>{if(!process.env.SKYLINE_CAPTURE_DIR)return;fs.mkdirSync(process.env.SKYLINE_CAPTURE_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.SKYLINE_CAPTURE_DIR,name+'.png')})};
  await check({app,db,clock:t=>now=t,svc,assert,capture});assert.deepEqual(errors,[]);console.log('PASS browser: no script errors, iPhone landscape viewport');
 }finally{await browser?.close();server?.close()}
};
