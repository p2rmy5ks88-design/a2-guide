/* Career Origins' own hazard (owner decision 4 Dec 2026): the Tower Spotlight.
   Each rival's most valuable street (the one with the highest current rent) is lit by a searchlight from the
   lighthouse tower. Landing on a lit street costs +20% rent, and the beam swings onto the visitor's token.
   Rule and presentation; only active on the Career Origins board (G.set.career==='origins'). */
(function(){'use strict';
if(typeof SQ==='undefined'||window.SkylineOriginsSpotlight)return;
const BONUS=.2;
const on=()=>typeof G!=='undefined'&&!!G&&G.set&&G.set.career==='origins'&&!G.over;
// The lit street for an owner: highest base rent among their unmortgaged streets (ties → highest index).
function litOf(o){let best=-1,val=-1;for(const i of PROP_IDX){const w=G.own[i];if(!w||w.o!==o||w.m)continue;const v=(SQ[i].r[Math.min(w.h||0,SQ[i].r.length-1)]||0)*1000+i;if(v>val){val=v;best=i}}return best}
function lit(){if(!on())return[];const out=[];G.players.forEach(p=>{if(p.out)return;const i=litOf(p.id);if(i>=0)out.push({i,o:p.id})});return out}
if(typeof rentFor==='function'){const _r=rentFor;rentFor=function(i){const r=_r.apply(this,arguments);try{if(r&&on()&&SQ[i].t==='prop'){const o=G.own[i]?.o;if(o>=0&&litOf(o)===i)return Math.round(r*(1+BONUS))}}catch(e){}return r}}
let cv,ctx,raf=0,hits=[];
function ensure(){if(cv)return;cv=document.createElement('canvas');cv.id='orgSpot';cv.setAttribute('aria-hidden','true');Object.assign(cv.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'2'});document.body.appendChild(cv);ctx=cv.getContext('2d')}
const R=()=>window.SkylineOriginsProduction?.renderer;
function tokenAt(pid){try{const p=G.players[pid];return R()?.screenOf(p.pos,.45)}catch(e){return null}}
if(typeof pay==='function'){const _pay=pay;pay=async function(p,amt,to,kind){try{if(on()&&kind==='rent'&&p&&to&&amt>0&&litOf(to.id)===p.pos){hits.push({pid:p.id,at:performance.now()});
  try{SkylineFeel.haptic('heavy')}catch(e){}try{if(typeof figG==='function')figG(p.id,'sulk',1.6)}catch(e){}
  setTimeout(()=>{try{const q=tokenAt(p.id);if(!q)return;const d=document.createElement('div');d.textContent='🔦 Spotlight! +20% rent';Object.assign(d.style,{position:'fixed',left:q[0]+'px',top:(q[1]-34)+'px',transform:'translate(-50%,-50%)',font:'800 14px system-ui',color:'#2a1c00',padding:'4px 11px',borderRadius:'12px',background:'#ffe08a',boxShadow:'0 0 18px #ffd34d',zIndex:30,pointerEvents:'none',transition:'transform .9s ease-out, opacity .9s ease-in'});document.body.append(d);requestAnimationFrame(()=>{d.style.transform='translate(-50%,-170%)';d.style.opacity='0'});setTimeout(()=>d.remove(),1000)}catch(e){}},60)}}catch(e){}
 return _pay.apply(this,arguments)}}
function draw(now){raf=requestAnimationFrame(draw);const r=R();if(!on()||!r||!r.screenOf||document.hidden||!window.SkylineOriginsProduction.active()){if(cv)cv.hidden=true;return}
 ensure();cv.hidden=false;const dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const tower=r.toScreen?r.toScreen(0,3.4,0):null;if(!tower||!isFinite(tower[0])||!isFinite(tower[1]))return;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const beam=(x,y,rad,alpha,col)=>{if(!isFinite(x)||!isFinite(y)||!isFinite(rad)||!isFinite(alpha))return;const sway=reduce?0:Math.sin(now*.0016+x*.01)*5;const tx=x+sway,ty=y;const g=ctx.createLinearGradient(tower[0],tower[1],tx,ty);g.addColorStop(0,`rgba(255,246,200,${alpha*.05})`);g.addColorStop(1,`rgba(255,236,150,${alpha*.42})`);
  const dx=tx-tower[0],dy=ty-tower[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(tower[0]+nx*3,tower[1]+ny*3);ctx.lineTo(tx+nx*rad,ty+ny*rad*.45);ctx.lineTo(tx-nx*rad,ty-ny*rad*.45);ctx.lineTo(tower[0]-nx*3,tower[1]-ny*3);ctx.closePath();ctx.fill();
  const pool=ctx.createRadialGradient(tx,ty,0,tx,ty,rad);pool.addColorStop(0,col||`rgba(255,240,170,${alpha*.75})`);pool.addColorStop(1,'rgba(255,240,170,0)');ctx.fillStyle=pool;ctx.beginPath();ctx.ellipse(tx,ty,rad,rad*.45,0,0,Math.PI*2);ctx.fill()};
 ctx.globalCompositeOperation='lighter';
 for(const l of lit()){const q=r.screenOf(l.i,.15);if(q)beam(q[0],q[1],26,.75+.25*Math.sin(now*.004+l.i))}
 if(lit().length){const g=ctx.createRadialGradient(tower[0],tower[1],0,tower[0],tower[1],16);g.addColorStop(0,'rgba(255,255,235,.95)');g.addColorStop(1,'rgba(255,230,140,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(tower[0],tower[1],16,0,7);ctx.fill()}
 hits=hits.filter(h=>now-h.at<1600);for(const h of hits){const q=tokenAt(h.pid),u=(now-h.at)/1600;if(q)beam(q[0],q[1],34+u*10,(1-u)*1.4,`rgba(255,255,230,${(1-u)})`)}
 ctx.globalCompositeOperation='source-over'}
raf=requestAnimationFrame(draw);
window.SkylineOriginsSpotlight=Object.freeze({lit,litOf,BONUS,hits:()=>hits.length});
})();
