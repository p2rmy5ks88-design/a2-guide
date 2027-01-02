/* Rent rises late in an unlimited match, so it comes to an end (owner request 31 Dec 2026: "it took almost forever to finish").
   Every rent ×2 from round 40, ×3 from round 50 and ×4 from round 60. Simulated on 60 matches with 3 players, SC 2B and free-for-all
   building: the median falls from 54 to 43 rounds and the longest from 218 to 69.
   Only for matches started on this device without a round limit; Career, Championship, Quick deal, saved older matches and online rooms keep their rent. */
(()=>{'use strict';
if(window.SkylineLateRent||typeof rentFor!=='function'||typeof newGame!=='function')return;
const STEPS=[[40,2],[50,3],[60,4]],WARN=2,AHEAD=10; // the round box says it from 10 rounds before
const on=(g=G)=>!!(g&&g.lateRent===1&&!g.online&&g.set&&(g.set.mode||'classic')==='classic');
const at=r=>STEPS.reduce((x,[n,m])=>r>=n?m:x,1),times=(g=G)=>on(g)?at(g.round):1;
// Marked only for a match set up on this device: an online room's first state must be exactly what the server expects.
let here=false;
if(typeof startFromSetup==='function'){const _s=startFromSetup;startFromSetup=function(){here=true;try{return _s.apply(this,arguments)}finally{here=false}}}
{const _n=newGame;newGame=function(cfg){const r=_n.apply(this,arguments);if(here&&cfg?.set?.mode==='classic'&&!cfg.set.career&&!cfg.set.maxRounds&&G)G.lateRent=1;return r}}
{const _r=rentFor;rentFor=function(){const r=_r.apply(this,arguments);return r?r*times():r}}
const tell=(t,s)=>{log(`${t} ${s}`);if(FAST||typeof el!=='function')return;document.querySelectorAll('.lr-ban').forEach(b=>b.remove());const b=el('div','evban lr-ban',`<b>${esc(t)}</b><span>${esc(s)}</span>`);b.setAttribute('role','status');document.body.append(b);setTimeout(()=>b.classList.add('bye'),4200);setTimeout(()=>b.remove(),4700)};
{const _a=advanceTurn;advanceTurn=function(){const was=G.round,x=_a.apply(this,arguments);if(G.round!==was&&on()&&!G.over){
  const now=STEPS.find(s=>s[0]===G.round),soon=STEPS[0][0]-WARN===G.round;
  if(now)tell(`Rent ×${now[1]}`,now===STEPS.at(-1)?'Every rent on the board is higher until someone wins.':'Every rent on the board is higher now. It rises again in 10 rounds.');
  else if(soon)tell('Rent rises soon','In 2 rounds, every rent on the board doubles.')}return x}}
if(typeof renderRoster==='function'){const _o=renderRoster;renderRoster=function(){const x=_o.apply(this,arguments);try{const R=document.getElementById('round'),m=times(),[first,to]=STEPS[0],near=on()&&G.round<first&&G.round>=first-AHEAD;R?.querySelector('.lr-tag')?.remove();if(!FAST&&R&&(m>1||near)&&!G.over){const t=document.createElement('b');t.className='lr-tag'+(near?' soon':'');t.textContent=near?`Rent ×${to} from round ${first}`:`Rent ×${m}`;const f=R.firstChild;f?f.after(t):R.append(t)}}catch(e){}return x}}
if(typeof MODES!=='undefined'){const m=MODES.find(m=>m[0]==='classic');if(m)m[2]='Play until one landlord is left standing. Rent doubles from round 40, then keeps rising.'}
const st=document.createElement('style');st.textContent='#round .lr-tag{display:inline-block;margin-left:7px;padding:1px 7px;border-radius:99px;background:#f0c45a;color:#1c1403;font-weight:800;white-space:nowrap}#round .lr-tag.soon{background:none;box-shadow:inset 0 0 0 1.5px #f0c45a;color:#ffe3a1}.lr-ban{border-color:#f0c45a}';document.head.append(st);
window.SkylineLateRent=Object.freeze({STEPS,on,at,times});
})();
