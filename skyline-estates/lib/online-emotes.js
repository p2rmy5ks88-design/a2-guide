/* Skyline Estates — online emotes and chat stickers (owner request 11 Dec 2026).
   In online rooms a 💬 button (top right) opens 12 stickers: an emoji with a short preset phrase. There is no free text, so it
   is safe for children and needs no moderation. A sticker pops up over the sender's token on every screen, using
   the avatar reaction bubble (lib/board-reactions.js).
   Transport: one small entry per player in the room document, games/<code>/emo/<uid> = {k, n, at}, written with a
   multi-path PATCH, so the shared game state is never touched. Senders are limited to one sticker every 2.5 s and
   six per 30 s; receivers ignore stale, unknown or out-of-range entries. Mute hides everyone else's stickers.
   Presentation only: no rules, cash or turns change. */
(()=>{
 'use strict';
 if(window.SkylineEmotes||typeof NET==='undefined')return;
 const STICKERS=[['👋','Hi!'],['🍀','Good luck!'],['👏','Nice move!'],['😂','Haha!'],['😱','No way!'],['🔥','On fire!'],
  ['🤝','Want to trade?'],['🤔','Thinking…'],['😎','Too easy'],['🙏','Please be kind!'],['💸','Pay up!'],['🏆','Good game!']];
 const GAP_MS=2500,WINDOW_MS=30000,MAX_IN_WINDOW=6,STALE_MS=20000;
 let sentAt=[],seq=0,seen={},primed=false,panel=null,btn=null;
 const muted=()=>typeof PREF!=='undefined'&&PREF.emoMute===true;
 const live=()=>typeof G!=='undefined'&&G&&G.online&&!G.over&&NET.on&&NET.ref&&NET.me;
 const pidOf=uid=>{const p=G&&G.players.find(x=>x.uid===uid);return p?p.id:null};
 function bubble(pid,k){try{const S=STICKERS[k];if(!S||pid==null)return;window.SkylineReactions&&SkylineReactions.show(pid,'clap',0,{em:S[0],cap:S[1]})}catch(e){}}

 // Pure rate limiter, exported for tests.
 function allowed(times,now){const recent=times.filter(t=>now-t<WINDOW_MS);if(recent.length&&now-recent[recent.length-1]<GAP_MS)return false;return recent.length<MAX_IN_WINDOW}

 async function send(k){if(!live()||!STICKERS[k])return false;const now=Date.now();if(!allowed(sentAt,now)){toastSafe('Slow down a little 🙂');return false}
  sentAt=sentAt.filter(t=>now-t<WINDOW_MS).concat(now);seq+=1;const me=pidOf(NET.me);bubble(me,k);
  try{await NET.ref.update({['emo/'+NET.me]:{k,n:seq,at:now}});return true}catch(e){return false}}
 const toastSafe=m=>{try{toast(m)}catch(e){}};

 // Incoming: a new n from another player, recent, valid index.
 function receive(d){if(!d||!d.emo||typeof d.emo!=='object'||!G)return;const now=Date.now();
  for(const [uid,v] of Object.entries(d.emo)){if(uid===NET.me||!v||typeof v!=='object')continue;
   const k=v.k,n=v.n,at=v.at;if(!Number.isSafeInteger(k)||k<0||k>=STICKERS.length||!Number.isSafeInteger(n)||!Number.isFinite(at))continue;
   if(seen[uid]===n)continue;const first=!primed;seen[uid]=n;if(first||now-at>STALE_MS||muted())continue;bubble(pidOf(uid),k)}
  primed=true}
 if(typeof onGameSnap==='function'){const _s=onGameSnap;onGameSnap=function(snap){try{if(NET.on&&snap&&snap.exists){const d=snap.data();if(d&&d.code===NET.code)receive(d)}}catch(e){}return _s.apply(this,arguments)}}

 // UI: floating 💬 button (online games only) and the sticker panel.
 const css=document.createElement('style');css.textContent=`
 #emoBtn{position:fixed;right:calc(max(12px,env(safe-area-inset-right,0px)) + 2px);top:calc(max(10px,env(safe-area-inset-top,0px)) + 4px);z-index:25;width:46px;height:46px;border-radius:50%;border:2px solid #e2b54a;background:rgba(11,20,36,.92);color:#fff;font-size:22px;display:none;align-items:center;justify-content:center;box-shadow:0 6px 18px #0008}
 #emoBtn.on{display:flex}
 #emoPanel{position:fixed;right:calc(max(12px,env(safe-area-inset-right,0px)) + 60px);top:calc(max(10px,env(safe-area-inset-top,0px)) + 4px);z-index:26;background:rgba(11,20,36,.97);border:1px solid #e2b54a88;border-radius:16px;padding:10px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:min(360px,70vw);box-shadow:0 12px 30px #000a}
 #emoPanel button.st{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border-radius:12px;border:1px solid #ffffff22;background:#ffffff0d;color:#fff;font:700 11px system-ui}
 #emoPanel button.st b{font-size:22px;line-height:1}
 #emoPanel .mute{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;color:#cbd6e6;font:600 12px system-ui;padding:2px 4px}
 #emoPanel .mute button{border:1px solid #e2b54a88;background:transparent;color:#f2d38e;border-radius:999px;padding:4px 10px;font:700 12px system-ui}`;
 document.head.appendChild(css);
 function closePanel(){if(panel){panel.remove();panel=null}}
 function openPanel(){if(panel)return closePanel();panel=document.createElement('div');panel.id='emoPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Send a sticker');
  panel.innerHTML=STICKERS.map(([e,t],i)=>`<button type="button" class="st" data-k="${i}" aria-label="${t}"><b>${e}</b>${t}</button>`).join('')+`<div class="mute"><span>Others’ stickers</span><button type="button" data-mute>${muted()?'Muted · Show':'Shown · Mute'}</button></div>`;
  panel.querySelectorAll('button.st').forEach(b=>b.onclick=()=>{send(+b.dataset.k);closePanel()});
  panel.querySelector('[data-mute]').onclick=()=>{PREF.emoMute=!muted();try{savePref()}catch(e){}closePanel()};
  document.body.append(panel)}
 function tick(){if(!btn){btn=document.createElement('button');btn.type='button';btn.id='emoBtn';btn.setAttribute('aria-label','Stickers');btn.textContent='💬';btn.onclick=openPanel;document.body.append(btn)}
  const on=!!live();btn.classList.toggle('on',on);if(!on){closePanel();primed=false;seen={}}}
 setInterval(tick,700);document.addEventListener('pointerdown',e=>{if(panel&&!panel.contains(e.target)&&e.target!==btn)closePanel()},true);

 window.SkylineEmotes=Object.freeze({STICKERS,GAP_MS,MAX_IN_WINDOW,allowed,send,receive});
})();
