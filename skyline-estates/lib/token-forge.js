/* Skyline Estates — Token Forge (owner decisions, 14 Dec 2026).
   Two Chaotic tokens from the same family (Road & Rail, Sea & Sky, Culture & Fortune) fuse into one Ascendant token:
   the base keeps its shape, both powers stay active and matching perks add up (capped, see FUSE_CAP in the game).
   Cost: 50,000 coins + 3 Forge Cores. Both originals stay in the collection; each token can be in one fusion at a
   time. Unfuse returns the 3 Cores and half the coins; a fusion you have made once stays in your Forge history.
   Forge Cores: 1 per ranked Skyline Duel win (up to 3 a day) and from Season track tiers.
   Perks apply in solo, Career and casual or friends' online games; ranked Duels show the look with equal perks. */
(()=>{
 'use strict';
 if(window.SkylineTokenForge)return;
 const COST={coins:50000,cores:3},REFUND={coins:25000,cores:3},DAILY_DUEL_CORES=3,UNDO_MS=36e5,LOCK_MS=7*864e5;
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const nm=t=>((typeof TOKEN_INFO!=='undefined'&&TOKEN_INFO[t])||[t])[0];
 const nf=n=>{try{return nfmt(n)}catch(e){return String(n)}};
 const fam=t=>TOKEN_FAMILY[t]?TOKEN_FAMILIES[TOKEN_FAMILY[t]]:null;
 function st(){let f=PREF.forge;if(!f||f.v!==1||typeof f!=='object')f=PREF.forge={v:1,fused:{},seen:{},cores:0,day:null};
  if(!f.fused||typeof f.fused!=='object')f.fused={};if(!f.seen||typeof f.seen!=='object')f.seen={};f.cores=Number.isSafeInteger(f.cores)&&f.cores>0?f.cores:0;return f}
 const chaotic=t=>!!TOKEN_FAMILY[t]&&tokLv(t)===6;
 function fusionOf(t){const F=st().fused;if(F[t]&&F[t].donor)return{base:t,donor:F[t].donor};for(const b of Object.keys(F))if(F[b]&&F[b].donor===t)return{base:b,donor:t};return null}
 const inMatch=()=>typeof G!=='undefined'&&G&&!G.over&&!G.sim;
 function reason(base,donor){
  if(!TOKEN_FAMILY[base]||!TOKEN_FAMILY[donor])return'Choose two tokens.';
  if(base===donor)return'Choose two different tokens.';
  if(!fuseOk(base,donor))return`${nm(donor)} is in ${fam(donor).name}. Only tokens from the same family can fuse.`;
  const a=fusionOf(base),b=fusionOf(donor);if(a)return`${nm(base)} is already in a fusion. Unfuse it first.`;if(b)return`${nm(donor)} is already in a fusion. Unfuse it first.`;
  if(!chaotic(base))return`${nm(base)} needs to reach Chaotic first.`;
  if(!chaotic(donor))return`${nm(donor)} needs to reach Chaotic first.`;
  if(inMatch())return'Finish your match first.';
  if(st().cores<COST.cores)return`You need ${COST.cores} Forge Cores (you have ${st().cores}). Win ranked Skyline Duels or reach Season track tiers to earn them.`;
  if(PREF.coins<COST.coins)return`You need ${nf(COST.coins)} coins.`;
  return''}
 function fuse(base,donor){const why=reason(base,donor);if(why)return{ok:false,reason:why};
  if(!spendCoins(COST.coins))return{ok:false,reason:`You need ${nf(COST.coins)} coins.`};
  const F=st();F.cores-=COST.cores;F.fused[base]={donor,at:Date.now()};F.seen[base+'|'+donor]=F.seen[base+'|'+donor]||Date.now();savePref();
  try{if(typeof refreshCoins==='function')refreshCoins()}catch(e){}return{ok:true}}
 // A fusion can be undone within an hour (mistakes), then stays locked for 7 days so fusions can't be swapped per match.
 function unfuseWait(base){const f=fusionOf(base);if(!f)return 0;const at=st().fused[f.base].at||0,age=Date.now()-at;return age<UNDO_MS||age>=LOCK_MS?0:at+LOCK_MS-Date.now()}
 const dayText=ms=>{try{return new Date(Date.now()+ms).toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}catch(e){return Math.ceil(ms/864e5)+' days'}};
 function unfuse(base){const f=fusionOf(base);if(!f)return{ok:false,reason:'This token is not in a fusion.'};if(inMatch())return{ok:false,reason:'Finish your match first.'};
  const wait=unfuseWait(base);if(wait>0)return{ok:false,reason:`Fusions are locked for 7 days after the first hour. You can unfuse from ${dayText(wait)}.`};
  const F=st();delete F.fused[f.base];F.cores+=REFUND.cores;savePref();addCoins(REFUND.coins,'Unfuse refund');return{ok:true,base:f.base,donor:f.donor}}
 function earnCore(source,n){n=Number.isSafeInteger(n)&&n>0?Math.min(n,5):1;const F=st();
  if(source==='duel'){const d=new Date().toISOString().slice(0,10);if(!F.day||F.day.d!==d)F.day={d,n:0};if(F.day.n>=DAILY_DUEL_CORES)return 0;F.day.n++;n=1}
  F.cores+=n;savePref();return n}
 const preview=(base,donor)=>{try{return fusedPower(base,donor)}catch(e){return null}};
 const perkList=R=>R?String(R.txt||'').split(' · ').slice(1).join(' · '):'';
 const art=(a,b)=>{const A=typeof ascArt==='function'?ascArt(a,b):null;return A?{...A,src:'items/forge/asc-'+A.slug+'.webp'}:null};
 const title=(a,b)=>typeof ascName==='function'?ascName(a,b):'Ascendant '+nm(a);
 // Opened from the Vault there are no token cards on screen, so use the token's own picture file.
 const pic=t=>{const s=typeof TOK_SLUG!=='undefined'&&TOK_SLUG[t],e=s&&typeof ITEM_PICS!=='undefined'&&ITEM_PICS['tok-'+s];return e?`<img src="items/tok-${s}.${e}" alt="">`:`<span class="tf-emo">${esc(t)}</span>`};
 const img=t=>{const c=document.querySelector(`.rf-token-card[data-token="${CSS.escape(t)}"] img`);return c&&c.src?`<img src="${esc(c.src)}" alt="">`:pic(t)};

 /* ---- Forge flow ---- */
 async function open(base){if(typeof modal!=='function')return;const F=fam(base);
  if(!F)return;const fu=fusionOf(base);if(fu)return manage(fu);
  const kin=Object.keys(TOKEN_FAMILY).filter(t=>t!==base&&TOKEN_FAMILY[t]===TOKEN_FAMILY[base]);
  const list=kin.map(t=>{const r=reason(base,t);return`<li class="${r?'off':'on'}"><span class="tf-ic">${img(t)}</span><b>${esc(nm(t))}</b><small>${esc(r||perkList(preview(base,t)))}</small></li>`}).join('');
  const btns=kin.filter(t=>!reason(base,t)).map(t=>({k:'d'+t,label:'Fuse with '+nm(t)}));
  const k=await modal({cls:'wide tf-modal',html:`<div class="mh">Token Forge</div><div class="tf-top"><span class="tf-fam" style="--tf:${F.ui}">${esc(F.name)}</span><span class="tf-res">⬢ ${nf(st().cores)} Forge Core${st().cores===1?'':'s'} · ${nf(PREF.coins)} coins</span></div>
   <p class="tf-lead">${esc(nm(base))} is the base: it keeps its shape and powers. Pick a donor from ${esc(F.name)}: its powers join in and its colour trims the new token. Both tokens stay in your collection.</p>
   <ul class="tf-list">${list}</ul>${Object.keys(st().seen).length?`<p class="tf-cost">Forge history: ${Object.keys(st().seen).map(k=>k.split('|').map(nm).join(' + ')).map(esc).join(' · ')}</p>`:''}<p class="tf-cost">Cost: ${nf(COST.coins)} coins + ${COST.cores} Forge Cores. Perks work in solo, Career and casual online games; ranked Duels show the look with equal perks.</p>`,btns:[...btns,{k:'x',label:'Close',primary:!btns.length}]});
  if(!k||k==='x')return;return confirmFuse(base,k.slice(1))}
 async function confirmFuse(base,donor){const R=preview(base,donor),F=fam(base);
  const k=await modal({cls:'wide tf-modal',html:`<div class="mh">Fuse ${esc(nm(base))} + ${esc(nm(donor))}?</div>
   <div class="tf-pair"><span class="tf-ic big">${img(base)}</span><span class="tf-plus">+</span><span class="tf-ic big">${img(donor)}</span><span class="tf-plus">→</span>${art(base,donor)?`<span class="tf-ic big tf-art"><img src="${esc(art(base,donor).src)}" alt=""></span>`:''}<span class="tf-asc" style="--tf:${F.ui}">Ascendant<br><b>${esc(title(base,donor))}</b></span></div>
   <p class="tf-perks"><b>${esc(R.powerName)}</b><br>${esc(perkList(R))}</p><p class="tf-cost">${nf(COST.coins)} coins + ${COST.cores} Forge Cores. You can undo it within an hour; after that it stays for at least 7 days. Unfusing gives back ${REFUND.cores} Cores and ${nf(REFUND.coins)} coins.</p>`,
   btns:[{k:'go',label:'Fuse',primary:true},{k:'x',label:'Cancel'}]});
  if(k!=='go')return;const r=fuse(base,donor);if(!r.ok){toast(r.reason);return}return reveal(base,donor)}
 async function reveal(base,donor){const F=fam(base),R=preview(base,donor);try{sfx('win')}catch(e){}
  await modal({cls:'wide tf-modal tf-reveal-m',html:`<div class="tf-reveal" style="--tf:${F.ui};--tfe:${F.edge}"><span class="tf-a">${img(base)}</span><span class="tf-b">${img(donor)}</span><span class="tf-burst"></span>${art(base,donor)?`<span class="tf-final"><img src="${esc(art(base,donor).src)}" alt=""></span>`:''}</div>
   <div class="mh tf-title">${esc(title(base,donor))}</div><p class="tf-perks"><b>${esc(R.powerName)}</b><br>${esc(perkList(R))}</p><p class="tf-cost">Equip ${esc(nm(base))} to play as ${esc(title(base,donor))}.${art(base,donor)?'':` ${esc(nm(donor))} orbits it on the board.`}</p>`,btns:[{k:'ok',label:'Brilliant',primary:true}]});
  paint(true)}
 async function manage(f){const R=preview(f.base,f.donor),F=fam(f.base);
  const k=await modal({cls:'wide tf-modal',html:`<div class="mh">${esc(title(f.base,f.donor))}</div><div class="tf-pair">${art(f.base,f.donor)?`<span class="tf-ic big tf-art"><img src="${esc(art(f.base,f.donor).src)}" alt=""></span>`:''}<span class="tf-ic big">${img(f.base)}</span><span class="tf-plus">+</span><span class="tf-ic big">${img(f.donor)}</span><span class="tf-asc" style="--tf:${F.ui}">${esc(F.name)}</span></div>
   <p class="tf-perks"><b>${esc(R.powerName)}</b><br>${esc(perkList(R))}</p><p class="tf-cost">${unfuseWait(f.base)>0?`Locked: you can unfuse from ${esc(dayText(unfuseWait(f.base)))}. Fusions can be undone within an hour, then stay for at least 7 days.`:`Unfuse to free both tokens for another fusion. You get back ${REFUND.cores} Forge Cores and ${nf(REFUND.coins)} coins; this fusion stays in your Forge history.`}</p>`,
   btns:[{k:'x',label:'Close',primary:true},...(unfuseWait(f.base)>0?[]:[{k:'un',label:'Unfuse',danger:true}])]});
  if(k!=='un')return;const c=await modal({html:`<div class="mh">Unfuse ${esc(title(f.base,f.donor))}?</div><div class="mtxt">${esc(title(f.base,f.donor))} goes away and ${esc(nm(f.base))} and ${esc(nm(f.donor))} are free again. You get back ${REFUND.cores} Forge Cores and ${nf(REFUND.coins)} coins (half the coin cost).</div>`,btns:[{k:'y',label:'Unfuse',danger:true},{k:'x',label:'Keep it',primary:true}]});
  if(c!=='y')return;const r=unfuse(f.base);toast(r.ok?`Unfused · +${REFUND.cores} Forge Cores · +${nf(REFUND.coins)} coins`:r.reason);paint(true)}

 /* ---- Collection decoration: Ascendant pill on cards and a Forge box in the token panel ---- */
 function paint(force){const T=document.getElementById('title'),root=T&&T.querySelector('.rf-token.rf-collection-grid');if(!root)return;
  root.querySelectorAll('.rf-token-card').forEach(c=>{const t=c.dataset.token,f=fusionOf(t),key=f?f.base+'|'+f.donor:'';if(!force&&c.dataset.tf===key)return;c.dataset.tf=key;
   c.classList.toggle('tf-asc-card',!!f&&f.base===t&&!!fusedDonor(t));c.querySelector('.tf-badge')?.remove();
   const pic=c.querySelector('img'),A=f&&f.base===t&&fusedDonor(t)?art(f.base,f.donor):null;if(pic){if(!pic.dataset.tfOrig)pic.dataset.tfOrig=pic.getAttribute('src')||'';const want=A?A.src:pic.dataset.tfOrig;if(want&&pic.getAttribute('src')!==want){pic.setAttribute('src',want);pic.removeAttribute('srcset')}}
   if(f&&f.base===t&&fusedDonor(t)){const pill=c.querySelector('.rf-rarity');if(pill){pill.textContent='Ascendant';pill.style.setProperty('--cl-rarbg',fam(t).ui)}const b=document.createElement('i');b.className='tf-badge';b.title='Fused with '+nm(f.donor);b.textContent=f.donor;c.append(b)}
   else if(f&&f.donor===t){const b=document.createElement('i');b.className='tf-badge in';b.title='Fused into '+nm(f.base);b.textContent='⬢';c.append(b)}});
  const det=root.querySelector('.rf-token-detail'),sel=root.querySelector('.rf-token-card.selected'),lad=det&&det.querySelector('.cl-ladder');if(!lad||!sel)return;
  const t=sel.dataset.token,f=fusionOf(t),F=fam(t);if(!F)return;const key=[t,f&&f.base,f&&f.donor,tokLv(t),st().cores].join('|');let box=lad.querySelector('.tf-box');
  if(box&&box.dataset.k===key&&!force)return;if(!box){box=document.createElement('div');box.className='tf-box';lad.append(box)}box.dataset.k=key;
  const fam$=`<span class="tf-fam" style="--tf:${F.ui}">${esc(F.name)}</span>`;
  if(f&&f.base===t&&fusedDonor(t)){const R=preview(t,f.donor);box.innerHTML=`<div class="tf-h">${fam$}<b>${esc(title(t,f.donor))} · ${esc(nm(t))} + ${esc(nm(f.donor))}</b></div><small>${esc(perkList(R))}</small><button type="button" class="tf-btn">Manage fusion</button>`}
  else if(f){box.innerHTML=`<div class="tf-h">${fam$}<b>Fused into ${esc(title(f.base,f.donor))}</b></div><button type="button" class="tf-btn">Manage fusion</button>`}
  else if(chaotic(t)){box.innerHTML=`<div class="tf-h">${fam$}<b>Token Forge</b></div><small>Fuse with another Chaotic ${esc(F.name)} token to make an Ascendant token with both powers. ⬢ ${nf(st().cores)} Forge Core${st().cores===1?'':'s'}</small><button type="button" class="tf-btn go">Open Token Forge</button>`}
  else box.innerHTML=`<div class="tf-h">${fam$}<b>Token Forge</b></div><small>Reach Chaotic to fuse this token with another Chaotic ${esc(F.name)} token.</small>`;
  box.querySelector('.tf-btn')?.addEventListener('click',()=>open(f?f.base:t))}
 const css=document.createElement('style');css.textContent=`
 .tf-fam{display:inline-block;padding:2px 9px;border-radius:999px;background:var(--tf);color:#10182a;font-weight:800;font-size:11px;letter-spacing:.02em}
 .tf-box{margin-top:12px;padding:12px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);display:grid;gap:8px}
 .tf-box .tf-h{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.tf-box small{opacity:.8;line-height:1.4}
 .tf-btn{justify-self:start;border-radius:999px;padding:8px 16px;font-weight:800;border:1px solid rgba(255,255,255,.25);background:transparent;color:inherit}.tf-btn.go{background:linear-gradient(90deg,#f6d27a,#e2b13c);color:#1b1300;border:0}
 .rf-token-card{position:relative}.tf-badge{position:absolute;right:10px;bottom:10px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:15px;background:#0e1626;border:2px solid #9b6bff;box-shadow:0 0 0 2px rgba(255,255,255,.08)}.tf-badge.in{font-size:12px;color:#cdbbff;border-color:#55607a}
 .tf-asc-card{box-shadow:0 0 0 2px rgba(155,107,255,.55),0 0 18px rgba(111,198,255,.25)}
 .tf-modal .tf-top{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 8px}.tf-res{font-weight:700;opacity:.85}
 .tf-lead,.tf-cost{font-size:13px;opacity:.85;line-height:1.45;margin:6px 0}.tf-perks{line-height:1.5;margin:8px 0}
 .tf-list{list-style:none;margin:6px 0;padding:0;display:grid;gap:6px}.tf-list li{display:grid;grid-template-columns:40px 1fr;column-gap:10px;align-items:center;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.04)}
 .tf-list li small{grid-column:2;opacity:.75;font-size:12px}.tf-list li.off{opacity:.55}
 .tf-ic{grid-row:span 2;width:40px;height:40px;border-radius:10px;overflow:hidden;display:grid;place-items:center;background:rgba(255,255,255,.06)}.tf-ic img{width:100%;height:100%;object-fit:cover}.tf-ic.big{width:64px;height:64px;border-radius:14px}
 .tf-emo{font-size:26px}.tf-pair{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0}.tf-plus{font-size:22px;opacity:.7}
 .tf-asc{padding:8px 12px;border-radius:12px;background:var(--tf);color:#10182a;font-weight:700;line-height:1.2}
 .tf-reveal{position:relative;height:150px;margin:4px auto 6px;max-width:320px}
 .tf-reveal .tf-a,.tf-reveal .tf-b{position:absolute;top:30px;width:90px;height:90px;border-radius:20px;overflow:hidden;display:grid;place-items:center;background:rgba(255,255,255,.06)}
 .tf-reveal img{width:100%;height:100%;object-fit:cover}.tf-reveal .tf-emo{font-size:48px}
 .tf-reveal .tf-a{left:0;animation:tfA 1.4s cubic-bezier(.5,0,.2,1) forwards}.tf-reveal .tf-b{right:0;animation:tfB 1.4s cubic-bezier(.5,0,.2,1) forwards}
 .tf-burst{position:absolute;left:50%;top:75px;width:10px;height:10px;margin:-5px;border-radius:50%;background:var(--tf);opacity:0;animation:tfBurst 1.1s .95s ease-out forwards}
 .tf-title{animation:tfIn .5s 1.3s both}
 .tf-art{border:2px solid #9b6bff;box-shadow:0 0 0 2px #2fd6c3}
 .tf-final{position:absolute;left:calc(50% - 70px);top:5px;width:140px;height:140px;border-radius:24px;overflow:hidden;opacity:0;animation:tfIn .6s 1.25s both;box-shadow:0 0 0 3px #2fd6c3,0 0 30px #9b6bff}.tf-final img{width:100%;height:100%;object-fit:cover}
 @keyframes tfA{to{left:calc(50% - 45px);box-shadow:0 0 0 3px var(--tfe),0 0 40px var(--tfe)}}
 @keyframes tfB{60%{right:calc(50% - 45px);opacity:1;transform:scale(1)}to{right:calc(50% - 45px);opacity:0;transform:scale(.4)}}
 @keyframes tfBurst{0%{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(26)}}
 @keyframes tfIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
 @media (prefers-reduced-motion:reduce){.tf-reveal .tf-a,.tf-reveal .tf-b,.tf-burst,.tf-title{animation-duration:.01s;animation-delay:0s}}
 .pt.asc{position:relative;isolation:isolate}
 .pt.asc::before{content:'';position:absolute;inset:-4px;border-radius:50%;z-index:-1;background:conic-gradient(from var(--asc-a,0deg),#ff3f6c,#ffb02e,#f6e05e,#3fd0a0,#2fd6c3,#6fc6ff,#9b6bff,#ff3f6c);animation:ascSpin 6s linear infinite;-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 calc(100% - 3.5px));mask:radial-gradient(farthest-side,transparent calc(100% - 4px),#000 calc(100% - 3.5px));filter:drop-shadow(0 0 5px rgba(155,107,255,.7))}
 .pt.asc .ptfx{position:absolute;right:-7px;top:-7px;z-index:2;font-style:normal;font-size:12px;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;background:#0e1626;border:1px solid rgba(255,255,255,.4)}
 @property --asc-a{syntax:'<angle>';inherits:false;initial-value:0deg}
 @keyframes ascSpin{to{--asc-a:360deg}}
 @media (prefers-reduced-motion:reduce){.pt.asc::before{animation:none}}`;
 document.head.append(css);
 let raf=0;const mo=new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;try{paint(false)}catch(e){}})});
 const start=()=>{const T=document.getElementById('title');if(T)mo.observe(T,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
 window.SkylineTokenForge=Object.freeze({version:1,COST,REFUND,DAILY_DUEL_CORES,UNDO_MS,LOCK_MS,unfuseWait,cores:()=>st().cores,fusionOf,reason,fuse,unfuse,earnCore,open,preview,paint});
})();
