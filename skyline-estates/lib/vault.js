/* Skyline Estates — Skyline Vault (owner request, 24 Dec 2026): Collection › Vault shows what the player already holds.
   Read-only over the existing records, never a second wallet:
     Forge Cores  PREF.forge.cores (through SkylineTokenForge.cores())
     Dice         itemOwned('dice', id) — permanent skins, so no quantities
     Boosts       PREF.boostGames — Double XP games, used one per finished match
   Token powers that reset every match (re-rolls, Lucky Pass, Rent Shield) are not items and are never listed here.
   Coins and SC stay in the header wallet. The only thing this screen can change is which owned dice are equipped. */
(()=>{
 'use strict';
 if(window.SkylineVault||typeof paneVault!=='function')return;
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const nf=n=>Math.round(n).toLocaleString('en-US');
 const TABS=[['res','Resources'],['dice','Dice'],['boost','Boosts']];
 const S={tab:'res',sel:{}};
 const count=v=>Number.isSafeInteger(v)&&v>=0?v:null; // null = not readable, shown as such and never as zero
 const forge=()=>window.SkylineTokenForge;
 const cores=()=>{try{return forge()?count(forge().cores()):null}catch(e){return null}};
 const boosts=()=>{try{return count(PREF.boostGames||0)}catch(e){return null}};
 const coresToday=()=>{try{const d=PREF.forge&&PREF.forge.day;return d&&d.d===new Date().toISOString().slice(0,10)?Math.min(forge().DAILY_DUEL_CORES,d.n|0):0}catch(e){return 0}};
 // A Chaotic token that is not in a fusion yet can open the Forge; the equipped one first.
 function forgeToken(){try{const mine=setup.slots[0].tok,all=[mine,...Object.keys(TOKEN_FAMILY).filter(t=>t!==mine)];
   return all.find(t=>TOKEN_FAMILY[t]&&tokenUnlocked(t)&&tokLv(t)===6&&!forge().fusionOf(t))||null}catch(e){return null}}
 const from=u=>u.lvl?`Reach level ${u.lvl}`:u.league?`Reach ${LEAGUES.find(l=>l.id===u.league).name} league`:u.prem?'Premium Season reward':'';
 function items(tab){
  if(tab==='res')return[{id:'core',img:'items/vault/forge-core.webp',name:'Forge Core',kind:'Resource',line:'For Token Forge fusions',n:cores()}];
  if(tab==='boost'){const n=boosts();return n===0?[]:[{id:'xp',img:'items/vault/boost.webp',name:'Double XP',kind:'Boost',line:'Doubles your next match XP',n}]}
  return DICE_SKINS.filter(d=>itemOwned('dice',d.id)).map(d=>({id:d.id,img:`items/dice-${d.id}.jpg`,name:d.name,kind:'Dice skin',line:diceSkin().id===d.id?'Equipped':'Yours to keep',on:diceSkin().id===d.id}))}
 const qty=n=>n==null?'Unavailable':nf(n);
 function detail(it){
  if(!it)return S.tab==='boost'?`<div class="vt-empty"><img src="items/vault/boost.webp" alt=""><b>No boosts saved</b><p>Double XP comes from the Season track, the Lucky Spin and the Shop.</p><button type="button" class="vt-go" data-go="season">Open Season</button></div>`:'';
  const wrap=(a,b)=>`<div class="vt-a">${a}</div>${b?`<div class="vt-b">${b}</div>`:''}`;
  const head=`<div class="vt-dh"><img src="${esc(it.img)}" alt=""><div><small>${it.kind}</small><h3>${esc(it.name)}</h3>${'n' in it?`<strong>Owned: ${qty(it.n)}</strong>`:''}</div></div>`;
  if(it.id==='core'){const need=forge()?forge().COST.cores:3,n=it.n||0,t=forgeToken(),got=coresToday(),max=forge()?forge().DAILY_DUEL_CORES:3;
   return wrap(head+(it.n==null?'':`<div class="vt-prog"><span>${n>=need?'Ready for a fusion':`${n} of ${need} for a fusion`}</span><i><em style="width:${Math.min(100,Math.round(n/need*100))}%"></em></i></div>`)+(t?`<button type="button" class="vt-go" data-go="forge">Open Token Forge</button>`:`<button type="button" class="vt-go" data-go="tokens">View tokens</button>`),
    `<h4>How to earn more</h4><ul><li><span>Win ranked Skyline Duels</span><b>${got}/${max} today</b></li><li><span>Season track tiers</span></li><li><span>Event gifts</span></li></ul>`+
    (t?'':`<p class="vt-note">Fusions need two Chaotic tokens from the same family.</p>`))}
  if(it.id==='xp')return wrap(head+`<p>One is used automatically each time you finish a match.</p><button type="button" class="vt-go" data-go="season">Open Season</button>`,`<h4>How to earn more</h4><ul><li><span>Season track tiers</span></li><li><span>Lucky Spin</span></li><li><span>Shop</span></li></ul>`);
  const d=DICE_SKINS.find(x=>x.id===it.id);
  return wrap(head+`<p>${d.id==='classic'?'The standard dice.':'A look for your dice. It does not change your rolls.'}</p>`+(it.on?'<button type="button" class="vt-go off" disabled>Equipped</button>':'<button type="button" class="vt-go" data-go="equip">Equip</button>'))}
 const key=()=>[cores(),boosts(),coresToday(),DICE_SKINS.map(d=>+itemOwned('dice',d.id)).join(''),diceSkin().id].join('|');
 let host=null,timer=0,shown='';
 function draw(T,focus){try{clearPreview();peekOver(null)}catch(e){}
  host=T;shown=key();const L=items(S.tab);let it=L.find(x=>x.id===S.sel[S.tab])||L.find(x=>x.on)||L[0]||null;S.sel[S.tab]=it&&it.id;
  const more=S.tab==='dice'?DICE_SKINS.filter(d=>!itemOwned('dice',d.id)):[],scroll=T.querySelector('.vt-list')?.scrollTop||0,n=cores(),b=boosts();
  T.innerHTML=`<div class="vt"><header class="vt-hero"><div class="vt-title"><h2>Skyline Vault</h2><p>${n==null?'Unavailable':`${nf(n)} Forge Core${n===1?'':'s'}`} · ${b==null?'Unavailable':`${nf(b)} Double XP`}</p></div>
    <div class="vt-tabs" role="tablist" aria-label="Vault">${TABS.map(([id,l])=>`<button type="button" role="tab" id="vt-t-${id}" aria-controls="vt-panel" aria-selected="${id===S.tab}" tabindex="${id===S.tab?0:-1}" data-vt="${id}">${l}</button>`).join('')}</div></header>
   <div class="vt-body" role="tabpanel" id="vt-panel" aria-labelledby="vt-t-${S.tab}"><div class="vt-list">${L.map(x=>`<button type="button" class="vt-card${x===it?' on':''}" data-it="${esc(x.id)}" aria-pressed="${x===it}"><img src="${esc(x.img)}" alt="" loading="lazy" decoding="async"><span><b>${esc(x.name)}</b><small>${esc(x.line)}</small></span>${'n' in x?`<strong aria-label="Owned: ${qty(x.n)}">${qty(x.n)}</strong>`:x.on?'<strong class="ok" aria-hidden="true">✓</strong>':''}</button>`).join('')}
    ${more.length?`<h4 class="vt-more">Not yet owned</h4>${more.map(d=>`<div class="vt-card lock"><img src="items/dice-${d.id}.jpg" alt="" loading="lazy" decoding="async"><span><b>${esc(d.name)}</b><small>${esc(d.price?'In the Shop':from(d))}</small></span></div>`).join('')}`:''}
    ${!L.length?'<p class="vt-none">Nothing saved here yet.</p>':''}</div><aside class="vt-detail" aria-live="polite">${detail(it)}</aside></div></div>`;
  T.querySelector('.vt-list').scrollTop=scroll;
  T.querySelectorAll('[data-vt]').forEach(x=>{x.onclick=()=>{S.tab=x.dataset.vt;sfx('tap');draw(T,'tab')};
   x.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();const i=TABS.findIndex(t=>t[0]===S.tab);S.tab=TABS[(i+d+TABS.length)%TABS.length][0];draw(T,'tab')}});
  T.querySelectorAll('[data-it]').forEach(x=>x.onclick=()=>{S.sel[S.tab]=x.dataset.it;sfx('tap');draw(T,'item')});
  const go=T.querySelector('[data-go]');if(go)go.onclick=()=>act(go.dataset.go,it,T);
  if(focus==='tab')T.querySelector('[data-vt][aria-selected=true]')?.focus({preventScroll:true});
  if(focus==='item')T.querySelector('.vt-card.on')?.focus({preventScroll:true});
  // Balances can change while the screen is open (cloud sync, another tab): redraw only when a value differs.
  clearInterval(timer);timer=setInterval(()=>{if(!host||!host.isConnected||!host.querySelector('.vt')){clearInterval(timer);host=null;return}if(key()!==shown)draw(host)},1500)}
 async function act(k,it,T){
  if(k==='equip'){if(it&&itemOwned('dice',it.id)){equipItem('dice',it.id);sfx('win');draw(T,'item')}return}
  if(k==='season'||k==='tokens'){homeTab(k);return}
  if(k==='forge'){const t=forgeToken();if(!t)return homeTab('tokens');await forge().open(t);if(T.isConnected&&T.querySelector('.vt'))draw(T)}}
 paneVault=draw;
 const css=document.createElement('style');css.textContent=`
 .vt{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;padding-bottom:6px;color:#f2f5f7}
 .vt-hero{flex:none;display:flex;align-items:center;gap:20px;min-height:64px;padding:8px 14px;box-sizing:border-box;border-radius:14px;border:1px solid #c9a85a;background:linear-gradient(90deg,#071929 58%,#07192900 76%),url(items/vault/header.webp) right 45%/300px auto no-repeat #071929}
 .vt-title{min-width:0}.vt-title h2{margin:0;letter-spacing:0;font-size:19px;line-height:1.15;color:#fff!important}.vt-title p{margin:2px 0 0;font-size:12px;color:#e7cf95!important;text-shadow:0 1px 3px #071929}
 .vt-tabs{display:flex;gap:4px;padding:4px;border-radius:13px;background:#071929d9;border:1px solid #ffffff24}
 .vt-tabs button{min-height:44px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:#dfe9ef;font:700 13px Manrope,system-ui;cursor:pointer}
 .vt-tabs button[aria-selected=true]{background:linear-gradient(180deg,#ffe39a,#d9a648);color:#1a1406}
 .vt-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:8px}
 .vt-list{min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:grid;grid-auto-rows:max-content;gap:6px;align-content:start;padding:2px}
 .vt-card{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;box-sizing:border-box;min-height:64px;padding:6px 12px 6px 6px;border-radius:12px;border:1px solid #2f5166;background:linear-gradient(180deg,#0f2a3d,#0a1f2e);color:inherit;font:inherit;text-align:left;cursor:pointer}
 .vt-card img{width:52px;height:52px;object-fit:contain;border-radius:9px}.vt-card span{display:grid;min-width:0}.vt-card b{font-size:14px;color:#fff;overflow-wrap:anywhere}.vt-card small{font-size:11.5px;color:#b5cad5;line-height:1.3}
 .vt-card>strong{font-size:22px;color:#f4d28b;font-variant-numeric:tabular-nums}.vt-card>strong.ok{font-size:16px;color:#7fe0a4}
 .vt-card.on{border-color:#f4d28b;box-shadow:0 0 0 1px #f4d28b inset}.vt-card.lock{cursor:default;opacity:.62}
 .vt-more{margin:6px 2px 0;font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:#a9c1cc}.vt-none{margin:0;padding:16px;font-size:13px;color:#b5cad5;border:1px dashed #2f5166;border-radius:12px}
 .vt-detail{min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;box-sizing:border-box;padding:10px 12px;border-radius:14px;border:1px solid #2f5166;background:#102b3d;display:flex;flex-direction:column;gap:12px}.vt-a,.vt-b{display:flex;flex-direction:column;gap:7px;min-width:0}
 .vt-dh{display:flex;gap:12px;align-items:center}.vt-dh img{width:68px;height:68px;flex:none;object-fit:contain;border-radius:12px}.vt-dh small{font-size:11px;color:#e7bd60;font-weight:700}.vt .vt-dh h3{margin:0;letter-spacing:0;font-size:17px;line-height:1.2;color:#fff}.vt-dh strong{font-size:13.5px;color:#f4d28b}
 .vt-detail p{margin:0;font-size:12.5px;line-height:1.4;color:#d3e0e7}.vt-detail .vt-note{color:#ffd59a}.vt-detail h4{margin:2px 0 0;font-size:11.5px;color:#a9c1cc}
 .vt-detail ul{list-style:none;margin:0;padding:0;display:grid;gap:3px}.vt-detail li{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;line-height:1.35}.vt-detail li b{color:#f4d28b;white-space:nowrap}
 .vt-prog span{font-size:12px;color:#d3e0e7}.vt-prog i{display:block;height:7px;margin-top:3px;border-radius:4px;background:#24465a;overflow:hidden}.vt-prog em{display:block;height:100%;background:linear-gradient(90deg,#1fc6c0,#7ff3ea)}
 .vt-go{flex:none;min-height:44px;border:1px solid #f6dc95;border-radius:12px;background:linear-gradient(180deg,#f3d27e,#d9a845);color:#1a1406;font:800 13.5px Manrope,system-ui;cursor:pointer;padding:0 14px}.vt-go.off{background:#1d3a4e;color:#cfe0e7;border-color:#3d6075;cursor:default}
 .vt-empty{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;flex:1}.vt-empty img{width:56px;height:56px;object-fit:contain;opacity:.75}.vt-empty b{color:#fff}.vt-empty .vt-go{align-self:stretch}
 .vt button:focus-visible{outline:3px solid #7ff3ea;outline-offset:2px}
 @media (min-height:560px){.vt{gap:12px}.vt-hero{min-height:150px;padding:16px 20px;align-items:flex-end;background-size:100% 100%,auto 230%;background-position:0 0,right 45%}.vt-title h2{font-size:28px}.vt-title p{font-size:14px}.vt-title{flex:0 0 auto}.vt-dh img{width:112px;height:112px}.vt-card{min-height:76px}}
 @media (max-height:559px) and (min-width:601px){.vt{gap:6px}.vt-hero{min-height:56px;padding:4px 14px}.vt-tabs{padding:2px}.vt-body{grid-template-columns:minmax(0,1fr) minmax(0,1.45fr)}.vt-detail{flex-direction:row;padding:8px 12px;gap:14px}.vt-a{flex:1.1 1 0}.vt-b{flex:1 1 0}.vt-a:only-child{flex:1}.vt-a .vt-go{margin-top:auto}.vt-dh img{display:none}.vt-dh>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 10px}.vt .vt-dh h3{font-size:15.5px}.vt-dh small{display:none}.vt-detail p{font-size:12px;line-height:1.3}.vt-empty{gap:4px}.vt-empty img{display:none}}
 @media (max-height:380px) and (min-width:601px){.vt{gap:5px}.vt-hero{min-height:48px;padding:0 14px}.vt-tabs{padding:0}.vt-a{gap:3px}.vt-detail{padding:5px 10px}.vt-detail p{font-size:11.5px;line-height:1.25}.vt-body{grid-template-columns:minmax(0,1fr) minmax(0,1.7fr)}}
 @media (max-width:600px){.vt-hero{flex-direction:column;align-items:stretch;min-height:0;gap:10px;background-size:100% 100%,auto 180%}.vt-body{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);overflow-y:auto}.vt-list,.vt-detail{overflow:visible}.vt-tabs button{flex:1;padding:0 6px}}
 html.light .vt-card{background:#fff;border-color:#d3dbe4}html.light .vt-card b,html.light .vt-dh h3,html.light .vt-empty b{color:#13284a}html.light .vt-card small,html.light .vt-detail p,html.light .vt-detail li,html.light .vt-prog span{color:#3a4d63}html.light .vt-card>strong,html.light .vt-dh strong,html.light .vt-detail li b,html.light .vt-dh small{color:#8a5a00}html.light .vt-card>strong.ok{color:#1c7a41}
 html.light .vt-detail{background:#fff;border-color:#d3dbe4}html.light .vt-detail h4,html.light .vt-more,html.light .vt-none{color:#4a5d73}html.light .vt-detail .vt-note{color:#8a4b00}html.light .vt-prog i{background:#dfe6ee}html.light .vt-card.on{border-color:#b07a12;box-shadow:0 0 0 1px #b07a12 inset}html.light .vt-go.off{background:#e6ecf2;color:#3a4d63;border-color:#cfd8e2}`;
 document.head.append(css);
 window.SkylineVault=Object.freeze({version:1,cores,boosts,items:t=>items(t).map(({id,name,n,on})=>({id,name,...(n===undefined?{}:{n}),...(on===undefined?{}:{on})}))});
})();
