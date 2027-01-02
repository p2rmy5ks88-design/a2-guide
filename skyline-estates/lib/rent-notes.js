/* What a building earns (owner request 29 Dec 2026): after you build, the game says the rent a visitor now pays, and when
   a rival lands on your property it says what you collect. The figure always comes from the game's own rentFor, so set
   bonuses, estate upgrades and city events are included. Presentation only: no rule or price changes. */
(()=>{'use strict';
if(window.SkylineRent)return;
const v2=()=>typeof lc==='function'&&lc();
const nextLevel=h=>v2()?lcNextH(h):h+1;
// The rent this street would earn at another building level, with everything that applies right now.
function at(i,h){const o=G.own[i],h0=o.h;o.h=h;try{return rentFor(i,7)}finally{o.h=h0}}
const next=i=>at(i,nextLevel(G.own[i].h));
const mine=p=>!FAST&&!G.sim&&isLocalHuman(p);
let last=null; // the newest build of this device's player: {i, from, to}
{const _b=build;build=function(pid,i){const live=G&&mine(P(pid)),from=live?rentFor(i,7):0,r=_b.apply(this,arguments);
 try{if(live){const to=rentFor(i,7),t=G.lcTurnBuilt,n=v2()&&t&&t.pid===pid?t.n:0;last={i,from,to};toast(`${SQ[i].n}: visitors now pay you ${fmt(to)}`);
  // The rent line must not hide the Living City warning about building too much in one turn.
  if(n===LC_AUDIT-1||n===LC_AUDIT){const g=G;setTimeout(()=>{if(G===g&&!G.over)toast(n===LC_AUDIT?'Development audit: a Civic Review opens at the end of your turn':'One more building level this turn triggers a Civic Review (development audit)')},2400)}}}catch(e){console.warn('Rent note',e)}return r}}
window.SkylineRent=Object.freeze({at,next,last:()=>last,clear:()=>{last=null}});
})();
