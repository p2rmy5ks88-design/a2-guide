/* Skyline Monsoon 🌧️ (Career Board 7, 6 Dec 2026). The classic board in an emerald and jade rain skin with the
   Lotus Whirlpool in the middle. Each round a storm cloud sits over one side: land there (corners excepted) and the
   current sweeps you 2 spaces forward before you land. The side the storm just left is fertile: its streets take
   +25% rent. Rain sheets, ripples, a splash when you are swept and a rainbow over the fertile side.
   Active when G.set.layout === 'monsoon'. */
(function(){'use strict';
const K=window.SkylineBoardKit;if(!K||window.SkylineMonsoon)return;
const CX=550,CY=625,R=140,SWEEP=2,FERTILE_X=1.25;
const AGC={brown:'#36e0c0',sky:'#c4f24a',pink:'#ffb35e',orange:'#ff6a3c',red:'#ff47c8',yellow:'#b08cff',green:'#4fb0ff',navy:'#ffd84a'};
const stormSide=()=>(G.round||0)%4,fertileSide=()=>((G.round||0)+3)%4;
const inStorm=i=>i%10!==0&&K.sideIdx(i)===stormSide();
const isFertile=i=>!!SQ[i]&&SQ[i].t==='prop'&&K.sideIdx(i)===fertileSide();
const SKIN={id:'monsoon',name:'Monsoon Jade',
 board:{cell:'#0f3b36',line:'#7fe0c4',text:'#eafff8',frame:'#06231f',slab:'#0a2d29',trim:'#9ff0d6',pave:'#134a43',plot:'#1b5e54',road:'#0c2a27',lane:'#ffe08a',gold:'#ffd27a',logo:['#ffffff','#06231f'],ribbon:['#ffd27a','#06231f'],tag:'MONSOON EDITION',glow:1},
 s:{base:'#cfe8df',plinth:'#a9d6c8',plinthSpec:.6,rim:'#e8fff6',water:'#1d5f66',ops:[['tiles',1.4,'#d7efe6','#c4e5d9',13,21],['ring',12.6,13.2,'#7fe0c4'],['ring',20.6,21.2,'#ffffff'],['waves','#2a7d83','#1d5f66',21.5,70]]}};
function paint(ctx,ph){const r=seeded(71);
 if(ph==='bg'){const g=ctx.createLinearGradient(0,140,0,960);g.addColorStop(0,'#0f4740');g.addColorStop(1,'#0a2f2b');ctx.fillStyle=g;ctx.fillRect(140,140,820,820);
  ctx.strokeStyle='rgba(180,255,230,.08)';ctx.lineWidth=2;for(let k=0;k<70;k++){const x=140+r()*820,y=140+r()*820;ctx.beginPath();ctx.ellipse(x,y,10+r()*26,4+r()*8,0,0,7);ctx.stroke()}return}
 ctx.fillStyle='#d9f3e8';ctx.beginPath();ctx.arc(CX,CY,R+12,0,7);ctx.fill();
 const w=ctx.createRadialGradient(CX,CY,8,CX,CY,R);w.addColorStop(0,'#0b4f5e');w.addColorStop(.6,'#1a8a8a');w.addColorStop(1,'#3cc0a8');ctx.fillStyle=w;ctx.beginPath();ctx.arc(CX,CY,R,0,7);ctx.fill();
 ctx.strokeStyle='rgba(230,255,248,.55)';ctx.lineWidth=3;for(let a=0;a<4;a++){ctx.beginPath();for(let t=0;t<1;t+=.02){const rr=t*R*.95,an=a*Math.PI/2+t*7;ctx.lineTo(CX+Math.cos(an)*rr,CY+Math.sin(an)*rr)}ctx.stroke()}
 ctx.fillStyle='#effff9';ctx.font=`700 20px ${FD}`;ctx.textAlign='center';ctx.fillText('LOTUS WHIRLPOOL',CX,CY+R+34)}
function center(g){const geo=S3.geo,base=new Node().at(wx(CX),0,wz(CY));const petal=mat('#ff9fc8',{spec:.4,em:.25}),petal2=mat('#ffd1e4',{spec:.4,em:.3}),leaf=mat('#2f9b66',{spec:.3});
 const pad=N(geo.cyl,leaf,0,.03,0).sc(.75,.02,.75);base.add(pad);const lotus=new Node().at(0,.06,0);
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2;const h=new Node();h.r=[0,a,0];h.add(N(geo.sph,petal,0,.16,.2).sc(.12,.06,.26).rot(-.6,0,0));lotus.add(h)}
 for(let k=0;k<6;k++){const a=k/6*Math.PI*2+.3;const h=new Node();h.r=[0,a,0];h.add(N(geo.sph,petal2,0,.24,.1).sc(.08,.05,.18).rot(-1,0,0));lotus.add(h)}
 lotus.add(N(geo.sph,mat('#ffe27a',{em:.8}),0,.25,0).sc(.08));base.add(lotus);
 const swirl=new Node().at(0,.05,0);const wm=mat('#bff7ea',{em:.6,unlit:1,a:.3,blend:1});for(let k=0;k<3;k++)swirl.add(K.flatRing(wm,0,0,0,.42+k*.16,.05));base.add(swirl);
 g.add(base);g.movers.push((dt,t)=>{lotus.r=[0,t*.25,0];lotus.p[1]=.06+Math.sin(t*1.3)*.02;swirl.r=[0,-t*.8,0];swirl.kids.forEach((n,k)=>{const s=.42+k*.16+Math.sin(t*1.5+k)*.03;n.s=[s,s,.05]})})}
/* ---------- sky: storm cloud, rain, ripples, rainbow ---------- */
let built=false,cloud=null,rain=[],rainbow=null,glows=[],lastKey='';const cloudAt=[0,2.4,0];
function sideCentre(s){const i=s*10+5;return K.tileXZ(i)}
function build(){if(built||!S3||!S3.geo)return;built=true;const geo=S3.geo;cloud=new Node();const cm=mat('#8b9aa6',{spec:.1,em:.05}),cm2=mat('#a9b7c1',{spec:.1});
 [[0,0,0,.7],[.6,.05,.1,.55],[-.6,0,-.1,.55],[.25,.25,0,.5],[-.3,.22,.1,.45],[1.05,-.05,0,.4],[-1.05,-.05,0,.4]].forEach(([x,y,z,s],k)=>cloud.add(N(geo.sph,k%2?cm2:cm,x,y,z).sc(s,s*.7,s)));ROOT.add(cloud);
 const rm=mat('#cfeaff',{em:.5,unlit:1,a:.55,blend:1,layer:2});for(let k=0;k<70;k++){const n=N(geo.cyl8,rm,0,0,0).sc(.006,.22,.006);n.y0=Math.random()*2.2;n.ox=(Math.random()-.5)*2.6;n.oz=(Math.random()-.5)*1;ROOT.add(n);rain.push(n)}
 rainbow=new Node();['#ff4d4d','#ffa23d','#ffe04d','#4dd977','#4da6ff','#9b6bff'].forEach((c,k)=>{const h=N(geo.torus,mat(c,{em:.9,unlit:1,a:.5,blend:1,layer:2}),0,0,0).sc(2.2-k*.07,2.2-k*.07,.05);rainbow.add(h)});ROOT.add(rainbow)}
function relight(){glows.forEach(n=>ROOT.remove(n));glows=[];for(let i=1;i<40;i++){if(inStorm(i))glows.push(Object.assign(K.tileGlow(i,'#7fd8ff'),{storm:1}));else if(isFertile(i))glows.push(K.tileGlow(i,'#7dffb0'))}}
function step(dt,time,active){if(!built&&!active)return;build();const vis=!!active;cloud.visible=vis;rainbow.visible=vis;rain.forEach(n=>n.visible=vis);glows.forEach(n=>n.visible=vis);if(!active){lastKey='';return}
 const key=stormSide()+':'+G.round;if(key!==lastKey){lastKey=key;relight()}
 const [sx,sz]=sideCentre(stormSide()),k=Math.min(1,dt*1.5);cloudAt[0]+=(sx*.72-cloudAt[0])*k;cloudAt[2]+=(sz*.72-cloudAt[2])*k;cloud.p=[cloudAt[0],2.4+Math.sin(time*.8)*.06,cloudAt[2]];
 const yaw=stormSide()%2?Math.PI/2:0;cloud.r=[0,yaw,0];const c=Math.cos(yaw),s=Math.sin(yaw);
 rain.forEach(n=>{n.y0-=dt*3.2;if(n.y0<0){n.y0=2.2;n.ox=(Math.random()-.5)*2.6}const x=cloudAt[0]+n.ox*c+n.oz*s,z=cloudAt[2]-n.ox*s+n.oz*c;n.p=[x,n.y0,z]});
 const [fx,fz]=sideCentre(fertileSide()),fy=fertileSide()%2?Math.PI/2:0;rainbow.p=[fx*.7,0,fz*.7];rainbow.r=[0,fy,0];rainbow.kids.forEach((n,q)=>n.mat&&(n.mat.a=.35+.12*Math.sin(time*1.2+q)));
 glows.forEach((n,q)=>{n.m.a=n.storm?.3+.25*Math.max(0,Math.sin(time*3+q*1.7)):.35+.1*Math.sin(time*1.4+q)})}
function splash(i){if(FAST||!S3||!S3.geo)return;const [x,z]=K.tileXZ(i);const n=new Node().at(x,.05,z);const m=mat('#c9f4ff',{em:1,unlit:1,a:.8,blend:1,layer:2});n.add(K.flatRing(m,0,0,0,.2,.08));
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2;n.add(N(S3.geo.sph,m,Math.cos(a)*.15,.1,Math.sin(a)*.15).sc(.04))}
 K.fx(n,900,(t,nd)=>{const s=.2+t*.9;nd.kids[0].s=[s,s,.08];nd.kids.slice(1).forEach((d,k)=>{const a=k/8*Math.PI*2;d.p=[Math.cos(a)*(.15+t*.5),.1+Math.sin(t*Math.PI)*.35,Math.sin(a)*(.15+t*.5)]});m.a=.8*(1-t)})}
