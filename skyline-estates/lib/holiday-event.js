/* Holiday events (Dec 2026): Winter Lights (15 Dec – 6 Jan) and Spring Lights (the week before Easter to the week after).
   - Gift calendar: one free gift per calendar day you open the game during the event.
   - Event track: 10 tiers filled with snowflakes from finished matches (and some gifts).
   - Tier 10 is the Firework Rocket 🎆, a holiday-only token. It can only be earned while an event is on; once earned it is
     kept for good and plays all year. It comes back to earn at the next holiday event. Players who already own it get
     coins at tier 10 instead.
   - Six Forge Cores per event in all: three from gifts, three from the track.
   Progress belongs to one event window (PREF.hol.id) and starts fresh at the next one. Rewards use the existing
   coin, SC ledger, Forge Core and item paths; SC grants are keyed so a reward can never be paid twice. */
(()=>{
'use strict';
if(window.SkylineHoliday)return;
const TOKEN='🎆',FRAME='holiday';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const L=s=>s; // text is translated on screen by lib/i18n.js
const nowD=()=>window.__holidayNow?new Date(window.__holidayNow):new Date();
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

/* ---------- when ---------- */
function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return new Date(y,Math.floor(n/31)-1,n%31+1)}
const WINTER={kind:'winter',name:'Winter Lights',icon:'❄️',unit:'snowflakes',uicon:'❄️'},SPRING={kind:'spring',name:'Spring Lights',icon:'🥚',unit:'eggs',uicon:'🥚'};
function windows(y){const E=easter(y);return[
  {...WINTER,id:'winter-'+(y-1),start:new Date(y-1,11,15),end:new Date(y,0,7)},
  {...SPRING,id:'spring-'+y,start:new Date(y,E.getMonth(),E.getDate()-7),end:new Date(y,E.getMonth(),E.getDate()+9)},
  {...WINTER,id:'winter-'+y,start:new Date(y,11,15),end:new Date(y+1,0,7)}]}
function current(){const n=nowD();return windows(n.getFullYear()).find(w=>n>=w.start&&n<w.end)||null}
function upcoming(){const n=nowD(),y=n.getFullYear();return windows(y).concat(windows(y+1)).filter(w=>w.start>n).sort((a,b)=>a.start-b.start)[0]}
const dateTxt=d=>{let lang;try{lang=window.SkylineI18n?SkylineI18n.active():undefined}catch(e){}try{return d.toLocaleDateString(lang,{day:'numeric',month:'long'})}catch(e){return ymd(d)}};
const lastDay=w=>new Date(w.end.getTime()-864e5);

/* ---------- rewards ---------- */
const GIFTS=[{coins:250},{snow:20},{sc:300},{cores:1},{coins:400},{snow:30},{sc:500},{coins:600},{cores:1},{snow:40},{sc:800},{coins:1000},{snow:50},{cores:1}];
const TIERS=[[30,{coins:500}],[70,{sc:500}],[120,{cores:1}],[180,{coins:1000}],[250,{frame:FRAME}],[330,{cores:1}],[420,{sc:1500}],[520,{coins:2500}],[630,{cores:1}],[750,{token:TOKEN}]];
const SNOW_GAME=20,SNOW_WIN=20;
const owned=()=>!!(PREF.inv&&PREF.inv.tok&&PREF.inv.tok[TOKEN]);
function st(){const w=current();if(!w)return null;let h=PREF.hol;if(!h||h.id!==w.id){h=PREF.hol={id:w.id,gifts:0,last:'',snow:0,claimed:[]};try{savePref()}catch(e){}}return h}
const fmtSC=n=>{try{return SkylineCurrency.formatCash(n)}catch(e){return 'SC '+n+'M'}};
const coinTxt=n=>{try{return nfmt(n)+' '+L('coins')}catch(e){return n+' coins'}};
function label(r,w){if(r.coins)return coinTxt(r.coins);if(r.sc)return fmtSC(r.sc);if(r.cores)return r.cores+' Forge Core'+(r.cores>1?'s':'');if(r.snow)return r.snow+' '+(w||WINTER).unit;
  if(r.frame)return L('Holiday Lights frame');if(r.token)return owned()?coinTxt(5000):L('Firework Rocket token');return''}
function icon(r,w){return r.coins?'🪙':r.sc?'💎':r.cores?'🔷':r.snow?(w||WINTER).uicon:r.frame?'🖼️':r.token?TOKEN:'🎁'}
function pay(r,key,why){if(r.coins)addCoins(r.coins,why);
  if(r.sc){try{SkylineSCWallet.create(localStorage).record('holiday:'+key,r.sc,'event',why)}catch(e){}try{dispatchEvent(new Event('skyline-sc-change'))}catch(e){}}
  if(r.cores&&window.SkylineTokenForge)SkylineTokenForge.earnCore('holiday',r.cores);
  if(r.snow){const h=st();if(h)h.snow+=r.snow}
  if(r.frame){grantItem('frame',r.frame);try{PREF.frameNew&&PREF.frameNew.push(r.frame)}catch(e){}}
  if(r.token){if(owned())addCoins(5000,why);else grantItem('tok',r.token)}
  try{savePref()}catch(e){}try{refreshCoins()}catch(e){}}

/* ---------- state ---------- */
function giftReady(){const h=st();return !!h&&h.gifts<GIFTS.length&&h.last!==ymd(nowD())}
function claimable(){const h=st();if(!h)return[];return TIERS.map((t,i)=>i).filter(i=>h.snow>=TIERS[i][0]&&!h.claimed.includes(i))}
function openGift(){const h=st();if(!h||!giftReady())return null;const i=h.gifts,r=GIFTS[i],w=current();h.gifts++;h.last=ymd(nowD());pay(r,h.id+':gift'+i,w.name+' gift');return r}
function claimTier(i){const h=st();if(!h||h.claimed.includes(i)||h.snow<TIERS[i][0])return null;h.claimed.push(i);const w=current();pay(TIERS[i][1],h.id+':tier'+i,w.name+' tier '+(i+1));return TIERS[i][1]}
// Whole sentences (no dates inside) so the language layer can translate them.
function howText(){const w=current();if(w)return w.kind==='winter'?'Holiday token: reach tier 10 of the Winter Lights event before it ends. Keep it forever once earned.':'Holiday token: reach tier 10 of the Spring Lights event before it ends. Keep it forever once earned.';
  return upcoming().kind==='spring'?'Holiday token: it returns with the Spring Lights event at Easter. Keep it forever once earned.':'Holiday token: it returns with the Winter Lights event in December. Keep it forever once earned.'}

/* match rewards: every finished match earns snowflakes while an event is on */
if(typeof progressGameEnd==='function'){const _p=progressGameEnd;progressGameEnd=function(w){const r=_p.apply(this,arguments);try{const h=st();if(r&&h){const hum=typeof ownerHumans==='function'?ownerHumans():[];const won=hum.includes(w),n=SNOW_GAME+(won?SNOW_WIN:0);h.snow+=n;savePref();
  if(!FAST)setTimeout(()=>{try{toast(`${current().uicon} +${n} ${current().unit}`)}catch(e){}},900);bell()}}catch(e){}return r}}

/* sparkle trail behind the Firework Rocket while it moves */
if(typeof hopTo==='function'){const _h=hopTo;hopTo=async function(p){if(!p||p.tok!==TOKEN||!window.SkylineClassicFx||!SkylineClassicFx.trail)return _h.apply(this,arguments);
  const id=setInterval(()=>{try{SkylineClassicFx.trail(p.id)}catch(e){}},45);try{return await _h.apply(this,arguments)}finally{clearInterval(id)}}}
function burst(pid){try{SkylineClassicFx&&SkylineClassicFx.burst&&SkylineClassicFx.burst(pid)}catch(e){}}

/* ---------- screen ---------- */
const css=`
.hol-pill{display:inline-flex;align-items:center;gap:6px;height:max(40px,calc(3.1*var(--hd-u,1vw)));padding:0 14px 0 10px;border-radius:99px;border:2px solid rgba(255,211,107,.8);background:linear-gradient(180deg,#7a1630,#3d0b26);color:#fff3d0;font:800 13px/1 var(--body,'Manrope',system-ui,sans-serif);letter-spacing:.02em;cursor:pointer;position:relative;box-shadow:0 0 14px rgba(255,90,110,.35)}
.hol-pill .hi{font-size:18px}.hol-pill .hn{position:absolute;top:-3px;right:-3px;width:12px;height:12px;border-radius:50%;background:#ff4d5e;box-shadow:0 0 0 2px #0e1626}
@media (max-width:1000px){.hol-pill .ht{display:none}.hol-pill{padding:0 10px}}
@media (max-width:1000px){.hol-pill{position:fixed;top:calc(env(safe-area-inset-top,0px) + 62px);right:max(12px,env(safe-area-inset-right,0px));z-index:7;height:40px}}
.hol-m .hol-body{max-height:min(70vh,560px);overflow:auto}
.hol-m .hol-sub{opacity:.85;margin:2px 0 10px;line-height:1.45}
.hol-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:6px 0 12px}
.hol-g{position:relative;display:grid;place-items:center;gap:2px;padding:8px 2px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);font-size:11px;text-align:center;min-height:62px}
.hol-g i{font-style:normal;font-size:20px}.hol-g.done{opacity:.55}.hol-g.today{border-color:#ffd36b;background:linear-gradient(180deg,rgba(255,211,107,.22),rgba(255,74,94,.15));box-shadow:0 0 12px rgba(255,211,107,.35)}
.hol-g.done::after{content:'✓';position:absolute;top:3px;right:6px;color:#8be3a6;font-weight:800}
.hol-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.1);overflow:hidden;margin:6px 0 4px}.hol-bar i{display:block;height:100%;background:linear-gradient(90deg,#ff4a5e,#ffd36b,#ffffff)}
.hol-tr{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:8px}
.hol-t{display:grid;place-items:center;gap:3px;padding:8px 4px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);font-size:11px;text-align:center}
.hol-t b{font-size:10px;opacity:.7}.hol-t i{font-style:normal;font-size:22px}.hol-t.got{opacity:.55}.hol-t.ready{border-color:#ffd36b;cursor:pointer;box-shadow:0 0 12px rgba(255,211,107,.45)}
.hol-t.top{grid-column:span 1;background:linear-gradient(180deg,rgba(255,211,107,.25),rgba(122,22,48,.4));border-color:rgba(255,211,107,.7)}
.hol-row{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px}
.hol-tok{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;background:rgba(255,211,107,.08);border:1px solid rgba(255,211,107,.3);margin-top:12px;line-height:1.4}
.hol-tok>i{font-style:normal;font-size:30px}
@media (max-height:500px){.hol-g{min-height:44px;padding:4px 2px}.hol-g i{font-size:16px}.hol-t{padding:5px 3px}.hol-t i{font-size:18px}.hol-cal{gap:4px}}
`;
const sty=document.createElement('style');sty.textContent=css;document.head.append(sty);

function body(){const w=current(),h=st();if(!w||!h)return `<p>${esc(howText())}</p>`;
  const today=giftReady()?h.gifts:-1;
  const cal=GIFTS.map((g,i)=>`<div class="hol-g${i<h.gifts?' done':''}${i===today?' today':''}"><i>${i<h.gifts||i===today?icon(g,w):'🎁'}</i><span>Day ${i+1}</span>${i<h.gifts||i===today?`<small>${esc(label(g,w))}</small>`:''}</div>`).join('');
  const top=TIERS[TIERS.length-1][0],nx=TIERS.find(t=>h.snow<t[0]);
  const tr=TIERS.map(([need,r],i)=>{const got=h.claimed.includes(i),ready=!got&&h.snow>=need;return `<button type="button" class="hol-t${got?' got':''}${ready?' ready':''}${i===9?' top':''}" data-tier="${i}"${ready?'':' tabindex="-1"'}><b>Tier ${i+1}</b><i>${icon(r,w)}</i><span>${esc(label(r,w))}</span><small>${got?'✓':ready?'Claim':need+' '+w.uicon}</small></button>`}).join('');
  return `<p class="hol-sub"><span>Open one free gift each day and play matches to light up the track.</span> <span>Ends:</span> <span>${esc(dateTxt(lastDay(w)))}</span></p>
   <div class="hol-row"><b>Gift calendar</b>${giftReady()?`<button type="button" class="ibtn gold" id="holGift"><span aria-hidden="true">🎁</span> <span>Open today’s gift</span></button>`:`<small>${h.gifts>=GIFTS.length?'All gifts opened':'Next gift tomorrow'}</small>`}</div>
   <div class="hol-cal">${cal}</div>
   <div class="hol-row"><b>Event track</b><small>${w.uicon} ${Math.min(h.snow,top)} / ${top}${nx?'':' ✓'}</small></div>
   <div class="hol-bar"><i style="width:${Math.min(100,h.snow/top*100)}%"></i></div>
   <small>${esc(`Every finished match: +${SNOW_GAME} ${w.unit}, +${SNOW_WIN} more for a win.`)}</small>
   <div class="hol-tr">${tr}</div>
   <div class="hol-tok"><i>${TOKEN}</i><span><b>Firework Rocket</b><br><span>Midnight Payday: once per match, a pass of Start pays double. Gold sparkle trail.</span><br><small><span>Only earned during holiday events. Yours to keep and play all year once earned. It returns at Easter.</span>${owned()?' <span>You own it.</span>':''}</small></span></div>`}
async function open(){if(typeof modal!=='function')return;const w=current();
  if(!w){await modal({cls:'hol-m',html:`<div class="mh">${esc(L('Holiday events'))}</div><p>${esc(howText())}</p>`,btns:[{k:'x',label:L('Close'),primary:true}]});return}
  const bind=panel=>{const B=panel.querySelector('.hol-body');if(!B)return;const redraw=()=>{B.innerHTML=body();bindIn()};
    const bindIn=()=>{const g=B.querySelector('#holGift');if(g)g.onclick=()=>{const r=openGift();if(r){try{sfx('win')}catch(e){}toast(`🎁 ${label(r,w)}`)}redraw();bell()};
      B.querySelectorAll('.hol-t.ready').forEach(b=>b.onclick=()=>{const i=+b.dataset.tier,r=claimTier(i);if(r){try{sfx('win')}catch(e){}toast(`${icon(r,w)} ${label(r,w)}`);if(r.token&&!PREF.hol.tokenToast){PREF.hol.tokenToast=1;try{confetti()}catch(e){}}}redraw();bell()})};bindIn()};
  await modal({cls:'wide hol-m',html:`<div class="mh">${w.icon} ${esc(w.name)}</div><div class="hol-body">${body()}</div>`,onMount:bind,btns:[{k:'x',label:L('Close'),primary:true}]});bell()}
function bell(){const w=current(),home=document.querySelector('#title .home.hd-on'),anchor=document.getElementById('hInbox')||document.querySelector('#title .home.hd-on .hd-gear');let b=document.getElementById('hHoliday');
  if(!w||!home||!anchor){if(b&&!w)b.remove();return}
  if(b&&b.parentNode!==anchor.parentNode){b.remove();b=null}
  if(!b){b=document.createElement('button');b.id='hHoliday';b.type='button';b.className='hol-pill';b.onclick=open;anchor.parentNode.insertBefore(b,anchor)}
  const dot=giftReady()||claimable().length>0;b.innerHTML=`<span class="hi" aria-hidden="true">${w.icon}</span><span class="ht">${esc(L(w.name))}</span>${dot?'<i class="hn" aria-hidden="true"></i>':''}`;b.setAttribute('aria-label',L(w.name)+(dot?', '+L('rewards ready'):''))}
const T=document.getElementById('title');let pend=0;if(T)new MutationObserver(()=>{if(pend)return;pend=requestAnimationFrame(()=>{pend=0;if(!document.getElementById('hHoliday')||!document.getElementById('hHoliday').isConnected)bell()})}).observe(T,{childList:true,subtree:true});
window.SkylineHoliday=Object.freeze({version:1,TOKEN,GIFTS,TIERS,easter,windows,current,upcoming,giftReady,claimable,openGift,claimTier,howText,open,bell,burst,_state:st});
setTimeout(bell,0);
})();
