/* Skyline Aurora 🌌 (Career Board 6 concept, 5 Dec 2026). The classic board in a Polar Night skin with the Aurora
   Prism floating over a frozen lake in the middle. Each round the prism turns and casts the aurora onto one colour
   group (forecast one round ahead). Active when G.set.layout === 'aurora'.
   Rules (owner approval 5 Dec 2026): rent on a lit street is ×1.5 and aurora lightning strikes the tile when it is paid;
   landing on a lit street you own earns a shard, and 3 shards make a Northern Wish (a free house or SC 150M).
   Frost: the side opposite the aurora freezes and pays half rent. */
(function(){'use strict';
if(typeof SQ==='undefined'||window.SkylineAurora)return;
const on=()=>typeof G!=='undefined'&&!!G&&G.set&&G.set.layout==='aurora';
const CX=550,CY=625,LAKE=145;
// The colour order the sky moves through; round r lights ORDER[r % 8], and the next one is the forecast.
const ORDER=['pink','sky','green','orange','navy','red','brown','yellow'];
const litGroup=()=>on()?ORDER[(G.round||0)%ORDER.length]:null;
const nextGroup=()=>on()?ORDER[((G.round||0)+1)%ORDER.length]:null;
const RENT_X=1.5,WISH_AT=2,WISH_CASH=150,FROST_X=.5;
// Frost (owner request 5 Dec 2026): the side of the board opposite the aurora freezes, and its streets pay half rent.
const litSide=()=>{const g=litGroup();return g&&GROUPS[g]?Math.floor(GROUPS[g][0]/10):-1};
const frozenSide=()=>{const s=litSide();return s<0?-1:(s+2)%4};
const isFrozen=i=>on()&&!!SQ[i]&&SQ[i].t==='prop'&&Math.floor(i/10)===frozenSide()&&!isLit(i);
const isLit=i=>on()&&!!SQ[i]&&SQ[i].t==='prop'&&SQ[i].g===litGroup();
// Sharper street colours for the dark Polar Night tiles: the same hues, brighter and more saturated.
const AGC={brown:'#2fe0c8',sky:'#b9f43f',pink:'#ffb15c',orange:'#ff6338',red:'#ff3ccf',yellow:'#a57dff',green:'#47a6ff',navy:'#ffd13a'};

/* ---------- Polar Night skin ---------- */
const SKIN={id:'aurora',name:'Polar Night',
 board:{cell:'#16264d',line:'#9fc4ee',text:'#eef6ff',frame:'#0b1532',slab:'#0e1c3e',trim:'#cfe6ff',pave:'#1d3263',plot:'#26407a',road:'#13213f',lane:'#a9f0e0',gold:'#cfe6ff',logo:['#ffffff','#0b1532'],ribbon:['#5fe3c0','#0b1532'],tag:'POLAR NIGHT EDITION',glow:1},
 s:{base:'#e9f1f8',plinth:'#c9d9ea',plinthSpec:.7,rim:'#ffffff',water:'#16305a',ops:[['tiles',1.4,'#eef4fa','#dfe9f4',13,21],['ring',12.6,13.2,'#9fc4ee'],['ring',20.6,21.2,'#ffffff'],['waves','#24477e','#16305a',21.5,70]]}};
function paintAurora(ctx,ph){const r=seeded(61);
 if(ph==='bg'){const g=ctx.createLinearGradient(0,140,0,960);g.addColorStop(0,'#13224a');g.addColorStop(1,'#0c1735');ctx.fillStyle=g;ctx.fillRect(140,140,820,820);
  // snow drifts and starlight on the inner field
  for(let k=0;k<260;k++){const x=140+r()*820,y=140+r()*820,s=r();ctx.fillStyle=`rgba(220,236,255,${.08+s*.25})`;ctx.beginPath();ctx.arc(x,y,.8+s*1.6,0,7);ctx.fill()}
  ctx.fillStyle='rgba(235,245,255,.10)';for(let k=0;k<9;k++){ctx.beginPath();ctx.ellipse(160+r()*780,160+r()*780,40+r()*60,10+r()*12,r()*3,0,7);ctx.fill()}return}
 // The frozen lake: snow rim, ice with cracks and a polar star rose
 ctx.fillStyle='#f4f8fc';ctx.beginPath();ctx.arc(CX,CY,LAKE+12,0,7);ctx.fill();
 const ice=ctx.createRadialGradient(CX,CY-30,10,CX,CY,LAKE);ice.addColorStop(0,'#bfe9ff');ice.addColorStop(.55,'#6fb6e0');ice.addColorStop(1,'#2b5f9e');ctx.fillStyle=ice;ctx.beginPath();ctx.arc(CX,CY,LAKE,0,7);ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=1.6;for(let k=0;k<16;k++){let x=CX+(r()-.5)*240,y=CY+(r()-.5)*240;if(Math.hypot(x-CX,y-CY)>LAKE-18)continue;ctx.beginPath();ctx.moveTo(x,y);for(let q=0;q<4;q++){x+=(r()-.5)*46;y+=(r()-.5)*46;ctx.lineTo(x,y)}ctx.stroke()}
 ctx.strokeStyle='rgba(207,230,255,.7)';ctx.lineWidth=3;for(const R of [LAKE-16,LAKE-50]){ctx.beginPath();ctx.arc(CX,CY,R,0,7);ctx.stroke()}
 for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,L=i%2?62:92;ctx.fillStyle=i%2?'rgba(255,255,255,.55)':'rgba(255,255,255,.85)';ctx.beginPath();ctx.moveTo(CX+Math.cos(a)*L,CY+Math.sin(a)*L);ctx.lineTo(CX+Math.cos(a+.3)*16,CY+Math.sin(a+.3)*16);ctx.lineTo(CX+Math.cos(a-.3)*16,CY+Math.sin(a-.3)*16);ctx.fill()}
 ctx.fillStyle='#eaf6ff';ctx.font=`700 20px ${FD}`;ctx.textAlign='center';ctx.fillText('AURORA LAKE',CX,CY+LAKE+34)}
function centerAurora(g){const geo=S3.geo;
 const snow=mat('#f6f9fc',{spec:.25}),ice=mat('#bfe6ff',{spec:1,em:.18,a:.85,blend:1}),pine=mat('#1f5a4a'),bark=mat('#5a4330');
 // Snowy islet under the prism, with ice spires
 const base=new Node().at(wx(CX),0,wz(CY));base.add(N(geo.cyl,snow,0,.05,0).sc(.62,.1,.62));
 for(let k=0;k<7;k++){const a=k/7*Math.PI*2+.3,h=.35+(k%3)*.18;base.add(N(geo.cone,ice,Math.cos(a)*.5,h/2,Math.sin(a)*.5).sc(.09,h,.09))}
 // The Aurora Prism: a floating crystal made of two cones, ringed by a slow halo
 const prism=new Node().at(0,1.25,0);const crystal=mat('#d8f3ff',{spec:1,em:.55,a:.88,blend:1});
 prism.add(N(geo.cone,crystal,0,.34,0).sc(.36,.68,.36),N(geo.cone,crystal,0,-.3,0).sc(.36,.6,.36).rot(Math.PI,0,0));
 const core=mat('#ffffff',{em:1.4,unlit:1});prism.add(N(geo.sph,core,0,0,0).sc(.09));
 const halo=N(geo.torus,mat('#9ff7df',{em:1,unlit:1,a:.7,blend:1}),0,0,0).sc(.55,.3,.55);prism.add(halo);base.add(prism);g.add(base);S3.shadow(wx(CX),wz(CY),.7,g);
 // Snowy pines around the lake
 [[330,330],[770,330],[330,830],[770,830],[345,520],[755,520],[395,770],[705,770]].forEach(([X,Y],k)=>{const t=new Node().at(wx(X),0,wz(Y));const s=k<4?1:.8;
  t.add(N(geo.cyl8,bark,0,.06*s,0).sc(.03,.12*s,.03),N(geo.cone,pine,0,.28*s,0).sc(.2*s,.34*s,.2*s),N(geo.cone,pine,0,.48*s,0).sc(.15*s,.28*s,.15*s),N(geo.cone,snow,0,.62*s,0).sc(.08*s,.14*s,.08*s));g.add(t)});
 g.movers.push((dt,time)=>{prism.r=[0,time*.35,0];prism.p[1]=1.25+Math.sin(time*1.1)*.06;halo.r=[Math.sin(time*.7)*.25,0,Math.cos(time*.6)*.25];core.em=1.2+.4*Math.sin(time*2.4)});
 g.aurora={prism,crystal}}
if(typeof drawCell==='function'){const _dc=drawCell;drawCell=function(ctx,i){_dc.apply(this,arguments);try{if(!on())return;const s=SQ[i];if(!s||s.t!=='prop')return;const r=rect(i),w=CW,h=C,col=AGC[s.g]||GC[s.g];
 ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.rotate(sideOf(i)*Math.PI/2);
 ctx.globalAlpha=.13;ctx.fillStyle=col;ctx.fillRect(-w/2,-h/2,w,h);ctx.globalAlpha=1;
 ctx.shadowColor=col;ctx.shadowBlur=14;ctx.fillStyle=col;ctx.fillRect(-w/2,-h/2,w,34);ctx.shadowBlur=0;
 ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(-w/2,-h/2+34,w,2.5);ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(-w/2,-h/2,w,2);
 ctx.restore()}catch(e){}}}
SKIN_ART.aurora={paint:paintAurora,center:centerAurora};CITY_CENTERS['skin:aurora']=centerAurora;
if(typeof boardSkin==='function'){const _b=boardSkin;boardSkin=function(){return on()?SKIN:_b.apply(this,arguments)}}
if(typeof surroundFor==='function'){const _s=surroundFor;surroundFor=function(k){return on()?Object.assign({key:'p:aurora'},SKIN.s):_s.apply(this,arguments)}}
// Polar Night lighting: the night sky regardless of the match theme.
if(typeof applyTheme==='function'){const _t=applyTheme;applyTheme=function(k){return _t.call(this,on()?'night':k)}}

/* ---------- the sky: aurora curtains, snow, the beam and the lit streets ---------- */
let built=false,curtains=[],flakes=[],beams=[],glows=[],lastLit='';
const curtainTex=()=>texFrom(cnv(64,256,c=>{const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,'rgba(170,90,255,0)');g.addColorStop(.25,'rgba(150,110,255,.55)');g.addColorStop(.55,'rgba(80,240,190,.85)');g.addColorStop(.85,'rgba(60,220,170,.35)');g.addColorStop(1,'rgba(60,220,170,0)');c.fillStyle=g;c.fillRect(0,0,64,256);
 for(let x=0;x<64;x+=4){c.fillStyle=`rgba(255,255,255,${.04+Math.random()*.08})`;c.fillRect(x,40,2,190)}}));
