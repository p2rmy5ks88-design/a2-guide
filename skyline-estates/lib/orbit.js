/* Skyline Orbit 🪐 (Career Board 9, 6 Dec 2026). The classic board in a deep-space skin with a ringed planet and its
   moons in the middle. A big moon drifts over 5 spaces of the board, moving on each round. Land under it and its
   gravity pulls you one space forward or back: you choose, computer players pick the better square. Every third
   round is a full moon: streets under it pay double rent.
   Active when G.set.layout === 'orbit'. */
(function(){'use strict';
const K=window.SkylineBoardKit;if(!K||window.SkylineOrbit)return;
const CX=550,CY=625,ZONE=5,FULL_X=2;
const AGC={brown:'#3ff0d2',sky:'#c8ff5a',pink:'#ffb86a',orange:'#ff7a4a',red:'#ff5ad6',yellow:'#b59bff',green:'#62b8ff',navy:'#ffe066'};
const moonAt=(r=G.round||0)=>(r*7+3)%40;
const inZone=(i,r)=>{const m=moonAt(r);return ((i-m+40)%40)<ZONE};
const fullMoon=(r=G.round||0)=>r%3===2;
const SKIN={id:'orbit',name:'Deep Space',
 board:{cell:'#1a1240',line:'#b7a8ff',text:'#f1ecff',frame:'#0a0720',slab:'#120c30',trim:'#d9ccff',pave:'#231a55',plot:'#2c2168',road:'#0d0926',lane:'#ffe27a',gold:'#ffe27a',logo:['#ffffff','#0a0720'],ribbon:['#b7a8ff','#0a0720'],tag:'ORBIT EDITION',glow:1},
 s:{base:'#2a2450',plinth:'#1e1a3c',plinthSpec:.6,rim:'#b7a8ff',water:'#0c0a24',ops:[['tiles',1.4,'#2c2658','#231e48',13,21],['ring',12.6,13.2,'#b7a8ff'],['ring',20.6,21.2,'#ffe27a'],['waves','#1a1640','#0c0a24',21.5,70]]}};
function paint(ctx,ph){const r=seeded(97);
 if(ph==='bg'){const g=ctx.createRadialGradient(550,550,50,550,550,600);g.addColorStop(0,'#2a1c66');g.addColorStop(1,'#0e0a2a');ctx.fillStyle=g;ctx.fillRect(140,140,820,820);
  for(let k=0;k<320;k++){const s=r();ctx.fillStyle=`rgba(${220+r()*35|0},${210+r()*45|0},255,${.15+s*.6})`;ctx.beginPath();ctx.arc(140+r()*820,140+r()*820,.6+s*1.6,0,7);ctx.fill()}
  for(let k=0;k<3;k++){const x=250+r()*600,y=250+r()*600,n=ctx.createRadialGradient(x,y,0,x,y,160);n.addColorStop(0,`rgba(${150+r()*100|0},90,255,.14)`);n.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=n;ctx.fillRect(x-160,y-160,320,320)}return}
 ctx.strokeStyle='rgba(215,200,255,.35)';ctx.lineWidth=2;ctx.setLineDash([6,8]);for(const R of [110,150,185]){ctx.beginPath();ctx.ellipse(CX,CY,R,R*.92,0,0,7);ctx.stroke()}ctx.setLineDash([]);
 ctx.fillStyle='#efeaff';ctx.font=`700 20px ${FD}`;ctx.textAlign='center';ctx.fillText('ORBIT STATION',CX,CY+212)}
function planetTex(){return texFrom(cnv(128,64,c=>{const g=c.createLinearGradient(0,0,0,64);[['#ffcf8a',0],['#e98a5a',.25],['#ffe2b0',.45],['#c5683f',.6],['#ffd9a0',.8],['#b85d3a',1]].forEach(([col,t])=>g.addColorStop(t,col));c.fillStyle=g;c.fillRect(0,0,128,64)}))}
function center(g){const geo=S3.geo,base=new Node().at(wx(CX),0,wz(CY));const planet=N(geo.sph,mat('#ffffff',{tex:planetTex(),spec:.4,em:.25}),0,.85,0).sc(.48);
 const ring=new Node().at(0,.85,0);ring.r=[.35,0,.2];ring.add(K.flatRing(mat('#e8dcff',{em:.7,unlit:1,a:.7,blend:1}),0,0,0,.8,.05),K.flatRing(mat('#bda8ff',{em:.6,unlit:1,a:.5,blend:1}),0,0,0,.98,.04));
 const moons=[[.95,'#d8d4e8',.09,.9],[1.3,'#9fd4ff',.07,-.6],[.7,'#ffd1e8',.05,1.6]].map(([R,col,s,sp])=>{const n=N(geo.sph,mat(col,{em:.5}),0,.85,0).sc(s);n.R=R;n.sp=sp;base.add(n);return n});
 base.add(planet,ring);g.add(base);g.movers.push((dt,t)=>{planet.r=[0,t*.2,0];ring.r=[.35,t*.05,.2];moons.forEach((m,k)=>{const a=t*m.sp+k*2;m.p=[Math.cos(a)*m.R,.85+Math.sin(a*1.3)*.12,Math.sin(a)*m.R]})});g.orbit={planet}}
/* ---------- the big moon, starfield and the gravity pull ---------- */
let built=false,moon=null,cone=null,stars=[],glows=[],lastKey='';const at=[0,1.8,0];
function build(){if(built||!S3||!S3.geo)return;built=true;const geo=S3.geo;const mm=mat('#9c968a',{em:.08,spec:.1});moon=new Node();moon.add(N(geo.sph,mm,0,0,0).sc(.32));
 const crat=mat('#6f6a60',{em:.05});[[.12,.1,.27],[-.1,.15,.26],[.05,-.14,.27]].forEach(([x,y,z])=>moon.add(N(geo.sph,crat,x,y,z).sc(.06,.06,.02)));moon.mm=mm;ROOT.add(moon);
 cone=N(geo.cone,mat('#e9e4ff',{em:1,unlit:1,a:.12,blend:1,layer:2}),0,0,0);ROOT.add(cone);
 const sm=mat('#ffffff',{em:1,unlit:1,a:.8,blend:1});for(let k=0;k<90;k++){const n=N(geo.sph,sm,(Math.random()-.5)*14,3+Math.random()*3,(Math.random()-.5)*14).sc(.012+Math.random()*.012);n.ph=Math.random()*7;ROOT.add(n);stars.push(n)}}
function zoneCentre(){const m=moonAt(),a=K.tileXZ(m),b=K.tileXZ((m+ZONE-1)%40);return[(a[0]+b[0])/2,(a[1]+b[1])/2]}
function relight(){glows.forEach(n=>ROOT.remove(n));glows=[];const full=fullMoon();for(let k=0;k<ZONE;k++)glows.push(K.tileGlow((moonAt()+k)%40,full?'#ffe27a':'#d8d0ff'))}
function step(dt,time,active){if(!built&&!active)return;build();const vis=!!active;moon.visible=cone.visible=vis;stars.forEach(n=>n.visible=vis);glows.forEach(n=>n.visible=vis);if(!active){lastKey='';return}
 const key=moonAt()+':'+fullMoon();if(key!==lastKey){lastKey=key;relight()}
 const [zx,zz]=zoneCentre(),k=Math.min(1,dt*1.2);at[0]+=(zx-at[0])*k;at[2]+=(zz-at[2])*k;const full=fullMoon();moon.p=[at[0],1.8+Math.sin(time*.9)*.06,at[2]];const s=full?1.25:1;moon.s=[s,s,s];moon.r=[0,time*.1,0];moon.mm.em=full?.25:.08;
 cone.p=[at[0],.9,at[2]];cone.s=[.9,1.8,.9];cone.mat.a=(full?.16:.09)+.03*Math.sin(time*2);
 stars.forEach(n=>{n.mat&&0;const tw=.6+.4*Math.sin(time*2+n.ph);n.s=[.018*tw,.018*tw,.018*tw]});glows.forEach((n,q)=>{n.m.a=.35+.2*Math.sin(time*2.4+q)})}
function pullFx(from,to){if(FAST||!S3||!S3.geo)return;const a=[at[0],1.6,at[2]],[x,z]=K.tileXZ(to),n=new Node(),m=mat('#e9e2ff',{em:1.5,unlit:1,a:.8,blend:1,layer:2});
 for(let k=0;k<6;k++){const t0=k/6,t1=(k+1)/6,p=t=>[a[0]+(x-a[0])*t,a[1]+(.1-a[1])*t+Math.sin(t*Math.PI)*.4,a[2]+(z-a[2])*t];K.seg(n,p(t0),p(t1),m,.02)}
 const ring=K.flatRing(m,x,.08,z,.2,.08);n.add(ring);K.fx(n,900,t=>{m.a=.8*(1-t);const s=.2+t*.6;ring.s=[s,s,.08]})}
/* ---------- rules ---------- */
function score(p,i){const s=SQ[i],o=G.own[i];if(s.t==='gojail')return -9;if(s.t==='tax')return -2;
 if(typeof buyable==='function'&&buyable(i)){if(o.o<0)return p.cash>(s.p||0)+100?3:0;if(o.o===p.id)return 1;if(o.m)return 0;return -(rentFor(i)||0)/40}return 0}
const c=K.register({layout:'orbit',theme:'night',SKIN,AGC,paint,center,step,chipBg:'linear-gradient(90deg,#0a0720ee,#231a55ee)',chipEdge:'#b7a8ff88',chipGlow:'#8f7bff55',
 chip:()=>{const m=K.me(),a=SQ[moonAt()],b=SQ[(moonAt()+ZONE-1)%40];return `<span>${fullMoon()?'🌕 Full moon':'🌙 Moon'} over ${a.n} → ${b.n}</span><span style="opacity:.85">${fullMoon()?'Streets under it pay ×2 rent':'Full moon '+(fullMoon((G.round||0)+1)?'next round':'in '+(3-((G.round||0)%3)-1)+' rounds')}</span><span style="opacity:.8">🪐 Land under it: pulled ±1${m?` · pulls ${m.orbitPulls||0}`:''}</span>`}});
if(typeof rentFor==='function'){const _r=rentFor;rentFor=function(i){const r=_r.apply(this,arguments);return r&&c.on()&&fullMoon()&&SQ[i]&&SQ[i].t==='prop'&&inZone(i)?Math.round(r*FULL_X):r}}
if(typeof land==='function'){const _land=land;land=async function(p,d,o2){
 if(c.on()&&p&&!p.bankrupt&&!p.inJail&&!p._orbit&&inZone(p.pos)){p._orbit=1;const from=p.pos,fwd=(from+1)%40,back=(from+39)%40;
  try{let dir;
   if(!p.ai&&!FAST&&typeof isLocalHuman==='function'&&isLocalHuman(p)&&typeof modal==='function'){
    dir=await modal({cls:'orbit-pull',html:`<div class="mh">🪐 Moon gravity</div><div class="mtxt">The moon pulls on you. Which way?</div>`,btns:[{k:'f',label:`⬆️ Forward to ${SQ[fwd].n}`,primary:true},{k:'b',label:`⬇️ Back to ${SQ[back].n}`}]})||'f'}
   else dir=score(p,back)>score(p,fwd)?'b':'f';
   p.orbitPulls=(p.orbitPulls||0)+1;log(`🪐 Moon gravity pulls ${p.name} ${dir==='f'?'forward':'back'} one space`);K.say(`🪐 Moon gravity: ${dir==='f'?'forward':'back'} one space`);
   if(dir==='f')await moveSteps(p,1);else await moveBack(p,1);pullFx(from,p.pos);return await land(p,d,o2)}finally{p._orbit=0}}
 return _land.apply(this,arguments)}}
window.SkylineOrbit=Object.freeze({ZONE,FULL_X,moonAt,inZone,fullMoon,score,AGC});
})();
