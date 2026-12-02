/* Classic board feel (2 Dec 2026)
   1. AI rival personalities: each AI's real playing style (Builder, Trader, Investor) gets a character and voice:
      an emoji on its player card and its own lines in the avatar reactions.
   2. Dice feel: hold ROLL to shake (haptic build-up), "hot dice" on doubles, a slow-motion Speeding moment on the
      third double, and a warning before the third roll.
   3. Haptic language: distinct vibration patterns for rent paid / received, pay day, hotel, Lockup and bankruptcy
      (your own seat only; follows Settings › Audio › Vibration).
   4. Match highlights: before the results, the camera replays up to three big moments of the match.
   5. Gestures on/off: a toolbar button (and the Settings row) switches token gestures and avatar reactions together.
   Client-side presentation only: no game rule, roll or AI decision changes. */
(function(){'use strict';
if(typeof figG!=='function'||window.SkylinePersona)return;
const hap=n=>{try{window.SkylineFeel&&SkylineFeel.pattern&&SkylineFeel.pattern(n)}catch(e){}};
const mine=p=>{try{return !!p&&typeof isLocalHuman==='function'&&isLocalHuman(p)}catch(e){return false}};
const live=()=>typeof G!=='undefined'&&G&&!FAST&&typeof S3!=='undefined'&&S3;
const gesturesOn=()=>PREF.reactions!==false;

/* ---------- 1. personalities ---------- */
// Voices follow the AI's real playing style from lib/ai-styles.js (Builder, Trader, Investor), so what an AI says matches how it plays.
const PERSONAS={
 trader:{id:'trader',em:'🦈',name:'The Shark',lines:{pump:['Another one for my collection.','Mine now. Deal with it.','Blocked you. Obviously.'],cheer:['Pay up. That’s business.','My street, my rules.','Ka-ching. Thank you.'],sulk:['Hmph. Temporary.','You’ll regret that.','Put it on my tab.'],think:['Pocket change.','Noted.'],jail:['My lawyers will hear of this.','Back in a minute.'],clap:['Pleasure doing business.','Prices just went up.'],doubles:['Again. Of course.','Hot streak.'],speed:['This is entrapment!'],dance:['Predictable.','The city is mine.'],clapEnd:['Not bad… for an amateur.']}},
 builder:{id:'builder',em:'🏗️',name:'The Builder',lines:{pump:['A sound investment.','One step closer to a full set.','Excellent value.'],cheer:['Interest collected.','A healthy return.','Most kind.'],sulk:['Within budget.','A minor expense.','Recorded as a loss.'],think:['Negligible.','Accounted for.'],jail:['Most irregular!','I demand an audit.'],clap:['Steady growth.','Laying the foundations.','Another floor!'],doubles:['Compound interest!'],speed:['A clerical error!'],dance:['Built to last.'],clapEnd:['A well-run game.']}},
 investor:{id:'investor',em:'🎲',name:'The High Roller',lines:{pump:['Feeling lucky!','All in on this one!','Why not!'],cheer:['Jackpot!','Lady Luck loves me!','Winner winner!'],sulk:['Easy come, easy go!','Double or nothing next time!'],think:['Just a small bet.'],jail:['Worth the risk!','Bad beat!'],clap:['Let it ride!','Bigger bets!'],doubles:['DOUBLES! Let it ride!','Roll ’em again!'],speed:['Pushed my luck…'],dance:['Hit the jackpot!'],clapEnd:['Next time, the house wins.']}}};
const KEYS=Object.keys(PERSONAS);
function of(p){if(!p||!p.ai||typeof G==='undefined'||!G)return null;let k=null;try{k=window.SkylineAIStyles&&SkylineAIStyles.styleOf(p)}catch(e){}
 if(!PERSONAS[k])k=KEYS[[...String(p.tok||p.name||'')].reduce((a,c)=>a+c.codePointAt(0),0)%KEYS.length];return PERSONAS[k]}
function line(p,kind){const P_=of(p),L=P_&&P_.lines[kind];return L&&L.length?L[Math.floor(Math.random()*L.length)]:null}
if(typeof renderRoster==='function'){const _rr=renderRoster;renderRoster=function(){const r=_rr.apply(this,arguments);try{if(!FAST&&G)G.players.forEach(p=>{const P_=of(p),card=document.getElementById('pc'+p.id);if(!P_||!card)return;
 const tag=card.querySelector('.pn .tag.ai-style')||[...card.querySelectorAll('.pn .tag')].find(t=>t.textContent.trim()==='AI');if(tag&&!tag.classList.contains('persona')){const e=document.createElement('span');e.className='persona-em';e.setAttribute('aria-hidden','true');e.textContent=P_.em;tag.before(e);tag.classList.add('persona');tag.title=P_.name+(tag.title?' · '+tag.title:'');tag.setAttribute('aria-label',P_.name+', '+tag.textContent.trim())}});syncBtn()}catch(e){}return r}}

/* ---------- 5. gestures on/off ---------- */
{const _f=figG;figG=function(){if(!gesturesOn())return;return _f.apply(this,arguments)}}
function clearBubbles(){document.querySelectorAll('#reactLayer .rx').forEach(e=>e.remove())}
function setGestures(on){PREF.reactions=!!on;try{savePref()}catch(e){}if(!on)clearBubbles();syncBtn();const sw=document.getElementById('stReact');if(sw){sw.setAttribute('aria-pressed',String(!!on));sw.classList.toggle('on',!!on)}}
let btn=null;
function syncBtn(){if(!btn)return;const on=gesturesOn();btn.setAttribute('aria-pressed',String(on));btn.classList.toggle('bf-off',!on);btn.setAttribute('aria-label',on?'Gestures on. Turn off gestures and reactions':'Gestures off. Turn on gestures and reactions');btn.title=on?'Gestures: on':'Gestures: off'}
function mountBtn(){const T=document.getElementById('tools');if(!T||document.getElementById('bGest'))return;
 btn=document.createElement('button');btn.className='tb';btn.id='bGest';btn.type='button';
 btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L3.4 14.6a1.5 1.5 0 0 1 2.4-1.8L7 14"/></svg><i class="bf-slash" aria-hidden="true"></i>';
 btn.onclick=()=>{const on=!gesturesOn();setGestures(on);try{toast(on?'Gestures and reactions on':'Gestures and reactions off')}catch(e){}};
 const after=document.getElementById('bMap');after&&after.parentNode===T?after.after(btn):T.append(btn);syncBtn()}
mountBtn();

/* ---------- 2. dice feel ---------- */
function armRoll(){const b=document.querySelector('#acts .bigb[aria-label="Roll dice"]');if(!b||b.dataset.bfShake)return;b.dataset.bfShake='1';b.title='Tap to roll, or hold to shake';
 if(G&&G.doubles===2&&mine(P(G.turn))){b.classList.add('bf-danger');const pr=document.getElementById('prompt');if(pr&&!pr.querySelector('.bf-warn')){const s=document.createElement('span');s.className='sub bf-warn';s.textContent='Careful: a third double in a row means Speeding to the Lockup!';pr.append(s)}}
 let t0=0,timer=null;const stop=()=>{clearTimeout(timer);timer=null;b.classList.remove('bf-shaking');b.style.removeProperty('--shake')};
 const tick=()=>{const k=Math.min(1,(performance.now()-t0)/1400);b.style.setProperty('--shake',k.toFixed(2));hap(k>.6?'tickMed':'tick');timer=setTimeout(tick,Math.max(80,260-180*k))};
 b.addEventListener('pointerdown',()=>{if(FAST)return;t0=performance.now();b.classList.add('bf-shaking');timer=setTimeout(tick,140)});
 ['pointerup','pointercancel','pointerleave'].forEach(t=>b.addEventListener(t,()=>{if(!b.classList.contains('bf-shaking'))return;const held=performance.now()-t0;stop();if(t==='pointerup'&&held>350)hap('release')}))}
if(typeof actions==='function'){const _a=actions;actions=function(){const r=_a.apply(this,arguments);try{if(!FAST)armRoll()}catch(e){}return r}}
function flash(html,cls,ms){const f=document.createElement('div');f.className='bf-flash '+(cls||'');f.setAttribute('role','status');f.innerHTML=html;document.body.append(f);setTimeout(()=>f.remove(),ms)}
async function speeding(p){const ui=document.getElementById('ui');ui&&ui.classList.add('bf-slowmo');flash('<b>🚨 SPEEDING!</b><span>Three doubles in a row</span>','bf-speed',1700);
 if(mine(p))hap('jail');try{if(gesturesOn())window.SkylineReactions&&SkylineReactions.show(p.id,'speed')}catch(e){}rec({type:'speed',a:p.id,sq:p.pos});
 await sleep(1500);ui&&ui.classList.remove('bf-slowmo')}
function hot(p,n){const ui=document.getElementById('ui');ui&&ui.classList.add('bf-hot');flash(`<b>🔥 HOT DICE${n>1?' ×'+n:''}</b>`,'bf-hotflash',1100);
 if(mine(p))hap(n>1?'hot':'doubles');try{if(gesturesOn())window.SkylineReactions&&SkylineReactions.show(p.id,'doubles')}catch(e){}}
if(typeof rollDice==='function'){const _r=rollDice;rollDice=async function(){const p=G&&P(G.turn),prev=(G&&G.doubles)||0,jailed=p&&p.inJail;const d=await _r.apply(this,arguments);
 try{if(live()&&p&&d&&d[0]===d[1]&&(jailed||prev<2))hot(p,jailed?1:prev+1)}catch(e){}return d}}
if(typeof advanceTurn==='function'){const _t=advanceTurn;advanceTurn=function(){const r=_t.apply(this,arguments);try{document.getElementById('ui')?.classList.remove('bf-hot');trackRanks()}catch(e){}return r}}

/* ---------- 3. haptic language + 4. moment recording ---------- */
let M={g:null,list:[],worst:{},rent:null,hotel:false};
function mem(){if(M.g!==G)M={g:G,list:[],worst:{},rent:null,hotel:false};return M}
function rec(m){if(!G||G.sim)return;const S=mem();S.list.push({...m,round:G.round});if(S.list.length>40)S.list.shift()}
function trackRanks(){if(!G||G.sim||FAST||G.round<3)return;const S=mem(),al=G.players.filter(p=>!p.bankrupt);if(al.length<2)return;standings().filter(p=>!p.bankrupt).forEach((p,k)=>{S.worst[p.id]=Math.max(S.worst[p.id]|0,k)})}
{const _pay=pay;pay=async function(p,amt,to,kind){const r=await _pay.apply(this,arguments);
 try{if(kind==='rent'&&to&&amt>0&&G&&!FAST&&!G.sim){if(mine(p))hap('rentPaid');else if(mine(to))hap('rentGot');const S=mem();if(!S.rent||amt>S.rent.amt){S.rent={type:'rent',a:p.id,b:to.id,sq:p.pos,amt,round:G.round}}}}catch(e){}return r}}
if(typeof onPassGo==='function'){const _g=onPassGo;onPassGo=function(p){const r=_g.apply(this,arguments);try{if(!FAST&&mine(p))hap('passGo')}catch(e){}return r}}
if(typeof build==='function'){const _b=build;build=function(pid,i){const h0=G&&G.own[i]?G.own[i].h:0,r=_b.apply(this,arguments);
 try{if(!FAST&&G&&G.own[i].h===5&&h0<5){if(mine(P(pid)))hap('hotel');const S=mem();if(!S.hotel){S.hotel=true;rec({type:'hotel',a:pid,sq:i})}}}catch(e){}return r}}
if(typeof bankrupt==='function'){const _k=bankrupt;bankrupt=function(p,to){const pos=p&&p.pos,r=_k.apply(this,arguments);try{if(!FAST&&p){if(mine(p))hap('bankrupt');rec({type:'out',a:p.id,b:to&&to.id,sq:pos})}}catch(e){}return r}}
if(typeof sendToJail==='function'){const _j=sendToJail;sendToJail=async function(p){try{if(live()&&p&&G.doubles>=3&&p.id===G.turn)await speeding(p);else if(!FAST&&mine(p))hap('jail')}catch(e){}return _j.apply(this,arguments)}}

/* ---------- 4. highlights replay ---------- */
function pick(){const S=mem(),out=[],w=standings()[0];
 if(w&&!w.bankrupt&&G.players.length>2&&(S.worst[w.id]|0)>=G.players.length-1)out.push({type:'comeback',a:w.id,sq:w.pos,round:G.round});
 const outs=S.list.filter(m=>m.type==='out');if(outs.length)out.push(outs[outs.length-1]);
 if(S.rent&&S.rent.amt>=Math.max(...SQ.filter(s=>s.t==='prop').map(s=>s.r[0]))*3)out.push(S.rent);
 const sp=S.list.find(m=>m.type==='speed');if(sp)out.push(sp);
 const ho=S.list.find(m=>m.type==='hotel');if(ho)out.push(ho);
 return out.slice(0,3).sort((a,b)=>a.round-b.round)}
function words(m){const A=P(m.a),B=m.b!=null?P(m.b):null,sq=SQ[m.sq]&&SQ[m.sq].n||'';
 switch(m.type){case 'rent':return['💸','Biggest rent hit',`${A.name} paid ${fmt(m.amt)} to ${B?B.name:'the owner'} on ${sq}.`];
  case 'out':return['💥','Knockout',`${A.name} went bankrupt${B?' to '+B.name:''} in round ${m.round}.`];
  case 'comeback':return['📈','The comeback',`${A.name} climbed from last place to win.`];
  case 'speed':return['🚨','Speeding!',`${A.name} rolled three doubles and went straight to the Lockup.`];
  case 'hotel':return['🏙️','First tower',`${A.name} raised the first tower on ${sq}.`]}return['⭐','Moment','']}
function avatar(p){try{const A=window.SkylineAvatars;const id=A?A.resolve(p.ch||(mine(p)&&PREF.eq&&PREF.eq.char)||p.name):'avatar_01';return 'avatars/small/skyline_'+id+'_96.png'}catch(e){return 'avatars/small/skyline_avatar_01_96.png'}}
async function replay(list){const gen=GEN,box=document.createElement('div');box.id='bfReplay';box.setAttribute('role','dialog');box.setAttribute('aria-label','Match highlights');document.body.append(box);
 let skip=false,next=null;const wait=ms=>new Promise(res=>{const t=setTimeout(res,ms);next=()=>{clearTimeout(t);res()}});
 const done=()=>{skip=true;next&&next()};
 for(let k=0;k<list.length&&!skip&&GEN===gen;k++){const m=list[k],A=P(m.a),[em,title,text]=words(m);
  box.innerHTML=`<div class="bf-hl" style="--c:${A.col}"><span class="bf-kick">Match highlights · ${k+1}/${list.length}</span><div class="bf-hl-row"><img alt="" src="${avatar(A)}" onerror="this.src='avatars/small/skyline_avatar_01_96.png'"><div><b>${em} ${esc(title)}</b><p>${esc(text)}</p></div></div><div class="bf-hl-act"><button type="button" class="bf-next">${k+1<list.length?'Next':'See results'}</button><button type="button" class="bf-skip">Skip</button></div></div>`;
  box.querySelector('.bf-next').onclick=()=>next&&next();box.querySelector('.bf-skip').onclick=done;box.querySelector('.bf-next').focus();
  try{camFocus(m.sq);highlight(m.sq)}catch(e){}
  try{if(gesturesOn())figG(m.a,m.type==='out'||m.type==='speed'?'sulk':'cheer',2.4)}catch(e){}
  await wait(3400)}
 box.remove()}
if(typeof finish==='function'){const _fin=finish;finish=async function(){
 try{if(live()&&!G.over&&!G.online&&!G.sim&&PREF.highlightReplay!==false){trackRanks();const list=pick();if(list.length){$('#acts').innerHTML='';setPrompt('Match highlights…');await replay(list)}}}catch(e){console.warn('highlights',e)}
 return _fin.apply(this,arguments)}}

/* ---------- styles ---------- */
const css=document.createElement('style');css.id='skyline-board-feel';css.textContent=`
#roster .tag.persona{background:#2b1f3d;border-color:#b48cff;color:#f1e6ff}#roster .persona-em{margin-left:6px;font-size:14px;line-height:1}
#tools #bGest{position:relative}#tools #bGest .bf-slash{display:none;position:absolute;left:22%;right:22%;top:50%;height:2.5px;border-radius:2px;background:currentColor;transform:rotate(-40deg)}
#tools #bGest.bf-off{opacity:.62}#tools #bGest.bf-off .bf-slash{display:block}
#acts .bigb.bf-shaking{animation:bfShake .11s linear infinite;box-shadow:0 0 calc(8px + 26px*var(--shake,0)) #ffcf5a,0 0 0 calc(2px + 4px*var(--shake,0)) #ffcf5a88}
#acts .bigb.bf-danger{box-shadow:0 0 0 3px #ff5a4e,0 0 22px #ff5a4e99}
#prompt .bf-warn{color:#ffb4a8!important;font-weight:800}
@keyframes bfShake{0%{transform:rotate(calc(-4deg*var(--shake,0))) translateX(calc(-2px*var(--shake,0)))}50%{transform:rotate(calc(4deg*var(--shake,0))) translateX(calc(2px*var(--shake,0)))}100%{transform:rotate(calc(-4deg*var(--shake,0)))}}
#ui.bf-hot #diceHud{box-shadow:0 0 0 2px #ff9a3c,0 0 26px #ff7a1a,0 10px 26px rgba(0,0,0,.35)!important}
#ui.bf-hot #diceHud::after{content:'🔥';position:absolute;right:-10px;top:-14px;font-size:22px;animation:bfFlick .6s ease-in-out infinite alternate}
@keyframes bfFlick{to{transform:scale(1.18) rotate(8deg)}}
.bf-flash{position:fixed;left:50%;top:34%;z-index:38;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;text-align:center;animation:bfPop 1.1s ease-out both}
.bf-flash b{font:900 clamp(26px,5vw,46px)/1 system-ui,-apple-system,sans-serif;color:#ffd27a;text-shadow:0 0 18px #ff7a1a,0 4px 12px #000a;letter-spacing:.04em}
.bf-flash span{font:800 14px system-ui,sans-serif;color:#fff;text-shadow:0 2px 6px #000}
.bf-flash.bf-speed{animation-duration:1.7s}.bf-flash.bf-speed b{color:#ff6b5e;text-shadow:0 0 22px #ff2d20,0 4px 12px #000a}
@keyframes bfPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}25%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%) scale(1)}}
#ui.bf-slowmo::after{content:'';position:fixed;inset:0;z-index:37;pointer-events:none;background:radial-gradient(ellipse at center,transparent 45%,#30000099);animation:bfRed .5s ease-in-out 3 alternate}
@keyframes bfRed{from{opacity:.35}to{opacity:1}}
#bfReplay{position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:39;width:min(560px,calc(100vw - 24px))}
#bfReplay .bf-hl{padding:12px 14px;border:2px solid var(--c);border-radius:18px;background:#0d2236;color:#fff;box-shadow:0 14px 34px #000a;animation:bfUp .3s ease-out}
#bfReplay .bf-kick{display:block;color:#efd095;font:800 11px system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase}
#bfReplay .bf-hl-row{display:flex;gap:12px;align-items:center;margin:6px 0 8px}
#bfReplay img{width:54px;height:54px;border-radius:50%;border:3px solid var(--c);flex:none}
#bfReplay b{font:900 18px system-ui,sans-serif;color:#fff3d6}#bfReplay p{margin:3px 0 0;color:#cfe3e6;font-size:13.5px;line-height:1.35}
#bfReplay .bf-hl-act{display:flex;gap:8px;justify-content:flex-end}
#bfReplay button{min-height:44px;padding:8px 16px;border-radius:12px;font:800 13px system-ui,sans-serif;cursor:pointer}
#bfReplay .bf-next{border:0;background:linear-gradient(#ffe39a,#d9a648);color:#2a1a05}#bfReplay .bf-skip{border:1px solid #5d7d90;background:transparent;color:#e7f1f2}
#bfReplay button:focus-visible{outline:3px solid #ffe2ab;outline-offset:2px}
@keyframes bfUp{from{transform:translateY(24px);opacity:0}}
@media(max-height:460px){#bfReplay .bf-hl{padding:9px 12px}#bfReplay img{width:44px;height:44px}#bfReplay b{font-size:15px}#bfReplay p{font-size:12.5px}}
@media(prefers-reduced-motion:reduce){#acts .bigb.bf-shaking,.bf-flash,#ui.bf-slowmo::after,#ui.bf-hot #diceHud::after,#bfReplay .bf-hl{animation:none!important}}
`;document.head.append(css);

window.SkylinePersona=Object.freeze({of,line,list:KEYS});
window.SkylineBoardFeel=Object.freeze({setGestures,moments:()=>mem().list.slice(),pick:()=>pick()});
})();
