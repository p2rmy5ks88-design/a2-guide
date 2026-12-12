'use strict';
// World Tour story: 8 city chapters, unlock chain, story scenes, chapter match settings, goal scoring and stars,
// first-clear coins, entry in Game Modes.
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
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Tour QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineWorldTour&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(300);
 await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));

 const meta=await p.evaluate(()=>({ids:SkylineWorldTour.CH.map(c=>c.id),groups:SkylineWorldTour.CH.map(c=>c.g),rivals:SkylineWorldTour.CH.every(c=>c.rival.every(n=>NAMES.includes(n))),
  unlocked:SkylineWorldTour.CH.map(c=>SkylineWorldTour.unlocked(c.id))}));
 check('8 chapters, one per colour group of the world board',meta.ids.length===8&&new Set(meta.groups).size===8&&meta.groups.every(g=>true));
 check('rivals are existing AI names',meta.rivals);
 check('only Nairobi is open at the start',JSON.stringify(meta.unlocked)==='[true,false,false,false,false,false,false,false]');

 // score(): pure star rules
 const sc=await p.evaluate(()=>{const C=SkylineWorldTour.CH[0],S=SkylineWorldTour.score,yes={...C,done:()=>true},no={...C,done:()=>false};
  return[S(yes,{},true,12,4).stars,S(yes,{},false,12,4).stars,S(yes,{},true,12,11).stars,S(no,{},true,12,null).stars]});
 check('stars: goal + win + early = 3; no win = 2; late = 2; no goal = only the win star',JSON.stringify(sc)==='[3,2,2,1]');

 // Story scene → Start match → chapter settings
 await p.evaluate(()=>{SkylineWorldTour.play('nairobi')});await p.locator('.wt-scene').waitFor();
 check('story scene shows Ada and the chapter title',(await p.locator('.ov:not(.bye) .wt-scene .wt-head b').innerText())==='First Keys'&&(await p.locator('.ov:not(.bye) .wt-scene .wt-bub em').innerText())==='Ada');
 await p.locator('.ov:not(.bye)').last().getByRole('button',{name:'Next',exact:true}).click();
 check('rival line uses the rival’s name',(await p.locator('.ov:not(.bye) .wt-scene .wt-bub em').innerText())==='Amara');
 await p.locator('.ov:not(.bye)').last().getByRole('button',{name:'Skip',exact:true}).click();
 check('last intro line shows the goal and Start match',(await p.locator('.ov:not(.bye) .wt-goal').innerText()).includes('Own Kariobangi, Umoja and Eastleigh')&&(await p.locator('.ov:not(.bye)').last().getByRole('button',{name:'Start match'}).count())===1);
 await p.locator('.ov:not(.bye)').last().getByRole('button',{name:'Start match'}).click();await p.waitForFunction(()=>G&&G.set&&G.set.tour==='nairobi');
 const set=await p.evaluate(()=>({t:G.set.tour,mode:G.set.mode,r:G.set.rounds,ffa:G.set.ffa,ffa2:G.set.ffa2,names:G.players.map(x=>x.name),ai:G.players.map(x=>x.ai),cash:G.cash0}));
 check('chapter match: Round limit, 2-street building rule, rival Amara',set.mode==='timed'&&set.r===12&&set.ffa&&set.ffa2&&set.names[1]==='Amara'&&set.ai.join()==='false,true'&&set.cash===1500);

 // Finish with the goal met and a win → 2–3 stars, cleared, coins, Lagos unlocked, outro scene
 const before=await p.evaluate(()=>PREF.coins);
 await p.evaluate(()=>{const me=G.players[0],ai=G.players[1];GROUPS.brown.forEach(i=>G.own[i].o=me.id);me.cash=3000;ai.cash=0;ai.bankrupt=true;G.round=6;window.__fin=finish()});
 await p.locator('.ov:not(.bye) .wt-scene .wt-res').waitFor({timeout:8000});
 const res=await p.evaluate(()=>({stars:document.querySelector('.wt-res .wt-stars').getAttribute('aria-label'),coins:document.querySelector('.wt-coins')?.textContent,prog:SkylineWorldTour.progress(),lagos:SkylineWorldTour.unlocked('lagos')}));
 check('cleared chapter: stars saved, Lagos unlocked',res.prog.cleared.nairobi===true&&res.prog.stars.nairobi>=2&&res.lagos);
 check('first clear shows and pays the coin reward',res.coins==='+2,000 coins'&&(await p.evaluate(()=>PREF.coins))-before>=2000);
 await p.locator('.ov:not(.bye)').last().getByRole('button',{name:'Continue'}).click();await p.locator('.endgrid').waitFor({timeout:8000});
 check('results screen follows the story outro',true);
 await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));

 // A failed chapter does not unlock the next city
 await p.evaluate(()=>{SkylineWorldTour.start(SkylineWorldTour.CH[1])});await p.waitForFunction(()=>G&&G.set&&G.set.tour==='lagos');
 await p.evaluate(()=>{const me=G.players[0],ai=G.players[1];me.cash=0;me.bankrupt=true;ai.cash=3000;window.__fin=finish()});
 await p.locator('.ov:not(.bye) .wt-scene .wt-res').waitFor({timeout:8000});
 check('failed goal: not cleared, Mumbai stays locked',await p.evaluate(()=>!SkylineWorldTour.progress().cleared.lagos&&!SkylineWorldTour.unlocked('mumbai')));
 await p.locator('.ov:not(.bye)').last().getByRole('button',{name:'Continue'}).click();await p.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(o=>o.remove()));

 // Entry in Game Modes
 const html=fs.readFileSync(path.join(root,'skyline-estates/game.html'),'utf8');
 check('world-tour.js is loaded by the game',html.includes('<script src="./lib/world-tour.js"></script>'));
 await p.evaluate(()=>{const L=document.createElement('div');L.className='hd-gm-list';L.id='wtProbe';(document.querySelector('#title')||document.body).append(L)});await p.waitForTimeout(500);
 check('Game Modes list gets a World Tour entry',(await p.locator('#wtProbe #qTour').innerText()).includes('World Tour'));
 check('no page errors',errors.length===0||(console.log(errors),false));
 console.log(`world-tour-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
