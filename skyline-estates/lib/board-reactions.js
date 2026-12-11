/* Avatar reactions on the classic board (1 Dec 2026).
   When something happens, the player's portrait avatar pops up above their token with an animated reaction,
   an emoji badge and a short caption, plus a haptic tap for your own seat. Inspired by token characters that
   cheer, sulk and dance in console board games.
   Hooks the existing gesture events (figG: turn start, buy, rent paid/received, pass GO, build, trade, jail,
   game end), so the audited game rules are untouched. Off with Settings › Gameplay › Avatar reactions,
   with Quick turns / fast simulation, and calmer with reduced motion. AI captions come from SkylinePersona when loaded;
   haptics come from lib/board-feel.js patterns. */
(function(){'use strict';
if(typeof figG!=='function'||window.SkylineReactions)return;
const css=`#reactLayer{position:fixed;inset:0;pointer-events:none;z-index:30;overflow:hidden}
.rx{position:absolute;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:4px;transform:translate(-50%,-100%);will-change:transform}
.rx .av{position:relative;width:58px;height:58px;border-radius:50%;border:3px solid var(--c);background:#10283f;box-shadow:0 6px 16px #0008,0 0 0 2px #fff6;overflow:visible}
.rx .av img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.rx .em{position:absolute;right:-12px;top:-12px;font-size:26px;filter:drop-shadow(0 2px 2px #0007)}
.rx .cap{padding:4px 10px;border-radius:999px;background:#10283ff2;border:1.5px solid var(--c);color:#fff2d1;font:800 12.5px/1.1 system-ui,-apple-system,sans-serif;white-space:nowrap;box-shadow:0 4px 10px #0007}
.rx .tail{width:2px;height:12px;background:linear-gradient(var(--c),transparent)}
.rx.in .av,.rx.in .cap{animation:rxIn .28s cubic-bezier(.2,1.6,.4,1) both}.rx.out{animation:rxOut .3s ease-in both}
.rx.k-pump .av{animation:rxIn .28s cubic-bezier(.2,1.6,.4,1) both,rxPump .5s .28s ease-in-out 2}
.rx.k-cheer .av{animation:rxIn .28s cubic-bezier(.2,1.6,.4,1) both,rxJump .45s .28s ease-in-out 3}
.rx.k-clap .av{animation:rxIn .28s cubic-bezier(.2,1.6,.4,1) both,rxPulse .35s .28s ease-in-out 3}
.rx.k-sulk .av{animation:rxIn .28s ease both,rxDroop 1.2s .28s ease-in-out both}.rx.k-sulk .av img{filter:saturate(.55) brightness(.9)}
.rx.k-think .av{animation:rxIn .28s ease both,rxTilt 1.4s .28s ease-in-out both}
.rx.k-dance .av{animation:rxIn .28s ease both,rxDance .6s .28s ease-in-out infinite}
.rx.k-wave .em{animation:rxWave .45s ease-in-out 3;transform-origin:70% 80%}
.rx.k-jail .av::after{content:'';position:absolute;inset:0;border-radius:50%;background:repeating-linear-gradient(90deg,transparent 0 8px,#2b2f38 8px 12px);opacity:.85}
.rx.k-jail .av{animation:rxIn .28s ease both,rxShake .4s .28s ease-in-out 3}
@keyframes rxIn{from{transform:scale(.2) translateY(18px);opacity:0}to{transform:none;opacity:1}}
@keyframes rxOut{to{transform:translate(-50%,-100%) translateY(-24px) scale(.85);opacity:0}}
@keyframes rxPump{50%{transform:translateY(-10px) scale(1.08)}}
@keyframes rxJump{50%{transform:translateY(-16px) rotate(-6deg)}}
@keyframes rxPulse{50%{transform:scale(1.12)}}
@keyframes rxDroop{40%,100%{transform:translateY(8px) rotate(-8deg) scale(.95)}}
@keyframes rxTilt{30%,100%{transform:rotate(12deg)}}
@keyframes rxDance{0%,100%{transform:rotate(-10deg) translateY(0)}50%{transform:rotate(10deg) translateY(-10px)}}
@keyframes rxShake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
@keyframes rxWave{50%{transform:rotate(-25deg)}}
@media(prefers-reduced-motion:reduce){.rx .av,.rx .cap,.rx .em,.rx.out{animation:none!important}}
@media(max-height:460px){.rx .av{width:48px;height:48px}.rx .em{font-size:22px}.rx .cap{font-size:11.5px}}`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);
const layer=document.createElement('div');layer.id='reactLayer';layer.setAttribute('aria-hidden','true');document.body.append(layer);
// Reaction kinds: emoji badge, captions (one is picked at random) and how long it stays.
const KIND={
 wave:{em:'👋',cap:['My turn!','Here we go!','Let’s build!'],ms:1500},
 pump:{em:'🏠',cap:['Mine!','Sold to me!','Great buy!','Into the portfolio!'],ms:1900},
 cheer:{em:'💰',cap:['Ka-ching!','Pay day!','Thank you!','Money!'],ms:1900},
 clap:{em:'👏',cap:['Built it!','Nice deal!','Looking good!'],ms:1700},
 sulk:{em:'😩',cap:['Ouch!','That hurts!','Not again…','My wallet!'],ms:2000},
 think:{em:'🤔',cap:['Hmm…','Noted.','Small change.'],ms:1700},
 jail:{em:'🚓',cap:['Busted!','Not the Lockup!','I’m innocent!'],ms:2400},
 dance:{em:'🏆',cap:['Champion!','I win!','Skyline mogul!'],ms:5200},
 clapEnd:{em:'👏',cap:['Well played!','Good game!'],ms:3200},
 doubles:{em:'🔥',cap:['Doubles!','Hot dice!','Again!'],ms:1500},
 speed:{em:'🚨',cap:['Speeding!','Three doubles?!','Pulled over!'],ms:2200}};
const last={};let live={};
function avatarSrc(p){try{const A=window.SkylineAvatars;const id=A?A.resolve(p.ch||(typeof isLocalHuman==='function'&&isLocalHuman(p)&&PREF.eq&&PREF.eq.char)||p.name):'avatar_01';return 'avatars/small/skyline_'+id+'_96.png'}catch(e){return 'avatars/small/skyline_avatar_01_96.png'}}
// World position of a player's token on screen, from the board's own camera matrix.
function screenOf(pid){try{const t=tok3&&tok3[pid];if(!t||!CAMM||!CAMM.vp)return null;const W=nodeWorld(t).M,x=W[12],y=W[13]+.9,z=W[14],m=CAMM.vp;
 const cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],cw=m[3]*x+m[7]*y+m[11]*z+m[15];if(cw<=0)return null;
 const cv=GL&&GL.canvas,r=cv.getBoundingClientRect();return{x:r.left+(cx/cw+1)/2*r.width,y:r.top+(1-cy/cw)/2*r.height}}catch(e){return null}}