const glowTex=()=>texFrom(cnv(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}));
function build(){if(built||typeof S3==='undefined'||!S3||!S3.geo)return;built=true;const geo=S3.geo,tex=curtainTex();
 // The aurora veil: a ring of light curtains circling the prism over the frozen lake, plus a high outer ring.
 [[1.55,1.1,0,44],[2.25,.8,2.1,52]].forEach(([R,h,ph,n])=>{const segs=[];for(let k=0;k<n;k++){const a=k/n*Math.PI*2,m=mat('#ffffff',{tex,a:.8,blend:1,unlit:1,layer:2});
  const holder=new Node().at(wx(CX)+Math.cos(a)*R,0,wz(CY)+Math.sin(a)*R);holder.r=[0,-a+Math.PI/2,0];const pl=N(geo.plane,m,0,0,0);pl.r=[Math.PI/2,0,0];holder.add(pl);
  holder.ph=ph+k*.45;holder.k=k;holder.R=R;holder.a=a;holder.h=h;holder.w=2*Math.PI*R/n*1.08;holder.m=m;holder.pl=pl;ROOT.add(holder);segs.push(holder)}curtains.push(segs)});
 for(let k=0;k<140;k++){const n=N(geo.sph,mat('#ffffff',{em:.6,unlit:1}),0,0,0).sc(.009+Math.random()*.008);n.v=.25+Math.random()*.35;n.x=(Math.random()-.5)*12;n.z=(Math.random()-.5)*12;n.y=Math.random()*5;ROOT.add(n);flakes.push(n)}}
