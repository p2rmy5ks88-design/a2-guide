/* Building Mastery (owner approved 30 Dec 2026): every street has three tasks with three steps each.
   - Landlord: finish matches owning the street. This is the older street mastery (PREF.estateMastery), so all progress
     counts, and it alone decides the rent bonus (Silver +3%, Gold +5%) exactly as before.
   - Builder: matches where you built it all the way up (Classic: the tower. Living City: High-rise or Skyscraper).
   - Rent collector: visitors who paid you rent there, in matches played on this device.
   Builder and Rent collector give no rent: a one-time coin reward per step, a gold plaque on the board and on My Estate.
   Progress is written once per finished match, with the same receipt as token mastery. Loads after estate-portfolio.js. */
(()=>{'use strict';
if(window.SkylineBuildingMastery||typeof grantTokenMastery!=='function'||!window.SkylineEstateCard)return;
const TASKS=[
 {k:'own',ic:'🔑',n:'Landlord',t:'Finish matches owning this street',need:[3,8,15]},
 {k:'top',ic:'🏗️',n:'Builder',t:'Matches where you built it all the way up',need:[1,5,12]},
 {k:'rent',ic:'💰',n:'Rent collector',t:'Visitors who paid you rent here',need:[10,40,100]}];
const COINS=[100,250,500],DISTRICT=2000,MED=['Bronze','Silver','Gold'],MAX=9999;
const E=s=>esc(String(s)),nf=n=>Number(n).toLocaleString('en-US'),int=(v,m=MAX)=>Number.isInteger(v)&&v>0?Math.min(v,m):0;
const known=c=>CITY_DATA[c]?c:'skyline';
const deed=(c,i)=>{const d=PREF.estateDeeds?.[c]?.[i]||{};return{top:int(d.b),rent:int(d.r)}};
const step=(t,n)=>t.need.filter(x=>n>=x).length;
// Everything about one street: counts, steps reached (0-3 per task) and how many of the nine are done.
function street(c,i){const d=deed(c,i),n=[int(PREF.estateMastery?.[c]?.[i]),d.top,d.rent],s=TASKS.map((t,k)=>step(t,n[k]));return{n,s,done:s[0]+s[1]+s[2],full:s.every(x=>x===3)}}
const mastered=(c,i)=>street(c,i).full;
const district=(c,g)=>{const l=GROUPS[g]||[];return{have:l.filter(i=>mastered(c,i)).length,all:l.length}};
const total=()=>Object.keys(PREF.estateDeeds||{}).filter(c=>CITY_DATA[c]).reduce((n,c)=>n+PROP_IDX.filter(i=>mastered(c,i)).length,0);

/* ---------- counting ---------- */
const counts=g=>g&&!g.sim&&!['scatter','afterhours'].includes(g.set?.layout);
const meIn=g=>g.players.find(p=>!p.ai&&(!g.online||p.uid===NET.me));
const atTop=(g,h)=>h>=5||g.rv===2&&!g.online&&h>=3;
// During a match the notes travel with the saved game, so stopping and continuing later loses nothing.
{const _b=build;build=function(pid,i){const r=_b.apply(this,arguments);try{if(!FAST&&counts(G)&&!G.online&&meIn(G)?.id===pid&&atTop(G,G.own[i].h))((G.bm??={b:{},r:{}}).b)[i]=1}catch(e){}return r}}
{const _p=pay;pay=async function(p,amt,to,kind){try{if(kind==='rent'&&to&&amt>0&&!FAST&&counts(G)&&!G.online&&meIn(G)?.id===to.id){const i=p.pos;if(SQ[i]?.t==='prop'&&G.own[i]?.o===to.id){const r=(G.bm??={b:{},r:{}}).r;r[i]=(r[i]|0)+1}}}catch(e){}return _p.apply(this,arguments)}}
const names=(c,i)=>CITY_DATA[c].props[PROP_IDX.indexOf(i)][0];
{const _g=grantTokenMastery;grantTokenMastery=function(g){let before=null,c=null,me=null;
 try{if(g&&g.over&&counts(g)){me=meIn(g);c=known(g.set?.city);if(me)before=new Map(PROP_IDX.map(i=>[i,street(c,i)]))}}catch(e){before=null}
 const out=_g.apply(this,arguments);
 try{if(out&&before){const bm=g.bm||{},news=[];let coins=0;const D=((PREF.estateDeeds??={})[c]??={});
  for(const i of PROP_IDX){const o=g.own[i],top=bm.b?.[i]||o&&o.o===me.id&&atTop(g,o.h)?1:0,rent=int(bm.r?.[i],500);
   if(top||rent){const d=D[i]??={};d.b=Math.min(MAX,int(d.b)+top);d.r=Math.min(MAX,int(d.r)+rent)}
   const was=before.get(i),now=street(c,i);now.s.forEach((s,k)=>{for(let x=was.s[k];x<s;x++){coins+=COINS[x];if(x===s-1)news.push({i,name:names(c,i),task:TASKS[k].n,step:s,full:now.full&&!was.full})}});
   const gr=SQ[i].g,paid=(PREF.estateDistricts??={})[c]??=[];if(now.full&&!was.full&&!paid.includes(gr)&&district(c,gr).have===GROUPS[gr].length){paid.push(gr);coins+=DISTRICT;news.unshift({i,name:CITY_DATA[c].gname[gr],district:true})}}
  if(coins)addCoins(coins,'Building Mastery');else savePref();
  // The district that moved most, for the one Street Evolution line on the results card.
  const evo=Object.keys(GROUPS).map(gr=>{const l=GROUPS[gr],done=l.reduce((n,i)=>n+street(c,i).done,0);return{g:gr,done,all:l.length*9,plus:done-l.reduce((n,i)=>n+before.get(i).done,0)}}).filter(x=>x.plus>0).sort((a,b)=>b.plus-a.plus||b.done/b.all-a.done/a.all)[0]||null;
  if(news.length)out.streets={evo,news:news.sort((a,b)=>!!b.district-!!a.district||!!b.full-!!a.full||b.step-a.step),coins}}}catch(e){console.warn('Building Mastery',e)}
 return out}}
// Lines for the results card: at most two, then how many more.
function results(res){const S=res&&res.streets;if(!S)return'';return S.news.slice(0,2).map(x=>`<span class="bm-new">🏅 <b>${E(x.name)}</b> <span>${x.district?'District mastered!':x.full?'Street mastered!':x.task}</span>${x.district||x.full?'':` <span>${MED[x.step-1]}</span>`}</span>`).join('')+(S.news.length>2?`<span class="bm-new">+${S.news.length-2} more</span>`:'')+`<span class="bm-new">Building Mastery: +${nf(S.coins)} Coins</span>`}

/* ---------- account save ----------
   Streets travel with the player's account as plain highest-wins numbers (cloud-glue.js stores them in the profile's
   'contract' values, which every deployed account server already accepts). Per street: o matches owned, b built to the
   top, r rent visits, l rarity (1 = collected). Per city: m<n> milestone and d<district> rewards already paid, so a
   second device never pays them again. */
const GR=Object.keys(GROUPS),each=(o,f)=>{for(const c of Object.keys(o||{}))if(CITY_DATA[c]&&o[c])f(c,o[c])};
function pack(){const out={},put=(k,v)=>{if(int(v))out['e.'+k]=int(v)};
 each(PREF.estateMastery,(c,m)=>PROP_IDX.forEach(i=>put(c+'.'+i+'.o',m[i])));
 each(PREF.estateDeeds,(c,m)=>PROP_IDX.forEach(i=>{put(c+'.'+i+'.b',m[i]?.b);put(c+'.'+i+'.r',m[i]?.r)}));
 each(PREF.estateOwned,(c,l)=>{if(Array.isArray(l))PROP_IDX.forEach(i=>{if(l.includes(i))put(c+'.'+i+'.l',1)})});
 each(PREF.estateRarity,(c,m)=>PROP_IDX.forEach(i=>{if(m[i]>1)put(c+'.'+i+'.l',Math.min(5,m[i]))}));
 each(PREF.estateMilestones,(c,l)=>{if(Array.isArray(l))l.forEach(n=>put(c+'.m'+n,1))});
 each(PREF.estateDistricts,(c,l)=>{if(Array.isArray(l))l.forEach(g=>{if(GR.includes(g))put(c+'.d'+g,1)})});return out}
function unpack(vals){for(const [k,v0] of Object.entries(vals||{})){const p=k.split('.'),v=int(v0);if(p[0]!=='e'||!v||p.length<3||p.length>4||!Object.hasOwn(CITY_DATA,p[1]))continue;const c=p[1];
  if(p.length===3){const n=+p[2].slice(1),g=p[2].slice(1);const add=(box,x)=>{const l=((PREF[box]??={})[c]??=[]);if(!l.includes(x))l.push(x)};if(p[2][0]==='m'&&[5,10,15,22].includes(n))add('estateMilestones',n);else if(p[2][0]==='d'&&GR.includes(g))add('estateDistricts',g);continue}
  const i=+p[2];if(!PROP_IDX.includes(i))continue;const up=(o,key)=>{if(!(int(o[key])>=v))o[key]=v};
  if(p[3]==='o')up((PREF.estateMastery??={})[c]??={},i);
  else if(p[3]==='b'||p[3]==='r')up(((PREF.estateDeeds??={})[c]??={})[i]??={},p[3]);
  else if(p[3]==='l'){const l=((PREF.estateOwned??={})[c]??=[]);if(!l.includes(i))l.push(i);const q=((PREF.estateRarity??={})[c]??={});if(v>1&&!(q[i]>=v))q[i]=Math.min(5,v)}}}
// Another account takes over this device (its full backup is already made): its streets must not mix with the last one's.
function clear(){for(const k of ['estateMastery','estateDeeds','estateOwned','estateRarity','estateMilestones','estateDistricts','estatePerk','estateFavourites','estateTitle','estateLook','estateSeen'])delete PREF[k]}

/* ---------- the screen ---------- */
const EV=()=>window.SkylineStreetEvolution;
async function open(i,c=known(setup.city)){const s=street(c,i),g=SQ[i].g,d=district(c,g),lvl=s.s[0],C=CITY_DATA[c],top=s.n[1]?5:s.n[0]?3:1;
 const medal=s.full?'Street mastered':lvl?MED[lvl-1]+' mastery':'Not mastered yet';
 await modal({cls:'wide bm-modal',html:`<div class="bm-head"><div class="mh">Building Mastery</div><span>${E(names(c,i))}</span><div class="slotbar"></div></div><div class="bm-body">
  <div class="bm-left${s.full?' full':''}" style="--g:${GC[g]}"><img src="${top===5&&EV()?.look(c,i)?EV().pic(EV().look(c,i)):`items/board/bld-${top}.webp`}" alt="">${lvl?`<img class="bm-medal" src="items/board/medal-${lvl}.webp" alt="">`:''}<b class="bm-pill m${s.full?4:lvl}">${medal}</b><p><span>${E(C.gname[g])}</span>${lvl>1?` · <span>Rent +${lvl===3?5:3}%</span>`:''}</p><p>${s.done} of 9 steps done</p></div>
  <div class="bm-tasks">${TASKS.map((t,k)=>{const n=s.n[k],st=s.s[k],goal=t.need[Math.min(st,2)];return`<div class="bm-task"><i aria-hidden="true">${t.ic}</i><div><b>${t.n}</b><small>${t.t}</small></div><div class="bm-steps" role="img" aria-label="${st} / 3">${[0,1,2].map(x=>`<em class="${x<st?'s'+x:''}">${x+1}</em>`).join('')}</div><div class="bm-bar"><span style="width:${Math.min(100,n/goal*100)}%"></span></div><div class="bm-n">${st===3?'<span>Done ✓</span>':`${n} / ${goal} <small>+${COINS[st]} Coins</small>`}</div></div>`}).join('')}
  ${EV()?EV().row(c,g):`<div class="bm-task bm-dist${d.have===d.all?' done':''}"><i aria-hidden="true">🏙️</i><div><b>District mastery</b><small>Master every street in this district</small></div><div class="bm-n">${d.have===d.all?'<span>Done ✓</span>':`${d.have} / ${d.all} <small>+${nf(DISTRICT)} Coins</small>`}</div></div>`}</div></div>`,btns:[{k:'x',label:'Close'}]})}
// My Estate: the street sheet opens this screen, and the street list shows how far each street is.
const plaque=(c,i)=>mastered(c,i)?'<span class="bm-star" title="Street mastered">★</span>':'';
function sheet(c,i){const s=street(c,i);return`<div class="bm-row"><span>${[0,1,2].map(k=>`<i aria-hidden="true">${TASKS[k].ic}</i> <b>${s.s[k]}/3</b>`).join(' ')}</span><button type="button" class="ep2-ghost" data-bm="${i}">Building Mastery</button></div>`}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-bm]');if(b)open(+b.dataset.bm)});

/* ---------- gold plaque on the 3D board, on your own mastered streets ---------- */
if(typeof updateCell==='function'){const _u=updateCell;updateCell=function(i){const r=_u.apply(this,arguments);
 try{if(FAST||typeof S3==='undefined'||!S3?.plots?.[i]||SQ[i].t!=='prop'||!G)return r;const pl=S3.plots[i],o=G.own[i],on=o.o>=0&&!o.m&&meIn(G)?.id===o.o&&mastered(known(G.set.city),i);
  if(on&&!pl.bm){const n=new Node(),gold=mat('#ffd66b',{spec:.95,em:.35}),dark=mat('#7a5510',{spec:.5});n.add(N(S3.geo.box,dark,0,.055,.352).sc(.42,.11,.02));n.add(N(S3.geo.box,gold,0,.055,.36).sc(.39,.085,.02));for(const x of[-.11,0,.11])n.add(N(S3.geo.box,dark,x,.055,.372).sc(.035,.035,.006).rot(0,0,Math.PI/4));pl.node.add(n);pl.bm=n}
  if(pl.bm)pl.bm.visible=!!on}catch(e){}return r}}
// A new match starts without the plaques of the last one.
if(typeof buildBoard==='function'){const _bb=buildBoard;buildBoard=function(){try{S3?.plots?.forEach(pl=>{if(pl?.bm)pl.bm.visible=false})}catch(e){}return _bb.apply(this,arguments)}}
const st=document.createElement('style');st.id='skyline-building-mastery';st.textContent=`
.bm-new{display:block}.bm-star{display:inline-grid;place-items:center;width:20px;height:20px;margin-left:5px;border-radius:6px;background:linear-gradient(#ffe9a8,#c9973c);color:#1a1406;font-size:12px;font-style:normal;vertical-align:middle}
.bm-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px}.bm-row i{font-style:normal}.bm-row .ep2-ghost{min-height:44px;padding:8px 16px;border-radius:12px;border:1px solid #efd095;background:#efd0951f;color:#ffe3a6;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer}
.bm-head{display:flex;align-items:center;gap:10px}.bm-head .slotbar{margin-left:auto}.bm-head .mbar{margin:0;padding:0}.bm-head .btn{margin:0;width:auto;min-height:44px;padding:0 18px}.bm-head>span{min-width:0;overflow-wrap:anywhere}.bm-head .mh{margin:0}.bm-head>span{font-weight:700;opacity:.9}
.bm-body{display:grid;grid-template-columns:minmax(150px,30%) minmax(0,1fr);gap:12px;margin:8px 0 0;text-align:left}
.bm-left{border-radius:16px;border:1px solid var(--g);background:radial-gradient(circle at 50% 40%,#2c5d78,#0b2131 74%);color:#f2f5f7;display:grid;justify-items:center;align-content:center;text-align:center;gap:5px;padding:8px}.bm-left.full{border-color:#e9c46a;box-shadow:inset 0 0 0 2px #e9c46a66}
.bm-left img{width:100%;max-height:min(180px,34vh);object-fit:contain}.bm-left p{margin:0;font-size:12.5px;color:#dbe7ed}
.bm-left{position:relative}.bm-left .bm-medal{position:absolute;top:8px;right:8px;width:40px;height:40px;max-height:none}.bm-pill{padding:4px 12px;border-radius:9px;font-size:13px;background:#1b3a4d;color:#dbe7ed}.bm-pill.m1{background:#c98548;color:#1a0f04}.bm-pill.m2{background:linear-gradient(#f4f7f9,#a9b6bf);color:#1a1406}.bm-pill.m3,.bm-pill.m4{background:linear-gradient(#ffe9a8,#c9973c);color:#1a1406}
.bm-tasks{display:grid;gap:6px;align-content:start}.bm-task{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:3px 10px;align-items:center;padding:6px 10px;border-radius:13px;background:#0b2131;border:1px solid #2f5166;color:#f2f5f7}
.bm-task>i{font-style:normal;font-size:20px;width:38px;height:38px;border-radius:10px;background:#143a50;display:grid;place-items:center;grid-row:1/3}.bm-task b{font-size:14px;line-height:1.2}.bm-task div>small{display:block;font-size:11.5px;line-height:1.25;color:#b9cdd6}
.bm-steps{display:flex;gap:4px;justify-self:end}.bm-steps em{font-style:normal;font-size:11px;font-weight:800;width:21px;height:21px;border-radius:50%;display:grid;place-items:center;background:#1b3a4d;color:#a9bcc6}.bm-steps .s0{background:#c98548;color:#1a0f04}.bm-steps .s1{background:#cfd8de;color:#1b2430}.bm-steps .s2{background:#e9c46a;color:#1a1406}
.bm-bar{height:10px;border-radius:9px;background:#1b3a4d;overflow:hidden}.bm-bar span{display:block;height:100%;background:linear-gradient(#8ff0b8,#3fbf80)}.bm-n{font-size:12.5px;font-weight:700;color:#f4d28b;text-align:right;white-space:nowrap}.bm-n small{display:inline!important;font-weight:600;color:#b9cdd6!important}
.bm-dist{border-color:#e9c46a99}.bm-dist>i{grid-row:auto}.bm-dist.done{background:linear-gradient(90deg,#4a3b12,#0b2131)}
@media(max-height:430px){.bm-modal .mh{font-size:18px;margin:0}.bm-body{margin:4px 0 0}.bm-tasks{gap:5px}.bm-modal{padding:8px 14px 10px!important}.bm-task{padding:4px 9px;gap:2px 9px}.bm-task>i{width:32px;height:32px;font-size:18px}.bm-task div>small{font-size:11px;line-height:1.15}.bm-task{grid-template-columns:32px minmax(0,1fr) auto}.bm-left img{max-height:32vh}}
html.light .bm-left{background:radial-gradient(circle at 50% 40%,#fff,#dfe9f0 74%);color:#13284a}html.light .bm-left p{color:#42566f}html.light .bm-task{background:#fff;border-color:#d3dbe4;color:#13284a}html.light .bm-task>i{background:#e6eef4}html.light .bm-task div>small,html.light .bm-n small{color:#526781!important}html.light .bm-bar{background:#dbe4eb}html.light .bm-n{color:#7a5410}html.light .bm-steps em{background:#dbe4eb;color:#526781}html.light .bm-steps .s0{background:#c98548;color:#1a0f04}html.light .bm-steps .s1{background:#aebac3;color:#1b2430}html.light .bm-steps .s2{background:#e9c46a;color:#1a1406}html.light .bm-dist.done{background:#fff3d2}`;document.head.append(st);
window.SkylineBuildingMastery=Object.freeze({TASKS,COINS,DISTRICT,street,mastered,district,total,open,results,sheet,plaque,pack,unpack,clear});
})();
