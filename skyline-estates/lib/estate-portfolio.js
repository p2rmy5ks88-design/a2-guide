/* Estate Portfolio (2 Dec 2026): Portfolio leads with the permanent collection.
   - Collection-first page: estate header, next best upgrade, district grid, property sheet,
     current-match card (only when a match is saved), earnings ledger, weekly estate challenge, milestones.
   - The older match-report Portfolio stays one tap away ("Match & detail views").
   - Rarity upgrades still go through upgradeCollection (saved SC + career wins); nothing here is a purchase.
   - In-match effects live in game.html (rent, set bonus, mastery, Mythic perks) so online play stays audited. */
(()=>{'use strict';
const RCO=['#9ea9b6','#3d9aff','#b852f4','#e4b74e','#f07abf'],RNAME=['Common','Rare','Epic','Legendary','Mythic'];
const BOOST=[0,0,5,10,15,25],MBOOST=[0,0,3,5],MNAME=['','Bronze','Silver','Gold'],MNEED=[0,3,8,15];
const PERKS={1:['🎲','Extra re-roll','+1 dice re-roll each match (3 at most in total)'],2:['🍀','Lucky Pass','Stay out of the Lockup one more time (2 at most)'],3:['💰','Payday +5%','+5% on every Start payday (+15% at most from deeds)']};
const MILESTONES=[{n:5,coins:5000,title:'Mythic Investor'},{n:10,coins:10000,title:'Skyline Baron'},{n:15,coins:20000,title:'Harbour Magnate'},{n:22,coins:50000,title:'Skyline Legend'}];
const WEEK_TARGET=5,WEEK_COINS=4000;
const F=n=>window.SkylineCurrency?SkylineCurrency.formatCash(n):'SC '+n+'M';
const E=s=>typeof esc==='function'?esc(s):String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const city=()=>typeof setup!=='undefined'&&CITY_DATA[setup.city]?setup.city:Object.keys(CITY_DATA)[0];
const mLevel=n=>n>=MNEED[3]?3:n>=MNEED[2]?2:n>=MNEED[1]?1:0;
let classic=false,openGroup=null,sheet=null;

function rows(c=city()){
 const C=CITY_DATA[c],owned=new Set(PREF.estateOwned?.[c]||[]),favs=PREF.estateFavourites?.[c]||[];
 return PROP_IDX.map((i,k)=>{const st=SkylineCollectionSC.status('estate',i,c),games=PREF.estateMastery?.[c]?.[i]|0;
  return{i,k,name:C.props[k][0],g:SQ[i].g,gname:C.gname[SQ[i].g],col:GC[SQ[i].g]||'#888',lv:st.level,st,collected:st.owned||owned.has(i),
   games,ml:mLevel(games),perk:st.level===5?(PREF.estatePerk?.[c]?.[i]|0):0,fav:favs.includes(i),hotel:SQ[i].r[5],base:SQ[i].r[0],houseCost:SQ[i].h}});
}
const groups=R=>Object.keys(GROUPS).filter(g=>R.some(r=>r.g===g)).map(g=>({g,name:R.find(r=>r.g===g).gname,col:GC[g],rows:R.filter(r=>r.g===g)}));
// For the player card: 0 = not collected, 1-5 = rarity, plus mastery 0-3, in street order. districts() turns that back into the page's own numbers.
const cardData=()=>{const R=rows();return{l:R.map(r=>r.collected?r.lv:0),m:R.map(r=>r.collected?r.ml:0)}};
function districts(e){const c=city(),C=CITY_DATA[c],R=PROP_IDX.map((i,k)=>{const l=e.l[k]|0;return{g:SQ[i].g,name:C.props[k][0],lv:l,collected:l>0,bonus:l?BOOST[l]+MBOOST[e.m[k]|0]:0}}),col=R.filter(r=>r.collected),myth=col.filter(r=>r.lv===5).length,avg=a=>a.length?Math.round(a.reduce((n,r)=>n+r.bonus,0)/a.length):0;
 return{total:R.length,have:col.length,ms:e.ms|0,evo:window.SkylineStreetEvolution&&e.evo!=null?[1,2,3,4,5,6,7,8].map(n=>({n,on:!!((e.evo|0)>>(n-1)&1)})):[],myth,avg:avg(col),title:MILESTONES.filter(m=>myth>=m.n).pop()?.title||'',list:Object.keys(GROUPS).map(g=>({g,name:C.gname[g],col:GC[g],rows:R.filter(r=>r.g===g)})).filter(d=>d.rows.length).map(d=>{const h=d.rows.filter(r=>r.collected);return{...d,have:h.length,avg:avg(h),set:setBonus(d)}})}}
window.SkylineEstateCard={data:cardData,districts,colours:RCO,names:RNAME};
const setBonus=d=>d.rows.every(r=>r.lv>=3);
const gain=(r,to)=>Math.round(r.hotel*(BOOST[to]-BOOST[r.lv])/100);
function bestUpgrade(R){const ready=R.filter(r=>r.st.ready);if(!ready.length)return null;return ready.sort((a,b)=>gain(b,b.lv+1)/b.st.price-gain(a,a.lv+1)/a.st.price||a.lv-b.lv)[0]}
function blocker(R){
 const col=R.filter(r=>r.collected),open=col.filter(r=>r.lv<5);
 if(!col.length)return{title:'Start your collection',text:'Buy streets in any Skyline International match. Every street you own joins your estate for good.'};
 if(!open.length)return col.length===R.length?{title:'Estate complete',text:'All '+R.length+' streets are Mythic. Every match starts with your full estate bonus.',done:true}:{title:'Every collected street is Mythic',text:'Own the other '+(R.length-col.length)+' streets in a match to collect and upgrade them.'};
 const r=open.sort((a,b)=>(a.st.winsNeeded||0)-(b.st.winsNeeded||0)||a.st.price-b.st.price)[0];
 return{title:'Next: '+r.name+' → '+RNAME[r.lv],text:r.st.reason||'Not ready yet.',row:r};
}
function maxCost(R){let sc=0;for(const r of R)if(r.collected)for(let l=r.lv+1;l<=5;l++)sc+=SkylineCollectionSC.cost(l,'estate')||0;return sc}
function weekKey(d=new Date()){const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y=t.getUTCFullYear(),w=Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7);return y+'-W'+w}
function weekly(){const key=weekKey(),gs=Object.keys(GROUPS);let w=PREF.estateWeek;if(!w||w.key!==key){const n=+key.split('W')[1]||0;w={key,g:gs[n%gs.length],count:0,claimed:false};PREF.estateWeek=w}return w}
const badge=lv=>`<span class="ep2-rar" style="--r:${RCO[lv-1]}">${RNAME[lv-1]}</span>`;
const medal=ml=>ml?`<img class="ep2-medal m${ml}" src="items/board/medal-${ml}.webp" alt="${MNAME[ml]} mastery" title="${MNAME[ml]} mastery">`:'';
const chip=r=>`<i class="ep2-chip${r.collected?'':' missing'}" style="--r:${RCO[r.lv-1]}" aria-hidden="true">${r.collected?r.lv===5?'♛':r.lv:''}</i>`;

function page(T){
 const c=city(),R=rows(c),D=groups(R),col=R.filter(r=>r.collected),myth=R.filter(r=>r.lv===5).length,avg=col.length?Math.round(col.reduce((n,r)=>n+BOOST[r.lv]+MBOOST[r.ml],0)/col.length):0;
 const score=R.reduce((n,r)=>n+(r.collected?r.lv:0),0),best=bestUpgrade(R),bl=best?null:blocker(R),wins=careerWins(),saved=typeof loadSave==='function'?loadSave():null;
 const title=PREF.estateTitle?`<span class="ep2-title">${E(PREF.estateTitle)}</span>`:'';
 const favs=R.filter(r=>r.fav).slice(0,3);
 const head=`<section class="ep2-head" style="--bg:url('${E(typeof cityPhoto==='function'&&cityPhoto(c)||'photos/skyline.jpg')}')"><div class="ep2-head-text"><span class="ep2-kicker">My Estate · ${E(CITY_DATA[c].name)}</span><h2>My Estate ${title}</h2>
  <div class="ep2-score" aria-label="Estate progress ${score} of ${R.length*5} rarity points"><span style="width:${Math.round(score/(R.length*5)*100)}%"></span></div><small>${score} / ${R.length*5} rarity points toward a fully Mythic city</small>
  ${favs.length?`<div class="ep2-spot">${favs.map(r=>`<button type="button" data-ep-prop="${r.i}">★ ${E(r.name)}</button>`).join('')}</div>`:''}</div>
  <div class="ep2-stats"><div><b>${col.length}<em>/${R.length}</em></b><span>Collected</span></div><div><b>${myth}<em>/${R.length}</em></b><span>Mythic</span></div><div><b>+${avg}%</b><span>Avg rent bonus</span></div></div>
  <button type="button" class="ep2-share" data-ep-share aria-label="Share my estate">Share ↗</button></section>`;
 const next=best?`<section class="ep2-next"><div class="ep2-next-info"><span class="ep2-kicker">Best next upgrade</span><h3>${E(best.name)} <small>${E(best.gname)}</small></h3>
  <p>${badge(best.lv)} → ${badge(best.lv+1)} · Rent +${BOOST[best.lv]}% → <b>+${BOOST[best.lv+1]}%</b> · Tower rent ${F(Math.round(best.hotel*(1+BOOST[best.lv]/100)))} → <b>${F(Math.round(best.hotel*(1+BOOST[best.lv+1]/100)))}</b>${best.lv+1===5?' · plus Mythic extras':''}</p></div>
  <div class="ep2-next-act"><button type="button" class="ep2-go" data-ep-upgrade="${best.i}">Upgrade · ${F(best.st.price)}</button><button type="button" class="ep2-ghost" data-ep-prop="${best.i}">Details</button><small>${R.filter(r=>r.st.ready).length} upgrade${R.filter(r=>r.st.ready).length===1?'':'s'} ready</small></div></section>`
  :`<section class="ep2-next${bl.done?' done':''}"><div class="ep2-next-info"><span class="ep2-kicker">${bl.done?'Estate':'Upgrades'}</span><h3>${E(bl.title)}</h3><p>${E(bl.text)}</p></div>${bl.row?`<div class="ep2-next-act"><button type="button" class="ep2-ghost" data-ep-prop="${bl.row.i}">See ${E(bl.row.name)}</button></div>`:''}</section>`;
 const left=maxCost(R),maxLine=col.length&&left?`<p class="ep2-maxline">Max every collected street: <b>${F(left)}</b> · needs ${ESTATE_UPGRADE[5].wins} career wins (you have ${wins}) · gives up to <b>+25% rent</b> on each.</p>`:'';
 const mile=PREF.estateMilestones?.[c]||[];
 const miles=`<section class="ep2-miles" aria-label="Estate milestones">${MILESTONES.map(m=>{const got=mile.includes(m.n),ready=!got&&myth>=m.n;return `<div class="ep2-mile${got?' got':ready?' ready':''}"><b>${m.n} Mythic</b><span>${E(m.title)} · ${nfmtSafe(m.coins)} Coins</span>${ready?`<button type="button" data-ep-mile="${m.n}">Claim</button>`:got?'<em>✓ Claimed</em>':`<em>${Math.min(myth,m.n)}/${m.n}</em>`}</div>`}).join('')}</section>`;
 const grid=`<section class="ep2-districts"><header><h3>Districts</h3><p>Tap a district for its streets. Epic or better on every street = <b>set bonus</b>: the first house there costs half in each match.</p></header><div class="ep2-grid">${D.map(d=>{const have=d.rows.filter(r=>r.collected).length,sb=setBonus(d);return `<button type="button" class="ep2-district${openGroup===d.g?' open':''}" style="--g:${d.col}" data-ep-group="${E(d.g)}" aria-expanded="${openGroup===d.g}"><span class="ep2-dname">${E(d.name)}</span><span class="ep2-chips">${d.rows.map(chip).join('')}</span><span class="ep2-dstate${sb?' on':''}">${sb?'Set bonus ✓':have<d.rows.length?have+'/'+d.rows.length+' collected':'Set bonus at Epic'}</span></button>`}).join('')}</div>
  ${openGroup&&D.find(d=>d.g===openGroup)?`<div class="ep2-streets">${D.find(d=>d.g===openGroup).rows.map(r=>`<button type="button" class="ep2-street" data-ep-prop="${r.i}" style="--r:${RCO[r.lv-1]}"><b>${E(r.name)}${r.fav?' ★':''}</b><span>${r.collected?badge(r.lv)+medal(r.ml)+(window.SkylineBuildingMastery?.plaque(c,r.i)||'')+(r.st.ready?' <em class="ep2-ready">Upgrade ready</em>':''):'<em>Not collected yet</em>'}</span><small>Rent +${BOOST[r.lv]+MBOOST[r.ml]}% · tower ${F(Math.round(r.hotel*(1+(BOOST[r.lv]+MBOOST[r.ml])/100)))}</small></button>`).join('')}</div>`:''}</section>`;
 let match='';
 if(saved&&!saved.over){try{const me=saved.players.find(p=>!p.ai),e=captureEstate(saved,me);match=`<section class="ep2-match"><div><span class="ep2-kicker">Current match · round ${e.round}</span><h3>${F(e.cash)} cash · ${F(e.netWorth)} net worth · ${e.rows.filter(r=>r.owned).length} properties</h3></div><div class="ep2-match-act"><button type="button" class="ep2-ghost" data-ep-manage>Manage match buildings ↗</button><button type="button" class="ep2-ghost" data-ep-classic>Match details</button></div></section>`}catch(e){}}
 const L=PREF.estateLedger||{},J=PREF.estateJournal?.history||[],w=weekly(),wg=D.find(d=>d.g===w.g);
 const topI=L.byProp?Object.entries(L.byProp).sort((a,b)=>b[1]-a[1])[0]:null,top=topI?R.find(r=>r.i===+topI[0]):null;
 const earn=`<section class="ep2-earn"><div class="ep2-ledger"><h3>What your estate earned</h3>${L.n?`<dl><div><dt>Rent collected</dt><dd>${F(L.rent|0)}</dd></div><div><dt>Rarity &amp; mastery bonus</dt><dd>${F(L.bonus|0)}</dd></div><div><dt>Top earner</dt><dd>${top?E(top.name):'—'}</dd></div><div><dt>Matches recorded</dt><dd>${J.length}</dd></div></dl>`:`<p>Rent you collect from now on, and how much of it came from your estate bonus, is tracked here.</p>`}</div>
  <div class="ep2-week"><span class="ep2-kicker">Weekly estate challenge</span><h3>Collect rent in ${E(wg?wg.name:'any district')} ${WEEK_TARGET} times</h3><div class="ep2-score"><span style="width:${Math.min(100,w.count/WEEK_TARGET*100)}%"></span></div><small>${Math.min(w.count,WEEK_TARGET)} / ${WEEK_TARGET} this week · ${nfmtSafe(WEEK_COINS)} Coins</small>${w.count>=WEEK_TARGET&&!w.claimed?'<button type="button" class="ep2-go" data-ep-week>Claim reward</button>':w.claimed?'<em>✓ Claimed — new challenge next week</em>':''}</div></section>`;
 T.innerHTML=`<div class="ep2" data-estate-portfolio>${head}${window.SkylineStreetEvolution?.strip(c)||''}${next}${maxLine}${match}${grid}${miles}${earn}<p class="ep2-foot"><button type="button" class="ep2-link" data-ep-classic>Match &amp; detail views →</button></p><div class="ep2-status" role="status" aria-live="polite"></div></div>`;
 wire(T);
}
function nfmtSafe(n){return typeof nfmt==='function'?nfmt(n):Number(n).toLocaleString('en-US')}
function status(T,msg){const s=T.querySelector('.ep2-status');if(s)s.textContent=msg}
function rerender(){const T=document.querySelector('#pane');if(T&&typeof setup!=='undefined'&&setup.tab==='portfolio')panePortfolio(T);if(sheet)openSheet(sheet.i,true)}
function wire(T){
 T.querySelectorAll('[data-ep-prop]').forEach(b=>b.onclick=()=>openSheet(+b.dataset.epProp));
 T.querySelectorAll('[data-ep-upgrade]').forEach(b=>b.onclick=()=>upgrade(+b.dataset.epUpgrade,b));
 T.querySelectorAll('[data-ep-group]').forEach(b=>b.onclick=()=>{openGroup=openGroup===b.dataset.epGroup?null:b.dataset.epGroup;panePortfolio(T);T.querySelector('.ep2-streets')?.scrollIntoView({block:'nearest',behavior:'smooth'})});
 T.querySelectorAll('[data-ep-classic]').forEach(b=>b.onclick=()=>showClassic(true));
 T.querySelector('[data-ep-manage]')?.addEventListener('click',()=>window.SkylinePortfolioManageMatchBuildings?.());
 T.querySelectorAll('[data-ep-mile]').forEach(b=>b.onclick=()=>claimMile(+b.dataset.epMile));
 T.querySelector('[data-ep-week]')?.addEventListener('click',claimWeek);
 T.querySelector('[data-ep-share]')?.addEventListener('click',share);
}
async function upgrade(i,btn){
 const c=city(),st=SkylineCollectionSC.status('estate',i,c),name=CITY_DATA[c].props[PROP_IDX.indexOf(i)][0];if(!st.ready){toast(st.reason||'Not ready');return}
 if(btn)btn.disabled=true;
 const to=st.level+1,ans=await modal({html:`<div class="mh">Upgrade ${E(name)} to ${RNAME[to-1]}?</div><p>Costs <b>${F(st.price)}</b> of saved Skyline Cash (you have ${F(st.balance)}). Rent on this street becomes <b>+${BOOST[to]}%</b> in every future match${to===5?', and owning it unlocks the Mythic extras and your Mythic perk choice':''}. Coins are not used.</p>`,btns:[{k:'no',label:'Cancel'},{k:'yes',label:'Upgrade',primary:true}]});
 if(ans!=='yes'){if(btn&&btn.isConnected)btn.disabled=false;return}
 try{const r=await upgradeCollection('estate',i,st.level,c);try{refreshCoins()}catch{}try{railProfile()}catch{}
  try{window.SkylineFeel?.haptic?.('buy')}catch{}
  toast(`${name} is now ${RNAME[r.to-1]}!`);rerender();if(r.to===5)celebrate(i);
 }catch(e){if(btn&&btn.isConnected)btn.disabled=false;toast(e.message||String(e))}
}
function celebrate(i){const el=document.createElement('div');el.className='ep2-crown';el.setAttribute('aria-hidden','true');el.innerHTML='<b>♛</b><span>Mythic!</span>';document.body.append(el);setTimeout(()=>el.remove(),2200);if(!sheet)openSheet(i)}
function claimMile(n){const c=city(),m=MILESTONES.find(x=>x.n===n),myth=rows(c).filter(r=>r.lv===5).length;PREF.estateMilestones=PREF.estateMilestones||{};const got=PREF.estateMilestones[c]=PREF.estateMilestones[c]||[];
 if(!m||got.includes(n)||myth<n)return;got.push(n);PREF.estateTitle=m.title;addCoins(m.coins,'Estate milestone: '+m.title);savePref();toast(`${m.title}! +${nfmtSafe(m.coins)} Coins`);rerender()}
function claimWeek(){const w=weekly();if(w.claimed||w.count<WEEK_TARGET)return;w.claimed=true;addCoins(WEEK_COINS,'Weekly estate challenge');savePref();toast(`Weekly estate challenge complete! +${nfmtSafe(WEEK_COINS)} Coins`);rerender()}
function toggleFav(i){const c=city();PREF.estateFavourites=PREF.estateFavourites||{};let f=PREF.estateFavourites[c]||[];f=f.includes(i)?f.filter(x=>x!==i):[i,...f].slice(0,3);PREF.estateFavourites[c]=f;savePref();rerender()}
function choosePerk(i,k){const c=city();if(propertyRarity(c,i)!==5||!PERKS[k])return;PREF.estatePerk=PREF.estatePerk||{};PREF.estatePerk[c]=PREF.estatePerk[c]||{};PREF.estatePerk[c][i]=k;savePref();toast(PERKS[k][1]+' chosen. It applies from your next match.');rerender()}

function openSheet(i,refresh){
 const c=city(),r=rows(c).find(x=>x.i===i);if(!r)return;
 let el=document.querySelector('#ep2Sheet');const focusBack=refresh?sheet?.back:document.activeElement,keep=refresh&&el&&el.contains(document.activeElement)?[...document.activeElement.attributes].map(a=>a.name).find(n=>n.startsWith('data-ep-')):null,keepVal=keep?document.activeElement.getAttribute(keep):null;
 if(!el){el=document.createElement('div');el.id='ep2Sheet';el.className='ep2-sheet-wrap';document.body.append(el)}
 sheet={i,back:focusBack};
 const ladder=[1,2,3,4,5].map(l=>{const req=ESTATE_UPGRADE[l],cost=l>1?SkylineCollectionSC.cost(l,'estate'):0;return `<li class="${l===r.lv?'cur':l<r.lv?'done':l===r.lv+1?'next':''}" style="--r:${RCO[l-1]}"><span class="ep2-step">${l===5?'♛':l}</span><div><b>${RNAME[l-1]}</b><small>${l===1?'Starting level':F(cost)+' · '+req.wins+' career win'+(req.wins===1?'':'s')}</small></div><div class="ep2-eff"><b>${BOOST[l]?'+'+BOOST[l]+'% rent':'Base rent'}</b><small>Tower ${F(Math.round(r.hotel*(1+BOOST[l]/100)))}</small>${l===5?'<small class="ep2-myth">+1 re-roll · Rent Shield · Mythic perk</small>':''}</div></li>`}).join('');
 const nextM=r.ml<3?MNEED[r.ml+1]:null;
 const perk=r.lv===5?`<section class="ep2-perk"><h4>Mythic perk for this street</h4><p>Pick one. It works in matches while you own this street unmortgaged, and stacks with your other Mythic streets.</p><div class="ep2-perks" role="radiogroup" aria-label="Mythic perk">${Object.entries(PERKS).map(([k,p])=>`<button type="button" role="radio" aria-checked="${r.perk===+k}" class="${r.perk===+k?'on':''}" data-ep-perk="${k}"><span>${p[0]}</span><b>${p[1]}</b><small>${p[2]}</small></button>`).join('')}</div></section>`:'';
 el.innerHTML=`<div class="ep2-scrim" data-ep-close></div><section class="ep2-sheet" role="dialog" aria-modal="true" aria-labelledby="ep2SheetTitle" style="--g:${r.col}">
  <header><div><span class="ep2-kicker">${E(r.gname)}</span><h3 id="ep2SheetTitle">${E(r.name)} ${badge(r.lv)} ${medal(r.ml)}</h3></div><button type="button" class="ep2-star${r.fav?' on':''}" data-ep-fav aria-pressed="${r.fav}" aria-label="${r.fav?'Remove from':'Add to'} spotlight">★</button><button type="button" class="ep2-x" data-ep-close aria-label="Close">✕</button></header>
  <div class="ep2-sheet-body">
  ${r.collected?'':'<p class="ep2-note">Own this street in a match to collect it. Then you can upgrade it here.</p>'}
  <div class="ep2-upnow">${r.lv<5?`<div><b>${r.st.ready?'Ready to upgrade':'Not ready yet'}</b><small>${r.st.ready?'Next: '+RNAME[r.lv]+' · rent +'+BOOST[r.lv+1]+'% in every future match':E(r.st.reason)}</small></div><button type="button" class="ep2-go" data-ep-upgrade="${r.i}"${r.st.ready?'':' disabled'}>Upgrade · ${F(r.st.price)}</button>`:'<div><b>Max rarity ♛</b><small>+25% rent, +1 re-roll and Rent Shield every match you own it</small></div>'}</div>
  <ol class="ep2-ladder">${ladder}</ol>
  ${perk}
  <section class="ep2-mast"><h4>Mastery ${r.ml?MNAME[r.ml]:''} ${medal(r.ml)}</h4><p>Owned at the end of <b>${r.games}</b> match${r.games===1?'':'es'}. ${nextM?`${MNAME[r.ml+1]} at ${nextM}.`:'Top mastery reached.'} Silver adds +3% rent, Gold +5%, on top of rarity.</p><div class="ep2-score"><span style="width:${nextM?Math.min(100,r.games/nextM*100):100}%"></span></div>${window.SkylineBuildingMastery?.sheet(c,i)||''}</section>
  <ul class="ep2-rules"><li>Rarity, mastery and perks work in new matches with Collection perks on (the default house rule).</li><li>Mythic extras need a Mythic street you own and haven't mortgaged. Re-rolls cap at 3; the Rent Shield doesn't stack.</li><li>Upgrades are permanent. Buildings inside a match still use match cash.</li></ul>
  <p class="ep2-foot"><button type="button" class="ep2-link" data-ep-full>Full property details →</button></p>
  </div></section>`;
 const close=()=>{el.remove();const b=sheet?.back;sheet=null;try{b?.focus?.()}catch{}};
 el.querySelectorAll('[data-ep-close]').forEach(b=>b.onclick=close);
 el.querySelector('[data-ep-fav]').onclick=()=>toggleFav(i);
 el.querySelectorAll('[data-ep-upgrade]').forEach(b=>b.onclick=()=>upgrade(i,b));
 el.querySelectorAll('[data-ep-perk]').forEach(b=>b.onclick=()=>choosePerk(i,+b.dataset.epPerk));
 el.querySelector('[data-ep-full]').onclick=()=>{close();showClassic(true,r)};
 sheetClose=close;
 el.onkeydown=e=>{if(e.key==='Tab'){const n=[...el.querySelectorAll('button:not(:disabled)')].filter(x=>x.offsetWidth);if(!n.length)return;if(e.shiftKey&&document.activeElement===n[0]){n[n.length-1].focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===n[n.length-1]){n[0].focus();e.preventDefault()}}};
 if(!refresh)el.querySelector('.ep2-x').focus();else{const t=keep&&el.querySelector('['+keep+(keepVal?'="'+keepVal+'"':'')+']');(t||el.querySelector('.ep2-x')).focus()}
}
let sheetClose=null;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet&&sheetClose&&!document.querySelector('#modals')?.children.length){e.stopPropagation();sheetClose()}},true);
function showClassic(on,r){classic=!!on;const T=document.querySelector('#pane');if(!T)return;
 if(on&&r&&window.SkylinePortfolioNavigateDistrict){window.SkylinePortfolioNavigateDistrict(r.g);return}
 panePortfolio(T);T.scrollTop=0}

