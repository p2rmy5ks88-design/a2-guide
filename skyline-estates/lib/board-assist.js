/* Skyline Assist (27 Nov 2026; one bulb button since 28 Dec 2026), shared by the Career boards.
   A single 💡 button sits at the top of the tool column. Tap it for three choices:
   - Hints: a small bubble shows the move the AI would make for you.
   - Play this turn: the AI finishes your current turn, then hands control back.
   - Play every turn: the AI plays all of your turns until you tap Stop (the bulb turns into a stop button).
   Each board connects with SkylineAssist.connect({...}) and keeps its own rules; this file only owns the
   button, the mode setting (shared across Career boards) and the hint bubble. */
(function(){'use strict';
if(window.SkylineAssist)return;
const KEY='skylineCareerAssist';
let mode='hints',once=null,board=null,el=null;
try{mode=localStorage.getItem(KEY)||'hints'}catch(e){}
const css=`#skyAssist{position:fixed;inset:0 auto auto 0;z-index:30;pointer-events:none;font-family:inherit}
#skyAssist .sa-hint{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 70px);max-width:min(320px,60vw);padding:7px 12px;border-radius:12px;border:1px solid #efc85f;background:#10283ff2;color:#ffe08a;font:700 12.5px/1.35 system-ui,-apple-system,sans-serif;box-shadow:0 6px 16px #020e1980;white-space:nowrap}
html.light #skyAssist .sa-hint{background:#fffffff2;color:#7a5410}
#bAssist{position:relative}#bAssist svg .ray{opacity:0}#bAssist.hints{color:#ffd76a}#bAssist.hints svg .ray{opacity:1}#bAssist.hints svg .glass{fill:#ffd76a33}
#bAssist.on{background:#1f5f8a!important;color:#fff!important;box-shadow:0 0 0 2px #cfe7ff}html.light #bAssist.hints{color:#a86f00}
#saMenu{position:fixed;z-index:45;width:min(276px,70vw);padding:7px;border-radius:16px;border:1.5px solid #c9a85a;background:#0e2638f7;color:#f2f5f7;box-shadow:0 14px 34px #000a;display:grid;gap:5px;font-family:inherit}
#saMenu button{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:8px;min-height:50px;padding:5px 10px;border:0;border-radius:11px;background:#ffffff12;color:inherit;text-align:left;font:inherit;cursor:pointer}#saMenu button:disabled{opacity:.5}
#saMenu i{font-style:normal;font-size:19px;text-align:center}#saMenu b{display:block;font-size:14px;line-height:1.2}#saMenu small{display:block;font-size:11.5px;line-height:1.25;color:#b9cdd6}
#saMenu .sw{width:38px;height:22px;border-radius:99px;background:#3d5566;position:relative}#saMenu .sw::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff}#saMenu [aria-checked=true] .sw{background:#d9a845}#saMenu [aria-checked=true] .sw::after{left:19px}
html.light #saMenu{background:#fff;color:#13284a}html.light #saMenu button{background:#13284a0d}html.light #saMenu small{color:#526781}`;
const BULB='<svg class="sa-bulb" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="glass" d="M8.6 15.4A5.6 5.6 0 1 1 15.4 15.4c-.6.5-.9 1-.9 1.8h-5c0-.8-.3-1.3-.9-1.8z"/><path d="M10 20.6h4"/><path class="ray" d="M12 1.9v1M4.7 5l.8.7M19.3 5l-.8.7M2.7 11.4h1.1M20.2 11.4h1.1"/></svg>',STOP='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>';
let btn=null,menu=null;
addEventListener('resize',()=>{try{closeMenu();refresh()}catch(e){}});
function closeMenu(){if(!menu)return;menu.remove();menu=null;removeEventListener('pointerdown',away,true);btn&&btn.setAttribute('aria-expanded','false')}
function away(e){if(menu&&!menu.contains(e.target)&&!(btn&&btn.contains(e.target)))closeMenu()}
function openMenu(){closeMenu();const mine=board.myTurn();menu=document.createElement('div');menu.id='saMenu';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Help with your turn');
 menu.innerHTML=`<button type="button" role="menuitemcheckbox" data-sa="hints" aria-checked="${mode==='hints'}"><i>💡</i><span><b>Hints</b><small>Shows a good next move</small></span><span class="sw" aria-hidden="true"></span></button>
  <button type="button" role="menuitem" data-sa="once" ${mine?'':'disabled'}><i>✦</i><span><b>Play this turn</b><small>${mine?'The AI finishes this turn for you':'Available on your turn'}</small></span></button>
  <button type="button" role="menuitem" data-sa="auto"><i>⟳</i><span><b>Play every turn</b><small>Until you tap stop</small></span></button>`;
 menu.querySelector('[data-sa=hints]').onclick=()=>{setMode(mode==='hints'?'off':'hints');closeMenu()};
 menu.querySelector('[data-sa=once]').onclick=()=>{closeMenu();if(!board.myTurn())return;once=board.turnKey();refresh();board.run()};
 menu.querySelector('[data-sa=auto]').onclick=()=>{closeMenu();setMode('auto');if(board.myTurn())board.run()};
 // Beside the button, in the page's own frame (it also works while the page is turned).
 const host=document.getElementById('ui')||document.body;document.body.append(menu);const tools=btn.parentElement,x=host.clientWidth-(tools.offsetLeft+btn.offsetLeft)+8,y=tools.offsetTop+btn.offsetTop;menu.style.position='absolute';menu.style.right=x+'px';menu.style.top=Math.max(8,Math.min(y,host.clientHeight-menu.offsetHeight-8))+'px';
 btn.setAttribute('aria-expanded','true');setTimeout(()=>addEventListener('pointerdown',away,true),0)}
function ensure(){if(el)return el;const st=document.createElement('style');st.textContent=css;document.head.append(st);
 el=document.createElement('div');el.id='skyAssist';el.innerHTML='<div class="sa-hint" hidden></div>';document.body.append(el);
 btn=document.createElement('button');btn.type='button';btn.className='tb';btn.id='bAssist';btn.hidden=true;btn.setAttribute('aria-haspopup','menu');btn.setAttribute('aria-expanded','false');btn.innerHTML=BULB;const T=document.getElementById('tools');if(T)T.prepend(btn);
 btn.onclick=()=>{if(!board)return;if(active()||mode==='auto'){once=null;if(mode==='auto')setMode('hints');refresh();return}if(menu)closeMenu();else openMenu()};
 return el}
function setMode(m){mode=m;try{localStorage.setItem(KEY,m)}catch(e){}if(m!=='auto')once=null;refresh()}
// True when the assistant should play for the local player right now.
function active(){if(!board||!board.myTurn())return false;return mode==='auto'||once!==null&&once===board.turnKey()}
function refresh(){if(!board)return;const e=ensure(),mine=board.myTurn(),on=active()||mode==='auto',over=!!(board.over&&board.over()),hint=e.querySelector('.sa-hint');
 if(e.style.display!==(over?'none':''))e.style.display=over?'none':'';if(btn.hidden!==over)btn.hidden=over;if(over){closeMenu();return}
 const key=on?'on':mode;if(btn.dataset.k!==key){btn.dataset.k=key;btn.innerHTML=on?STOP:BULB;btn.classList.toggle('on',on);btn.classList.toggle('hints',!on&&mode==='hints');const l=on?'Stop assist':'Hints and help';btn.setAttribute('aria-label',l);btn.title=l}
 let h='';if(mine&&!active()&&mode==='hints'&&board.hint){try{h=board.hint()||''}catch(err){}}const text=h?'💡 '+h:'';if(hint.hidden!==!h)hint.hidden=!h;if(h&&hint.dataset.t!==text){hint.dataset.t=text;const t=document.createElement('span');t.textContent=h;hint.replaceChildren('💡 ',t)}}
window.SkylineAssist=Object.freeze({
 connect(opts){board=opts;ensure();refresh();return this},
 on:(seat)=>!!board&&(seat==null||seat===board.seat)&&active(),
 refresh, mode:()=>mode,
 setMode:(m)=>{if(['off','hints','auto'].includes(m))setMode(m)},
 // The current turn is finished for the local player; a one-turn assist ends here.
 turnEnded(){if(board&&once!==null&&once!==board.turnKey())once=null;refresh()}
});
})();
