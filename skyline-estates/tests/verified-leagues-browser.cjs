'use strict';
// Leagues public rankings come from the server-checked Skyline Duel ladder, and Season content (name, tagline,
// rewards) can be set on the server without an app update, falling back to the built-in Season.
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
 let content=null;
 await ctx.route('**/v1/competition/capabilities',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({protocol:1,rulesets:{livingCity:{online:true}},...(content?{seasonContent:content}:{}),inbox:{version:1,messages:[{id:'m1',title:'Season 2 starts Friday',body:'New rewards on the track.',kind:'event',at:Date.now()-1000},{id:'m2',title:'Hello',body:'Welcome!',kind:'news',at:Date.now()-5000}]}})}));
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'League QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineSeasonLive&&!!window.SkylineLivingCityOnline&&!document.querySelector('#boot'),null,{timeout:60000});

 const builtIn=await p.evaluate(()=>({name:seasonName(season().n),t1:tierReward(1,false),t3:tierReward(3,false)}));
 await p.evaluate(()=>SkylineSeasonLive.refresh(true));
 check('with no server content the built-in Season is used',await p.evaluate(b=>seasonName(season().n)===b.name&&JSON.stringify(tierReward(1,false))===JSON.stringify(b.t1),builtIn));

 const shown=await p.evaluate(()=>seasonDisplay(season().n));
 content={version:1,current:shown,seasons:[{n:shown,name:'QA Lights',tagline:'A test tagline',accent:'#7fd3ff',free:{1:{coins:1234},2:{dice:'gold'},3:{dice:'not-an-item'}},prem:{40:{coins:99999}}}]};
 await p.evaluate(()=>SkylineSeasonLive.refresh(true));
 const live=await p.evaluate(()=>({name:seasonName(season().n),t1:tierReward(1,false),t2:tierReward(2,false),t3:tierReward(3,false),p40:tierReward(40,true),t4:tierReward(4,false)}));
 check('the Season name comes from the server',live.name==='QA Lights');
 check('owner rewards replace only the tiers they set, with exact coins',live.t1.coins===1234&&live.t2.dice==='gold'&&live.p40.coins===99999);
 check('an unknown item falls back to the built-in tier reward',JSON.stringify(live.t3)===JSON.stringify(builtIn.t3));
 const tag=await p.evaluate(()=>{const T=document.createElement('div');document.body.append(T);paneSeason(T);const t=T.querySelector('.sl-tag')?.textContent;T.remove();return t});
 check('the tagline shows on the Season tab',tag==='A test tagline');
 content=null;
 check('the last good content is kept on the device for offline use',await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('skyline-season-live-v1'));return c&&c.seasons[0].name==='QA Lights'}));
 const nextSeason=await p.evaluate(()=>{const now=Date.now,later=seasonEnds()+1000;Date.now=()=>later;const n=seasonName(seasonNo());Date.now=now;return n});
 check('a Season with no server entry keeps its built-in name',nextSeason!=='QA Lights');

 const lb=await p.evaluate(async()=>{const O=window.SkylineLivingCityOnline;O.duelRanking=async()=>({board:{season:1001,players:2,active:5,top:[{rank:1,name:'Ada',tier:'Gold',rating:1600,wins:9,games:12,you:false},{rank:2,name:'League QA',tier:'Silver',rating:1450,wins:3,games:6,you:true}],you:{rank:2,name:'League QA',tier:'Silver',rating:1450,wins:3,games:6,you:true}},me:{rec:{games:6,wins:3,losses:3,tier:'Silver',placementLeft:0}}});
  const T=document.createElement('div');document.body.append(T);paneLeagues(T);await new Promise(r=>setTimeout(r,300));const out={html:T.querySelector('#lb').innerText,upd:T.querySelector('#lbUpdated').textContent,me:!!T.querySelector('#lb .lg3r.me'),rows:T.querySelectorAll('#lb .lg3r').length};
  O.duelRanking=async()=>{throw Object.assign(Error('network'),{code:'network'})};T.querySelector('#lbR').click();await new Promise(r=>setTimeout(r,300));out.err=T.querySelector('#lb').innerText;T.remove();return out});
 check('Leagues shows the verified Duel ladder with your own row highlighted',lb.rows===2&&lb.me&&/Ada/.test(lb.html)&&/Verified · Skyline Duel/.test(lb.upd));
 check('it shows how many players are in ranked Duels this season',/5 players in ranked Duels this season/.test(lb.html));
 check('device-reported scores and the privacy prompt are gone',!/Publish legacy|Device-reported/.test(lb.html+lb.upd));
 check('a failed load says so and offers Refresh',/Couldn’t load the rankings/.test(lb.err));
 await p.evaluate(()=>{document.querySelectorAll('#modals .ov').forEach(o=>o.remove());setup.tab=null;showTitle()});await p.evaluate(()=>SkylineSeasonLive.refresh(true));await p.waitForFunction(()=>document.querySelector('#hInbox .ib-n')&&document.querySelector('#hInbox .ib-n').textContent==='2',null,{timeout:10000});
 const ib=await p.evaluate(async()=>{const before=SkylineInbox.unread()===2?'2':'?';SkylineInbox.open();await new Promise(r=>setTimeout(r,300));const t=document.querySelector('.ib-modal')?.textContent||'';document.querySelectorAll('#modals .ov').forEach(o=>o.remove());return{before,t,after:SkylineInbox.unread(),hidden:await new Promise(r=>setTimeout(()=>{const e=document.querySelector('#hInbox .ib-n');r(!e||e.hidden)},300))}});
 check('the Home inbox icon shows unread server messages',ib.before==='2');
 check('the inbox lists them and marks them read',/Season 2 starts Friday/.test(ib.t)&&/Welcome!/.test(ib.t)&&ib.after===0&&ib.hidden);
 check('no page errors',errors.length===0||(console.log(errors),false));
 console.log(passed+' checks passed');await browser.close();server.close();
})().catch(async e=>{console.error(e);try{await browser.close();server.close()}catch(_){}process.exit(1)});