function tileGlow(i){const r=rect(i),m=mat('#ffffff',{tex:glowTex(),a:0,blend:1,unlit:1,layer:2}),n=N(S3.geo.plane,m,wx(r.x+r.w/2),.03,wz(r.y+r.h/2)).sc(r.w*U*1.5,1,r.h*U*1.5);n.m=m;ROOT.add(n);return n}
let frost=[];
function setFrost(){frost.forEach(n=>ROOT.remove(n));frost=[];const fs=frozenSide();if(fs<0)return;const ice=mat('#dff4ff',{spec:1,em:.35,a:.85,blend:1});
 for(let i=fs*10+1;i<fs*10+10;i++){if(!isFrozen(i))continue;const n=tileGlow(i);n.m.c=hex('#cfeeff');n.frost=1;frost.push(n);
  const r=rect(i),cx=wx(r.x+r.w/2),cz=wz(r.y+r.h/2),h=new Node().at(cx,0,cz);for(let k=0;k<3;k++){const a=k*2.1+i,d=.12;h.add(N(S3.geo.cone4,ice,Math.cos(a)*d,.07,Math.sin(a)*d).sc(.035,.14+(k%2)*.06,.035))}ROOT.add(h);frost.push(h)}}
function setLit(g){glows.forEach(n=>ROOT.remove(n));beams.forEach(n=>ROOT.remove(n));glows=[];beams=[];setFrost();if(!g||!GROUPS[g])return;const col=AGC[g]||GC[g]||'#9ff7df';
 for(const i of GROUPS[g]){const n=tileGlow(i);n.m.c=hex(col);glows.push(n);
  // A beam from the prism down to the street
  const r=rect(i),x=wx(r.x+r.w/2),z=wz(r.y+r.h/2),ox=wx(CX),oz=wz(CY),oy=1.25,dx=x-ox,dz=z-oz,dy=.05-oy,L=Math.hypot(dx,dy,dz);
  const bm=mat(col,{em:1,unlit:1,a:.55,blend:1,layer:2}),b=new Node().at((x+ox)/2,(oy+.05)/2,(z+oz)/2);b.add(N(S3.geo.cyl,bm,0,0,0).sc(.025,L,.025));
  b.r=[0,Math.atan2(dx,dz),0];b.kids[0].r=[Math.acos(-dy/L)*-1+Math.PI,0,0];b.m=bm;ROOT.add(b);beams.push(b)}}
