/* Turn guard (6 Dec 2026, after a player report: "AI freezes and refuses to end its turn" on Skyline Aurora).
   Offline matches only (never online rooms, Living City network games or simulations).
   1. Recovery: if a turn throws, the match loop used to stop silently. Now the error is written to the Problem report
      (Settings → Help & data) and the match moves on to the next player.
   2. Watchdog: if a computer player's turn makes no progress for 40 seconds while the app is in front, with no
      question waiting for a person, the stuck turn is cancelled, written to the Problem report with the step it
      was on, and play continues with the next player.
   3. Step trace: the turn's current step (roll, move, land, pay…) is tracked so a report says where it stopped. */
(function(){'use strict';
if(window.SkylineTurnGuard||typeof run!=='function')return;
const STALL_MS=40000,MAX_RECOVERIES=6;
const offline=()=>typeof G!=='undefined'&&!!G&&!G.over&&!G.sim&&!G.online&&!G.lcNet&&!FAST&&Array.isArray(G.players)&&typeof G.turn==='number';
const note=(m)=>{try{window.SkylineProblems&&SkylineProblems.note('turn',m,'turn-guard.js',0)}catch(e){}};
let step='';const steps=[];
// Trace the turn's steps by name.
['rollDice','offerReroll','moveSteps','moveTo','land','pay','offerBuy','drawCard','aiPostTurn','banner','jailTurn','sendToJail','modal','actions','speedResolve'].forEach(n=>{
 try{const f=window[n];if(typeof f!=='function')return;const w=function(){steps.push(n);step=steps.join('›');let r;
   try{r=f.apply(this,arguments)}catch(e){steps.pop();throw e}
   if(r&&typeof r.then==='function')return r.finally(()=>{const k=steps.lastIndexOf(n);if(k>=0)steps.splice(k,1)});
   const k=steps.lastIndexOf(n);if(k>=0)steps.splice(k,1);return r};
  window[n]=w}catch(e){}});
function resume(why){if(!offline())return false;G.turnRecoveries=(G.turnRecoveries||0)+1;
 const p=P(G.turn),who=p?(p.ai?'computer player':'player'):'player';note(`${why} · ${who}'s turn · round ${G.round} · step ${step||'none'}`);
 if(G.turnRecoveries>MAX_RECOVERIES){try{toast('Something keeps going wrong in this match. Please send the Problem report from Settings → Help & data.')}catch(e){}return false}
 steps.length=0;step='';GEN++;
 try{document.querySelectorAll('#modals .mp').forEach(m=>m.remove())}catch(e){}try{const a=document.getElementById('acts');if(a)a.innerHTML=''}catch(e){}
 try{toast('⚙️ A stuck turn was skipped. The match continues.')}catch(e){}
 setTimeout(()=>{try{if(!offline())return;G.phase='busy';advanceTurn();save();renderRoster();run()}catch(e){console.error(e)}},600);return true}
window.__turnRecover=function(e){return resume('Turn error: '+String(e&&(e.message||e)||'unknown'))};
// Watchdog for a computer player's turn that stops making progress.
let sig='',since=Date.now();
const sigNow=()=>{try{return JSON.stringify([G.round,G.turn,G.phase,G.players.map(p=>[p.pos,p.cash,p.inJail]),G.own.map(o=>o.h+(o.o<<4)),(document.getElementById('prompt')||{}).textContent,document.querySelectorAll('#modals .mp').length,step])}catch(e){return''}};
function waitingForPerson(){try{for(const m of document.querySelectorAll('#modals .mp')){if([...m.querySelectorAll('button')].some(b=>!b.disabled))return true}
 return [...document.querySelectorAll('#acts button')].some(b=>!b.disabled)}catch(e){return true}}
setInterval(()=>{if(!offline()||document.hidden||window.__runGen!==GEN){sig='';since=Date.now();return}
 const p=P(G.turn),s=sigNow();if(s!==sig){sig=s;since=Date.now();return}
 if(!p||!p.ai||waitingForPerson()){since=Date.now();return}
 if(Date.now()-since>STALL_MS){since=Date.now();sig='';resume('Computer turn stalled for 40 s')}},5000);
document.addEventListener('visibilitychange',()=>{since=Date.now()});
window.SkylineTurnGuard=Object.freeze({step:()=>step,resume,STALL_MS});
})();
