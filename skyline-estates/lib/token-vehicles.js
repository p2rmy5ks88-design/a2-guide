/* Real 3D vehicles on the board (owner report 31 Dec 2026: "the vehicle tokens are sitting bent and the front is not facing the
   moving direction"). A flat picture taken at an angle can never sit level or point down the street, so the bus, taxi, scooter,
   train, tuk-tuk and the fused Tuk-Tuk Express are models in the colours of their artwork: front along +x, wheels on y = 0,
   and every axle turns as far as the token travels. One small palette texture, so a body is one draw. Presentation only. */
(()=>{'use strict';
if(window.SkylineVehicles||typeof tokenModel!=='function'||typeof mkGeo!=='function'||typeof buildBoard!=='function')return;
const COL={white:'#f1ece0',navy:'#1f4788',glass:'#26323e',glass2:'#5b7f95',black:'#1b1c20',tyre:'#17181b',grey:'#6d737b',chrome:'#d9d5c8',gold:'#d8a441',lamp:'#fff3c4',amber:'#ff9d2e',red:'#a8232a',yellow:'#f6b41c',yellow2:'#e09a10',mint:'#9cc7a4',mint2:'#7fae8a',brown:'#7c4527',green:'#1d5a35',green2:'#143f26',coal:'#2a2a2e',cream:'#efe2c4',teal:'#2ed0c0',purple:'#8f5cf0'};
const KEY=Object.keys(COL),uv=c=>[(KEY.indexOf(c)+.5)/KEY.length,.5];
function maker(){const v=[],ix=[];
 const quad=(p,n,c)=>{const b=v.length/8,[a,t]=uv(c);for(let k=0;k<4;k++)v.push(...p[k],...(n[k]||n[0]),a,t);ix.push(b,b+1,b+2,b,b+2,b+3)};
 const turn=(q,r)=>{if(!r)return q;let[x,y,z]=q,s=Math.sin(r[2]||0),c=Math.cos(r[2]||0);[x,y]=[x*c-y*s,x*s+y*c];s=Math.sin(r[1]||0);c=Math.cos(r[1]||0);[x,z]=[x*c+z*s,-x*s+z*c];s=Math.sin(r[0]||0);c=Math.cos(r[0]||0);return[x,y*c-z*s,y*s+z*c]};
 const box=(c,x,y,z,w,h,d,r)=>{const f=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];for(const n of f){const u=n[0]?[0,1,0]:[1,0,0],q=n[2]?[0,1,0]:[0,0,1],P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const e=[0,1,2].map(k=>(n[k]+u[k]*a+q[k]*b)*[w,h,d][k]/2);const t=turn(e,r);return[t[0]+x,t[1]+y,t[2]+z]});quad(P,[turn(n,r)],c)}};
 // round bar or disc along an axis; two radii make a cone
 const rod=(c,x,y,z,r0,r1,len,axis='y',seg=14,end=c)=>{const at=(a,s,r)=>{const p=[Math.cos(a)*r,s*len/2,Math.sin(a)*r];return axis==='y'?[p[0]+x,p[1]+y,p[2]+z]:axis==='z'?[p[0]+x,p[2]+y,p[1]+z]:[p[1]+x,p[0]+y,p[2]+z]},nn=a=>{const p=[Math.cos(a),0,Math.sin(a)];return axis==='y'?p:axis==='z'?[p[0],p[2],0]:[0,p[0],p[2]]},cap=s=>axis==='y'?[0,s,0]:axis==='z'?[0,0,s]:[s,0,0];
  for(let k=0;k<seg;k++){const a=k/seg*Math.PI*2,b=(k+1)/seg*Math.PI*2;quad([at(a,-1,r0),at(b,-1,r0),at(b,1,r1),at(a,1,r1)],[nn(a),nn(b),nn(b),nn(a)],c);if(r0)quad([at(a,-1,0),at(a,-1,r0),at(b,-1,r0),at(b,-1,r0)],[cap(-1)],end);if(r1)quad([at(a,1,0),at(a,1,r1),at(b,1,r1),at(b,1,r1)],[cap(1)],end)}};
 const ball=(c,x,y,z,rx,ry,rz,top=-1,m=8,n=14)=>{const at=(i,j)=>{const f=-Math.PI/2+Math.max(0,(top+1)/2)*Math.PI*0+i/m*Math.PI,a=j/n*Math.PI*2;return[Math.cos(f)*Math.cos(a),Math.sin(f),Math.cos(f)*Math.sin(a)]},P=q=>[q[0]*rx+x,Math.max(top,q[1])*ry+y,q[2]*rz+z],K=q=>{const e=[q[0]/rx,q[1]/ry,q[2]/rz],l=Math.hypot(...e)||1;return e.map(w=>w/l)};for(let i=0;i<m;i++)for(let j=0;j<n;j++){const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];quad(q.map(P),q.map(K),c)}};
 // a soft body through sections along x: [x, bottom, top, width, how much narrower the roof is]
 const body=(paint,S,round=.32,seg=20)=>{const ring=s=>{const[x,y0,y1,w,tp=0]=s,o=[];for(let j=0;j<seg;j++){const a=(j+.5)/seg*Math.PI*2,c=Math.cos(a),q=Math.sin(a),zz=Math.sign(c)*Math.abs(c)**round,yy=Math.sign(q)*Math.abs(q)**round,h=(yy+1)/2;o.push([x,y0+(y1-y0)*h,zz*w/2*(1-tp*h)])}return o},R=S.map(ring);
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],nrm=(i,j)=>{const A=sub(R[Math.min(i+1,R.length-1)][j],R[Math.max(i-1,0)][j]),B=sub(R[i][(j+1)%seg],R[i][(j+seg-1)%seg]);let n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]];const c=R[i][j],m=(S[i][1]+S[i][2])/2;if(n[1]*(c[1]-m)+n[2]*c[2]<0)n=n.map(e=>-e);const l=Math.hypot(...n)||1;return n.map(e=>e/l)};
  for(let i=0;i<R.length-1;i++)for(let j=0;j<seg;j++){const k=(j+1)%seg,q=[R[i][j],R[i+1][j],R[i+1][k],R[i][k]],y=(q[0][1]+q[1][1]+q[2][1]+q[3][1])/4,x=(S[i][0]+S[i+1][0])/2;quad(q,[nrm(i,j),nrm(i+1,j),nrm(i+1,k),nrm(i,k)],typeof paint==='function'?paint(x,y):paint)}
  for(const e of[0,R.length-1]){const s=S[e],n=[e?1:-1,0,0],m=[s[0],(s[1]+s[2])/2,0];for(let j=0;j<seg;j++){const k=(j+1)%seg;quad([m,R[e][j],R[e][k],R[e][k]],[n],typeof paint==='function'?paint(s[0],(R[e][j][1]+R[e][k][1])/2):paint)}}};
 return{box,rod,ball,body,done:()=>mkGeo(v,ix),count:()=>ix.length/3}}
