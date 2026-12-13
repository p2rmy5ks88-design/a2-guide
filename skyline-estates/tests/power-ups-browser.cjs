'use strict';
// Power-ups house rule (trial): off by default, local only; Lightning drops a level with the usual half refund,
// Shield blocks, Inspector stops rent, the leader can't attack, AI strikes the leader.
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
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Power QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylinePowerUps&&!document.querySelector('#boot'),null,{timeout:60000});
 check('the rule is listed with the house rules and off by default',await p.evaluate(()=>RULE_INFO.some(r=>r[0]==='powers')&&!setup.rules.powers));
 const r=await p.evaluate(()=>{const out={};newGame({players:[{name:'You',tok:'🚌',col:'#e44',ai:false},{name:'Rival',tok:'🛺',col:'#44e',ai:true}],cash:1500,set:Object.assign(cfgSet(),{powers:true,mode:'classic'})});G.sim=false;
  const [a,b]=G.players;const i=PROP_IDX[3],j=PROP_IDX[5];G.own[i].o=b.id;G.own[i].h=3;G.own[j].o=b.id;
  a.cash=100;b.cash=5000;// b leads
  out.on=SkylinePowerUps.on();out.aLeader=SkylinePowerUps.isLeader(a);out.bLeader=SkylinePowerUps.isLeader(b);
  const cashB=b.cash;SkylinePowerUps.give(a,'bolt');return SkylinePowerUps.use(a,'bolt',i).then(()=>{out.h=G.own[i].h;out.refund=b.cash-cashB===SQ[i].h/2;out.used=!SkylinePowerUps.held(a);
   SkylinePowerUps.give(b,'shield');SkylinePowerUps.give(a,'bolt');return SkylinePowerUps.use(a,'bolt',i)}).then(()=>{out.blocked=G.own[i].h===2&&!SkylinePowerUps.held(b);
   SkylinePowerUps.give(a,'insp');return SkylinePowerUps.use(a,'insp',j)}).then(()=>{out.closed=rentFor(j,7)===0&&SkylinePowerUps.closed(j);G.round+=2;out.reopen=rentFor(j,7)>0;
   G.online=true;out.offOnline=!SkylinePowerUps.on();G.online=false;G.set.powers=false;out.offRule=!SkylinePowerUps.on();return out})});
 check('active in a local match with the rule on',r.on);
 check('first place is the leader; the trailing player is not',r.bLeader&&!r.aLeader);
 check('Lightning drops one level and refunds half the build cost',r.h===2&&r.refund&&r.used);
 check('a Shield blocks the next strike and is used up',r.blocked);
 check('Inspector stops rent for this round and the next, then it reopens',r.closed&&r.reopen);
 check('never active online, nor with the rule off',r.offOnline&&r.offRule);
 const ai=await p.evaluate(async()=>{newGame({players:[{name:'You',tok:'🚌',col:'#e44',ai:false},{name:'Rival',tok:'🛺',col:'#44e',ai:true}],cash:1500,set:Object.assign(cfgSet(),{powers:true,mode:'classic'})});G.sim=false;const [a,b]=G.players;a.ai=true;const i=PROP_IDX[7];G.own[i].o=b.id;G.own[i].h=2;a.cash=50;b.cash=6000;
  SkylinePowerUps.give(a,'bolt');const _o=FAST;try{FAST=true}catch(e){}await aiPostTurn(a);try{FAST=_o}catch(e){}return{h:G.own[i].h,used:!SkylinePowerUps.held(a)}});
 check('an AI behind the leader strikes the leader',ai.h===1&&ai.used);
 check('Skyline Duel always has power-ups, even without the house rule',await p.evaluate(()=>{const g=newGame({players:[{name:'A',tok:'🚌',col:'#e44',ai:false},{name:'B',tok:'🛺',col:'#44e',ai:true}],cash:1500,set:Object.assign(cfgSet(),{powers:false,duel:1,mode:'timed'})});G.sim=false;return SkylinePowerUps.on()}));
 check('no page errors',errors.length===0);
 console.log(`power-ups-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
