/* Board buildings: the 3D board's garden, home, townhouse, apartments, boutique hotel and Skyline Tower, modelled after
   the game's own building pictures (items/board/bld-0…5). Presentation only: levels, rents and saves are untouched.
   Every model is built once and merged into one mesh per material, so a full board costs fewer draws than the old blocks. */
(function(){'use strict';
if(typeof boardHouse!=='function'||typeof mergeStatic!=='function')return;
const _plain=boardHouse,Y0=.11;
const quiet=()=>document.documentElement.classList.contains('calm')||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const rnd=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
/* ---------- painted surfaces ---------- */
const stones=(x,w,h,c,n,seed)=>{const r=rnd(seed);x.fillStyle=c;x.fillRect(0,0,w,h);const rh=h/n;for(let j=0;j<n;j++){const o=(j%2)*.5;for(let i=-1;i<n;i++){x.fillStyle=`rgba(${r()>.5?'255,250,235':'120,95,60'},${.03+r()*.07})`;x.fillRect((i+o)*w/n*1.4,j*rh,w/n*1.4-1,rh-1)}}};
// one window: warm room or evening glass, with curtains and a mullion
const pane=(x,l,t,w,h,lit,r)=>{x.fillStyle='#3a2f26';x.fillRect(l-2,t-2,w+4,h+4);const g=x.createLinearGradient(0,t,0,t+h);if(lit){g.addColorStop(0,'#ffe2a0');g.addColorStop(.55,'#ffc765');g.addColorStop(1,'#c9802f')}else{g.addColorStop(0,'#7fb4c9');g.addColorStop(1,'#24465a')}
  x.fillStyle=g;x.fillRect(l,t,w,h);if(lit){x.fillStyle='rgba(255,246,222,.75)';x.fillRect(l,t,w*.16,h);x.fillRect(l+w*.84,t,w*.16,h);x.fillStyle='rgba(110,62,24,.45)';x.fillRect(l+w*(.25+r()*.2),t+h*.66,w*.34,h*.34)}else{x.fillStyle='rgba(255,255,255,.28)';x.beginPath();x.moveTo(l+w*.1,t+h);x.lineTo(l+w*.45,t);x.lineTo(l+w*.65,t);x.lineTo(l+w*.3,t+h);x.fill()}
  x.fillStyle='#4a3b2e';x.fillRect(l+w/2-1.5,t,3,h)};
const PAINT={
  stone:[128,128,(x,w,h)=>stones(x,w,h,'#eadfca',7,11)],
  side:[128,256,(x,w,h)=>{stones(x,w,h,'#eadfca',9,17);const r=rnd(5);for(let k=0;k<3;k++)pane(x,w*.4,h*(.08+k*.32),w*.2,h*.17,k<2,r)}],
  hside:[256,256,(x,w,h)=>{stones(x,w,h,'#e9dcc4',12,31);const r=rnd(9);for(let j=0;j<4;j++)for(let i=0;i<2;i++){const l=w*(.17+i*.42),t=h*(.05+j*.25);x.fillStyle='#f7efdd';x.fillRect(l-8,t-7,w*.22+16,h*.15+15);pane(x,l,t,w*.22,h*.15,(i+j)%3>0,r);x.fillStyle='#2f2a28';x.fillRect(l-6,t+h*.12,w*.22+12,4)}x.fillStyle='#d8c6a4';for(let j=1;j<4;j++)x.fillRect(0,h*j*.25-3,w,4)}],
  town:[128,256,(x,w,h)=>{x.fillStyle='#54473d';x.fillRect(0,0,w,h);const r=rnd(3);pane(x,w*.3,h*.1,w*.62,h*.34,true,r);x.fillStyle='#a8713f';for(let k=0;k<5;k++)x.fillRect(w*(.03+k*.05),h*.05,w*.025,h*.42);x.fillRect(0,0,w,h*.06);
    x.fillStyle='#2c2724';x.fillRect(0,h*.5,w,h*.05);pane(x,w*.56,h*.61,w*.38,h*.39,true,r);const g=x.createLinearGradient(w*.1,0,w*.5,0);g.addColorStop(0,'#7a4a26');g.addColorStop(1,'#a4683a');x.fillStyle=g;x.fillRect(w*.1,h*.6,w*.38,h*.4);x.fillStyle='#ffdf9c';x.fillRect(w*.4,h*.78,w*.04,h*.08)}],
  flat:[128,128,(x,w,h)=>{stones(x,w,h,'#e5d8bf',7,23);pane(x,w*.08,h*.1,w*.84,h*.9,true,rnd(21));x.fillStyle='#4a3b2e';x.fillRect(w*.3,h*.1,4,h*.9);x.fillRect(w*.7,h*.1,4,h*.9)}],
  flatDim:[128,128,(x,w,h)=>{stones(x,w,h,'#e5d8bf',7,29);pane(x,w*.08,h*.1,w*.84,h*.9,false,rnd(4));x.fillStyle='#4a3b2e';x.fillRect(w*.3,h*.1,4,h*.9);x.fillRect(w*.7,h*.1,4,h*.9)}],
  hotel:[256,256,(x,w,h)=>{stones(x,w,h,'#efe4cf',12,7);const r=rnd(13);for(let j=0;j<3;j++)for(let i=0;i<3;i++){const l=w*(.09+i*.315),t=h*(.05+j*.25);x.fillStyle='#fbf5e6';x.fillRect(l-7,t-8,w*.19+14,h*.165+12);pane(x,l,t,w*.19,h*.165,(i*2+j)%4!==1,r)}
    x.fillStyle='#d6c39d';for(let j=1;j<4;j++)x.fillRect(0,h*j*.25-4,w,5);for(const c of[.185,.815]){x.fillStyle='#fbf5e6';x.beginPath();x.arc(w*c,h*.86,w*.1,Math.PI,0);x.rect(w*c-w*.1,h*.86,w*.2,h*.14);x.fill();x.fillStyle='#ffcb6d';x.beginPath();x.arc(w*c,h*.87,w*.075,Math.PI,0);x.rect(w*c-w*.075,h*.87,w*.15,h*.13);x.fill();x.fillStyle='#6b4a2c';x.fillRect(w*c-1.5,h*.8,3,h*.2)}
    x.fillStyle='#ffd787';x.fillRect(w*.4,h*.81,w*.2,h*.19);x.fillStyle='#6b4a2c';x.fillRect(w*.495,h*.81,3,h*.19)}],
  tower:[128,512,(x,w,h)=>{const r=rnd(41);x.fillStyle='#e9d9b8';x.fillRect(0,0,w,h);const n=16;for(let j=0;j<n;j++)for(let i=0;i<3;i++){const lit=r()>.4,l=w*(.06+i*.315),t=j*h/n+3,W=w*.25,H=h/n-7,g=x.createLinearGradient(0,t,0,t+H);if(lit){g.addColorStop(0,'#ffe6a6');g.addColorStop(1,'#e79a3c')}else{g.addColorStop(0,'#79b2cf');g.addColorStop(1,'#1d4660')}x.fillStyle=g;x.fillRect(l,t,W,H)}}],
  tiles:[128,128,(x,w,h)=>{const r=rnd(2);for(let j=0;j<8;j++)for(let i=0;i<10;i++){x.fillStyle=['#b4552f','#c4653a','#a84a29','#cf7446'][r()*4|0];x.fillRect(i*w/10,j*h/8,w/10-1,h/8-1);x.fillStyle='rgba(40,12,4,.35)';x.fillRect(i*w/10,(j+1)*h/8-4,w/10,3)}}],
  solar:[64,64,(x,w,h)=>{x.fillStyle='#c8d0d8';x.fillRect(0,0,w,h);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const g=x.createLinearGradient(i*16,j*16,i*16+16,j*16+16);g.addColorStop(0,'#3c679c');g.addColorStop(1,'#142a4a');x.fillStyle=g;x.fillRect(i*16+1,j*16+1,14,14)}}],
  leaf:[64,64,(x,w,h)=>{const r=rnd(77);x.fillStyle='#4f7f35';x.fillRect(0,0,w,h);for(let k=0;k<170;k++){x.fillStyle=['#6fa544','#3d6a2b','#86b955','#5a8f3b'][r()*4|0];x.beginPath();x.arc(r()*w,r()*h,2+r()*2.5,0,7);x.fill()}for(let k=0;k<9;k++){x.fillStyle=k%3?'#fff3dc':'#c99be0';x.beginPath();x.arc(r()*w,r()*h,1.8,0,7);x.fill()}}],
  path:[64,64,(x,w,h)=>stones(x,w,h,'#d9cbb0',5,3)]};
function kit(){if(S3.BK)return S3.BK;const F=FM(),K=S3.BK={};
  const t=(k,o)=>mat('#ffffff',{spec:.12,tex:texFrom(cnv(...PAINT[k])),...o});
  // windows glow more at Golden Hour: they follow the shared lit-window material that the board light already drives
  const glow=(m,a,b)=>Object.defineProperty(m,'em',{enumerable:true,configurable:true,get:()=>F.lit.em>.3?b:a});
  for(const k in PAINT)K[k]=t(k);for(const k of['side','hside','town','flat','flatDim','hotel','tower'])glow(K[k],.1,.4);K.tower.spec=.7;K.solar.spec=.9;
  K.wall=mat('#efe6d4',{spec:.15});K.trim=mat('#fbf4e4',{spec:.2});K.dark=mat('#3b3a3f',{spec:.3});K.terra=mat('#c65c36',{spec:.15});K.wood=mat('#a56a38',{spec:.15});K.iron=mat('#2b2a2e',{spec:.5});K.gold=mat('#e2b552',{spec:1,em:.14});K.rail=mat('#a9d3d6',{spec:.9,em:.08});K.lamp=mat('#ffd98f',{em:.6});K.lawn=mat('#79ad4a');K.pot=mat('#e8dcc4');return K}
/* ---------- models (street side is +z, footprint within .58) ---------- */
const at=(p,g,m,x,y,z,a,b,c,r)=>{const n=N(S3.geo[g],m,x,y,z).sc(a,b,c);if(r)n.rot(...r);p.add(n);return n};
const bush=(p,K,x,y,z,r,h=r)=>at(p,'sph',K.leaf,x,y+h*.7,z,r,h,r);
const cyp=(p,K,x,y,z,h)=>at(p,'cone',K.leaf,x,y+h/2,z,h*.21,h,h*.21);
const tree=(p,K,x,y,z,h)=>{at(p,'cyl8',K.wood,x,y+h*.25,z,.012,h*.5,.012);at(p,'sph',K.leaf,x,y+h*.68,z,h*.3,h*.32,h*.3)};
const palm=(p,K,x,y,z,h)=>{at(p,'cyl8',K.wood,x,y+h/2,z,.011,h,.011);for(let k=0;k<7;k++){const a=k*Math.PI*2/7;at(p,'box',K.leaf,x+Math.cos(a)*.055,y+h-.012,z+Math.sin(a)*.055,.125,.01,.034,[0,-a,-.42])}};
const MODEL=[
 // 0 · garden
 (p,K,F)=>{const y=Y0;bBox(p,K.lawn,0,y,0,.54,.02,.54);for(const[z,x]of[[.2,.03],[.09,0],[-.02,-.03],[-.13,0]])bBox(p,K.path,x,y+.02,z,.1,.006,.1);
  bBox(p,K.leaf,0,y,-.25,.54,.09,.05);for(const x of[-.25,.25])bBox(p,K.leaf,x,y,0,.05,.075,.5);for(const x of[-.16,.18])bBox(p,K.leaf,x,y,.25,.17,.06,.045);for(const x of[-.26,-.06,.09,.26]){bBox(p,K.pot,x,y,.25,.045,.1,.05);at(p,'sph',K.pot,x,y+.115,.25,.02,.02,.02)}
  tree(p,K,-.15,y,-.13,.4);tree(p,K,.17,y,-.02,.34);cyp(p,K,.1,y,-.18,.42);bBox(p,K.wood,-.02,y+.05,-.17,.13,.012,.04);bBox(p,K.wood,-.02,y+.05,-.19,.13,.05,.01);for(const[x,z]of[[-.17,.1],[.16,.13],[-.06,-.05]])bush(p,K,x,y+.01,z,.035);return y+.1},
 // 1 · courtyard home with a planted roof and a pergola
 (p,K,F)=>{const y=Y0,h=.27;bBox(p,K.path,0,y,0,.56,.012,.56);bBox(p,K.stone,.06,y,-.09,.44,h,.36);bBox(p,K.trim,.06,y+h,-.09,.46,.03,.38);bBox(p,K.leaf,.06,y+h+.012,-.09,.4,.03,.32);
  for(const[x,z,r]of[[-.06,-.17,.06],[.17,-.18,.05],[.2,0,.045],[.03,-.02,.04]])bush(p,K,x,y+h+.02,z,r);tree(p,K,.07,y+h+.02,-.13,.2);bBox(p,K.leaf,.283,y+h-.1,-.03,.014,.13,.14);
  bBox(p,K.wood,.17,y+.07,.096,.15,.14,.012);for(let k=0;k<5;k++)bBox(p,K.trim,.112+k*.029,y+.07,.104,.006,.14,.006);bBox(p,K.wood,-.03,y,.096,.1,.19,.012);bBox(p,K.lamp,-.095,y+.1,.098,.02,.05,.012);
  for(const x of[-.24,.03])bBox(p,K.wood,x,y,.235,.022,.24,.022);for(let k=0;k<8;k++)bBox(p,K.wood,-.25+k*.042,y+.25,.155,.014,.022,.24);for(const z of[.07,.235])bBox(p,K.wood,-.105,y+.235,z,.33,.02,.02);bBox(p,K.leaf,-.18,y+.268,.17,.13,.022,.2);
  bBox(p,K.stone,-.265,y,.09,.03,.1,.36);bBox(p,K.stone,-.19,y,.265,.15,.1,.03);bBox(p,K.stone,.17,y,.265,.22,.1,.03);bBox(p,K.wood,-.02,y,.265,.13,.08,.012);for(const x of[.1,.18,.25])bush(p,K,x,y,.2,.04);bush(p,K,-.2,y,.19,.04);bBox(p,K.trim,-.13,y,.16,.09,.035,.05);return y+h+.05},
 // 2 · two townhouses between terracotta fins
 (p,K,F)=>{const y=Y0,h=.5;bBox(p,K.path,0,y,0,.56,.012,.56);bBox(p,K.wall,0,y,-.07,.5,h,.38);for(const s of[-1,1])bBox(p,K.town,s*.125,y,.118,.215,h-.03,.02);for(const x of[-.257,0,.257]){bBox(p,K.terra,x,y,-.03,.042,h+.07,.42);for(const d of[-.012,.012])bBox(p,K.terra,x+d,y,.18,.01,h+.07,.02)}
  for(const s of[-1,1]){bBox(p,K.dark,s*.13,y+h,-.06,.215,.022,.38);bBox(p,K.dark,s*.128,y+h-.03,.15,.215,.03,.08);bBox(p,K.trim,s*.128,y+.225,.15,.215,.025,.085);bBox(p,K.rail,s*.128,y+.25,.19,.21,.07,.006);bBox(p,K.gold,s*.128,y+.32,.19,.215,.007,.01);bush(p,K,s*.2,y+.25,.16,.03,.045);
   bBox(p,K.wall,s*.2,y,.262,.14,.09,.025);bBox(p,K.wood,s*.08,y,.262,.1,.075,.012);bush(p,K,s*.2,y,.225,.045,.06);bush(p,K,s*.245,y,.225,.035,.075);bBox(p,K.solar,s*.13,y+h+.03,-.1,.14,.012,.16)}
  for(const s of[-1,1])for(const j of[.07,.3])bBox(p,K.lamp,s*.281,y+j,-.04,.006,.12,.05);return y+h+.08},
 // 3 · three rows of balconies, solar roof
 (p,K,F,R)=>{const y=Y0,fl=.2,n=3,h=fl*n;if(R)bBox(p,R,0,y+h-.045,.168,.53,.05,.014);bBox(p,K.path,0,y,0,.58,.012,.58);bBox(p,K.side,0,y,-.07,.53,h,.36);for(const x of[-.27,-.09,.09,.27]){bBox(p,K.trim,x,y,-.045,.026,h+.055,.43)}
  for(let i=0;i<3;i++){const x=(i-1)*.18;for(let k=0;k<n;k++){const yy=y+k*fl;bBox(p,(i+k*2)%4===1?K.flatDim:K.flat,x,yy,.112,.155,fl-.015,.012);if(k){bBox(p,K.trim,x,yy-.018,.155,.16,.022,.09);bBox(p,K.rail,x,yy+.004,.197,.155,.06,.006);bBox(p,K.gold,x,yy+.064,.197,.158,.006,.009);bush(p,K,x+(k%2?.055:-.055),yy,.17,.024,.045);bBox(p,K.leaf,x+(k%2?.055:-.055),yy-.03,.204,.04,.05,.012)}}
   bBox(p,K.wood,x-.035,y,.121,.05,.14,.008);bBox(p,R||K.trim,x,y+h-.01,-.045,.18,.022,.42);if(R)at(p,'box',R,x,y+h+.05,-.055,.15,.016,.35,[.2,0,0]);else at(p,'box',K.solar,x,y+h+.045,-.08,.135,.012,.22,[.28,0,0]);bBox(p,K.pot,x,y,.255,.12,.035,.06);bush(p,K,x-.03,y+.02,.255,.032);bush(p,K,x+.03,y+.02,.255,.038,.05)}
  tree(p,K,.26,y,.25,.24);tree(p,K,-.265,y,.25,.27);return y+h+.08},
 // 4 · boutique hotel, tiled roof pavilion
 (p,K,F)=>{const y=Y0,h=.8;bBox(p,K.path,0,y,0,.58,.012,.58);bBox(p,K.hside,0,y,-.03,.46,h,.42);bBox(p,K.hotel,0,y,.183,.45,h,.012);
  for(const s of[-1,1]){bBox(p,K.terra,s*.079,y+.21,.193,.034,h-.24,.014);bBox(p,K.terra,s*.222,y+.21,.186,.034,h-.24,.02);for(const z of[-.21,.15])bBox(p,K.terra,s*.234,y+.21,z,.014,h-.24,.05);bBox(p,K.trim,s*.234,y,.18,.05,.21,.05)}
  bBox(p,K.trim,0,y+.2,-.03,.49,.02,.45);bBox(p,K.trim,0,y+h-.02,-.03,.5,.045,.46);bBox(p,K.trim,0,y+h+.025,-.03,.53,.018,.49);
  for(let k=1;k<4;k++)for(const x of[-.147,0,.147]){bBox(p,K.iron,x,y+k*.2+.012,.205,.09,.035,.025);bBox(p,K.leaf,x,y+k*.2+.03,.208,.085,.03,.022)}
  for(let k=1;k<4;k++)for(const z of[-.12,.07])for(const s of[-1,1])bBox(p,K.leaf,s*.242,y+k*.2+.018,z,.02,.03,.08);
  at(p,'cyl',K.iron,0,y+.165,.225,.07,.03,.055);for(const x of[-.05,.05])bBox(p,K.gold,x,y,.265,.01,.16,.01);bBox(p,K.lamp,0,y+.01,.192,.08,.13,.006);
  const r=y+h+.043;for(const[x,z]of[[-.22,.17],[.22,.17],[-.22,-.23],[.22,-.23]]){bBox(p,K.trim,x,r,z,.05,.05,.05);bush(p,K,x,r+.045,z,.036,.045)}bBox(p,K.iron,0,r,.19,.4,.035,.008);bBox(p,K.leaf,-.1,r,.175,.12,.045,.03);bBox(p,K.leaf,.11,r,.175,.1,.045,.03);
  for(const x of[-.12,.12])for(const z of[-.16,.08])bBox(p,K.wood,x,r,z,.02,.13,.02);bBox(p,K.lamp,0,r+.01,-.04,.17,.09,.17);bBox(p,K.wood,0,r+.12,-.04,.3,.02,.3);at(p,'cone4',K.tiles,0,r+.195,-.04,.235,.12,.235,[0,Math.PI/4,0]);
  for(const s of[-1,1]){cyp(p,K,s*.265,y,.24,.24);bBox(p,K.pot,s*.13,y,.245,.1,.035,.05);bush(p,K,s*.13,y+.02,.245,.04)}return y+h+.3},
 // 5 · Skyline Tower: stepped wings, glass spine, golden crown
 (p,K,F)=>{const y=Y0,Z=-.03;bBox(p,K.path,0,y,0,.58,.012,.58);
  const slab=(x,z,w,d,h)=>{bBox(p,K.tower,x,y,z,w-.03,h,d+.012);bBox(p,K.tower,x,y,z,w+.012,h,d-.03);for(const a of[-1,1])for(const b of[-1,1])bBox(p,K.trim,x+a*(w/2-.012),y,z+b*(d/2-.012),.034,h+.02,.034);bBox(p,K.trim,x,y+h,z,w,.02,d);bBox(p,K.gold,x,y+h+.02,z,w*.86,.009,d*.86)};
  slab(0,Z,.54,.3,.4);slab(0,Z,.3,.48,.46);slab(0,Z,.42,.26,.68);slab(0,Z,.26,.36,.78);slab(0,Z,.3,.24,1.02);slab(0,Z,.2,.26,1.2);
  for(const[x,z,h,r]of[[-.235,.07,.42,.032],[.235,.07,.42,.032],[-.18,.05,.7,.028],[.18,.05,.7,.028],[-.1,.17,.48,.028],[.1,.17,.48,.028],[-.23,-.13,.42,.03],[.23,-.13,.42,.03]])bush(p,K,x,y+h,z,r,r*1.3);
  for(const[w,h0,h1]of[[.17,1.2,1.33],[.125,1.33,1.44],[.08,1.44,1.54]]){bBox(p,K.lamp,0,y+h0,Z,w-.02,h1-h0,w-.02);for(const a of[-1,1])for(const b of[-1,1])bBox(p,K.gold,a*(w/2),y+h0,Z+b*(w/2),.022,h1-h0+.03,.022);bBox(p,K.gold,0,y+h1-.014,Z,w,.016,w)}
  at(p,'cone4',K.gold,0,y+1.66,Z,.034,.24,.034);for(const x of[-.05,0,.05])bBox(p,K.gold,x,y+.2,.112+(x?0:.01),.012,1.02,.012);
  bBox(p,K.gold,0,y+.2,.24,.2,.022,.07);for(const x of[-.085,.085])bBox(p,K.gold,x,y,.262,.022,.2,.022);bBox(p,K.lamp,0,y,.224,.13,.18,.012);bBox(p,K.trim,0,y,.27,.2,.018,.05);
  for(const s of[-1,1]){palm(p,K,s*.245,y,.245,.3);palm(p,K,s*.17,y,.265,.22);palm(p,K,s*.26,y,.17,.24);bBox(p,K.pot,s*.21,y,.245,.13,.03,.06);bush(p,K,s*.21,y+.01,.25,.04)}return y+1.62}];
function merged(key,make){const C=S3.BC||(S3.BC=new Map());let e=C.get(key);if(!e){const g=new Node(),top=make(g);mergeStatic(g,[]);e={top,parts:g.kids.map(k=>[k.geo,k.mat])};C.set(key,e)}
  const n=new Node();e.parts.forEach(([g,m])=>n.add(new Node(g,m)));return[n,e.top]}
// A High rise carries the colour of its street on the roof (owner request 31 Dec 2026): the frame shows who owns it, the roof where it stands.
const roofMat=c=>(S3.BR||(S3.BR={}))[c]||(S3.BR[c]=mat(c,{spec:.25,em:.1}));
// The owner's flag on every building (owner request 31 Dec 2026). Two panels at an angle, so no camera sees only the edge; one material, one draw.
// Homes to hotels carry it on the back corner of the roof, clear of roof ornaments; the tower flies it from its spire.
const flag=(col,tower)=>merged('f'+col+(tower?'t':''),p=>{const m=mat(col,{spec:.2,em:.3}),x=tower?0:-.2,z=tower?-.03:-.17,lo=tower?-.1:-.34,hi=tower?.26:.42;
  at(p,'cyl8',m,x,(lo+hi)/2,z,.015,hi-lo,.015);at(p,'sph',m,x,hi,z,.032,.032,.032);at(p,'box',m,x+.085,hi-.115,z+.05,.2,.18,.018,[0,-.53,0]);at(p,'box',m,x+.255,hi-.13,z+.05,.2,.18,.018,[0,.53,0]);return 0})[0];
boardHouse=function(b,lv,col,mort){try{const[base]=merged('b'+col+(mort?1:0),g=>{famBase(g,col,mort);return 0});const EV=API.evolved,rf=lv===3&&!mort&&API.roof||'',R=rf?roofMat(rf):null,n=EV&&lv>0&&!mort?API.look|0:0;const[h,top]=n?merged('e'+n+'h'+lv+rf,g=>lv===5?EV.tower[n](g,EV.kit(n)):MODEL[lv](g,EV.kit(n),FM(),R)):merged('h'+lv+rf,g=>MODEL[lv](g,kit(),FM(),R));if(lv>0&&col&&!mort){const f=flag(col,lv===5);f.p=[0,top,0];h.add(f)}b.add(base,h);b.rise=h;b.lv=lv;return top}catch(e){console.warn('Board buildings:',e);b.kids.length=0;b.rise=null;return _plain.apply(this,arguments)}};
/* Homes pop up; the Skyline Tower climbs out of its base. Upgrades keep the base still. */
boardRise=function(b,top,sameOwner){if(!b.rise)return false;if(quiet())return true;const h=b.rise,tower=b.lv===5;if(!sameOwner){b.sc(1,.01,1);tween(300,t=>b.sc(1,Math.max(.01,t),1),eOut)}
  if(tower){h.p=[0,-top,0];tween(1500,t=>{h.p=[0,-top*(1-t),0]},eOut)}else{h.sc(.86,.01,.86);tween(560,t=>h.sc(.86+.14*t,Math.max(.01,t),.86+.14*t),eBack)}return true};
// look: 1-8 while an evolved street is drawn (street-evolution.js), 0 otherwise.
const API=window.SkylineBoardBuildings={look:0,roof:null,evolved:null,kit,draws:lv=>{const e=S3&&S3.BC&&[...S3.BC].find(([k])=>k.startsWith('h'+lv))?.[1];return e?e.parts.length:0}};
})();
