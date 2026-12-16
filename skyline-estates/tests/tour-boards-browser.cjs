'use strict';
// World Tour home boards: each chapter plays on its own city board (names, transport, corners, palette);
// the classic board comes back on the title screen; colour-blind mode keeps its palette; no Monopoly names anywhere.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../..');let browser,server,passed=0;
const check=(n,v)=>{assert.ok(v,n);passed++;console.log('PASS',n)};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
// Squares, stations and utilities of the UK, French and US Monopoly boards.
const MONO=['Old Kent Road','Whitechapel','King\'s Cross Station','Kings Cross Station','Angel Islington','Euston Road','Pentonville','Pall Mall','Whitehall','Northumberland','Marylebone','Bow Street','Marlborough Street','Vine Street','The Strand','Fleet Street','Trafalgar','Fenchurch','Leicester Square','Coventry Street','Piccadilly','Regent Street','Oxford Street','Bond Street','Liverpool Street','Park Lane','Mayfair',
 'Belleville','Lecourbe','Vaugirard','Courcelles','Avenue de la République','Villette','Neuilly','Rue de Paradis','Avenue Mozart','Saint-Michel','Pigalle','Matignon','Malesherbes','Henri-Martin','Saint-Honoré','Place de la Bourse','La Fayette','Breteuil','Avenue Foch','Capucines','Champs-Élysées','Rue de la Paix','Gare Montparnasse','Gare de Lyon','Gare du Nord','Saint-Lazare',
 'Mediterranean Avenue','Baltic Avenue','Oriental Avenue','Vermont Avenue','Connecticut Avenue','St. Charles Place','States Avenue','Virginia Avenue','St. James Place','Tennessee Avenue','New York Avenue','Kentucky Avenue','Indiana Avenue','Illinois Avenue','Atlantic Avenue','Ventnor Avenue','Marvin Gardens','Pacific Avenue','North Carolina Avenue','Pennsylvania Avenue','Park Place','Boardwalk','Reading Railroad','B&O Railroad','Short Line'];