/* ---------- share image ---------- */
async function share(){
 const c=city(),R=rows(c),D=groups(R),cv=document.createElement('canvas');cv.width=1080;cv.height=1350;const x=cv.getContext('2d');
 const bg=x.createLinearGradient(0,0,0,1350);bg.addColorStop(0,'#0b2a3c');bg.addColorStop(1,'#071624');x.fillStyle=bg;x.fillRect(0,0,1080,1350);
 x.fillStyle='#efd095';x.font='800 30px system-ui,sans-serif';x.fillText('MY SKYLINE ESTATE · '+CITY_DATA[c].name.toUpperCase(),70,110);
 x.fillStyle='#fff8e6';x.font='800 66px system-ui,sans-serif';x.fillText((typeof myName==='function'&&myName()||'Player')+(PREF.estateTitle?' · '+PREF.estateTitle:''),70,190);
 const col=R.filter(r=>r.collected).length,myth=R.filter(r=>r.lv===5).length;x.font='700 36px system-ui,sans-serif';x.fillStyle='#bfe0dc';x.fillText(`${col}/${R.length} collected · ${myth} Mythic · ${D.filter(setBonus).length} set bonuses`,70,250);
 D.forEach((d,k)=>{const y=310+k*120;x.fillStyle='#ffffff12';x.fillRect(70,y,940,100);x.fillStyle=d.col;x.fillRect(70,y,12,100);x.fillStyle='#fff2d1';x.font='700 32px system-ui,sans-serif';x.fillText(d.name,105,y+60);
  d.rows.forEach((r,j)=>{const cx=600+j*130;x.fillStyle=r.collected?RCO[r.lv-1]:'#2a3b48';x.beginPath();x.roundRect?x.roundRect(cx,y+18,110,64,14):x.rect(cx,y+18,110,64);x.fill();x.fillStyle='#071624';x.font='800 26px system-ui,sans-serif';x.fillText(r.collected?(r.lv===5?'♛':RNAME[r.lv-1].slice(0,4)):'—',cx+16,y+60)})});
 x.fillStyle='#efd095';x.font='800 34px system-ui,sans-serif';x.fillText('Skyline Estates',70,1300);
 const blob=await new Promise(res=>cv.toBlob(res,'image/png'));if(!blob){toast('The image could not be created.');return}
 const file=new File([blob],'skyline-estate.png',{type:'image/png'}),text='My Skyline estate in Skyline Estates.';
 try{const C=window.Capacitor,n=C?.isNativePlatform?.()&&C.isPluginAvailable?.('SkylineShare')?C.Plugins.SkylineShare:null;
  if(n){const b64=await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(String(fr.result).split(',')[1]);fr.onerror=no;fr.readAsDataURL(file)});await n.shareImage({base64:b64,text});return}
  if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],text});return}
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Estate image saved.');
 }catch(e){if(e?.name!=='AbortError')toast('Sharing is unavailable right now.')}
}

