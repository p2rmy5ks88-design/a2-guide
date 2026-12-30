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
const medal=(b,cls='')=>b?`<span class="tb-m b${b} ${cls}" title="${NAMES[b]}">★</span>`:'';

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

/* ---------- where it shows: Collection, your seat in a match ---------- */
function tidy(){const pane=document.querySelector('#pane.sec-collection.tab-tokens');if(!pane)return;const sel=pane.querySelector('.rf-token-card.selected'),head=pane.querySelector('.rf-token-progress');if(!sel||!head||head.querySelector('.tb-open'))return;const t=sel.dataset.token;if(!TOKEN_INFO[t])return;const p=progress(t),b=document.createElement('button');b.type='button';b.className='tb-open';b.innerHTML=`${medal(p.badge)||'<span class="tb-m b0" aria-hidden="true">★</span>'}<b>Token Badge</b><small>${p.done} / 9</small>`;b.onclick=()=>open(t);head.append(b)}
let wait=0;new MutationObserver(()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;try{tidy()}catch(e){}})}).observe(document.getElementById('title')||document.body,{childList:true,subtree:true});
if(typeof renderRoster==='function'){const _r=renderRoster;renderRoster=function(){const r=_r.apply(this,arguments);try{if(!FAST&&G&&!G.sim){const me=G.players.find(p=>!p.ai&&(!G.online||p.uid===NET.me)),b=me?badge(me.tok):0,c=b&&document.querySelector('#pc'+me.id+' .pt');if(c&&!c.querySelector('.tb-m'))c.insertAdjacentHTML('beforeend',medal(b,'seat'))}}catch(e){}return r}}
const st=document.createElement('style');st.id='skyline-token-badges';st.textContent=`
.tb-m{display:inline-grid;place-items:center;width:22px;height:24px;font:800 12px/1 system-ui;font-style:normal;color:#1a1406;clip-path:polygon(50% 0,100% 18%,100% 68%,50% 100%,0 68%,0 18%);background:#5d7180;flex:none;vertical-align:middle}.tb-m.b0{opacity:.55}.tb-m.b1{background:linear-gradient(#eab282,#a8602b)}.tb-m.b2{background:linear-gradient(#fff,#9eacb6)}.tb-m.b3{background:linear-gradient(#fff0b8,#d09a2c)}
.tb-m.big{position:absolute;right:-10px;bottom:-4px;width:34px;height:38px;font-size:18px}.tb-m.seat{position:absolute;left:-5px;top:-5px;width:16px;height:18px;font-size:9px;z-index:2}
.tb-pic{position:relative;width:min(150px,30vh);height:min(150px,30vh)}.tb-pic img{width:100%;height:100%;max-height:none;object-fit:contain}.tb-left{--g:#2f5166}.tb-left.b1{--g:#c98548}.tb-left.b2{--g:#cfd8de}.tb-left.b3{--g:#e9c46a}
.tb-note{margin:2px 4px 0;font-size:12px;line-height:1.35;color:#b9cdd6}html.light .tb-note{color:#526781}
.tb-open{display:flex;align-items:center;gap:8px;min-height:44px;margin-top:8px;padding:4px 14px 4px 10px;border-radius:12px;border:1px solid #e9c46a88;background:#0b2131;color:#f2f5f7;font:inherit;font-size:13px;cursor:pointer}.tb-open small{color:#f4d28b;font-weight:700}html.light .tb-open{background:#fff;color:#13284a;border-color:#c9a85a}html.light .tb-open small{color:#7a5410}`;document.head.append(st);
window.SkylineTokenBadges=Object.freeze({progress,badge,medal,open,results,names:NAMES,tasks});
})();