// custom {em,cap}: an online emote from lib/online-emotes.js (shown even with avatar reactions off; it has its own mute).
function show(pid,kind,dur,custom){if(!custom&&PREF.reactions===false||!G||FAST||document.hidden)return;const p=G.players[pid];if(!p||p.bankrupt&&kind!=='dance')return;
 const K=custom?{em:String(custom.em).slice(0,8),cap:[String(custom.cap).slice(0,40)],ms:2600}:KIND[kind];if(!K)return;const now=performance.now();if(!custom&&last[pid]&&now-last[pid]<700&&kind!=='dance')return;last[pid]=now;
 if(live[pid]){live[pid].remove();delete live[pid]}
 const el=document.createElement('div');el.className='rx in k-'+(kind==='clapEnd'?'clap':kind);el.style.setProperty('--c',p.col||'#efc85f');
 el.innerHTML=`<div class="av"><img alt="" src="${avatarSrc(p)}" onerror="this.src='avatars/small/skyline_avatar_01_96.png'"><span class="em">${K.em}</span></div><span class="cap"></span><i class="tail"></i>`;
 let line=null;try{if(!custom)line=window.SkylinePersona&&SkylinePersona.line(p,kind)}catch(e){}el.querySelector('.cap').textContent=line||K.cap[Math.floor(Math.random()*K.cap.length)];layer.append(el);live[pid]=el;
 const life=Math.max(K.ms,(dur||0)*1000);let alive=true;
 const place=()=>{if(!alive)return;const s=screenOf(pid);if(s){const same=Object.keys(live).map(Number).filter(q=>G.players[q]&&G.players[q].pos===p.pos).sort((a,b)=>a-b),k=same.indexOf(pid),dx=same.length>1?(k-(same.length-1)/2)*72:0;const hw=(el.offsetWidth||90)/2+8,h=(el.offsetHeight||100)+24;el.style.left=Math.min(innerWidth-hw,Math.max(hw,s.x+dx))+'px';el.style.top=Math.min(innerHeight-8,Math.max(h,s.y))+'px';el.style.visibility=''}else el.style.visibility='hidden';requestAnimationFrame(place)};place();
 setTimeout(()=>{el.classList.add('out');setTimeout(()=>{alive=false;el.remove();if(live[pid]===el)delete live[pid]},300)},life)}
// Map the board's gesture events to reactions. Rolling ('point') is too frequent to show; turn-start waves only for people.
{const _f=figG;figG=function(pid,g,dur){try{_f.apply(this,arguments)}catch(e){}try{
 if(g==='point')return;const p=G&&G.players[pid];if(!p)return;
 if(g==='wave'&&p.ai)return;
 if(g==='clap'&&G.over)return show(pid,'clapEnd',dur);
 show(pid,g,dur)}catch(e){}}}
// A new game clears any reaction still on screen.
if(typeof startWith==='function'){const _sw=startWith;startWith=function(){Object.values(live).forEach(e=>e.remove());live={};return _sw.apply(this,arguments)}}
window.SkylineReactions=Object.freeze({show,kinds:Object.keys(KIND)});
})();