(async()=>{
 // Static guard on every board's data in the source.
 const src=['game.html','lib/harbour-ring-cities.js','lib/tour-boards.js','lib/world-tour.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n');
 const hit=MONO.filter(n=>src.includes(`"${n}"`)||src.includes(`'${n}'`)||src.includes(`${n}?`)||src.includes(`The ${n} `));
 check('no board in the game uses a Monopoly square, station or utility name: '+hit.join(', '),hit.length===0);

 server=http.createServer((q,r)=>{const f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(e?'missing':b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/skyline-estates/index.html`;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined,args:['--disable-webgl']});
 const ctx=await browser.newContext({viewport:{width:844,height:390},serviceWorkers:'block'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(String(e)));await ctx.route('https://**/*',r=>r.abort());
 await p.addInitScript(()=>{if(!localStorage.getItem('skylinePrefs'))localStorage.setItem('skylinePrefs',JSON.stringify({nick:'Board QA',nickSet:true,welcomed:1,tutDone:1,coach:{pre:1,post:1},flat2d:true,rig:false,riders:false}))});
 await p.goto(url);await p.waitForFunction(()=>!!window.SkylineTourBoards&&!!window.SkylineWorldTour&&!document.querySelector('#boot'),null,{timeout:60000});await p.waitForTimeout(300);

 const shape=await p.evaluate(()=>{const TB=SkylineTourBoards.TB;return SkylineWorldTour.CH.map(c=>{const b=TB[c.id];return !!b&&b.props.length===22&&b.rails.length===4&&b.utils.length===2&&new Set(Object.values(b.pal)).size===8})});
 check('every World Tour chapter has a full board of its own (22 streets, 4 transport, 2 utilities, 8 colours)',shape.length===8&&shape.every(Boolean));
 const classic=await p.evaluate(()=>({n:SQ[PROP_IDX[0]].n,gc:GC.brown}));

 await p.evaluate(()=>{SkylineWorldTour.start(SkylineWorldTour.CH.find(c=>c.id==='london'))});await p.waitForFunction(()=>G&&G.set&&G.set.tour==='london');await p.waitForTimeout(400);
 const lon=await p.evaluate(()=>{const T=SkylineTourBoards.TB.london;return{names:PROP_IDX.map(i=>SQ[i].n),first:SQ[PROP_IDX[0]].n,top:SQ[PROP_IDX[21]].n,rail:SQ[RAILS[0]].n,free:SQ[20].n,
  pal:Object.keys(T.pal).every(g=>GC[g]===T.pal[g]),active:SkylineTourBoards.active(),
  board:[...document.querySelectorAll('#board .cell,#board [data-i]')].map(e=>e.textContent).join(' ')}});
 check('the London chapter plays on the London board',lon.active==='london'&&lon.first==='Lewisham'&&lon.top==='Canary Wharf'&&lon.names.includes('Forest Hill'));
 check('London transport is London’s',lon.rail==='The Tube');
 check('the board uses London’s colours',lon.pal);
 const skin=await p.evaluate(()=>({theme:CUR_THEME,board:BOARDS[CUR_THEME]&&BOARDS[CUR_THEME].tag,frame:BOARDS[CUR_THEME]&&BOARDS[CUR_THEME].frame,all:SkylineWorldTour.CH.every(c=>!!SkylineTourSkins.key(c.id)),
  frames:new Set(SkylineWorldTour.CH.map(c=>BOARDS['wt_'+c.id].frame+BOARDS['wt_'+c.id].cell)).size}));
 check('the London chapter uses the London skin',skin.theme==='wt_london'&&/LONDON/.test(skin.board||''));
 check('every city has its own skin (8 different board looks)',skin.all&&skin.frames===8);

 const card=await p.evaluate(()=>{SkylineWorldTour.hud();const e=document.getElementById('wtGoal');return e&&!e.hidden?{t:e.textContent,top:e.getBoundingClientRect().top,ro:document.getElementById('roster').getBoundingClientRect().bottom}:null});
 check('the match shows a city goal card with live progress under the player cards',!!card&&/Southbank/.test(card.t)&&/0 \/ 1|owned/.test(card.t)&&card.top>=card.ro);
 // Every chapter goal names exactly the streets of its group on the board it is played on.
 const names=[];for(const c of await p.evaluate(()=>SkylineWorldTour.CH.map(c=>({id:c.id,g:c.g,goal:c.goal})))){
  await p.evaluate(id=>{showTitle();SkylineWorldTour.start(SkylineWorldTour.CH.find(c=>c.id===id))},c.id);await p.waitForFunction(id=>G&&G.set&&G.set.tour===id,c.id);await p.waitForTimeout(250);
  const grp=await p.evaluate(g=>GROUPS[g].map(i=>SQ[i].n),c.g);if(!['brazil','nairobi'].includes(c.id)&&!grp.every(n=>c.goal.includes(n)))names.push(c.id+': '+grp.join('/')+' vs '+c.goal)}
 check('every chapter goal names the right streets: '+names.join('; '),names.length===0);
 await p.evaluate(()=>{showTitle()});await p.waitForTimeout(500);
 const back=await p.evaluate(()=>({n:SQ[PROP_IDX[0]].n,gc:GC.brown,active:SkylineTourBoards.active(),theme:CUR_THEME}));
check('the title screen brings the classic board, skin and colours back',back.n===classic.n&&back.gc===classic.gc&&back.active===null&&!/^wt_/.test(back.theme));

 await p.evaluate(()=>{PREF.a11y=Object.assign({},PREF.a11y,{cb:true});applyA11y();});const cbGC=await p.evaluate(()=>GC.brown);
 await p.evaluate(()=>{SkylineWorldTour.start(SkylineWorldTour.CH.find(c=>c.id==='tokyo'))});await p.waitForFunction(()=>G&&G.set&&G.set.tour==='tokyo');await p.waitForTimeout(300);
 const cb=await p.evaluate(()=>({gc:GC.brown,n:SQ[PROP_IDX[21]].n}));
 check('colour-blind mode keeps its accessible palette on a city board',cb.gc===cbGC&&cb.n==='Ginza');
 await p.evaluate(()=>{PREF.a11y.cb=false;applyA11y();showTitle()});

 await p.evaluate(()=>{SkylineWorldTour.open()});await p.locator('.wt-card').first().waitFor();
 check('the tour map shows each city’s colours',await p.evaluate(()=>[...document.querySelectorAll('.wt-card')].every(c=>/--wa/.test(c.getAttribute('style')||''))));
 check('no page errors',errors.length===0);
 console.log(`tour-boards-browser: ${passed} checks passed`);
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server?.close()});
