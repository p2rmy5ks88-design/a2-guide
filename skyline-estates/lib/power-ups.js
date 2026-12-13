/* Skyline Estates — Power-ups: buttons, target picker, local AI use and online sending.
   The rules themselves (earning, effects, who may use what) live in lib/living-city-rules.js (PU_CARDS, puOn, puApply…),
   which the server also runs, so online Duels are decided by the server exactly like building or selling.
   On in every Skyline Duel (online ranked and practice) and in local casual matches with the 'powers' house rule. */
(()=>{
 'use strict';
 if(window.SkylinePowerUps||typeof RULE_INFO==='undefined'||typeof puApply!=='function')return;
 const KEY='powers';
 if(!RULE_INFO.some(r=>r[0]===KEY))RULE_INFO.splice(5,0,[KEY,'Power-ups','Lucky Break and City Hall cards can also hand you a power-up: ⚡ Lightning Strike knocks one level off a rival’s building (they get half the build cost back), 🔎 Inspector closes a rival’s property to rent for a round, 🛡️ Shield blocks the next one aimed at you. The leader can’t use attacks. Always on in Skyline Duel.']);
 const TXT={bolt:'Knock one level off a rival’s building. They get half the build cost back.',insp:'Close a rival’s property: it collects no rent this round and next.',shield:'Kept in your hand. Blocks the next Lightning or Inspector aimed at you.'};
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const live=()=>{try{return !!(G&&G.lcNet)}catch(e){return false}};
 const me=()=>{try{if(live())return P(G.lcMe);const p=P(G.turn);return p&&isLocalHuman(p)?p:null}catch(e){return null}};
 let lastHand='',lastFx='';
 function notice(){try{if(!puOn())return;const S=puState(),h=JSON.stringify(S.hand);if(h!==lastHand){const p=me(),was=JSON.parse(lastHand||'{}');if(p&&S.hand[p.id]&&!was[p.id]){const k=S.hand[p.id];toast(`${PU_CARDS[k].ic} You got a power-up: ${PU_CARDS[k].name}!`);try{sfx('coin')}catch(e){}}lastHand=h}
  const fx=G.puFx?JSON.stringify(G.puFx):'';if(fx&&fx!==lastFx){lastFx=fx;flash(G.puFx.k)}}catch(e){}}
 function flash(k){try{const f=document.createElement('div');f.className='pu-flash '+(k==='bolt'?'bolt':'insp');document.body.appendChild(f);setTimeout(()=>f.remove(),900)}catch(e){}}
 function paintBtn(){try{notice();let b=document.getElementById('puBtn');const p=G&&!G.over&&me(),k=p&&puHeld(p.id),ui=document.getElementById('ui');
  if(!k||!ui||ui.hidden){if(b)b.hidden=true;return}
  if(!b){b=document.createElement('button');b.type='button';b.id='puBtn';b.onclick=openUse;document.body.appendChild(b)}
  b.hidden=false;b.innerHTML=`<span aria-hidden="true">${PU_CARDS[k].ic}</span><b>${PU_CARDS[k].name}</b>`;b.setAttribute('aria-label','Power-up: '+PU_CARDS[k].name);
  b.classList.toggle('ready',!!(PU_CARDS[k].atk&&G.turn===p.id&&!puLeader(p.id)))}catch(e){}}
 async function info(k,t){await modal({html:`<div class="mh">${PU_CARDS[k].ic} ${PU_CARDS[k].name}</div><div class="mtxt">${esc(t)}</div>`,btns:[{k:'ok',label:'OK',primary:true}]})}
 async function openUse(){try{const p=me(),k=p&&puHeld(p.id);if(!k)return;
  if(!PU_CARDS[k].atk)return info(k,TXT[k]);
  if(G.turn!==p.id||!live()&&!['pre','post'].includes(G.phase))return toast('Use power-ups on your turn, before you roll or after you land.');
  if(puLeader(p.id))return info(k,'You’re in first place, so you can’t use attack power-ups. Keep it: if your rival passes you, it’s yours to use.');
  const T=puTargets(p.id,k);if(!T.length)return info(k,k==='bolt'?'Your rival has no building to strike yet. Keep it for later.':'No rival property to inspect right now. Keep it for later.');
  const btns=T.slice(0,8).map(i=>{const o=G.own[i],q=P(o.o);return{k:'t'+i,label:`${SQ[i].n} · ${q.name}${k==='bolt'?(o.h===5?' · tower':` · ${o.h} house${o.h>1?'s':''}`):''}`}});btns.push({k:'no',label:'Not now'});
  const r=await modal({html:`<div class="mh">${PU_CARDS[k].ic} ${PU_CARDS[k].name}</div><div class="mtxt">${esc(TXT[k])} Pick a target:</div>`,btns,cls:'pu-pick'});
  if(!r||!String(r).startsWith('t'))return;const i=+String(r).slice(1);
  if(live()){const send=window.SkylineLivingCityOnline&&SkylineLivingCityOnline.sendAsset;if(typeof send!=='function')return toast('Couldn’t reach the online service. Try again.');send('power',i);return}
  if(puApply(p.id,i)){try{renderRoster();updateCity&&updateCity();sfx('card')}catch(e){}try{highlight(i)}catch(e){}}paintBtn()}catch(e){console.warn('power-ups',e)}}
 // Local AI: use attack cards on the leader after its turn (online Duels have no AI seats).
 if(typeof aiPostTurn==='function'){const _ai=aiPostTurn;aiPostTurn=async function(p){try{if(!live()){const k=puHeld(p.id);if(k&&PU_CARDS[k].atk&&!puLeader(p.id)){
   const L=G.players.filter(q=>!q.bankrupt).sort((a,b)=>netWorth(b)-netWorth(a)||a.id-b.id)[0],T=puTargets(p.id,k).filter(i=>G.own[i].o===L.id);
   if(T.length){const best=k==='bolt'?T.sort((a,b)=>G.own[b].h-G.own[a].h||SQ[b].h-SQ[a].h)[0]:T.sort((a,b)=>rentFor(b,7)-rentFor(a,7))[0];if(puApply(p.id,best)){try{renderRoster();updateCity&&updateCity()}catch(e){}await sleep(400)}}}}}catch(e){}
   return _ai.apply(this,arguments)}}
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
 // Test/compat surface (same names as the first trial build).
 window.SkylinePowerUps={CARDS:PU_CARDS,on:puOn,held:p=>p?puHeld(p.id):null,use:async(p,k,i)=>{if(puHeld(p.id)!==k)return false;return puApply(p.id,i)},closed:puClosed,isLeader:p=>puLeader(p.id),targets:(p,k)=>puTargets(p.id,k),give:(p,k)=>{puState().hand[p.id]=k;paintBtn()}};
})();