function chip(){let c=document.getElementById('auroraChip');if(!on()){if(c)c.hidden=true;return}
 if(!c){c=document.createElement('div');c.id='auroraChip';Object.assign(c.style,{position:'fixed',top:'calc(env(safe-area-inset-top,0px) + 8px)',right:'calc(env(safe-area-inset-right,0px) + 80px)',zIndex:'8',display:'flex',flexDirection:'column',gap:'2px',alignItems:'flex-start',padding:'5px 12px',borderRadius:'14px',maxWidth:'230px',background:'linear-gradient(90deg,#0b1532ee,#132a5cee)',border:'1px solid #9ff7df88',color:'#eef6ff',font:'800 11.5px system-ui',boxShadow:'0 0 18px #5fe3c055',pointerEvents:'none'});document.body.append(c)}
 const dot=g=>`<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${AGC[g]};box-shadow:0 0 8px ${AGC[g]};margin-right:5px;vertical-align:-1px"></span>`;
 const name=g=>(typeof GNAME!=='undefined'&&GNAME[g])||g;
 const me=G.players.find(p=>!p.ai&&!p.bankrupt&&(typeof isLocalHuman!=='function'||isLocalHuman(p)));
 c.hidden=false;c.innerHTML=`<span>🌌 ${dot(litGroup())}${name(litGroup())} <span style="opacity:.75">×${RENT_X} rent</span></span><span style="opacity:.85;font-weight:700">🧊 Frozen side ×${FROST_X} rent</span><span style="opacity:.85;font-weight:700">Next ${dot(nextGroup())}${name(nextGroup())}${me?` · <span title="Aurora shards">❄️ Shards ${me.auroraShards||0}/${WISH_AT}</span>`:''}</span>`}