/* ---------- Portfolio routing ---------- */
const previous=panePortfolio;
panePortfolio=function(T){
 if(classic){const r=previous.apply(this,arguments);try{if(!T.querySelector('.ep2-back')){const b=document.createElement('button');b.type='button';b.className='ep2-back';b.textContent='← Back to My Estate';b.onclick=()=>showClassic(false);T.prepend(b)}}catch{}return r}
 T.classList.remove('reference-surface');
 try{page(T)}catch(e){console.error('Estate portfolio:',e);classic=true;return previous.apply(this,arguments)}
};
const _homeTab=homeTab;homeTab=function(k){if(k!=='portfolio'||setup.tab!=='portfolio'){classic=false;openGroup=null}if(sheet){document.querySelector('#ep2Sheet')?.remove();sheet=null}return _homeTab.apply(this,arguments)};

/* ---------- match hooks (client only; rules live in game.html) ---------- */
// Mastery: every finished, tracked match where you end owning a street counts once (same receipt as token mastery).
if(typeof grantTokenMastery==='function'){const _g=grantTokenMastery;grantTokenMastery=function(g){const out=_g.apply(this,arguments);
 try{if(out&&g&&g.over&&!g.sim&&!['scatter','afterhours'].includes(g.set?.layout)){const me=g.players.find(p=>!p.ai&&(!g.online||p.uid===NET.me)),c=CITY_DATA[g.set?.city]?g.set.city:'skyline';if(me){PREF.estateMastery=PREF.estateMastery||{};const m=PREF.estateMastery[c]=PREF.estateMastery[c]||{};g.own.forEach((o,i)=>{if(o.o===me.id&&SQ[i].t==='prop')m[i]=Math.min(9999,(m[i]|0)+1)});savePref()}}}catch(e){}
 return out}}
