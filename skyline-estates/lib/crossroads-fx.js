/* Crossroads Capital's own effects (owner request 4 Dec 2026: every Career board has its own style).
   Landmark Chains: each stage a player completes stamps a gold seal on their square; a Ribbon Cutting sets off
   fireworks and a shower of ribbon confetti over the city. Presentation only; reads the match state. */
(function(){'use strict';if(window.SkylineCrossroadsFX)return;
let cv,ctx,raf=0,prev=null;const items=[];
const COLORS=['#ffd36b','#ff5d73','#6fd3ff','#9b5de5','#2bb875','#ffffff'];
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function ensure(){if(cv)return;cv=document.createElement('canvas');cv.id='cxFx';cv.setAttribute('aria-hidden','true');Object.assign(cv.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'9000'});document.body.appendChild(cv);ctx=cv.getContext('2d')}
function haptic(k){try{SkylineFeel.haptic(k)}catch(e){}}
function stamp(x,y,color,label){items.push({kind:'stamp',x,y,color,label,at:performance.now(),life:1500});haptic('medium');loop()}
function fireworks(color){const W=innerWidth,H=innerHeight,now=performance.now();
 for(let r=0;r<7;r++){const x=W*(.18+Math.random()*.64),y=H*(.12+Math.random()*.32),c=r%2?color:COLORS[r%COLORS.length],delay=r*170,parts=[];for(let k=0;k<46;k++){const a=k/46*Math.PI*2,v=90+Math.random()*120;parts.push({vx:Math.cos(a)*v,vy:Math.sin(a)*v})}
  items.push({kind:'rocket',x,y:H+20,tx:x,ty:y,c,parts,at:now+delay,life:1900})}
 for(let k=0;k<90;k++)items.push({kind:'ribbon',x:Math.random()*W,y:-20-Math.random()*H*.4,c:COLORS[k%COLORS.length],vy:70+Math.random()*90,sw:Math.random()*6,at:now,life:2800});
 haptic('success');loop()}
function loop(){ensure();if(raf)return;const step=now=>{raf=0;const dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 for(let i=items.length-1;i>=0;i--){const it=items[i],t=(now-it.at)/it.life;if(t<0)continue;if(t>=1){items.splice(i,1);continue}
  if(it.kind==='stamp'){const s=t<.18?t/.18*1.25:1.25-Math.min(.25,(t-.18)*1.2),a=1-Math.max(0,(t-.7)/.3);ctx.save();ctx.translate(it.x,it.y-30);ctx.scale(s,s);ctx.rotate(-.18);ctx.globalAlpha=a;ctx.fillStyle=it.color;ctx.shadowColor=it.color;ctx.shadowBlur=18;ctx.beginPath();for(let k=0;k<24;k++){const r=k%2?24:30,an=k/24*Math.PI*2;ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r)}ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#3a2600';ctx.font='900 13px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it.label,0,1);ctx.restore()}
  else if(it.kind==='rocket'){const up=.32;if(t<up){const k=t/up;ctx.globalAlpha=1;ctx.fillStyle=it.c;ctx.beginPath();ctx.arc(it.tx,H+20+(it.ty-H-20)*k,3,0,7);ctx.fill()}else{const k=(t-up)/(1-up),e=1-Math.pow(1-k,3);for(const p of it.parts){ctx.globalAlpha=(1-k);ctx.fillStyle=it.c;ctx.fillRect(it.tx+p.vx*e,it.ty+p.vy*e+60*k*k,3,3)}}}
  else{it.y+=it.vy/60;it.x+=Math.sin(now*.004+it.sw)*1.2;ctx.save();ctx.translate(it.x,it.y);ctx.rotate(now*.006+it.sw);ctx.globalAlpha=1-t;ctx.fillStyle=it.c;ctx.fillRect(-2,-7,4,14);ctx.restore()}}
 ctx.globalAlpha=1;if(items.length)raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)}
function update(s,r3){if(!s||!s.players)return;const now=s.players.map(p=>({stage:p.chain?.stage||0,done:(p.completed||[]).length,pos:p.pos,color:p.color}));
 if(prev&&prev.length===now.length&&!reduce())now.forEach((n,i)=>{const o=prev[i];
  if(n.done>o.done)fireworks(n.color||'#ffd36b');
  else if(n.stage>o.stage){const q=r3&&r3.screenOf&&r3.screenOf(n.pos)||[innerWidth/2,innerHeight/2];stamp(q[0],q[1],'#ffd36b','STAGE '+n.stage)}});
 prev=now}
window.SkylineCrossroadsFX=Object.freeze({update,stamp,fireworks,active:()=>items.length});
})();