function step(dt,time){if(!on()){curtains.flat().forEach(n=>n.visible=false);flakes.forEach(n=>n.visible=false);glows.concat(beams).forEach(n=>n.visible=false);frost.forEach(n=>n.visible=false);if(lastLit){lastLit='';chip()}bolts.forEach(b=>ROOT.remove(b.n));bolts=[];return}
 build();const g=litGroup();if(g!==lastLit){const was=lastLit;lastLit=g;setLit(g);chip();if(was&&!FAST)turnFlash(g)}
 stepBolts(time);stepFlash(dt);
 curtains.forEach((segs,ci)=>segs.forEach(n=>{n.visible=true;const spin=time*(ci?-.05:.08),a=n.a+spin,h=n.h*(.75+.35*Math.sin(time*.9+n.ph));
  n.p=[wx(CX)+Math.cos(a)*n.R,.35+h/2+(ci?.9:.25)+Math.sin(time*.7+n.ph)*.08,wz(CY)+Math.sin(a)*n.R];n.r=[0,-a+Math.PI/2,0];n.pl.s=[n.w,1,h];n.m.a=.25+.45*Math.max(0,Math.sin(time*.6+n.ph*.7))}));
 flakes.forEach(n=>{n.visible=true;n.y-=n.v*dt;if(n.y<0){n.y=5;n.x=(Math.random()-.5)*12;n.z=(Math.random()-.5)*12}n.p=[n.x+Math.sin(time+n.z)*.2,n.y,n.z]});
 frost.forEach((n,q)=>{n.visible=true;if(n.frost)n.m.a=.38+.12*Math.sin(time*1.3+q)});glows.forEach((n,q)=>{n.visible=true;n.m.a=.45+.3*Math.sin(time*2.2+q*1.3)});beams.forEach((b,q)=>{b.visible=true;b.m.a=.35+.25*Math.sin(time*3+q)})}
if(typeof updateCity==='function'){const _u=updateCity;updateCity=function(dt,time){const r=_u.apply(this,arguments);try{step(dt,time)}catch(e){console.warn('aurora',e)}return r}}