// Rent receipt, earnings ledger and weekly challenge: offline/local matches where you collect rent.
{const _pay=pay;pay=async function(p,amt,to,kind){
 let note=null;
 try{if(kind==='rent'&&to&&amt>0&&G&&!G.sim&&!FAST&&!G.online&&typeof isLocalHuman==='function'){const i=p.pos,s=SQ[i];
  if(s?.t==='prop'&&G.own[i]?.o===to.id){const b=([0,0,.05,.1,.15,.25][estateTier(to,i)]||0)+([0,0,.03,.05][estateMastery(to,i)]||0),bonus=b?amt-Math.round(amt/(1+b)):0;
   if(isLocalHuman(to)){const L=PREF.estateLedger=PREF.estateLedger||{n:0,rent:0,bonus:0,byProp:{}};L.n++;L.rent+=amt;L.bonus+=bonus;L.byProp[i]=(L.byProp[i]|0)+amt;
    const w=weekly();if(!w.claimed&&s.g===w.g)w.count++;savePref()}
   if(bonus>0&&(isLocalHuman(to)||isLocalHuman(p)))note=`${to.name}’s estate bonus: +${fmt(bonus)} of that rent (${RNAME[estateTier(to,i)-1]}${estateMastery(to,i)>1?' · '+MNAME[estateMastery(to,i)]:''})`}}}catch(e){}
 const r=await _pay.apply(this,arguments);if(note)setTimeout(()=>toast(note),700);return r}}
