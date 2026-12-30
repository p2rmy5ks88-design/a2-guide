/* Token Badges (owner request 30 Dec 2026): each token has three tasks with three steps. Finished matches and wins are the
   counts the game already keeps for the token, so old progress counts. The third task fits the token (auctions, trades…)
   and starts now. Three steps earn a Bronze badge, six Silver, nine Gold. Looks and small one-time coins only: a badge
   never changes a token's power. Counted once per finished match, with the same receipt as token mastery. */
(()=>{'use strict';
if(window.SkylineTokenBadges||typeof grantTokenMastery!=='function')return;
const OWN={go:{ic:'🏁',n:'Commuter',t:'Pass Start with this token',need:[50,200,600],f:s=>s.go},
 trades:{ic:'🤝',n:'Negotiator',t:'Close trades with this token',need:[3,10,30],f:s=>s.trades},
 auctions:{ic:'🔨',n:'Bidder',t:'Win auctions with this token',need:[3,10,30],f:s=>s.aucWins},
 buys:{ic:'🏘️',n:'Collector',t:'Buy properties with this token',need:[40,150,400],f:s=>s.buys},
 builds:{ic:'🏗️',n:'Developer',t:'Build with this token',need:[30,120,350],f:s=>(s.houses|0)+(s.hotels|0)}};
const FOR={'🚌':'go','🛺':'trades','🏍️':'go','🚕':'buys','🚂':'buys','⛵':'go','🛶':'auctions','🦅':'auctions','✈️':'go','🚀':'builds','🎆':'builds','🥁':'trades','🍲':'trades','🐎':'auctions','🎭':'auctions','👑':'builds','🛢️':'buys'};
const tasks=t=>[{ic:'🎲',n:'On the road',t:'Finish matches with this token',need:[5,20,60]},{ic:'🏆',n:'Winner',t:'Win matches with this token',need:[3,10,30]},OWN[FOR[t]]||OWN.go];
const COINS=[100,250,500],NAMES=['No badge yet','Bronze badge','Silver badge','Gold badge'],MED=['Bronze','Silver','Gold'],int=v=>Number.isInteger(v)&&v>0?Math.min(v,1e9):0,E=s=>esc(String(s));
function progress(t){const m=tokenMastery(t),n=[m.games,m.wins,int(PREF.tokBadge?.[t])],T=tasks(t),s=T.map((x,k)=>x.need.filter(v=>n[k]>=v).length),done=s[0]+s[1]+s[2];return{n,s,done,badge:Math.floor(done/3)}}
const badge=t=>TOKEN_INFO[t]?progress(t).badge:0;
const medal=(b,cls='')=>b?`<img class="tb-m b${b} ${cls}" src="items/board/medal-${b}.webp" alt="${NAMES[b]}" title="${NAMES[b]}">`:'';

{const _g=grantTokenMastery;grantTokenMastery=function(g){let me=null,was=null;try{if(g&&g.over&&!g.sim){me=g.players.find(p=>!p.ai&&(!g.online||p.uid===NET.me));if(me&&TOKEN_INFO[me.tok])was=progress(me.tok)}}catch(e){was=null}
 const out=_g.apply(this,arguments);
 try{if(out&&was){const t=me.tok,add=int(tasks(t)[2].f(me.st||{}));if(add)(PREF.tokBadge??={})[t]=int(PREF.tokBadge[t])+Math.min(add,500);
  const now=progress(t),news=[];let coins=0;now.s.forEach((s,k)=>{for(let x=was.s[k];x<s;x++)coins+=COINS[x];if(s>was.s[k])news.push({n:tasks(t)[k].n,step:s})});
  if(coins)addCoins(coins,'Token badge');else if(add)savePref();if(news.length)out.badge={token:t,news,coins,up:now.badge>was.badge?now.badge:0}}}catch(e){console.warn('Token badge',e)}
 return out}}
function results(res){const b=res&&res.badge;if(!b)return'';return(b.up?`<span class="bm-new">${medal(b.up)} <b>${E(TOKEN_INFO[b.token][0])}</b> <span>${NAMES[b.up]}</span></span>`:'')+b.news.slice(0,2).map(x=>`<span class="bm-new">🏅 <b>${E(TOKEN_INFO[b.token][0])}</b> <span>${x.n}</span> <span>${MED[x.step-1]}</span></span>`).join('')+`<span class="bm-new">Token badge: +${b.coins.toLocaleString('en-US')} Coins</span>`}

async function open(t){if(!TOKEN_INFO[t])return;const p=progress(t),T=tasks(t),left=p.badge<3?(p.badge+1)*3-p.done:0;
 await modal({cls:'wide bm-modal tb-modal',html:`<div class="bm-head"><div class="mh">Token Badge</div><span>${E(TOKEN_INFO[t][0])}</span><div class="slotbar"></div></div><div class="bm-body">
  <div class="bm-left tb-left b${p.badge}"><div class="tb-pic"><img src="items/board/tok-${TOK_SLUG[t]}.webp" alt="">${medal(p.badge,'big')}</div><b class="bm-pill m${p.badge}">${NAMES[p.badge]}</b><p>${p.done} of 9 steps done</p></div>
  <div class="bm-tasks">${T.map((x,k)=>{const n=p.n[k],s=p.s[k],goal=x.need[Math.min(s,2)];return`<div class="bm-task"><i aria-hidden="true">${x.ic}</i><div><b>${x.n}</b><small>${x.t}</small></div><div class="bm-steps" role="img" aria-label="${s} / 3">${[0,1,2].map(q=>`<em class="${q<s?'s'+q:''}">${q+1}</em>`).join('')}</div><div class="bm-bar"><span style="width:${Math.min(100,n/goal*100)}%"></span></div><div class="bm-n">${s===3?'<span>Done ✓</span>':`${n} / ${goal} <small>+${COINS[s]} Coins</small>`}</div></div>`}).join('')}
  <p class="tb-note">${p.badge<3?`<span>${left===1?'1 more step for the next badge.':`${left} more steps for the next badge.`}</span> `:''}<span>Badges are for show. They never change a token’s power.</span></p></div></div>`,btns:[{k:'x',label:'Close'}]})}

const BLANK='<img class="tb-m b0" src="items/board/medal-1.webp" alt="">';
/* ---------- where it shows: Collection, your seat in a match ---------- */
function tidy(){const pane=document.querySelector('#pane.sec-collection.tab-tokens');if(!pane)return;
 // Every owned token card shows its medal and how many of the nine steps are done.
 pane.querySelectorAll('.rf-token-card:not(.locked)').forEach(c=>{const t=c.dataset.token;if(!TOKEN_INFO[t])return;const p=progress(t),k=p.badge+':'+p.done;let x=c.querySelector('.tb-chip');if(x&&x.dataset.k===k)return;if(!x){x=document.createElement('span');x.className='tb-chip';c.append(x)}x.dataset.k=k;x.innerHTML=`${medal(p.badge)||BLANK}<b>${p.done}/9</b>`});
 // The button sits at the top of the token panel, above the perk ladder.
 const sel=pane.querySelector('.rf-token-card.selected'),box=pane.querySelector('.cl-ladder');if(!sel||!box)return;const t=sel.dataset.token,head=box.querySelector('header');if(!TOKEN_INFO[t]||!head||box.querySelector('.tb-open'))return;const p=progress(t),b=document.createElement('button');b.type='button';b.className='tb-open';b.innerHTML=`${medal(p.badge)||BLANK}<b>Token Badge</b><i class="tb-bar" aria-hidden="true"><span style="width:${p.done/9*100}%"></span></i><small>${p.done} / 9</small>${window.SkylineNews?.tag('badge')||''}<em aria-hidden="true">›</em>`;b.onclick=()=>{window.SkylineNews?.done('badge');b.querySelector('.sn-tag')?.remove();open(t)};head.after(b)}
let wait=0;new MutationObserver(()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;try{tidy()}catch(e){}})}).observe(document.getElementById('title')||document.body,{childList:true,subtree:true});
if(typeof renderRoster==='function'){const _r=renderRoster;renderRoster=function(){const r=_r.apply(this,arguments);try{if(!FAST&&G&&!G.sim){const me=G.players.find(p=>!p.ai&&(!G.online||p.uid===NET.me)),b=me?badge(me.tok):0,c=b&&document.querySelector('#pc'+me.id+' .pt');if(c&&!c.querySelector('.tb-m'))c.insertAdjacentHTML('beforeend',medal(b,'seat'))}}catch(e){}return r}}
const st=document.createElement('style');st.id='skyline-token-badges';st.textContent=`
.tb-m{width:26px;height:26px;object-fit:contain;flex:none;vertical-align:middle}.tb-m.b0{filter:grayscale(1);opacity:.55}
.tb-m.big{position:absolute;right:-12px;bottom:-4px;width:46px!important;height:46px!important}#roster .pcard .pt .tb-m.seat{position:absolute!important;left:-7px!important;top:-6px!important;right:auto;bottom:auto;inset-inline-end:auto;width:22px!important;height:22px!important;max-width:none;padding:0;margin:0;border:0;border-radius:0;background:none!important;box-shadow:none;transform:none;z-index:2}
.tb-pic{position:relative;width:min(150px,30vh);height:min(150px,30vh)}.tb-pic img{width:100%;height:100%;max-height:none;object-fit:contain}.tb-left{--g:#2f5166}.tb-left.b1{--g:#c98548}.tb-left.b2{--g:#cfd8de}.tb-left.b3{--g:#e9c46a}
.tb-note{margin:2px 4px 0;font-size:12px;line-height:1.35;color:#b9cdd6}html.light .tb-note{color:#526781}
.tb-open{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin:6px 0;padding:4px 12px 4px 8px;border-radius:12px;border:1px solid #e9c46a;background:linear-gradient(90deg,#3a2f12,#0b2131);color:#f2f5f7;font:inherit;font-size:13px;text-align:left;cursor:pointer}.tb-open b{white-space:nowrap}.tb-open small{color:#f4d28b!important;font-weight:700;white-space:nowrap;font-size:12px!important}.tb-open em{font-style:normal;font-size:18px;color:#f4d28b}.tb-bar{flex:1 1 30px;min-width:0;height:7px;border-radius:7px;background:#ffffff24;overflow:hidden}@media(max-width:760px){.tb-open{gap:6px;font-size:12px;padding-right:8px}.tb-open .tb-bar{display:none}.tb-open small{margin-left:auto}.tb-open b{white-space:normal;line-height:1.15;min-width:0}}.tb-bar span{display:block;height:100%;background:linear-gradient(#ffe39a,#d9a441)}
html.light .tb-open{background:linear-gradient(90deg,#fff3d2,#fff);color:#13284a;border-color:#c9a85a}html.light .tb-open small,html.light .tb-open em{color:#7a5410!important}html.light .tb-bar{background:#13284a22}
#title .rf-token-card .tb-chip{position:absolute!important;right:8px;top:36px;display:flex;align-items:center;gap:3px;margin:0!important;padding:1px 6px 1px 2px;border-radius:99px;background:#071826cc;color:#f4d28b;font-size:11px;line-height:1}#title .rf-token-card .tb-chip .tb-m{width:18px;height:18px}html.light #title .rf-token-card .tb-chip,html.light #title .rf-token-card .tb-chip b{background:#13284a;color:#ffe39a}`;document.head.append(st);
window.SkylineTokenBadges=Object.freeze({progress,badge,medal,open,results,names:NAMES,tasks});
})();
