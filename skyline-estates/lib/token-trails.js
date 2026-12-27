/* Token trails and the landing puff (28 Dec 2026). Visual only: no rule, timing or save changes.
   - Fast tokens (Jet, Rocket, Eagle, Motorbike) leave a short soft streak in the player's colour; Ascendant tokens leave a
     two-colour one in the colours of their pair. Everyone else moves clean, so the streak stays something special.
   - Every token raises one small ring of dust when it stops.
   Drawn on the board under the token, from a small fixed pool, and off in calm mode, with Reduce motion and in fast play. */
(function(){'use strict';
if(typeof hopTo!=='function'||typeof settleToken!=='function'||typeof tween!=='function')return;
const FAST_KINDS=new Set(['eagle','jet','plane','rocket','okada']),POOL=22,GAP=.13;
const quiet=()=>FAST||!S3||document.hidden||document.documentElement.classList.contains('calm')||(window.SkylineA11y&&SkylineA11y.reduced&&SkylineA11y.reduced());
const flag=p=>{const mv=MOVE[p.tok];if(p.tok==='🎆')return''; // the Firework Rocket has its own gold sparks
 return p.fx&&p.tl===6?'asc':mv&&FAST_KINDS.has(mv.kind)?'fast':''};
let live=0;
function kit(){if(S3.trail)return S3.trail;
 const soft=texFrom(cnv(64,64,(x,w)=>{const g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}));
 const ring=texFrom(cnv(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,30,64,64,62);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.62,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}));
 const one=tex=>{const n=N(S3.geo.plane,mat('#ffffff',{tex,unlit:1,blend:1,a:0}),0,0,0);n.visible=false;ROOT.add(n);return n};
 return S3.trail={dabs:Array.from({length:POOL},()=>one(soft)),puff:one(ring),i:0,rgb:c=>mat(c).c}}
function dab(p,x,z,k,yaw){const t=tok3[p.id],K=kit(),n=K.dabs[K.i=(K.i+1)%POOL],asc=flag(p)==='asc',col=asc?(k%2?ASC_RING.edge:ASC_RING.edge2):p.col,w=(t.s&&t.s[0])||.7,id=n.run=(n.run||0)+1,a0=asc?.8:.65;
 n.mat.c=K.rgb(col);n.mat.a=a0;n.p=[x,.05+K.i*.0006,z];n.r=[0,yaw,0];n.s=[w*.62,1,w*.4];n.visible=true;live++;
 tween(asc?560:430,q=>{if(n.run!==id)return;n.mat.a=a0*(1-q);n.s=[w*(.62-.2*q),1,w*(.4-.22*q)]},eOut).finally(()=>{live--;if(n.run===id)n.visible=false})}
// One dab for every short stretch the token has really moved, whatever the frame rate.
let run=null;
function follow(){if(!run)return;const t=tok3[run.p.id];if(!t||quiet()){run=null;return}let[x,z]=run.at;const dx=t.p[0]-x,dz=t.p[2]-z,d=Math.hypot(dx,dz);if(d<GAP)return;const n=Math.min(8,Math.floor(d/GAP)),yaw=t.r[1];
 for(let i=1;i<=n;i++){run.at=[x+dx*i*GAP/d,z+dz*i*GAP/d];dab(run.p,...run.at,run.k++,yaw)}}
function puff(p){const t=tok3[p.id];if(!t)return;const n=kit().puff,z=(t.s&&t.s[0])||.7,id=n.run=(n.run||0)+1;n.mat.c=kit().rgb('#fff2d8');n.p=[t.p[0],.045,t.p[2]];n.visible=true;
 tween(420,q=>{if(n.run!==id)return;n.mat.a=.7*(1-q);const s=z*(1+1.1*q);n.s=[s,1,s]},eOut).finally(()=>{if(n.run===id)n.visible=false})}
{const _h=hopTo;hopTo=async function(p){const t=p&&!quiet()&&flag(p)&&tok3[p.id];if(!t)return _h.apply(this,arguments);if(!run||run.p!==p)run={p,at:[t.p[0],t.p[2]],k:0};
  try{return await _h.apply(this,arguments)}finally{try{follow()}catch(e){run=null}}}}
{const _c=camUpdate;camUpdate=function(){try{follow()}catch(e){run=null;console.warn('Token trail',e)}return _c.apply(this,arguments)}}
{const _s=settleToken;settleToken=async function(p){run=null;const r=await _s.apply(this,arguments);try{if(p&&!quiet())puff(p)}catch(e){console.warn('Token trail',e)}return r}}
window.SkylineTokenTrails=Object.freeze({flag,live:()=>live,shown:()=>S3&&S3.trail?{dabs:S3.trail.dabs.filter(n=>n.visible).length,puff:S3.trail.puff.visible}:null});
})();
