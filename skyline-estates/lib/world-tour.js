/* Skyline Estates — World Tour story (owner request 11 Dec 2026).
   Eight chapters, each played on that city’s own board (lib/tour-boards.js): Nairobi → Lagos → Mumbai → Brazil → London →
   Paris → Tokyo → New York. Each chapter: a short story scene with Ada (your Skyline Estates guide) and a city rival,
   a city goal, then a short Round-limit match. Stars: ★ city goal (clears the chapter and unlocks the next city),
   ★ win the match, ★ city goal done early. First clear pays coins. Building follows the Career rule (own any 2 streets).
   Entry: Game Modes → World Tour. Progress: PREF.tour = {stars:{<id>:0..3}, cleared:{<id>:true}}.
   Chapter 1 asks for any three Nairobi streets (owner report 16 Dec 2026: three named
   streets in 12 rounds came down to dice luck, under 1 in 100). Rules are the normal game rules; the chapter only reads the board at the end of each round. */
(()=>{
 'use strict';
 if(window.SkylineWorldTour||typeof startFromSetup!=='function')return;
 const GUIDE={name:'Ada',img:'avatars/small/skyline_avatar_07_96.png'};
 const sumHouses=(pid,g)=>GROUPS[g].reduce((n,i)=>n+(G.own[i].o===pid?Math.min(G.own[i].h,5):0),0);
 const ownsAllOf=(pid,g)=>GROUPS[g].every(i=>G.own[i].o===pid);
 const ownsAny=(pid,g)=>GROUPS[g].some(i=>G.own[i].o===pid);
 const streetsOwned=pid=>SQ.reduce((n,s,i)=>n+(s.g&&G.own[i]&&G.own[i].o===pid?1:0),0);
 const SETS=()=>Object.keys(GROUPS).filter(g=>GROUPS[g].length&&SQ[GROUPS[g][0]].g);
 const bestSet=pid=>Math.max(0,...SETS().map(g=>GROUPS[g].filter(i=>G.own[i].o===pid).length));
 const allHouses=pid=>SQ.reduce((n,s,i)=>n+(s.g&&G.own[i].o===pid?Math.min(G.own[i].h,5):0),0);
 const lvl3=pid=>SQ.reduce((n,s,i)=>n+(s.g&&G.own[i].o===pid&&G.own[i].h>=3?1:0),0);
 const rentIn=p=>p&&p.st?p.st.rent||0:0;
 const CH=[
  {id:'nairobi',g:'brown',city:'Nairobi',flag:'🇰🇪',title:'First Keys',rival:['Amara'],rounds:12,coins:2000,
   goal:'Own 3 Nairobi streets',done:(me)=>streetsOwned(me.id)>=3,
   intro:[['g','Welcome to the World Tour! I’m Ada. We start where every great skyline starts: small, smart and in Nairobi.'],['r','Kariobangi is mine before lunch. Good luck, rookie!'],['g','This is Nairobi’s own board. Buy any three streets you land on: those are your first keys.']],
   win:[['g','Nairobi is yours! On to Lagos. Pack light, the city moves fast.']],lose:[['g','So close. Try again: buy every street you land on early, and three keys clear Nairobi.']]},
  {id:'lagos',g:'sky',city:'Lagos',flag:'🇳🇬',title:'Lagos Rush',rival:['Kofi'],rounds:14,coins:3000,
   goal:'Own 2 streets of the same colour',done:(me)=>bestSet(me.id)>=2,
   intro:[['g','Lagos! Every street here comes in a colour family, and families pay more together.'],['r','I trade fast and I trade hard. Want to make a deal?'],['g','Own 2 streets of the same colour. Buy on sight, or trade for the one you need.']],
   win:[['g','A matching pair! Lagos loves you. Next stop: Mumbai, where we build.']],lose:[['g','Kofi held on this time. Buy early, and trade for a street that matches one you own.']]},
  {id:'mumbai',g:'pink',city:'Mumbai',flag:'🇮🇳',title:'Build Mumbai',rival:['Ravi'],rounds:16,coins:4000,
   goal:'Build 3 houses in Mumbai',done:(me)=>allHouses(me.id)>=3,
   intro:[['g','In Mumbai the sea breeze is free, but the houses are not!'],['r','Dadar has the best food in the city. I’m building first.'],['g','Own any 2 streets and you can build. Put 3 houses anywhere in Mumbai.']],
   win:[['g','Look at that Mumbai skyline! Brazil is calling, and it pays rent.']],lose:[['g','Buy two streets early, then spend on houses before your cash runs out.']]},
  {id:'brazil',g:'orange',city:'Rio & São Paulo',flag:'🇧🇷',title:'Carnival Cash',rival:['Diego'],rounds:16,coins:5000,
   goal:'Collect SC 300M in rent',done:(me)=>rentIn(me)>=300,
   intro:[['g','Carnival season! Crowds everywhere, and every visitor pays rent.'],['r','Bring your dancing shoes, amigo. And your wallet!'],['g','Collect SC 300M in rent from your rivals. Houses make rent grow fast.']],
   win:[['g','Your rent book is full! London next: time to beat the big money.']],lose:[['g','Build houses to raise your rent, then let the visitors come to you.']]},
  {id:'london',g:'red',city:'London',flag:'🇬🇧',title:'The London Test',rival:['Omar','Nils'],rounds:18,coins:6000,
   goal:'Own Southbank, Soho or Covent Garden and finish first',done:(me,won)=>won&&ownsAny(me.id,'red'),pre:(me)=>ownsAny(me.id,'red'),
   intro:[['g','London. Two rivals, one table, and very polite trash talk.'],['r','Southbank? Soho? Covent Garden? I shall have them all.'],['g','Own Southbank, Soho or Covent Garden and finish the match in first place.']],
   win:[['g','Top of the table in London! Paris is waiting with something tall.']],lose:[['g','Keep your cash healthy and pick your fights. One of those three is enough.']]},
  {id:'paris',g:'yellow',city:'Paris',flag:'🇫🇷',title:'Paris Rising',rival:['Sofia','Lucas'],rounds:20,coins:7000,
   goal:'Build 2 streets to level 3 in Paris',done:(me)=>lvl3(me.id)>=2,
   intro:[['g','Paris has the most famous tower in the world. Let’s add yours.'],['r','Saint-Germain is not for beginners, chérie.'],['g','Build two of your streets up to level 3, anywhere in Paris. Cheap streets get there fastest.']],
   win:[['g','Magnifique! Your buildings light up Paris. Tokyo, here we come.']],lose:[['g','Pick your two cheapest streets and build them up level by level. Keep a little cash for rent.']]},
  {id:'tokyo',g:'green',city:'Tokyo',flag:'🇯🇵',title:'Tokyo Lights',rival:['Yuki','Ravi'],rounds:20,coins:8000,
   goal:'Complete a colour set',done:(me)=>SETS().some(g=>ownsAllOf(me.id,g)),
   intro:[['g','Tokyo! Neon, crowds and the busiest crossing on Earth. A full colour set is the prize.'],['r','In Tokyo we plan ten moves ahead. Do you?'],['g','Own every street of one colour, any colour. Trades count!']],
   win:[['g','Tokyo is glowing in your colours. One city left: New York.']],lose:[['g','Sets go fast here. Buy on sight and trade for the last street you need.']]},
  {id:'newyork',g:'navy',city:'New York',flag:'🇺🇸',title:'Top of the Skyline',rival:['Mei','Lucas'],rounds:24,coins:12000,
   goal:'Own Tribeca or Billionaires’ Row and win',done:(me,won)=>won&&ownsAny(me.id,'navy'),pre:(me)=>ownsAny(me.id,'navy'),
   intro:[['g','New York. The final stop. Tribeca and Billionaires’ Row: the top of every skyline.'],['r','Everybody wants to make it here. Only one of us will.'],['g','Own Tribeca or Billionaires’ Row and win. Do it, and the whole skyline is yours.']],
   win:[['g','You did it! From Nairobi to New York: you own the skyline. World Tour complete! 🏆']],lose:[['g','The final boss is tough. Keep cash for New York prices and win the table.']]}];
 const BY=Object.fromEntries(CH.map(c=>[c.id,c]));

 const T=()=>{const p=typeof PREF!=='undefined'?PREF:null;if(!p)return{stars:{},cleared:{}};const t=p.tour&&typeof p.tour==='object'?p.tour:{};
  p.tour={stars:t.stars&&typeof t.stars==='object'?t.stars:{},cleared:t.cleared&&typeof t.cleared==='object'?t.cleared:{}};return p.tour};
 const unlocked=id=>{const k=CH.findIndex(c=>c.id===id);return k===0||(k>0&&!!T().cleared[CH[k-1].id])};
 const save=()=>{try{savePref()}catch(e){}};
 const me=()=>G&&G.players.find(p=>!p.ai&&p.owner)||G&&G.players.find(p=>!p.ai);
 const metAt=new WeakMap();

 // Goal watch: checked at the end of each round (the early star) and at the finish.
 if(typeof advanceTurn==='function'){const _a=advanceTurn;advanceTurn=function(){const r=_a.apply(this,arguments);
  try{const c=G&&G.set&&BY[G.set.tour];if(c&&!G.over&&!metAt.has(G)){const m=me();if(m&&(c.pre||c.done)(m,false))metAt.set(G,G.round)}}catch(e){}return r}}

 // Score a finished chapter: pure, exported for tests.
 // A goal reached during the match stays reached, even if houses are sold or a street traded away later.
 function score(c,meP,won,round,metRound){const reached=metRound!=null;const goal=c.pre?!!won&&!!(c.pre(meP)||reached):!!(c.done(meP,won)||reached);const early=goal&&(metRound!=null?metRound:round)<=Math.ceil(c.rounds*2/3);return{goal,won:!!won,early,stars:(goal?1:0)+(won?1:0)+(goal&&early?1:0)}}

 if(typeof finish==='function'){const _f=finish;finish=async function(){const g=G;
  try{const c=g&&g.set&&BY[g.set.tour];if(c&&!g.sim&&!(typeof FAST!=='undefined'&&FAST)){const m=me(),st=standings(),won=!!m&&st[0]===m&&!m.bankrupt;
    const s=score(c,m,won,g.round,metAt.get(g)),t=T(),first=s.goal&&!t.cleared[c.id];
    t.stars[c.id]=Math.max(t.stars[c.id]||0,s.stars);if(s.goal)t.cleared[c.id]=true;save();
    if(first&&typeof addCoins==='function')try{addCoins(c.coins,'World Tour: '+c.city)}catch(e){}
    await scene(c,s.goal?c.win:c.lose,{result:s,first})}}catch(e){console.warn('world tour',e)}
  return _f.apply(this,arguments)}}

 // ---------- story scenes ----------
 const esc2=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[ch]);
 const rivalImg=n=>{try{const A=window.SkylineAvatars;return'avatars/small/skyline_'+(A?A.resolve(n):'avatar_02')+'_96.png'}catch(e){return'avatars/small/skyline_avatar_02_96.png'}};
 async function scene(c,lines,opt={}){let i=0;const res=opt.result;
  const head=`<div class="wt-head"><span class="wt-flag">${c.flag}</span><div><small>World Tour · Chapter ${CH.indexOf(c)+1} of ${CH.length}</small><b>${esc2(c.title)}</b></div></div>`;
  const body=()=>{const [who,text]=lines[i],guide=who==='g',name=guide?GUIDE.name:c.rival[0],img=guide?GUIDE.img:rivalImg(c.rival[0]);
   return `<div class="wt-line ${guide?'g':'r'}"><img alt="" src="${img}" onerror="this.src='avatars/small/skyline_avatar_01_96.png'"><div class="wt-bub"><em>${esc2(name)}</em><p>${esc2(text)}</p></div></div>`};
  const result=()=>res?`<div class="wt-res"><span class="wt-stars" aria-label="${res.stars} of 3 stars">${'★'.repeat(res.stars)}${'☆'.repeat(3-res.stars)}</span><ul><li class="${res.goal?'ok':''}">${res.goal?'✓':'✗'} ${esc2(c.goal)}</li><li class="${res.won?'ok':''}">${res.won?'✓':'✗'} Win the match</li><li class="${res.early?'ok':''}">${res.early?'✓':'✗'} ${c.pre?'Owned a '+esc2(c.city)+' street':'Goal reached'} by round ${Math.ceil(c.rounds*2/3)}</li></ul>${opt.first?`<div class="wt-coins">+${c.coins.toLocaleString()} coins</div>`:''}</div>`:'';
  for(;;){const last=i>=lines.length-1;
   const goalBox=`<div class="wt-goal"><b>Goal</b> ${esc2(c.goal)}</div>`;
   const k=await modal({cls:'wide wt-scene',html:head+body()+(last?(res?result():opt.intro?goalBox:''):''),
    btns:last?(opt.intro?[{k:'back',label:'Not now'},{k:'go',label:'Start match',primary:true}]:[{k:'ok',label:'Continue',primary:true}]):[{k:'skip',label:'Skip'},{k:'next',label:'Next',primary:true}]});
   if(k==='next'){i++;continue}if(k==='skip'){i=lines.length-1;continue}return k}}

 // ---------- chapter map ----------
 async function open(){const t=T();sfxSafe();
  const cards=CH.map((c,k)=>{const un=unlocked(c.id),s=t.stars[c.id]||0;return`<button type="button" class="wt-card${un?'':' locked'}${t.cleared[c.id]?' done':''}" data-id="${c.id}" style="${(()=>{try{const B=window.SkylineTourBoards&&SkylineTourBoards.board(c.id);return B?`--wa:${B.ac};--wb:${B.bg};--wp:linear-gradient(90deg,${Object.values(B.pal).join(',')})`:''}catch(e){return ''}})()}" ${un?'':'disabled aria-disabled="true"'}>
   <span class="wt-num">${k+1}</span><span class="wt-flag">${un?c.flag:'🔒'}</span><b>${esc2(c.city)}</b><small>${esc2(c.title)}</small><span class="wt-stars">${'★'.repeat(s)}${'☆'.repeat(3-s)}</span></button>`}).join('');
  const total=Object.values(t.stars).reduce((a,b)=>a+(+b||0),0);
  let pick=null;
  const k=await modal({cls:'wide wt-map',html:`<div class="mh">🌍 World Tour</div><div class="mtxt muted">Travel the world one city at a time. Clear a city’s goal to unlock the next. ${total} / ${CH.length*3} ★</div><div class="wt-grid">${cards}</div>`,
   onMount:(pn,close)=>pn.querySelectorAll('.wt-card:not(.locked)').forEach(b=>b.onclick=()=>{pick=b.dataset.id;close('play')}),btns:[{k:'x',label:'Close'}]});
  if(k==='play'&&pick)return play(pick)}
 const sfxSafe=()=>{try{sfx('tap')}catch(e){}};

 async function play(id){const c=BY[id];if(!c||!unlocked(id))return false;
  const go=await scene(c,c.intro,{intro:true});if(go!=='go')return open();
  return start(c)}
 function start(c){const opp=c.rival.length;const slots=setup.slots.map((x,i)=>({...x,type:i===0?'human':i<=opp?'ai':'off',name:i===0?x.name:i<=opp?c.rival[i-1]:x.name}));
  const cash=setup.cash;setup.cash=1500;
  try{startFromSetup(document.querySelector('#pane')||document.body,slots,{tour:c.id,...((()=>{try{const k=window.SkylineTourSkins&&SkylineTourSkins.key(c.id);return k?{theme:k}:{}}catch(e){return {}}})()),mode:'timed',rounds:c.rounds,ffa:true,ffa2:true,perks:false,minigames:false,events2:false})}finally{setup.cash=cash}
  try{setTimeout(()=>{try{toast(`${c.flag} ${c.city}: ${c.goal}`)}catch(e){}},1400)}catch(e){}return true}

 // ---------- entry: Game Modes → World Tour ----------
 function addEntry(list){if(!list||list.querySelector('#qTour'))return;const b=document.createElement('button');b.type='button';b.id='qTour';b.className='hd-gm-item';
  const t=T(),n=CH.filter(c=>t.cleared[c.id]).length;b.innerHTML=`<span class="ic" aria-hidden="true">🌍</span><span class="tx"><b>World Tour</b><small>Story · ${n} / ${CH.length} cities</small></span>`;b.onclick=()=>open();list.prepend(b)}
 let wtPending=false;new MutationObserver(()=>{if(wtPending)return;wtPending=true;setTimeout(()=>{wtPending=false;document.querySelectorAll('.hd-gm-list').forEach(addEntry)},120)}).observe(document.documentElement,{childList:true,subtree:true});

 const css=document.createElement('style');css.textContent=`
 .wt-scene{max-width:min(620px,94vw)!important}
 .wt-head{display:flex;align-items:center;gap:12px;margin-bottom:10px}.wt-head .wt-flag{font-size:34px}.wt-head small{display:block;font:800 11px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#c9b17a}.wt-head b{font:900 22px system-ui;color:#fff3d6}
 .wt-line{display:flex;gap:12px;align-items:flex-end;margin:4px 0 8px}.wt-line.r{flex-direction:row-reverse}
 .wt-line img{width:64px;height:64px;border-radius:50%;border:3px solid #e2b54a;flex:none;background:#10283f}.wt-line.r img{border-color:#7fb3ff}
 .wt-bub{position:relative;background:#fff7e3;color:#2a1a05;border-radius:16px;padding:10px 14px;box-shadow:0 6px 18px #0006;max-width:78%}.wt-line.r .wt-bub{background:#e7f0ff;color:#0d2236}
 .wt-bub em{display:block;font:800 12px system-ui;font-style:normal;opacity:.7}.wt-bub p{margin:2px 0 0;font:600 15px/1.35 system-ui}
 .wt-goal{margin-top:8px;padding:8px 12px;border-radius:12px;background:#f2c45722;border:1px solid #f2c45788;color:#fff3d6;font:600 14px system-ui}.wt-goal b{color:#f2c457;margin-right:6px}
 .wt-res{margin-top:6px;text-align:center}.wt-res .wt-stars{font-size:34px;color:#f2c457;letter-spacing:4px}.wt-res ul{list-style:none;padding:0;margin:6px 0;text-align:left;display:inline-block}.wt-res li{color:#b9c6d6;font:600 14px system-ui;margin:3px 0}.wt-res li.ok{color:#8be3a6}
 .wt-coins{font:900 18px system-ui;color:#f2c457}
 .wt-map{max-width:min(860px,96vw)!important}
 .wt-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:8px}
 .wt-card{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px;border-radius:14px;border:1px solid #ffffff22;background:#ffffff0d;color:#fff;cursor:pointer}
 .wt-card .wt-num{position:absolute;left:8px;top:6px;font:800 11px system-ui;color:#c9b17a}.wt-card .wt-flag{font-size:26px}.wt-card b{font:800 14px system-ui}.wt-card small{font:600 11px system-ui;color:#b9c6d6}.wt-card .wt-stars{color:#f2c457;letter-spacing:2px}
 .wt-card.done{border-color:#f2c45788}.wt-card.locked{opacity:.45;cursor:default}
 @media(max-height:460px){.wt-line img{width:50px;height:50px}.wt-bub p{font-size:14px}.wt-grid{gap:6px}.wt-card{padding:6px 4px}
 .wt-card[style*="--wa"]{background:linear-gradient(180deg,color-mix(in srgb,var(--wb) 70%,transparent),#ffffff0a);border-color:color-mix(in srgb,var(--wa) 45%,transparent);overflow:hidden}
 .wt-card[style*="--wa"]::after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--wp)}.wt-card .wt-flag{font-size:22px}}`;
 document.head.appendChild(css);


 // In-match goal card (owner request 12 Dec 2026): what this chapter asks for, live progress, the early-star round,
 // and a notice when the goal is reached. Sits under the player cards on the left.
 function prog(c,m){const own=g=>GROUPS[g].filter(i=>G.own[i].o===m.id).length,n=g=>GROUPS[g].length;
  switch(c.id){
   case 'nairobi':{const k=Math.min(3,streetsOwned(m.id));return{have:k,need:3,txt:k+' / 3 streets'}}
   case 'lagos':{const k=Math.min(2,bestSet(m.id));return{have:k,need:2,txt:k+' / 2 matching'}}
   case 'tokyo':{const k=SETS().reduce((a,g)=>{const o=GROUPS[g].filter(i=>G.own[i].o===m.id).length;return o/GROUPS[g].length>a.r?{r:o/GROUPS[g].length,o,n:GROUPS[g].length}:a},{r:-1,o:0,n:3});return{have:k.o===k.n?1:0,need:1,txt:k.o+' / '+k.n+' of a set'}}
   case 'mumbai':{const h=Math.min(3,allHouses(m.id));return{have:h,need:3,txt:h+' / 3 houses'}}
   case 'brazil':{const r=Math.min(300,Math.round(rentIn(m)));return{have:r,need:300,txt:'SC '+r+'M / 300M rent'}}
   case 'paris':{const k=Math.min(2,lvl3(m.id));return{have:k,need:2,txt:k+' / 2 at level 3'}}
   case 'london':case 'newyork':{const k=ownsAny(m.id,c.g)?1:0;return{have:k,need:1,txt:k?'Street owned · now finish first':'0 / 1 owned',winNeeded:1}}
   default:{const k=own(c.g);return{have:k,need:n(c.g),txt:k+' / '+n(c.g)+' owned'}}}}
 const hit=new WeakMap();
 function hudTick(){try{
  let el=document.getElementById('wtGoal');const c=G&&G.set&&!G.online&&BY[G.set.tour],m=c&&me();
  const ui=document.getElementById('ui');if(!c||!m||G.over||(ui&&ui.hidden)){if(el)el.hidden=true;return}
  if(!el){el=document.createElement('button');el.type='button';el.id='wtGoal';el.onclick=()=>{try{toast(`${c.city} goal: ${c.goal}. Stars: goal, win the match, goal by round ${Math.ceil(c.rounds*2/3)}.`)}catch(e){}};document.body.appendChild(el)}
  const P=prog(c,m),met=!!(c.pre||c.done)(m,false)||(!P.winNeeded&&P.have>=P.need),early=Math.ceil(c.rounds*2/3),late=!met&&G.round>early;
  if(met&&!hit.get(G)){hit.set(G,1);el.classList.add('pop');setTimeout(()=>el.classList.remove('pop'),1600);try{toast(P.winNeeded?'Goal set up! Now finish first to clear '+c.city+'.':'★ Goal reached! '+c.city+' is cleared when the match ends.');sfx&&sfx('win')}catch(e){}}
  const pct=Math.max(0,Math.min(100,P.have/P.need*100));
  const html=`<span class="wg-top"><span class="wg-flag">${c.flag}</span><span class="wg-lbl">${met?(P.winNeeded?'NOW FINISH FIRST':'GOAL REACHED'):'CITY GOAL'}</span></span><b>${esc2(c.goal)}</b><span class="wg-bar"><i style="width:${met?100:pct}%"></i></span><small>${esc2(met&&!P.winNeeded?'✓ Done · win the match for ★★':P.txt)}${met?'':late?' · early ★ missed':' · ★ by round '+early}</small>`;
  if(el.dataset.h!==html){el.innerHTML=html;el.dataset.h=html}
  el.classList.toggle('met',met);el.setAttribute('aria-label',`City goal: ${c.goal}. ${P.txt}.`);
  const ro=document.getElementById('roster'),ra=document.getElementById('radio'),rr=ro&&ro.getBoundingClientRect(),limit=(ra&&!ra.hidden&&ra.offsetParent?ra.getBoundingClientRect().top:(document.getElementById('round')||{getBoundingClientRect:()=>({top:innerHeight})}).getBoundingClientRect().top)-8;
  el.style.top=Math.round((rr&&rr.height?rr.bottom:62)+8)+'px';el.hidden=false;
  el.classList.toggle('slim',el.getBoundingClientRect().bottom>limit)}catch(e){}}
 if(typeof renderRoster==='function'){const _r=renderRoster;renderRoster=function(){const x=_r.apply(this,arguments);hudTick();return x}}
 setInterval(hudTick,1200);addEventListener('resize',hudTick);
 {const st=document.createElement('style');st.textContent=`
 #wtGoal{position:fixed;left:max(16px,env(safe-area-inset-left,0px));width:190px;z-index:30;display:grid;gap:3px;text-align:left;padding:8px 10px 9px;border-radius:16px;background:rgba(11,20,36,.9);border:1px solid rgba(242,196,87,.45);color:#f4f6fb;box-shadow:0 6px 18px rgba(0,0,0,.35);font:600 11px system-ui;cursor:pointer;transition:transform .25s,border-color .3s}
 #wtGoal[hidden]{display:none}
 #wtGoal .wg-top{display:flex;align-items:center;gap:6px}#wtGoal .wg-flag{font-size:13px;line-height:1}
 #wtGoal .wg-lbl{font:800 9.5px system-ui;letter-spacing:.12em;color:#f2c457}
 #wtGoal b{font:800 12.5px/1.2 system-ui;color:#fff;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
 #wtGoal .wg-bar{display:block;height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;justify-items:start}
 #wtGoal .wg-bar i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#d9a845,#f4d28b);justify-self:start;transition:width .5s}
 #wtGoal small{font:600 10.5px system-ui;color:#c9d3e2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #wtGoal.met{border-color:#4fd58a}#wtGoal.met .wg-lbl{color:#6ee7a0}#wtGoal.met .wg-bar i{background:linear-gradient(90deg,#2fbf71,#7ff0b0)}
 #wtGoal.pop{transform:scale(1.06)}
 #wtGoal.slim{padding:6px 10px}#wtGoal.slim .wg-top,#wtGoal.slim .wg-bar{display:none}#wtGoal.slim b{-webkit-line-clamp:1;font-size:11.5px}
 html.light #wtGoal{background:rgba(255,255,255,.95);color:#13284a;border-color:rgba(201,150,40,.55)}html.light #wtGoal b{color:#13284a}html.light #wtGoal small{color:#4c5d78}html.light #wtGoal .wg-bar{background:#e3e7ef}
 @media (prefers-reduced-motion:reduce){#wtGoal,#wtGoal .wg-bar i{transition:none}#wtGoal.pop{transform:none}}`;document.head.appendChild(st)}
 window.SkylineWorldTour=Object.freeze({CH,open,play,start,score,unlocked,prog,hud:hudTick,progress:()=>JSON.parse(JSON.stringify(T()))});
})();