// Rarity gems over owned streets on the classic 3D board.
if(typeof updateCell==='function'){const _u=updateCell;updateCell=function(i){const r=_u.apply(this,arguments);
 try{if(typeof S3==='undefined'||!S3?.strips?.[i]||SQ[i].t!=='prop'||!G)return r;const o=G.own[i],t=o.o>=0?estateTier(P(o.o),i):1,strip=S3.strips[i];S3.epGems=S3.epGems||[];let gem=S3.epGems[i];
  if(t<2||o.o<0){if(gem)gem.visible=false;return r}
  if(!gem||gem.tier!==t){if(gem&&gem.parent)gem.parent.remove(gem);const m=mat(RCO[t-1],{em:.55,spec:.9}),g=S3.geo||G0.geo;gem=new Node().at(strip.p[0],.3,strip.p[2]);gem.add(N(g.cone4,m,0,.1,0).sc(.15,.2,.15),N(g.cone4,m,0,-.1,0).sc(.15,.2,.15).rot(Math.PI,0,0));gem.tier=t;S3.dyn.add(gem);S3.epGems[i]=gem}
  gem.visible=true}catch(e){}return r}}

/* ---------- match setup: what your estate brings ---------- */
function estateSummary(){const R=rows(),col=R.filter(r=>r.collected);if(!col.length)return null;const D=groups(R),sets=D.filter(setBonus).length,myth=R.filter(r=>r.lv===5),perks=myth.filter(r=>r.perk).length,avg=Math.round(col.reduce((n,r)=>n+BOOST[r.lv]+MBOOST[r.ml],0)/col.length);
 const bits=['+'+avg+'% average rent on your '+col.length+' collected streets'];if(sets)bits.push(sets+' district set bonus'+(sets===1?'':'es'));if(myth.length)bits.push('Mythic extras (+1 re-roll, Rent Shield)'+(perks?' and '+perks+' Mythic perk'+(perks===1?'':'s'):''));return bits.join(' · ')}