// two wheels on one axle; the spokes make the turning visible
function axle(r,track,w,tyre,rim,hub,spokes=5,one=false){const b=maker();for(const s of one?[0]:[-1,1]){const z=s*track/2;b.rod(tyre,0,0,z,r,r,w,'z',18);b.rod(rim,0,0,z,r*.7,r*.7,w+.006,'z',16);for(let k=0;k<spokes;k++){const a=k/spokes*Math.PI*2;b.box(hub,Math.cos(a)*r*.36,Math.sin(a)*r*.36,z,r*.62,r*.15,w+.012,[0,0,a])}b.rod(hub,0,0,z,r*.2,r*.2,w+.02,'z',10)}return b.done()}
const lamps=(b,x,y,z,r,c='lamp')=>{for(const s of[-1,1]){b.rod('chrome',x-.004,y,s*z,r*1.25,r*1.25,.012,'x',12);b.rod(c,x+.004,y,s*z,r,r,.014,'x',12)}};
const BUILD={
 bus(b,x9){const W=.34,lo=.075,top=.47,face=x9?'yellow':'white';
  b.body((x,y)=>x9?(x>.24?(y>.4?'black':y<.17?'navy':'yellow'):y<.17?'navy':y>.45?'black':'white'):y<.17?'navy':'white',[[-.5,.1,.43,W*.9],[-.485,lo,.455,W*.97],[-.45,lo,top,W],[.2,lo,top,W],[.28,lo,top,W],[.44,lo,top-.005,W],[.485,lo,.45,W*.97],[.5,.09,.42,W*.9]],.2);
  for(const s of[-1,1]){const z=s*(W/2+.001);b.box('glass',-.06,.325,z,.72,.135,.008);for(const x of[-.27,-.12,.03,.18])b.box(x>.1&&x9?'yellow':'white',x,.325,z+s*.003,.014,.14,.008);b.box('grey',-.06,.2,z,.86,.008,.008);b.box('amber',-.42,.42,z,.03,.014,.01);
   for(const x of[-.3,.3])b.rod('black',x,.078,s*(W/2-.012),.094,.094,.03,'z',18)}
  b.box('glass',.08,.215,W/2+.004,.115,.33,.008);b.box('grey',.08,.215,W/2+.009,.006,.32,.006);
  b.box('glass',.497,.315,0,.012,.17,.29);b.box('glass2',.504,.345,-.06,.004,.09,.11,[0,0,0]);b.box('black',.495,.425,0,.012,.045,.25);b.box('amber',.503,.425,0,.004,.02,.17);b.box('black',.5,.095,0,.03,.045,W*.96);b.box('black',-.5,.095,0,.02,.045,W*.94);
  lamps(b,.503,.17,.125,.021);for(const s of[-1,1]){b.box('amber',.5,.205,s*.13,.01,.014,.03);b.box('red',-.498,.2,s*.13,.01,.05,.03);b.box('black',.5,.35,s*(W/2+.035),.02,.09,.02);b.box('black',.48,.395,s*(W/2+.015),.012,.012,.05)}
  b.box('glass',-.498,.33,0,.01,.13,.25);b.box(x9?'grey':'white',-.12,.485,0,.3,.035,.2);b.box('grey',-.12,.506,0,.24,.008,.14);if(x9){b.box('gold',.2,.2,0,.62,.012,W+.012);b.rod('chrome',.505,.24,0,.03,.03,.012,'x',14)}},
 taxi(b){const W=.36;
  b.body('yellow',[[-.48,.12,.2,W*.8],[-.465,.085,.225,W*.93],[-.42,.075,.24,W*.98],[-.2,.07,.25,W],[.12,.07,.25,W],[.3,.07,.24,W*.98],[.42,.075,.225,W*.95],[.465,.085,.21,W*.9],[.48,.12,.19,W*.8]],.34);
  b.body('glass',[[-.27,.23,.25,W*.86,.1],[-.2,.23,.365,W*.88,.16],[.05,.23,.375,W*.88,.16],[.17,.23,.25,W*.86,.1]],.26);
  b.body('yellow',[[-.215,.352,.37,W*.68],[-.18,.352,.387,W*.75],[.03,.352,.392,W*.75],[.07,.352,.372,W*.68]],.4);
  for(const s of[-1,1]){const z=s*W*.402;for(const[x,a]of[[-.235,-.56],[-.06,0],[.115,.7]])b.box('yellow',x,.303,z,.02,a?.145:.12,.016,[0,0,a]);
   for(let k=0;k<14;k++)for(const r of[0,1])b.box((k+r)%2?'white':'black',-.3+k*.041,.168+r*.02,s*(W/2+.0015),.041,.02,.008);b.box('chrome',-.02,.215,s*(W/2+.004),.04,.01,.012);
   for(const x of[-.29,.29]){b.rod('black',x,.078,s*(W/2-.018),.09,.09,.036,'z',18)}b.rod('chrome',.1,.262,s*(W/2+.012),.022,.022,.016,'x',10);b.box('red',-.482,.18,s*.12,.012,.035,.03);b.box('amber',.476,.135,s*.14,.014,.016,.024)}
  lamps(b,.478,.178,.128,.03);b.box('chrome',.484,.15,0,.014,.062,.15);for(let k=-2;k<=2;k++)b.box('black',.492,.15+k*.012,0,.006,.005,.14);
  for(const e of[1,-1]){b.rod('chrome',e*.5,.095,0,.018,.018,W*.94,'z',10);for(const s of[-1,1])b.box('chrome',e*.505,.105,s*.08,.016,.05,.016)}
  b.box('chrome',-.07,.4,0,.09,.014,.2);b.box('cream',-.07,.435,0,.075,.06,.18);b.box('chrome',.36,.245,0,.09,.008,.01)},
 tuktuk(b){const W=.36;
  b.body((x,y)=>y>.27?'yellow':'black',[[.3,.09,.3,W*.72],[.36,.1,.31,W*.72],[.425,.11,.3,W*.62],[.45,.14,.27,W*.46]],.42);
  b.body((x,y)=>y>.25?'yellow':'black',[[-.42,.12,.26,W*.86],[-.4,.08,.285,W*.96],[-.3,.075,.29,W],[-.13,.075,.29,W],[-.12,.075,.13,W]],.24);
  b.box('black',.1,.1,0,.5,.035,W*.92);b.box('gold',.1,.12,W*.462,.44,.01,.006);b.box('gold',.1,.12,-W*.462,.44,.01,.006);
  b.box('brown',-.1,.2,0,.13,.05,W*.8);b.box('brown',-.17,.29,0,.04,.17,W*.8,[0,0,.12]);b.box('brown',.12,.2,0,.1,.04,W*.42);b.box('brown',.07,.26,0,.03,.1,W*.4);
  b.box('glass2',.345,.405,0,.012,.2,W*.72,[0,0,.2]);for(const s of[-1,1]){b.box('yellow',.345,.4,s*W*.38,.022,.23,.02,[0,0,.2]);b.rod('black',.02,.33,s*W*.44,.009,.009,.4,'y',8);b.rod('black',-.37,.38,s*W*.44,.012,.012,.24,'y',8);b.box('black',.36,.36,s*(W/2+.04),.016,.05,.035);b.rod('black',.35,.345,s*(W/2),.006,.006,.07,'z',6)}
  b.box('yellow',.325,.5,0,.03,.03,W*.8);b.box('black',-.395,.4,0,.014,.2,W*.86);b.box('glass',-.404,.42,0,.01,.08,W*.45);
  b.body('black',[[-.44,.47,.49,W*.86],[-.41,.465,.53,W*.98],[-.25,.47,.555,W*1.02],[.1,.475,.56,W*1.02],[.28,.48,.55,W],[.345,.49,.52,W*.88]],.36);
  for(const x of[-.28,-.08,.12])b.box('gold',x,.551,0,.008,.012,W*.8);
  b.rod('chrome',.452,.215,0,.036,.036,.02,'x',14);b.rod('lamp',.462,.215,0,.028,.028,.016,'x',14);for(const s of[-1,1]){b.rod('amber',.42,.225,s*.1,.014,.014,.02,'x',8);b.box('red',-.424,.2,s*.13,.01,.04,.03);b.rod('black',-.25,.085,s*(W/2-.01),.092,.092,.03,'z',18)}
  b.ball('black',.37,.115,0,.095,.075,.055)},
 scooter(b){
  b.ball('mint',-.2,.25,0,.2,.135,.115);b.ball('mint2',-.2,.235,.075,.135,.1,.055);b.ball('mint2',-.2,.235,-.075,.135,.1,.055);for(const s of[-1,1])for(let k=0;k<4;k++)b.box('black',-.22,.265-k*.018,s*.128,.07,.007,.006);
  b.body('mint',[[-.12,.13,.17,.15],[.0,.12,.15,.19],[.14,.12,.155,.18],[.18,.13,.19,.14]],.3);b.box('black',.03,.158,0,.18,.01,.13);
  b.body('mint',[[.13,.13,.17,.2],[.165,.13,.3,.25],[.2,.15,.45,.25],[.225,.2,.5,.21],[.25,.3,.51,.12]],.42);b.box('gold',.262,.36,0,.008,.2,.012,[0,0,.12]);
  b.ball('brown',-.17,.385,0,.165,.04,.085);b.box('black',-.17,.36,0,.27,.02,.13);b.box('gold',-.17,.352,0,.28,.007,.136);b.rod('chrome',-.35,.41,0,.007,.007,.14,'z',8);for(const s of[-1,1])b.rod('chrome',-.34,.38,s*.07,.007,.007,.07,'y',6);
  b.rod('mint2',.24,.53,0,.035,.045,.1,'y',12);b.ball('mint',.25,.59,0,.06,.05,.06);b.rod('gold',.302,.59,0,.047,.047,.02,'x',16);b.rod('lamp',.312,.59,0,.038,.038,.018,'x',16);
  b.rod('chrome',.225,.6,0,.011,.011,.4,'z',8);for(const s of[-1,1]){b.rod('cream',.225,.6,s*.185,.018,.018,.09,'z',10);b.rod('chrome',.262,.595,s*.16,.005,.005,.09,'z',6);b.rod('chrome',.2,.66,s*.13,.004,.004,.1,'y',6);b.rod('chrome',.2,.715,s*.13,.026,.026,.01,'x',12)}
  b.ball('mint',.3,.165,0,.135,.075,.06,-.1);b.rod('chrome',.285,.2,0,.018,.018,.16,'y',8);b.rod('chrome',-.27,.1,-.08,.02,.024,.2,'x',10);b.box('red',-.39,.27,0,.02,.04,.05)},
 train(b){
  b.rod('green',.08,.27,0,.115,.115,.42,'x',20);b.rod('black',.335,.27,0,.122,.122,.11,'x',20);b.rod('gold',.394,.27,0,.1,.1,.01,'x',18);b.rod('black',.4,.27,0,.085,.085,.014,'x',18);b.rod('gold',.41,.27,0,.028,.028,.02,'x',12);for(const x of[-.08,.04,.16,.275])b.rod('gold',x,.27,0,.119,.119,.012,'x',20);
  b.rod('black',.33,.44,0,.035,.045,.13,'y',14);b.rod('black',.33,.525,0,.045,.078,.06,'y',14);b.rod('gold',.33,.558,0,.082,.082,.012,'y',16);b.rod('green2',.1,.4,0,.045,.045,.07,'y',14);b.ball('gold',.1,.44,0,.047,.035,.047);b.rod('gold',-.02,.41,0,.018,.014,.09,'y',10);
  b.box('gold',.41,.43,0,.06,.02,.05);b.rod('gold',.43,.47,0,.043,.043,.06,'x',14);b.rod('lamp',.462,.47,0,.034,.034,.01,'x',14);
  b.box('green',-.2,.3,0,.17,.27,.27);for(const s of[-1,1]){b.box('glass',-.2,.365,s*.137,.1,.085,.006);b.box('gold',-.2,.365,s*.135,.118,.103,.004);b.box('gold',.08,.33,s*.125,.42,.01,.01);b.box('black',.1,.155,s*.13,.5,.02,.03);b.box('gold',.02,.1,s*.158,.3,.016,.012);b.rod('green',.31,.14,s*.14,.04,.04,.1,'x',12);b.rod('gold',.365,.14,s*.14,.03,.03,.012,'x',12)}
  b.body('black',[[-.31,.43,.445,.3],[-.29,.43,.465,.33],[-.11,.43,.465,.33],[-.09,.43,.445,.3]],.5);b.box('black',.02,.14,0,.8,.045,.18);
  b.box('green',-.4,.25,0,.18,.17,.26);b.box('gold',-.4,.335,0,.186,.012,.266);b.ball('coal',-.4,.335,0,.08,.05,.11);for(const s of[-1,1])b.box('gold',-.4,.25,s*.132,.13,.008,.004);
  b.box('red',.43,.15,0,.03,.06,.29);for(const s of[-1,1])b.rod('gold',.455,.155,s*.115,.028,.028,.04,'x',12);for(let k=-4;k<=4;k++)b.box('red',.478-Math.abs(k)*.008,.075,k*.03,.017,.13,.014,[0,0,.62])}
};
const AX={bus:[[-.3,.075,.3,.045],[.3,.075,.3,.045]],taxi:[[-.29,.075,.31,.05],[.29,.075,.31,.05]],tuktuk:[[-.25,.075,.32,.045],[.37,.075,0,.05,1]],scooter:[[-.25,.09,0,.055,1],[.31,.09,0,.055,1]],train:[[-.44,.05,.22,.03],[-.36,.05,.22,.03],[-.17,.092,.27,.03],[.03,.092,.27,.03],[.21,.092,.27,.03],[.37,.055,.24,.03]]};
const TRIM={bus:['tyre','grey','chrome'],taxi:['tyre','cream','gold'],tuktuk:['tyre','gold','chrome'],scooter:['tyre','mint','gold'],train:['gold','red','gold'],express:['tyre','chrome','gold']};
const SIZE={bus:.76,taxi:.74,tuktuk:.72,scooter:.74,train:.8,express:.76};
const OF={'🚌':'bus','🚕':'taxi','🛺':'tuktuk','🏍️':'scooter','🚂':'train'};
const kindOf=(tok,slug)=>slug==='ascendant-tuk-tuk-express'?'express':slug?null:OF[tok]||null;
const store=()=>{const s=S3;if(s.VEH)return s.VEH;const c=document.createElement('canvas');c.width=KEY.length*8;c.height=8;const x=c.getContext('2d');KEY.forEach((k,i)=>{x.fillStyle=COL[k];x.fillRect(i*8,0,8,8)});return s.VEH={mat:mat('#ffffff',{spec:.55,em:.1,tex:texFrom(c)}),geo:{}}};
function parts(kind){const V=store();if(V.geo[kind])return V.geo[kind];const b=maker();kind==='express'?BUILD.bus(b,true):BUILD[kind](b);const A=AX[kind==='express'?'bus':kind];return V.geo[kind]={body:b.done(),tris:b.count(),axles:A.map(([x,r,track,w,one])=>({x,r,geo:axle(r,track,w,...TRIM[kind],kind==='train'?8:5,!!one)}))}}
let board=false;{const _b=buildBoard;buildBoard=function(){board=true;try{return _b.apply(this,arguments)}finally{board=false}}}
{const _m=tokenModel;tokenModel=function(tok,col,slug){const kind=board?kindOf(tok,slug):null;if(!kind)return _m.apply(this,arguments);
 const geo=S3.geo,V=store(),P=parts(kind),t=new Node(),m=new Node(),car=new Node().sc(SIZE[kind]);t.add(m);t.m=m;t.ill=1;t.car=car;t.kind=kind;
 t.add(N(geo.plane,S3.blob,0,.012,0).sc(.66,1,.42));t.add(N(geo.torus,mat(col,{spec:.5,em:.35}),0,.012,0).sc(.24,.24,.015).rot(Math.PI/2,0,0));
 car.add(N(P.body,V.mat));t.axles=P.axles.map(a=>{const n=N(a.geo,V.mat,a.x,a.r,0);car.add(n);return{n,r:a.r*SIZE[kind]}});m.add(car);t.sh=S3.shadow(0,0,.26,t,.008);t.add(t.sh);return t}}