/* ---------- rules ---------- */
const c=K.register({layout:'monsoon',theme:'rainy',SKIN,AGC,paint,center,step,chipBg:'linear-gradient(90deg,#06231fee,#0f4740ee)',chipEdge:'#7fe0c488',chipGlow:'#36e0c055',
 chip:()=>{const m=K.me();return `<span>🌧️ Storm: ${K.SIDES[stormSide()]} side <span style="opacity:.75">current +${SWEEP}</span></span><span style="opacity:.9">🌈 Fertile: ${K.SIDES[fertileSide()]} side +25% rent</span><span style="opacity:.8">Next storm: ${K.SIDES[(stormSide()+1)%4]} side${m?` · 🌊 Swept ${m.monsoonSweeps||0}`:''}</span>`}});
if(typeof rentFor==='function'){const _r=rentFor;rentFor=function(i){const r=_r.apply(this,arguments);return r&&c.on()&&isFertile(i)?Math.round(r*FERTILE_X):r}}
if(typeof land==='function'){const _land=land;land=async function(p,d,o2){
 if(c.on()&&p&&!p.bankrupt&&!p.inJail&&!p._monsoon&&inStorm(p.pos)){p._monsoon=1;const from=p.pos;
  try{p.monsoonSweeps=(p.monsoonSweeps||0)+1;log(`🌊 The monsoon current sweeps ${p.name} ${SWEEP} spaces forward`);K.say(`🌊 Swept by the current! +${SWEEP} spaces`);splash(from);try{sfx('card')}catch(e){}
   await moveSteps(p,SWEEP);splash(p.pos);return await land(p,d,o2)}finally{p._monsoon=0}}
 return _land.apply(this,arguments)}}
window.SkylineMonsoon=Object.freeze({stormSide,fertileSide,inStorm,isFertile,SWEEP,FERTILE_X,AGC});
})();