/* ---------- aurora lightning ---------- */
const PRISM=()=>[wx(CX),1.25,wz(CY)];
let bolts=[],flash=0;
function seg(parent,a,b,m,w){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-3;
 const h=new Node().at((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);h.r=[0,Math.atan2(dx,dz),0];const c=N(S3.geo.cyl8,m,0,0,0).sc(w,L,w);c.r=[Math.atan2(Math.hypot(dx,dz),dy),0,0];h.add(c);parent.add(h)}
function jagged(a,b,n,amp){const pts=[a];for(let k=1;k<n;k++){const t=k/n,j=amp*Math.sin(t*Math.PI);pts.push([a[0]+(b[0]-a[0])*t+(Math.random()-.5)*j,a[1]+(b[1]-a[1])*t+(Math.random()-.5)*j*.5,a[2]+(b[2]-a[2])*t+(Math.random()-.5)*j])}pts.push(b);return pts}
// A green-and-violet bolt from the prism to tile i (with a fork and a ground flash).
function strike(i,col){if(FAST||typeof S3==='undefined'||!S3||!S3.geo)return;const r=rect(i),to=[wx(r.x+r.w/2),.06,wz(r.y+r.h/2)],from=PRISM();
 const n=new Node();const glow=mat(col||'#9ff7df',{em:1.4,unlit:1,a:.6,blend:1,layer:2}),core=mat('#ffffff',{em:2,unlit:1,a:.95,blend:1,layer:2}),vio=mat('#b98bff',{em:1.3,unlit:1,a:.5,blend:1,layer:2});
 const main=jagged(from,to,9,.9);for(let k=0;k<main.length-1;k++){seg(n,main[k],main[k+1],glow,.045);seg(n,main[k],main[k+1],core,.014)}
 const f0=main[4],f1=[f0[0]+(Math.random()-.5)*1.4,.1,f0[2]+(Math.random()-.5)*1.4],fork=jagged(f0,f1,4,.4);for(let k=0;k<fork.length-1;k++)seg(n,fork[k],fork[k+1],vio,.025);
 const ring=N(S3.geo.torus,mat(col||'#9ff7df',{em:1.5,unlit:1,a:.8,blend:1,layer:2}),to[0],.07,to[2]).sc(.25,.12,.25);n.add(ring);
 ROOT.add(n);bolts.push({n,at:performance.now(),mats:[glow,core,vio,ring.mat||null].filter(Boolean),ring});flash=Math.max(flash,.6)}
function stepBolts(){const now=performance.now();bolts=bolts.filter(b=>{const t=(now-b.at)/750;if(t>=1){ROOT.remove(b.n);return false}
 const fl=(Math.floor(now/55)%2?1:.55)*(1-t);b.mats.forEach(m=>m.a=Math.min(1,fl));const sc=.25+t*.9;b.ring.s=[sc,.12,sc];return true})}
// The prism flares when the aurora moves to a new colour.
function turnFlash(g){flash=1;try{toast(`🌌 The aurora moves to ${(typeof GNAME!=='undefined'&&GNAME[g])||g} — rent ×${RENT_X} there`)}catch(e){}try{sfx('card')}catch(e){}
 try{if(GROUPS[g])GROUPS[g].forEach((i,k)=>setTimeout(()=>strike(i,AGC[g]),120+k*160))}catch(e){}}
function stepFlash(dt){const c=S3.centers&&S3.centers['skin:aurora'],A=c&&c.aurora;if(!A)return;flash=Math.max(0,flash-dt*1.4);A.crystal.em=.55+flash*1.6;const s=1+flash*.25;A.prism.s=[s,s,s]}

/* ---------- camera ---------- */
// The board is framed a little closer than the default overview (owner request 5 Dec 2026); its winter city is in lib/career-scenes.js.
if(typeof camOverview==='function'){const _co=camOverview;camOverview=function(){const r=_co.apply(this,arguments);try{if(on())camT.L*=.94}catch(e){}return r}}

/* ---------- rules ---------- */
if(typeof rentFor==='function'){const _r=rentFor;rentFor=function(i){const r=_r.apply(this,arguments);return !r?r:isLit(i)?Math.round(r*RENT_X):isFrozen(i)?Math.max(1,Math.round(r*FROST_X)):r}}
if(typeof pay==='function'){const _pay=pay;pay=async function(p,amt,to,kind){
 try{if(on()&&kind==='rent'&&p&&to&&amt>0&&isLit(p.pos)){const g=SQ[p.pos].g;strike(p.pos,AGC[g]);try{sfx('rent')}catch(e){}
  try{if(typeof isLocalHuman==='function'&&isLocalHuman(p))SkylineFeel.haptic('heavy')}catch(e){}if(!FAST)try{toast(`🌌 Aurora rent ×${RENT_X}: ${p.name} pays ${to.name}`)}catch(e){}}}catch(e){}
 try{if(on()&&kind==='rent'&&p&&to&&amt>0&&isFrozen(p.pos)&&!FAST)toast(`🧊 Frozen street: half rent`)}catch(e){}
 const r=await _pay.apply(this,arguments);
 // Shard for the owner when a rival pays rent on their lit street.
 try{if(on()&&kind==='rent'&&r!==false&&p&&to&&to!==p&&!to.bankrupt&&amt>0&&isLit(p.pos)&&G.own[p.pos].o===to.id)await addShard(to,`${p.name} paid rent on a lit street`)}catch(e){console.warn('aurora',e)}
 return r}}
function freeHouseSpots(p){return propsOf(p.id).filter(i=>{const s=SQ[i],o=G.own[i];if(s.t!=='prop'||o.h>=4||G.houses<=0)return false;const gr=GROUPS[s.g];
 if(!gr.every(j=>G.own[j].o===p.id)||gr.some(j=>G.own[j].m))return false;return G.set.even===false||o.h<=Math.min(...gr.map(j=>G.own[j].h))}).sort((a,b)=>SQ[b].p-SQ[a].p)}
async function wish(p){p.auroraShards-=WISH_AT;p.auroraWishes=(p.auroraWishes||0)+1;const spots=freeHouseSpots(p);let pick='cash';
 if(spots.length){if(!p.ai&&!FAST&&typeof isLocalHuman==='function'&&isLocalHuman(p)&&typeof modal==='function'){
   pick=await modal({cls:'aurora-wish',html:`<div class="mh">🌌 Northern Wish</div><div class="mtxt">Your ${WISH_AT} shards light up the sky. Choose your wish:</div>`,
    btns:[{k:'house',label:`🏠 Free house on ${SQ[spots[0]].n}`,primary:true},{k:'cash',label:`💰 ${fmt(WISH_CASH)}`}]})||'cash'}
  else pick='house'}
 if(pick==='house'&&spots.length){const i=spots[0],o=G.own[i];G.houses--;o.h++;try{updateCell(i,true)}catch(e){}try{sfx('build')}catch(e){}log(`🌌 Northern Wish: ${p.name} gets a free house on ${SQ[i].n}`);if(!FAST)try{toast(`🌌 Northern Wish! Free house on ${SQ[i].n}`)}catch(e){}strike(i,AGC[SQ[i].g])}
 else{p.cash+=WISH_CASH;try{float(p.id,WISH_CASH)}catch(e){}log(`🌌 Northern Wish: ${p.name} receives ${fmt(WISH_CASH)}`);if(!FAST)try{toast(`🌌 Northern Wish! +${fmt(WISH_CASH)}`)}catch(e){}try{sfx('coin')}catch(e){}}
 flash=1;try{renderRoster()}catch(e){}}
// Shards (rebalanced 7 Dec 2026: 4% of players ever made a wish). You collect one when you land on a lit street you own,
// when you buy a lit street, and when a rival pays you rent on your lit street. 3 shards make a Northern Wish.
async function addShard(p,why){p.auroraShards=(p.auroraShards||0)+1;log(`❄️ ${p.name} collects an aurora shard: ${why} (${p.auroraShards}/${WISH_AT})`);
 if(!FAST)try{toast(`❄️ Aurora shard for ${p.name}! ${p.auroraShards}/${WISH_AT}`)}catch(e){}try{sfx('card')}catch(e){}flash=Math.max(flash,.7);
 if(p.auroraShards>=WISH_AT)await wish(p);chip()}
if(typeof land==='function'){const _land=land;land=async function(p,d,o2){const pos=p&&p.pos,before=G.own[pos]?G.own[pos].o:-1;const r=await _land.apply(this,arguments);
 try{if(on()&&p&&!p.bankrupt&&!p.inJail&&p.pos===pos&&isLit(pos)&&G.own[pos].o===p.id)await addShard(p,before===p.id?'landed on a lit street':'bought a lit street')}catch(e){console.warn('aurora',e)}return r}}
window.SkylineAurora=Object.freeze({ORDER,litGroup,nextGroup,SKIN,AGC,RENT_X,WISH_AT,WISH_CASH,isLit,isFrozen,frozenSide,FROST_X,strike,bolts:()=>bolts.length,wish,freeHouseSpots,addShard});
})();
