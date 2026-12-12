/* Skyline Estates — Power-ups house rule (owner idea, 12 Dec 2026; trial in casual play only).
   OFF by default. Local matches only (vs AI / pass & play): never in online rooms, Ranked Duel or the Weekend Cup.
   Earn: drawing a Lucky Break or City Hall card gives a 40% chance of a power-up card (hold one at a time).
   ⚡ Lightning Strike — knock one level off an opponent's building. The owner gets the usual half build cost back
      (same as selling one level), so it hurts but never ruins.
   🔎 Inspector — close one opponent property for the rest of this round and the next: it collects no rent.
   🛡️ Shield — kept in hand; blocks the next Lightning or Inspector aimed at you, then is used up.
   Fairness: the player in first place (net worth) can hold attack cards but cannot use them.
   AI players use attack cards on the leader. All state lives in G.pu so saves and resumes keep it. */
(()=>{
 'use strict';
 if(window.SkylinePowerUps||typeof RULE_INFO==='undefined'||typeof drawCard!=='function')return;
 const KEY='powers';
 if(!RULE_INFO.some(r=>r[0]===KEY))RULE_INFO.splice(5,0,[KEY,'Power-ups (trial)','Casual matches only. Lucky Break and City Hall cards can also hand you a power-up: ⚡ Lightning Strike knocks one level off a rival’s building (they get half the build cost back), 🔎 Inspector closes a rival’s property to rent for a round, 🛡️ Shield blocks the next one aimed at you. The leader can’t use attacks. Off in online and Ranked play.']);
 const CARDS={bolt:{ic:'⚡',name:'Lightning Strike',txt:'Knock one level off a rival’s building. They get half the build cost back.',atk:1},
  insp:{ic:'🔎',name:'Inspector',txt:'Close a rival’s property: it collects no rent this round and next.',atk:1},
  shield:{ic:'🛡️',name:'Shield',txt:'Kept in your hand. Blocks the next Lightning or Inspector aimed at you.',atk:0}};
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const on=()=>{try{return !!(G&&G.set&&G.set[KEY]&&!G.online&&!G.set.ranked&&!G.set.duel&&!G.set.cup&&!G.set.tournament&&!G.sim)}catch(e){return false}};
 const st=()=>{G.pu=G.pu&&typeof G.pu==='object'?G.pu:{};G.pu.hand=G.pu.hand||{};G.pu.closed=G.pu.closed||{};return G.pu};
 const held=p=>on()&&p?st().hand[p.id]||null:null;
 const alivePl=()=>G.players.filter(q=>!q.bankrupt);
 const leader=()=>alivePl().slice().sort((a,b)=>netWorth(b)-netWorth(a))[0];
 const isLeader=p=>{const L=leader();return !!L&&L.id===p.id&&alivePl().length>1};
 const closed=i=>on()&&(st().closed[i]||0)>=G.round;
 const say=t=>{try{toast(t)}catch(e){}try{log&&log(t)}catch(e){}};
 const targets=(p,k)=>{const out=[];G.own.forEach((o,i)=>{if(o.o<0||o.o===p.id)return;const q=P(o.o);if(!q||q.bankrupt)return;
   if(k==='bolt'&&SQ[i].t==='prop'&&o.h>0)out.push(i);if(k==='insp'&&!o.m&&!closed(i))out.push(i)});return out};

 // Earning: after a Lucky Break / City Hall card.
 const _draw=drawCard;
 drawCard=async function(p,deck,d){const r=await _draw.apply(this,arguments);
  try{if(on()&&p&&!p.bankrupt&&!st().hand[p.id]&&Math.random()<.4){const roll=Math.random(),k=roll<.4?'bolt':roll<.7?'insp':'shield';st().hand[p.id]=k;
   say(`${CARDS[k].ic} ${p.name} got a power-up: ${CARDS[k].name}!`);try{sfx('coin')}catch(e){}paintBtn()}}catch(e){}
  return r};
 // Inspector: closed properties collect no rent.
 const _rent=rentFor;
 rentFor=function(i){if(closed(i))return 0;return _rent.apply(this,arguments)};

 async function flash(i,kind){try{const f=document.createElement('div');f.className='pu-flash '+kind;document.body.appendChild(f);setTimeout(()=>f.remove(),900)}catch(e){}
  try{await highlight(i)}catch(e){}}
 async function use(p,k,i){const S=st(),o=G.own[i],owner=P(o.o);if(!owner||S.hand[p.id]!==k)return false;
  delete S.hand[p.id];
  if(S.hand[owner.id]==='shield'){delete S.hand[owner.id];say(`🛡️ ${owner.name}’s Shield blocked ${p.name}’s ${CARDS[k].name}!`);try{sfx('card')}catch(e){}paintBtn();return true}
  if(k==='bolt'){if(!(o.h>0))return false;sell(owner.id,i);await flash(i,'bolt');say(`⚡ ${p.name} struck ${SQ[i].n}! ${owner.name}’s building drops a level (half the build cost refunded).`);try{sfx('card')}catch(e){}}
  else{S.closed[i]=G.round+1;await flash(i,'insp');say(`🔎 ${p.name} sent the Inspector to ${SQ[i].n}. No rent there until the end of next round.`)}
  try{renderRoster();updateCity&&updateCity()}catch(e){}try{typeof drawBoard==='function'&&S3&&(S3.boardDrawnFor=null)}catch(e){}paintBtn();return true}

 // Human: a power-up button while it is your turn.
 function paintBtn(){try{let b=document.getElementById('puBtn');const p=G&&!G.over&&P(G.turn),k=p&&isLocalHuman(p)&&held(p),ui=document.getElementById('ui');
  if(!k||!ui||ui.hidden){if(b)b.hidden=true;return}
  if(!b){b=document.createElement('button');b.type='button';b.id='puBtn';b.onclick=openUse;document.body.appendChild(b)}
  b.hidden=false;b.innerHTML=`<span aria-hidden="true">${CARDS[k].ic}</span><b>${CARDS[k].name}</b>`;b.setAttribute('aria-label','Power-up: '+CARDS[k].name);
  b.classList.toggle('ready',CARDS[k].atk&&['pre','post'].includes(G.phase)&&!isLeader(p))}catch(e){}}
 async function openUse(){try{const p=P(G.turn),k=held(p);if(!k||!isLocalHuman(p))return;const C=CARDS[k];
  if(!C.atk){await modal({html:`<div class="mh">${C.ic} ${C.name}</div><div class="mtxt">${esc(C.txt)}</div>`,btns:[{k:'ok',label:'Keep it',primary:true}]});return}
  if(!['pre','post'].includes(G.phase)){toast('Use power-ups before you roll or after you land.');return}
  if(isLeader(p)){await modal({html:`<div class="mh">${C.ic} ${C.name}</div><div class="mtxt">You’re in first place, so you can’t use attack power-ups. Keep it for later: if a rival passes you, it’s yours to use.</div>`,btns:[{k:'ok',label:'OK',primary:true}]});return}
  const T=targets(p,k);if(!T.length){await modal({html:`<div class="mh">${C.ic} ${C.name}</div><div class="mtxt">${k==='bolt'?'No rival has a building to strike yet.':'No rival property to inspect right now.'} Keep it for later.</div>`,btns:[{k:'ok',label:'OK',primary:true}]});return}
  const btns=T.slice(0,8).map(i=>{const o=G.own[i],q=P(o.o);return{k:'t'+i,label:`${SQ[i].n} · ${q.name}${k==='bolt'?(o.h===5?' · tower':` · ${o.h} house${o.h>1?'s':''}`):' · rent '+fmt(_rent(i,7))}`}});
  btns.push({k:'no',label:'Not now'});
  const r=await modal({html:`<div class="mh">${C.ic} ${C.name}</div><div class="mtxt">${esc(C.txt)} Pick a target:</div>`,btns,cls:'pu-pick'});
  if(r&&String(r).startsWith('t'))await use(p,k,+String(r).slice(1))}catch(e){console.warn('power-ups',e)}}

 // AI: use attack cards on the leader after its turn.
 const _ai=aiPostTurn;
 aiPostTurn=async function(p){try{const k=held(p);if(k&&CARDS[k].atk&&!isLeader(p)){const L=leader(),T=targets(p,k).filter(i=>G.own[i].o===L.id);
   if(T.length){const best=k==='bolt'?T.sort((a,b)=>G.own[b].h-G.own[a].h||SQ[b].h-SQ[a].h)[0]:T.sort((a,b)=>_rent(b,7)-_rent(a,7))[0];await use(p,k,best);await sleep(400)}}}catch(e){}
  return _ai.apply(this,arguments)};
 if(typeof renderRoster==='function'){const _r=renderRoster;renderRoster=function(){const x=_r.apply(this,arguments);paintBtn();return x}}
 setInterval(paintBtn,1000);

 const css=document.createElement('style');css.textContent=`
 #puBtn{position:fixed;z-index:31;right:calc(max(16px,env(safe-area-inset-right,0px)) + 168px);bottom:calc(max(12px,env(safe-area-inset-bottom,0px)) + 14px);display:flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;background:rgba(11,20,36,.92);border:1.5px solid rgba(255,255,255,.2);color:#f4f6fb;font:700 13px system-ui;box-shadow:0 6px 16px rgba(0,0,0,.35)}
 #puBtn[hidden]{display:none}#puBtn span{font-size:18px}
 #puBtn.ready{border-color:#f2c457;box-shadow:0 0 0 2px rgba(242,196,87,.35),0 6px 16px rgba(0,0,0,.35)}
 .pu-flash{position:fixed;inset:0;z-index:40;pointer-events:none;animation:puf .9s ease-out forwards}
 .pu-flash.bolt{background:radial-gradient(circle at 50% 40%,rgba(255,250,200,.85),rgba(120,170,255,.25) 40%,transparent 70%)}
 .pu-flash.insp{background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.35),transparent 60%)}
 @keyframes puf{0%{opacity:0}12%{opacity:1}30%{opacity:.2}42%{opacity:.9}100%{opacity:0}}
 @media (prefers-reduced-motion:reduce){.pu-flash{animation:none;opacity:0}}`;
 document.head.appendChild(css);
 window.SkylinePowerUps={CARDS,on,held,use,closed,isLeader,targets,give:(p,k)=>{st().hand[p.id]=k;paintBtn()}};
})();