/* every frame: level on the ground, and wheels that turn with the distance covered */
function roll(){if(!G||!S3||!G.players)return;for(const p of G.players){const t=tok3[p.id];if(!t||!t.car)continue;
 if(!t.moving){t.p[1]=0;const lean=t.kind==='scooter'?.2:.02;t.m.r=[Math.max(-lean,Math.min(lean,t.m.r[0])),0,0]}
 const w=t.was,y=t.r[1];t.was=[t.p[0],t.p[2]];if(!w||t.moving)continue;const d=(t.p[0]-w[0])*Math.cos(y)-(t.p[2]-w[1])*Math.sin(y);if(Math.abs(d)>1e-5&&S3.mover===p.id)for(const a of t.axles)a.n.r=[0,0,a.n.r[2]-d/(a.r*(t.s[0]||1))]}}
// A die at rest never hides the token that is moving: it leaves when it lies on the token or between it and the camera.
function clearDice(){const t=S3&&S3.mover!=null&&tok3[S3.mover];if(!t||t.moving)return;const a=[t.p[0],t.p[1]+.2,t.p[2]],e=CAMV.pos,v=[0,1,2].map(k=>e[k]-a[k]),l=Math.hypot(...v)||1;for(const d of[...S3.dice,S3.sdie]){if(!d||!d.visible)continue;const w=[0,1,2].map(k=>d.p[k]-a[k]),s=(w[0]*v[0]+w[1]*v[1]+w[2]*v[2])/l,off=Math.sqrt(Math.max(0,w[0]**2+w[1]**2+w[2]**2-s*s));if(off<.8&&s>-.8){d.visible=false;if(d.sh)d.sh.visible=false}}}
{const _d=drawScene;drawScene=function(){try{roll();clearDice()}catch(e){}return _d.apply(this,arguments)}}
window.SkylineVehicles=Object.freeze({kindOf,parts,kinds:[...Object.keys(BUILD),'express']});
})();
