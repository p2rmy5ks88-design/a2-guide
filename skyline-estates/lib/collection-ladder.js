/* Skyline Estates — Collection · Tokens: grid + perk ladder (owner pick, 12 Dec 2026: "part of A and B").
   Grid cards (option A): picture, name, rarity pill in its own colour, the token's power, a 6-step level bar.
   Side panel (option B): the selected token with its power and a perk ladder Common → Chaotic built from the game's
   own tokenPower(); "You are here", ✓ for reached levels, the saved-SC price of the next one and why it is locked.
   Equip and Upgrade proxy the game's own buttons, so rules and prices are unchanged. Presentation only. */
(()=>{
 'use strict';
 if(window.SkylineCollectionLadder)return;
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const LV=()=>typeof TOKEN_LV!=='undefined'?TOKEN_LV:null;
 const rar=l=>{const T=LV();const r=T&&T[l];return r?{name:r.name,ui:r.ui||'#8a96a3',solid:/gradient/.test(r.ui||'')?'#ff7a3d':(r.ui||'#8a96a3')}:{name:'Common',ui:'#8a96a3',solid:'#8a96a3'}};
 const perksAt=(t,l)=>{try{const R=tokenPower(t,l);const s=String(R.txt||'');const i=s.indexOf(' · ');return {name:R.powerName||'',list:i>=0?s.slice(i+3):''}}catch(e){return {name:'',list:''}}};
 const levelOf=card=>{const m=(card.querySelector('small')||{}).textContent?.match(/Lv\s*(\d)/);return m?+m[1]:1};
 const fmt=n=>{try{return SkylineCurrency.formatCash(n)}catch(e){return 'SC '+n+'M'}};

 function cards(root){root.querySelectorAll('.rf-token-card').forEach(c=>{
  const t=c.dataset.token,l=levelOf(c),r=rar(l),key=t+':'+l+':'+(c.classList.contains('locked')?0:1);if(c.dataset.cl===key)return;c.dataset.cl=key;
  c.style.setProperty('--cl-rar',r.solid);c.style.setProperty('--cl-rarbg',r.ui);
  const pill=c.querySelector('.rf-rarity');if(pill){pill.classList.add('cl-pill');pill.textContent=c.classList.contains('locked')?'Locked':r.name}
  c.querySelector('.cl-pow')?.remove();c.querySelector('.cl-seg')?.remove();
  const pow=document.createElement('span');pow.className='cl-pow';pow.textContent=perksAt(t,6).name;(pill||c.querySelector('strong')).after(pow);
  const seg=document.createElement('span');seg.className='cl-seg';seg.setAttribute('aria-hidden','true');seg.innerHTML=Array.from({length:6},(_,i)=>`<i class="${i<l&&!c.classList.contains('locked')?'on':''}"></i>`).join('');pow.after(seg)})}

 function ladder(root){
  const det=root.querySelector('.rf-token-detail'),sel=root.querySelector('.rf-token-card.selected');if(!det||!sel)return;
  const t=sel.dataset.token,owned=!sel.classList.contains('locked'),l=owned?levelOf(sel):0,up=det.querySelector('[data-token-upgrade]'),eq=det.querySelector('[data-equip]');
  let st=null;try{st=SkylineCollectionSC.status('token',t)}catch(e){}
  const key=[t,l,owned,up&&up.disabled,up&&up.textContent,eq&&eq.disabled,eq&&eq.textContent,st&&st.balance,st&&st.reason].join('|');
  let box=det.querySelector('.cl-ladder');if(box&&box.dataset.k===key)return;
  if(!box){box=document.createElement('section');box.className='rf-panel cl-ladder';det.prepend(box)}box.dataset.k=key;
  const info=(typeof TOKEN_INFO!=='undefined'&&TOKEN_INFO[t])||[t,''],P=perksAt(t,6),r=rar(Math.max(1,l)),img=(sel.querySelector('img')||{}).src||'';
  let price=k=>{try{const v=SkylineCollectionSC.price('token',t,k);return typeof v==='number'?fmt(v):''}catch(e){return ''}};
  const rows=[1,2,3,4,5,6].map(k=>{const R=rar(k),p=(!perksAt(t,k).list||/^No power/.test(perksAt(t,k).list))?'No perks yet':perksAt(t,k).list,here=owned&&k===l,done=owned&&k<l,next=owned&&k===l+1;
   const tag=here?'<em class="cl-here">YOU ARE HERE</em>':done?'<em class="cl-done" aria-label="Reached">✓</em>':next&&st&&st.price?`<em>${esc(fmt(st.price))}</em>`:(!owned&&k===1?'<em>Unlock first</em>':`<em>${esc(price(k))}</em>`);
   return `<li class="${here?'here':done?'done':'todo'}"><span class="cl-pill" style="--cl-rar:${R.solid};--cl-rarbg:${R.ui}">${esc(R.name)}</span><span class="cl-perk">${esc(p)}</span>${tag}</li>`}).join('');
  box.innerHTML=`<header><img src="${esc(img)}" alt="" style="--cl-rar:${r.solid}"><div><h2>${esc(info[0])}</h2><p>Power: <b>${esc(P.name)}</b></p></div>${eq?`<button type="button" class="cl-equip"${eq.disabled?' disabled':''}>${esc(/Equipped/.test(eq.textContent)?'Equipped ✓':'Equip')}</button>`:''}</header>
   <div class="cl-lbl">PERK LADDER</div><ol class="cl-rows">${rows}</ol>
   ${up?`<button type="button" class="cl-up"${up.disabled?' disabled':''}>${esc(up.textContent.trim().replace(/^↑\s*/,''))}</button>`:''}
   ${st&&st.reason&&up&&up.disabled?`<small class="cl-why">${esc(st.reason)}</small>`:''}${st&&!st.next&&owned?'<small class="cl-why">Highest rarity reached ✨</small>':''}`;
  box.querySelector('.cl-equip')?.addEventListener('click',()=>eq&&eq.click());
  box.querySelector('.cl-up')?.addEventListener('click',()=>up&&up.click())}

 let raf=0;
 function run(){raf=0;try{const T=document.getElementById('title'),root=T&&T.querySelector('.rf-token.rf-collection-grid');if(!root)return;cards(root);ladder(root)}catch(e){}}
 const mo=new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(run)});
 const start=()=>{const T=document.getElementById('title');if(!T){setTimeout(start,300);return}mo.observe(T,{childList:true,subtree:true,attributes:true,attributeFilter:['class','disabled']});run()};
 start();

 const css=document.createElement('style');css.id='collection-ladder-css';css.textContent=`
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid{display:grid!important;flex-direction:unset!important;grid-template-columns:minmax(0,1.55fr) minmax(290px,1fr)!important;gap:10px!important;align-items:stretch;height:100%!important;min-height:0;overflow:hidden!important;padding-bottom:0!important}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid>.rf-token-list,#title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid>.rf-token-detail{grid-row:1;min-height:0;height:auto!important;max-height:100%!important;overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;width:auto!important;padding-bottom:calc(60px + env(safe-area-inset-bottom,0px))!important}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid>.rf-token-list{grid-column:1}#title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid>.rf-token-detail{grid-column:2;display:flex;flex-direction:column;gap:8px}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-grid{grid-template-columns:repeat(auto-fill,minmax(185px,1fr))!important;gap:8px!important}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-list>*,#title[data-hub] #pane.sec-collection.tab-tokens .rf-token-detail>*{flex:none!important;min-height:auto}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-grid{overflow:visible!important;height:auto!important;max-height:none!important;grid-auto-rows:auto!important}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card{height:auto!important;max-height:none!important;min-height:86px!important}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-filters{flex-wrap:wrap}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card{display:grid!important;grid-template-columns:62px minmax(0,1fr)!important;grid-auto-rows:min-content;column-gap:10px;row-gap:3px;align-items:center;text-align:left!important;padding:10px!important;border-radius:16px!important;min-height:92px}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card .rf-token-thumb{grid-row:1/span 4!important;width:62px!important;height:62px!important;border-radius:12px;object-fit:cover;box-shadow:0 0 0 2px var(--cl-rar,#8a96a3);margin:0!important}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card strong{padding-right:22px!important;max-width:100%;font-size:14px!important;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card small,#title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card .rf-bar{display:none!important}
 #title .rf-token-card .rf-owned{position:absolute;top:6px;right:8px}
 #title .cl-pill{display:inline-block!important;justify-self:start!important;width:auto!important;min-width:0!important;max-width:100%!important;padding:2px 9px!important;border-radius:999px!important;font:800 10px/1.4 system-ui!important;color:#0b1730!important;background:var(--cl-rarbg,#8a96a3)!important;border:none!important}
 #title .cl-pow{font:600 11px/1.2 system-ui;color:#b9c6d8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #title .cl-seg{display:flex!important;gap:3px;width:100%}#title .cl-seg i{display:block;flex:1;height:4px;border-radius:2px;background:rgba(255,255,255,.13)}#title .cl-seg i.on{background:var(--cl-rar,#8a96a3)}
 #title .rf-token-card.selected{box-shadow:0 0 0 2px #f2c457!important}
 /* side panel: the ladder leads; the old hero header, big model, evolution strip and upgrade box are folded into it */
 #title .rf-token-detail .rf-token-hero>header,#title .rf-token-detail .rf-hero-stage>.mdl,#title .rf-token-detail .rf-hero-stage>.rf-arrow,#title .rf-token-detail [data-upgrade-card]{display:none!important}
 #title .rf-token-detail .rf-hero-stage{min-height:0!important;height:auto!important;padding:0!important}
 #title .cl-ladder{display:flex;flex-direction:column;gap:7px;padding:14px!important;border-radius:20px!important;background:linear-gradient(180deg,#1c3a6a,#0f2238)!important}
 #title .cl-ladder header{display:flex;align-items:center;gap:12px}
 #title .cl-ladder header img{width:58px;height:58px;border-radius:14px;object-fit:cover;box-shadow:0 0 0 3px var(--cl-rar)}
 #title .cl-ladder h2{margin:0;font:800 22px/1.05 system-ui;color:#f4f6fb}#title .cl-ladder header p{margin:3px 0 0;font:500 13px system-ui;color:#b9c6d8}#title .cl-ladder header p b{color:#fff}
 #title .cl-equip{margin-left:auto;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#f4f6fb;font:800 13px system-ui}
 #title .cl-equip:disabled{opacity:.75}
 #title .cl-lbl{font:800 10.5px system-ui;letter-spacing:.12em;color:#f2c457}
 #title .cl-rows{list-style:none;margin:0;padding:0;display:grid;gap:4px}
 #title .cl-rows li{display:grid;grid-template-columns:86px minmax(0,1fr) auto;gap:8px;align-items:center;padding:5px 9px;border-radius:10px;border:1px solid rgba(255,255,255,.08)}
 #title .cl-rows li.todo{border-style:dashed;opacity:.8}
 #title .cl-rows li.here{background:rgba(242,196,87,.14);border:1.5px solid #f2c457}
 #title .cl-perk{font:600 12.5px/1.25 system-ui;color:#e8edf5}
 #title .cl-rows em{font:800 10.5px system-ui;font-style:normal;color:#b9c6d8;white-space:nowrap}#title .cl-rows em.cl-here{color:#f2c457}#title .cl-rows em.cl-done{color:#6ee7a0}
 #title .cl-up{min-height:44px;border-radius:999px;border:none;background:linear-gradient(180deg,#ffd76a,#e2a93a);color:#2a1a02;font:800 14px system-ui}
 #title .cl-up:disabled{opacity:.55}
 #title .cl-why{font:600 11px system-ui;color:#b9c6d8;text-align:center}
 html.light #title .cl-ladder{background:#fff!important}html.light #title .cl-ladder h2,html.light #title .cl-perk{color:#13284a}html.light #title .cl-ladder header p,html.light #title .cl-pow,html.light #title .cl-rows em,html.light #title .cl-why{color:#4c5d78}
 html.light #title .cl-rows li{border-color:#13284a1f}html.light #title .cl-equip{color:#13284a;border-color:#13284a33;background:#13284a0a}html.light #title .cl-seg i{background:#13284a1a}
 @media (max-width:700px) and (orientation:portrait){#title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid{display:flex!important;flex-direction:column!important;overflow-y:auto!important}#title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid>.rf-token-list,#title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid>.rf-token-detail{flex:none!important;height:auto!important;max-height:none!important;overflow:visible!important;padding-bottom:0!important}#title[data-hub] #pane.sec-collection.tab-tokens .rf-collection-grid>.rf-token-detail{padding-bottom:calc(70px + env(safe-area-inset-bottom,0px))!important}}
 @media (max-height:430px){#title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card{min-height:80px;padding:8px!important;grid-template-columns:54px minmax(0,1fr)!important}#title[data-hub] #pane.sec-collection.tab-tokens .rf-token-card .rf-token-thumb{width:54px!important;height:54px!important}#title .cl-rows li{padding:3px 8px}#title .cl-ladder{gap:5px;padding:10px!important}#title .cl-ladder header img{width:46px;height:46px}#title .cl-ladder h2{font-size:19px}}`;
 document.head.appendChild(css);
 window.SkylineCollectionLadder={run};
})();
