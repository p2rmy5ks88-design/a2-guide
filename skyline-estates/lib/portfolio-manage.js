/* In-match Portfolio: your colour sets, each with its streets as cards (28 Dec 2026).
   The set says once what is missing; a card shows its building, rent and only the actions open right now.
   Views: All · Can build · Mortgaged · Missing sets. Every action reuses the game's own
   canBuild/build, canSell/sell, canMortgage/mortgage and canUnmort/unmortgage rules and is
   rechecked on tap; match cash (in-match SC) is the only money used here. Debt repayment keeps
   the existing dedicated layout. Shared by the web game and the iOS bundle. */
(()=>{'use strict';
 if(window.SkylinePortfolio)return;
 const previous=openAssets;
 const css=document.createElement('link');css.rel='stylesheet';css.href='./lib/portfolio-manage.css';document.head.append(css);
 const groupColour=i=>SQ[i].g?GC[SQ[i].g]:SQ[i].t==='rail'?'#7f8a96':'#9aa3ad';
 const groupName=i=>SQ[i].g?GNAME[SQ[i].g]:SQ[i].t==='rail'?'Transit hubs':'Utilities';
 const level=o=>o.h===5?'Skyline Tower':o.h?o.h+' house'+(o.h>1?'s':''):'No buildings',bit=t=>`<span>${t}</span>`; // one phrase per element, so each can be translated
 function reasons(p,i,ro){
  const s=SQ[i],o=G.own[i],isP=s.t==='prop',out={};
  if(ro){out.all=G.over?'Match finished: property changes are closed.':'View only: actions open on your own turn.';return out}
  if(isP&&!o.m&&o.h<5&&!canBuild(p.id,i))out.build=(typeof lc==='function'&&lc()&&o.h===3&&!lcCanSky(i)?'Only a Landmark street can go higher than a High-rise. Own the whole district to choose its Landmark.':'')||whyNoBuild(p,i,0)||'Building is not available right now.';
  if(isP&&o.h&&!canSell(p.id,i))out.sell=o.h===5&&G.houses<4?'The bank has too few houses to break up this tower.':'Sell evenly: start with the most developed street in the district.';
  if(!o.m&&!canMortgage(p.id,i))out.mort='Sell this district’s buildings before mortgaging.';
  if(o.m&&!canUnmort(p.id,i))out.redeem=`Needs ${fmt(unmCost(i)-p.cash)} more match cash (you have ${fmt(p.cash)}).`;
  return out;
 }
 openAssets=function(p,opts={}){
  if(opts.debt)return previous.apply(this,arguments);
  const ro=!!opts.readonly||!!G?.over;let filter=opts.filter||'all',built=null;
  return modal({cls:'pf2 pfm',tdef:ro?undefined:'done',html:'<div class="pfm-top"><h2></h2><button class="pfm-x" aria-label="Close">✕</button></div><div class="pfm-stats"></div><div class="pfm-tabs" role="tablist"></div><div class="pfm-list" role="tabpanel"></div>',onMount:(pn,close)=>{
   pn.closest('.ov')?.classList.add('pf2ov','pfmov');
   pn.querySelector('.pfm-x').onclick=()=>close('done');
   const act=(fn,i)=>{const R=window.SkylineRent;R?.clear();fn();built=R?.last()||null;sfx('buy');renderRoster();try{updateTools()}catch{}save();draw();const row=pn.querySelector(`[data-square="${i}"]`);row?.classList.add('pfm-flash')};
   function draw(){
    const list=propsOf(p.id),mort=list.filter(i=>G.own[i].m),can=ro?[]:list.filter(i=>canBuild(p.id,i));
    const sets=Object.keys(GROUPS).map(g=>({g,all:GROUPS[g],mine:GROUPS[g].filter(i=>G.own[i].o===p.id)}));
    const incomplete=sets.filter(x=>x.mine.length&&x.mine.length<x.all.length);
    pn.querySelector('h2').textContent=ro&&p.id!==G.players.find(q=>!q.ai&&(!G.online||q.uid===NET.me))?.id?`${p.name}’s portfolio`:'Your portfolio';
    pn.querySelector('.pfm-stats').innerHTML=`<span><small>Match cash</small><b data-pfm-cash>${fmt(p.cash)}</b></span><span><small>Properties</small><b>${list.length}</b></span><span><small>Complete sets</small><b>${sets.filter(x=>x.mine.length===x.all.length).length}</b></span><span><small>Net worth</small><b>${fmt(netWorth(p))}</b></span>${ro?`<span class="pfm-ro"><small>Status</small><b>${G.over?'Match finished':'View only'}</b></span>`:''}`;
    const tabs=[['all','All properties',list.length],['build','Can build',can.length],['mort','Mortgaged',mort.length],['missing','Missing sets',incomplete.length]].filter(([k])=>!(ro&&k==='build'));
    if(!tabs.some(([k])=>k===filter))filter='all';
    const T=pn.querySelector('.pfm-tabs');T.innerHTML=tabs.map(([k,l,n])=>`<button role="tab" data-f="${k}" aria-selected="${filter===k}" class="${filter===k?'on':''}${n?'':' none'}" title="${l}: ${n}">${l}<em aria-hidden="true">${n}</em></button>`).join('');
    T.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;draw();pn.querySelector('.pfm-list').scrollTop=0});
    const L=pn.querySelector('.pfm-list');L.innerHTML='';
    if(filter==='missing'){drawMissing(L,incomplete);return}
    const rows=filter==='build'?can:filter==='mort'?mort:list;
    if(!rows.length){L.innerHTML=`<p class="pfm-empty">${filter==='build'?'Nothing can be built right now. Complete a district, redeem its mortgages and keep enough match cash.':filter==='mort'?'No mortgaged properties.':'No properties yet. Land on an unowned street and buy it, or win it at auction.'}</p>`;return}
    if(filter==='mort'){const C=el('div','pfm-cards');rows.forEach(i=>C.append(mortRow(i)));L.append(C);return}
    // Sets first (complete, then the closest to complete), then hubs and utilities.
    const keys=[...new Set(rows.map(i=>SQ[i].g||SQ[i].t))],allOf=k=>GROUPS[k]||(k==='rail'?RAILS:UTILS),missing=k=>allOf(k).filter(j=>G.own[j].o!==p.id),order=Object.keys(GROUPS);
    keys.sort((a,b)=>(!GROUPS[a]-!GROUPS[b])||missing(a).length-missing(b).length||order.indexOf(a)-order.indexOf(b)).forEach(k=>{
     const all=allOf(k),gone=missing(k),i0=all[0],S=el('section','pfm-set'+(gone.length?'':' full')),h=el('div','pfm-group');S.style.setProperty('--pc',groupColour(i0));
     h.innerHTML=`<i style="background:${groupColour(i0)}"></i><b>${esc(groupName(i0))}</b><span class="pfm-dots" aria-hidden="true">${all.map(j=>`<i class="${G.own[j].o===p.id?'on':''}"></i>`).join('')}</span><span>${all.length-gone.length} / ${all.length}</span>${GROUPS[k]&&!gone.length?'<em>Complete set</em>':''}`;S.append(h);
     if(gone.length&&GROUPS[k]&&filter==='all'){const m=el('div','pfm-gone');m.innerHTML='<small>Still to get</small>';gone.forEach(j=>m.append(goneChip(j)));S.append(m)}
     const C=el('div','pfm-cards');rows.filter(i=>(SQ[i].g||SQ[i].t)===k).sort((a,b)=>a-b).forEach(i=>C.append(propRow(i)));S.append(C);L.append(S)});
   }
   const goTo=i=>{close('done');setTimeout(()=>{try{camFocus(i)}catch{}highlight(i)},250)};
   const pin='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/></svg>';
   const locate=i=>{const b=el('button','pfm-btn ghost pfm-loc',pin);b.setAttribute('aria-label','Locate '+SQ[i].n+' on the board');b.title='Locate';b.onclick=()=>goTo(i);return b};
   const picture=(i,h)=>{const t=SQ[i].t;return t==='prop'?`<img class="pfm-pic" src="${window.SkylineStreetEvolution?SkylineStreetEvolution.picture(i,h):`items/board/bld-${h}.webp`}" alt="" width="52" height="52" decoding="async">`:`<span class="pfm-pic pfm-ico" aria-hidden="true">${t==='rail'?'🚆':/water/i.test(SQ[i].n)?'💧':'⚡'}</span>`};
   // A street that would complete the set: tap to trade with its owner, or to see where it is while nobody owns it.
   function goneChip(j){const o=G.own[j],owner=o.o>=0?P(o.o):null,deal=owner&&!ro&&!owner.bankrupt&&typeof openTrade==='function',b=el('button','pfm-chip'+(deal?' deal':''));
    b.innerHTML=`<b>${esc(SQ[j].n)}</b><small>${bit(owner?esc(owner.name):'Unowned')}${deal?' · '+bit('Offer trade'):owner?'':' · '+fmt(SQ[j].p)}</small>`;
    b.onclick=()=>{if(!deal)return goTo(j);close('done');setTimeout(()=>{try{openTrade(p)}catch{toast('Trading isn’t available right now')}},250)};return b}
   function propRow(i){
    const s=SQ[i],o=G.own[i],isP=s.t==='prop',why=reasons(p,i,ro),r=el('div','pfm-row'+(o.m?' is-mort':''));r.dataset.square=String(i);r.style.setProperty('--pc',groupColour(i));
    const rent=o.m?'No rent while mortgaged':isP||s.t==='rail'?`<span class="pfm-rent">${bit('Rent')} ${built&&built.i===i&&built.from!==rentFor(i,7)?`<s>${fmt(built.from)}</s> → `:''}<b>${fmt(rentFor(i,7))}</b></span>`:`<span class="pfm-rent">${bit('Rent 4–10× dice')}</span>`;
    r.innerHTML=`${picture(i,isP?o.h:0)}<span class="pfm-info"><b>${esc(s.n)}</b><small>${o.m?'<em class="bad">Mortgaged</em>':bit(isP?level(o):'Owned')}${o.m?' · '+rent:''}</small>${o.m?'':rent}${isP?`<span class="pfm-pips" aria-label="${level(o)}">${[1,2,3,4].map(k=>`<i class="${o.h===5||o.h>=k?'on':''}"></i>`).join('')}<i class="tower ${o.h===5?'on':''}"></i></span>`:''}</span><small class="pfm-why"></small><span class="pfm-acts"></span>`;
    r.querySelector('.pfm-info').after(locate(i));const full=isP&&GROUPS[s.g].every(j=>G.own[j].o===p.id);
    const A=r.querySelector('.pfm-acts'),W=r.querySelector('.pfm-why'),notes=[];
    const btn=(label,cls,ok,fn,note,tag,name)=>{const b=el('button','pfm-btn '+cls,label);b.disabled=!ok;if(name){b.setAttribute('aria-label',name);b.title=b.textContent}if(tag&&ok)b.dataset[tag]=String(i);b.onclick=()=>{if(!b.disabled)act(fn,i)};A.append(b);if(!ok&&note)notes.push(note)};
    if(!ro){
     // Only what can be done right now gets a button. A complete set (or free-for-all) says why building has to wait;
     // an incomplete one is explained once, on the set itself.
     if(canBuild(p.id,i)){const c=devCost(p.id,i);btn(`${o.h===4?'Build tower':'Build house'}<small>${fmt(c)} · rent → ${fmt(window.SkylineRent?SkylineRent.next(i):s.r[o.h+1])}</small>`,'gold',true,()=>build(p.id,i),'','quickBuild',o.h===4?'Build tower':'Build house')}
     else if(why.build&&(full||FFA()))notes.push(why.build);
     if(isP&&o.h&&canSell(p.id,i))btn(`Sell <small>+${fmt(s.h/2)}</small>`,'dark',true,()=>sell(p.id,i),'',null,`Sell +${fmt(s.h/2)}`);
     if(o.m){btn(`Redeem <small>${fmt(unmCost(i))}</small>`,'gold',canUnmort(p.id,i),()=>unmortgage(p.id,i),why.redeem,null,`Redeem ${fmt(unmCost(i))}`)}
     else if(canMortgage(p.id,i))btn(`Mortgage <small>+${fmt(s.p/2)}</small>`,'dark',true,()=>mortgage(p.id,i),'',null,`Mortgage +${fmt(s.p/2)}`);
     if(!A.children.length&&!notes.length)notes.push(why.sell||why.mort||'');
    }else notes.push(why.all);
    W.textContent=notes.join(' ');if(!notes.length)W.remove();
    if(!A.children.length)A.remove();
    return r;
   }
   function mortRow(i){
    const s=SQ[i],cost=unmCost(i),ok=!ro&&canUnmort(p.id,i),r=el('div','pfm-row pfm-mort');r.dataset.square=String(i);r.style.setProperty('--pc',groupColour(i));
    r.innerHTML=`${picture(i,0)}<span class="pfm-info"><b>${esc(s.n)}</b><small>${esc(groupName(i))}</small><em class="bad">Mortgaged · no rent</em></span><span class="pfm-cost"><small>Redemption cost</small><b>${fmt(cost)}</b></span><small class="pfm-why"></small><span class="pfm-acts"></span>`;
    const b=el('button','pfm-btn gold big','Redeem');b.dataset.redeem=String(i);b.disabled=!ok;b.setAttribute('aria-label',`Redeem ${s.n} for ${fmt(cost)}`);
    b.onclick=()=>{if(!canUnmort(p.id,i)){toast(reasons(p,i,ro).redeem||'Redemption is not available.');draw();return}act(()=>unmortgage(p.id,i),i)};
    r.querySelector('.pfm-acts').append(b);
    const why=ro?reasons(p,i,true).all:reasons(p,i,false).redeem;const W=r.querySelector('.pfm-why');if(why)W.textContent=why;else W.remove();
    return r;
   }
   function drawMissing(L,incomplete){
    if(!incomplete.length){L.innerHTML='<p class="pfm-empty">No partly owned districts. Buy a street to start a set.</p>';return}
    incomplete.sort((a,b)=>(a.all.length-a.mine.length)-(b.all.length-b.mine.length)).forEach(x=>{
     const h=el('div','pfm-group');h.innerHTML=`<i style="background:${GC[x.g]}"></i><b>${esc(GNAME[x.g])}</b><span>${x.mine.length} / ${x.all.length} owned · ${x.all.length-x.mine.length} missing</span>`;L.append(h);
     const C=el('div','pfm-cards');x.all.filter(i=>G.own[i].o!==p.id).forEach(i=>{const o=G.own[i],r=el('div','pfm-row pfm-missing');r.dataset.square=String(i);r.style.setProperty('--pc',GC[x.g]);
      r.innerHTML=`${picture(i,o.o>=0?o.h:0)}<span class="pfm-info"><b>${esc(SQ[i].n)}</b><small>${o.o>=0?'Owned by '+esc(P(o.o).name)+(o.m?' · mortgaged':''):'Unowned · price '+fmt(SQ[i].p)}</small></span><span class="pfm-acts"></span>`;
      r.querySelector('.pfm-info').after(locate(i));const A=r.querySelector('.pfm-acts');
      if(!ro&&o.o>=0&&!P(o.o).bankrupt&&typeof openTrade==='function'){const t=el('button','pfm-btn dark','Offer trade');t.onclick=()=>{close('done');setTimeout(()=>{try{openTrade(p)}catch{toast('Trading isn’t available right now')}},250)};A.append(t)}else A.remove();
      C.append(r)});L.append(C)});
   }
   draw();
  }});
 };
 window.SkylinePortfolio=Object.freeze({version:'portfolio-manage-2',reasons});
})();