if(typeof paneCustom==='function'){const _pc=paneCustom;paneCustom=function(T){const r=_pc.apply(this,arguments);try{const panel=[...T.querySelectorAll('.se-panel')].find(p=>/Ready to build/.test(p.querySelector('.se-card-title')?.textContent||''));if(panel&&!panel.querySelector('.ep2-setup')){const on=setup.rules?.perks!==false,sum=estateSummary();if(sum||!on){const d=document.createElement('div');d.className='ep2-setup';d.innerHTML='<div class="se-divider"></div><div class="se-card-title">Your estate</div><div class="se-sub">'+E(on?sum:'Collection perks are off, so your estate bonuses rest this match.')+'</div>';panel.append(d)}}}catch(e){}return r}}

/* ---------- styles ---------- */
const css=document.createElement('style');css.id='skyline-estate-portfolio';css.textContent=`
#title .ep2{display:flex;flex-direction:column;gap:12px;color:#eaf3f2;padding-bottom:12px}
#title .ep2 h2,#title .ep2 h3,#title .ep2 h4,.ep2-sheet h3,.ep2-sheet h4{margin:0;color:#fff6df;letter-spacing:normal;text-transform:none;font-family:inherit}
#title .ep2 .ep2-kicker,.ep2-sheet .ep2-kicker{display:block;color:#efd095;font:800 11px/1.2 system-ui,sans-serif;letter-spacing:.16em;text-transform:uppercase;margin-bottom:4px}
#title .ep2-head{position:relative;isolation:isolate;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:18px 22px;border:1px solid #dcb971;border-radius:20px;overflow:hidden;background:#123246;box-shadow:0 12px 30px #0006}
#title .ep2-head:before{content:"";position:absolute;inset:0;z-index:-2;background:var(--bg) center 55%/cover}
#title .ep2-head:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#071b2df0,#0c2439d0 55%,#0c243980)}
#title .ep2-head-text{flex:1 1 280px;min-width:0}
#title .ep2-head h2{font-size:clamp(22px,2.4vw,34px);line-height:1.1}
#title .ep2-title{display:inline-block;vertical-align:middle;margin-left:6px;padding:3px 10px;border-radius:999px;background:#efd09522;border:1px solid #efd095;color:#ffe3a6;font-size:12px;letter-spacing:.04em}
#title .ep2-score{height:8px;border-radius:8px;background:#ffffff1f;margin:10px 0 5px;overflow:hidden;max-width:520px}
#title .ep2-score span,.ep2-sheet .ep2-score span{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#c89b46,#ffe6a0)}
#title .ep2 small,.ep2-sheet small{color:#b9d3d3;font-size:12px}
#title .ep2-spot{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
#title .ep2-spot button{min-height:36px;padding:6px 12px;border-radius:999px;border:1px solid #efd09599;background:#0a1f30cc;color:#ffe1a0;font:700 12px system-ui,sans-serif}
#title .ep2-stats{display:flex;gap:8px}
#title .ep2-stats div{min-width:92px;padding:10px 12px;border:1px solid #bb965c;border-radius:13px;background:#071927e6;text-align:center}
#title .ep2-stats b{display:block;color:#f6d38c;font-size:24px;line-height:1}#title .ep2-stats b em{font-style:normal;font-size:13px;color:#d9c08a}
#title .ep2-stats span{display:block;margin-top:5px;color:#bed5d5;font-size:11px}
#title .ep2-share{position:absolute;top:12px;right:14px;min-height:36px;padding:6px 12px;border-radius:12px;border:1px solid #efd09599;background:#0a1f30cc;color:#ffe1a0;font:800 12px system-ui,sans-serif;cursor:pointer}
#title .ep2-next{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:14px 18px;border:1px solid #d6aa5a;border-radius:18px;background:linear-gradient(100deg,#1d4352,#10263a)}
#title .ep2-next.done{border-color:#f07abf;background:linear-gradient(100deg,#3b2346,#10263a)}
#title .ep2-next h3{font-size:19px}#title .ep2-next h3 small{font-weight:600}
#title .ep2-next p{margin:6px 0 0;color:#d7e8e6;font-size:13px;line-height:1.5}
#title .ep2-next-act{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#title .ep2 .ep2-go,.ep2-sheet .ep2-go{min-height:46px;padding:10px 18px;border:0;border-radius:14px;background:linear-gradient(#ffe39a,#d9a648);color:#2a1a05;font:900 14px system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 14px #0005}
#title .ep2 .ep2-go:disabled,.ep2-sheet .ep2-go:disabled{filter:grayscale(1);opacity:.5;cursor:default}
#title .ep2 .ep2-ghost{min-height:44px;padding:8px 14px;border:1px solid #bfa36f;border-radius:13px;background:#18354a;color:#f7d28d;font:800 13px system-ui,sans-serif;cursor:pointer}
#title .ep2 button:focus-visible,.ep2-sheet button:focus-visible{outline:3px solid #ffe2ab;outline-offset:2px}
#title .ep2-maxline{margin:-4px 4px 0;color:#bcd4d4;font-size:12.5px}#title .ep2-maxline b{color:#ffe1a0}
#title .ep2-match{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px 16px;border:1px solid #3d6a7d;border-radius:16px;background:#0d2739}
#title .ep2-match h3{font-size:15px}#title .ep2-match-act{display:flex;gap:8px;flex-wrap:wrap}
#title .ep2-districts{padding:14px;border:1px solid #36586b;border-radius:18px;background:linear-gradient(155deg,#112f40,#092335)}
#title .ep2-districts header p{margin:4px 0 10px;color:#a9c8cf;font-size:12.5px}#title .ep2-districts header b{color:#ffe1a0}
#title .ep2-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:9px}
#title .ep2-district{display:flex;flex-direction:column;gap:7px;align-items:flex-start;min-height:96px;padding:10px 12px;border:1px solid #43697b;border-left:6px solid var(--g);border-radius:14px;background:linear-gradient(145deg,#1b4353,#0b2536);color:#e7f3f2;text-align:left;cursor:pointer}
#title .ep2-district.open{border-color:#ebc678;border-left-color:var(--g);box-shadow:0 0 14px #e2bb6245}
#title .ep2-dname{font:800 13px/1.2 system-ui,sans-serif}
#title .ep2-chips{display:flex;gap:6px}
#title .ep2-chip,.ep2-sheet .ep2-chip{display:grid;place-items:center;width:34px;height:34px;border-radius:9px;background:var(--r);color:#081a28;font:900 13px system-ui,sans-serif;font-style:normal;box-shadow:inset 0 -3px 0 #0003,0 2px 6px #0006}
#title .ep2-chip.missing{background:#25394a;border:1px dashed #5c7a8c;box-shadow:none}
#title .ep2-dstate{font-size:11px;color:#a9c8cd}#title .ep2-dstate.on{color:#ffe1a0;font-weight:800}
#title .ep2-streets{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;margin-top:10px}
#title .ep2-street{display:flex;flex-direction:column;gap:4px;align-items:flex-start;min-height:44px;padding:10px 12px;border:1px solid #42667a;border-top:4px solid var(--r);border-radius:13px;background:#0d2a3b;color:#eef6f5;text-align:left;cursor:pointer}
#title .ep2-street b{font-size:14px}#title .ep2-street em{font-style:normal;font-size:12px;color:#9fbac3}#title .ep2-street .ep2-ready{color:#8ff0b8;font-weight:800}
#title .ep2-rar,.ep2-sheet .ep2-rar{display:inline-block;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--r) 25%,transparent);border:1px solid var(--r);color:#fff;font:800 11px/1.4 system-ui,sans-serif;vertical-align:middle}
#title .ep2-medal,.ep2-sheet .ep2-medal{margin-left:4px;width:20px;height:20px;object-fit:contain;vertical-align:middle}
#title .ep2-miles{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
#title .ep2-mile{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border:1px solid #36586b;border-radius:14px;background:#0c2435}
#title .ep2-mile b{color:#fff1cf;font-size:14px}#title .ep2-mile span{font-size:11.5px;color:#a9c8cf}#title .ep2-mile em{font-style:normal;font-size:12px;color:#d9c08a}
#title .ep2-mile.ready{border-color:#efd095;box-shadow:0 0 12px #efd09544}#title .ep2-mile.got{opacity:.75}
#title .ep2-mile button{margin-top:4px;min-height:40px;border:0;border-radius:11px;background:linear-gradient(#ffe39a,#d9a648);color:#2a1a05;font:900 13px system-ui,sans-serif;cursor:pointer}
#title .ep2-earn{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px}
#title .ep2-ledger,#title .ep2-week{padding:14px 16px;border:1px solid #36586b;border-radius:16px;background:#0c2435}
#title .ep2-ledger p{margin:6px 0 0;color:#a9c8cf;font-size:13px}
#title .ep2-ledger dl{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;margin:10px 0 0}
#title .ep2-ledger dt{font-size:11px;color:#a9c8cf}#title .ep2-ledger dd{margin:2px 0 0;font:800 16px system-ui,sans-serif;color:#ffe1a0}
#title .ep2-week h3{font-size:15px}#title .ep2-week em{display:block;margin-top:8px;font-style:normal;color:#8ff0b8;font-size:12.5px}#title .ep2-week .ep2-go{margin-top:8px}
#title .ep2-foot{margin:0;text-align:center}
#title .ep2 .ep2-link,.ep2-sheet .ep2-link{min-height:44px;padding:8px 14px;border:0;background:none;color:#f2cf86;font:800 13px system-ui,sans-serif;text-decoration:underline;cursor:pointer}
#title .ep2-status{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
#title .ep2-back{min-height:44px;margin:0 0 8px;padding:8px 16px;border:1px solid #d6aa5a;border-radius:13px;background:#18354a;color:#ffe1a0;font:800 13px system-ui,sans-serif;cursor:pointer}
.ep2-sheet-wrap{position:fixed;inset:0;z-index:35;display:flex;align-items:flex-end;justify-content:center}
.ep2-scrim{position:absolute;inset:0;background:#020a12b3}
.ep2-sheet{position:relative;width:min(760px,100%);max-height:calc(100% - 16px - env(safe-area-inset-top));display:flex;flex-direction:column;border:1px solid #d6aa5a;border-bottom:0;border-top:6px solid var(--g);border-radius:22px 22px 0 0;background:linear-gradient(170deg,#143447,#0a1e2e);color:#eaf3f2;box-shadow:0 -14px 40px #000a;animation:ep2Up .22s ease-out}
@keyframes ep2Up{from{transform:translateY(40px);opacity:.4}}
.ep2-sheet header{display:flex;gap:10px;align-items:flex-start;padding:14px 16px 10px;border-bottom:1px solid #2c4c5e}
.ep2-sheet header>div{flex:1;min-width:0}.ep2-sheet h3{margin:0;font-size:20px;color:#fff6df}
.ep2-sheet .ep2-x,.ep2-sheet .ep2-star{flex:none;width:44px;height:44px;border-radius:12px;border:1px solid #42667a;background:#0d2a3b;color:#e8f2f2;font-size:18px;cursor:pointer}
.ep2-sheet .ep2-star.on{color:#ffd76e;border-color:#efd095}
.ep2-sheet-body{overflow:auto;padding:12px 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}
.ep2-sheet .ep2-note{margin:0;padding:10px 12px;border-radius:12px;background:#2b3a1a;color:#e9f5c9;font-size:13px}
.ep2-sheet .ep2-upnow{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px 14px;border:1px solid #d6aa5a;border-radius:14px;background:#0e2b3d}
.ep2-sheet .ep2-upnow b{display:block;color:#fff1cf}
.ep2-sheet .ep2-ladder{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.ep2-sheet .ep2-ladder li{display:grid;grid-template-columns:40px 1fr auto;gap:10px;align-items:center;padding:8px 10px;border:1px solid #2c4c5e;border-radius:12px;background:#0b2232;opacity:.78}
.ep2-sheet .ep2-ladder li.done{opacity:.6}.ep2-sheet .ep2-ladder li.cur{opacity:1;border-color:var(--r);box-shadow:inset 0 0 0 1px var(--r)}.ep2-sheet .ep2-ladder li.next{opacity:1;border-style:dashed;border-color:var(--r)}
.ep2-sheet .ep2-step{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--r);color:#081a28;font:900 14px system-ui,sans-serif}
.ep2-sheet .ep2-ladder b{display:block;font-size:14px;color:#fff3d6}
.ep2-sheet .ep2-eff{text-align:right}.ep2-sheet .ep2-eff small{display:block}.ep2-sheet .ep2-myth{color:#f7b6dc!important;font-weight:700}
.ep2-sheet h4{margin:0 0 4px;color:#fff1cf;font-size:15px}.ep2-sheet section p{margin:0 0 8px;color:#bcd4d4;font-size:13px}
.ep2-sheet .ep2-perks{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}
.ep2-sheet .ep2-perks button{display:flex;flex-direction:column;gap:3px;align-items:flex-start;min-height:44px;padding:10px 12px;border:1px solid #42667a;border-radius:13px;background:#0d2a3b;color:#eef6f5;text-align:left;cursor:pointer}
.ep2-sheet .ep2-perks button.on{border-color:#f07abf;background:#3a1f3d;box-shadow:0 0 12px #f07abf55}
.ep2-sheet .ep2-perks span{font-size:20px}
.ep2-sheet .ep2-rules{margin:0;padding-left:18px;color:#a9c8cf;font-size:12.5px;line-height:1.5}
.ep2-sheet .ep2-foot{margin:0;text-align:center}
.ep2-crown{position:fixed;inset:0;z-index:60;display:grid;place-content:center;justify-items:center;pointer-events:none;animation:ep2Crown 2.2s ease-out both}
.ep2-crown b{font-size:120px;color:#ffd76e;text-shadow:0 0 40px #f07abf,0 6px 20px #000a}.ep2-crown span{font:900 34px system-ui,sans-serif;color:#fff;text-shadow:0 3px 12px #000}
@keyframes ep2Crown{0%{opacity:0;transform:scale(.4)}18%{opacity:1;transform:scale(1.08)}30%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-30px)}}
@media(max-width:900px),(max-height:500px){#title .ep2{gap:9px}#title .ep2-head{padding:12px 14px;border-radius:15px;gap:10px}#title .ep2-head h2{font-size:19px}#title .ep2-stats div{min-width:70px;padding:7px 8px}#title .ep2-stats b{font-size:18px}#title .ep2-next{padding:11px 13px}#title .ep2-next h3{font-size:16px}#title .ep2-next p{font-size:12px}#title .ep2-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:7px}#title .ep2-district{min-height:84px;padding:8px 10px}#title .ep2-chip{width:30px;height:30px}#title .ep2-share{position:static;order:3}.ep2-sheet h3{font-size:17px}}
@media(prefers-reduced-motion:reduce){.ep2-sheet,.ep2-crown{animation:none!important}}
`;document.head.append(css);

window.SkylineEstatePortfolio=Object.freeze({version:1,showClassic:on=>showClassic(on!==false),rows:()=>rows(),openSheet,weekKey,MILESTONES,PERKS,get classic(){return classic}});
})();
