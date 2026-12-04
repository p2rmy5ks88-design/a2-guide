/* Skyline Tramline 🚋 (Career Board 4, owner decision 4 Dec 2026; replaces Skyline Dominion).
   The classic board and rules. The inner road becomes a working tram loop with a stop on each side, at the four
   transit squares. Land on a stop and you may pay a fare to ride to the next stop; before you choose, the game
   shows the street you will step off onto (the first street after the next stop), whether it is for sale and any
   rent due. One ride per turn, and no payday for the ride, even past Start.
   The tram, rails, platforms, doors and wheels are objects in the classic 3D scene; the camera follows the tram.
   Active when G.set.layout === 'tramline'. */
(function(){'use strict';
if(typeof SQ==='undefined'||typeof RAILS==='undefined'||window.SkylineTramline)return;
const STOPS=RAILS.slice(),FARE=50;
const on=()=>typeof G!=='undefined'&&!!G&&G.set&&G.set.layout==='tramline';
const nextStop=i=>STOPS[(STOPS.indexOf(i)+1)%STOPS.length];
function exitOf(stop){const n=nextStop(stop);for(let k=1;k<40;k++){const j=(n+k)%40;if(SQ[j].t==='prop')return j}return n}
let rodeKey='';const turnKey=()=>G.masteryId+':'+G.round+':'+G.turn;
// What the rider will find at the exit street.
function preview(p,stop,d){const ex=exitOf(stop),o=G.own[ex],s=SQ[ex];let status,cost=0,kind;
 if(o.o<0){status=`For sale · ${fmt(s.p)}`;kind='sale'}
 else if(o.o===p.id){status='Your street';kind='mine'}
 else if(o.m){status='Mortgaged · no rent';kind='free'}
 else{cost=rentFor(ex,(d&&d[0]+d[1])||7);status=`Rent due · ${fmt(cost)} to ${P(o.o).name}`;kind='rent'}
 return{stop,next:nextStop(stop),exit:ex,status,cost,kind}}
// A pulsing ring on the exit street while the rider decides.
let ring=null;function showExit(i){if(typeof S3==='undefined'||!S3||!S3.geo)return;if(!ring){ring=N(S3.geo.torus,mat('#3ee08f',{em:1,unlit:1}),0,.04,0);ROOT.add(ring)}
 const r=rect(i);ring.at(wx(r.x+r.w/2),.04,wz(r.y+r.h/2));ring.visible=true;ring.base=.32}
function hideExit(){if(ring)ring.visible=false}
async function decide(p,v){
 if(p.ai){const s=SQ[v.exit];return v.kind==='sale'&&p.cash>=FARE+s.p+120}
 if(FAST)return false;
 showExit(v.exit);try{camFollow(v.exit,500)}catch(e){}
 const k=await modal({cls:'tram-ride',html:`<div class="mh">🚋 Tram stop</div>
  <div class="mtxt" style="text-align:left;line-height:1.5">Ride to <b>${esc(SQ[v.next].n||'the next stop')}</b> for <b>${fmt(FARE)}</b>?<br>
  You step off at <b>${esc(SQ[v.exit].n)}</b><br><span style="opacity:.85">${esc(v.status)}</span><br>
  <small style="opacity:.7">One ride per turn · no payday for the ride</small></div>`,
  btns:[{k:'ride',label:`🚋 Ride · ${fmt(FARE)}`,primary:true},{k:'stay',label:'Stay here'}],tdef:'stay'});
 hideExit();return k==='ride'}
if(typeof land==='function'){const _land=land;land=async function(p,d,o2){const r=await _land.apply(this,arguments);
 try{if(on()&&p&&!p.bankrupt&&!p.inJail&&STOPS.includes(p.pos)&&rodeKey!==turnKey()&&p.cash>=FARE&&!G.over){
   const v=preview(p,p.pos,d);if(await decide(p,v)){rodeKey=turnKey();await pay(p,FARE,null,'fee');if(p.bankrupt)return r;
    p.tramRides=(p.tramRides||0)+1;if(typeof log==='function')log(`🚋 ${p.name} rode the tram to ${SQ[v.next].n} and stepped off at ${SQ[v.exit].n}`);
    if(!FAST)try{toast(`🚋 ${p.name} takes the tram`)}catch(e){}
    await ride(p,v.stop,v.next,v.exit);p.pos=v.exit;renderRoster();await land(p,d,o2)}}}catch(e){console.warn('tramline',e)}
 return r}}

/* ---------- the 3D tram loop ---------- */
let built=false,tram=null,rails=null,platforms=[],busHidden=false;const T={};
const pt=t=>roadPt(((t%1)+1)%1);
function tOf(i){const r=rect(i),s=sideOf(i),c=s%2?r.y+r.h/2:r.x+r.w/2,X=s===0?c:s===1?310:s===2?c:790,Y=s===0?790:s===1?c:s===2?310:c;let best=0,bd=1e9;
 for(let k=0;k<720;k++){const q=pt(k/720),dd=Math.hypot(q[0]-X,q[1]-Y);if(dd<bd){bd=dd;best=k/720}}return best}
function build(){if(built||typeof S3==='undefined'||!S3||!S3.geo)return;built=true;const geo=S3.geo;
 rails=new Node();const steel=mat('#8a8f98',{spec:.8}),tie=mat('#5a4330',{spec:.1}),N0=144;
 for(let k=0;k<N0;k++){const a=pt(k/N0),b=pt((k+1)/N0),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,ang=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1])*U+.004,nx=Math.sin(ang),nz=Math.cos(ang);
  [-1,1].forEach(sd=>rails.add(N(geo.box,steel,wx(mx)+nx*sd*.055,.012,wz(mz)+nz*sd*.055).sc(L,.014,.012).rot(0,ang,0)));
  if(k%2===0)rails.add(N(geo.box,tie,wx(mx),.005,wz(mz)).sc(.03,.008,.17).rot(0,ang,0))}
 ROOT.add(rails);
 STOPS.forEach((i,k)=>{T[i]=tOf(i);const q=pt(T[i]),q2=pt(T[i]+.002),ang=Math.atan2(-(q2[1]-q[1]),q2[0]-q[0]);const cx=q[0]-550,cz=q[1]-550,l=Math.hypot(cx,cz)||1,out=.3;
  const pf=new Node().at(wx(q[0])+cx/l*out,0,wz(q[1])+cz/l*out);pf.r=[0,ang,0];
  pf.add(N(geo.box,mat('#d9d2c3'),0,.03,0).sc(.72,.06,.16),N(geo.box,mat('#f2b632',{spec:.4}),0,.062,-.07).sc(.72,.006,.02));
  [-.28,.28].forEach(x=>pf.add(N(geo.cyl8,mat('#2b2f36'),x,.2,.04).sc(.012,.3,.012)));
  pf.add(N(geo.box,mat('#1e6b4f',{spec:.3}),0,.36,.02).sc(.7,.025,.2));
  const sign=texFrom(cnv(256,64,c=>{c.fillStyle='#1e6b4f';c.fillRect(0,0,256,64);c.fillStyle='#ffe9a8';c.font=`800 30px ${FB}`;c.textAlign='center';c.textBaseline='middle';c.fillText('🚋 '+(SQ[i].n||'STOP').toUpperCase().slice(0,14),128,34)}));
  pf.add(N(geo.box,mat('#ffffff',{tex:sign}),0,.27,.05).sc(.42,.1,.01));
  [-.18,0,.18].forEach(x=>pf.add(N(geo.box,mat('#8a5a32'),x,.08,.03).sc(.12,.03,.05)));
  ROOT.add(pf);platforms.push(pf)});
 tram=new Node();tram.doors=[];tram.wheels=[];
 const cream=mat('#f3e6c8',{spec:.35}),red=mat('#b3262d',{spec:.4}),glass=mat('#2a3a4a',{spec:.9}),roof=mat('#7b8088',{spec:.5}),dark=mat('#1d1f24');
 [-.27,.27].forEach((cx,ci)=>{const car=new Node().at(cx,0,0);
  car.add(N(geo.box,red,0,.075,0).sc(.5,.06,.2),N(geo.box,cream,0,.15,0).sc(.5,.1,.2),N(geo.box,glass,0,.165,0).sc(.44,.05,.206),N(geo.box,roof,0,.215,0).sc(.48,.025,.18));
  [-.17,.17].forEach(x=>[-1,1].forEach(z=>{const w=N(geo.cyl,dark,x,.04,z*.09).sc(.034,.02,.034).rot(Math.PI/2,0,0);car.add(w);tram.wheels.push(w)}));
  [-1,1].forEach(z=>{[-1,1].forEach(side=>{const d=N(geo.box,mat('#d9a93a',{spec:.5}),side*.04,.13,z*.103).sc(.075,.13,.008);d.side=side;d.base=side*.04;car.add(d);tram.doors.push(d)})});
  if(ci===1){car.add(N(geo.sph,mat('#fff6c8',{em:1,unlit:1}),.25,.11,0).sc(.025));car.add(N(geo.box,dark,0,.25,0).sc(.04,.04,.02),N(geo.box,dark,.04,.28,0).sc(.16,.006,.006).rot(0,0,.4))}
  else car.add(N(geo.sph,mat('#ff4040',{em:1,unlit:1}),-.25,.11,0).sc(.02));
  tram.add(car)});
  tram.add(N(geo.box,dark,0,.11,0).sc(.05,.1,.16));
 // Headlight beam on the road ahead.
 const beamTex=texFrom(cnv(64,64,c=>{const g=c.createLinearGradient(0,0,64,0);g.addColorStop(0,'rgba(255,246,200,.85)');g.addColorStop(1,'rgba(255,240,180,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,26);c.lineTo(64,6);c.lineTo(64,58);c.lineTo(0,38);c.closePath();c.fill()}));
 tram.beamMat=mat('#ffffff',{tex:beamTex,a:.6,blend:1,unlit:1,layer:2});tram.add(N(geo.plane,tram.beamMat,.82,.012,0).sc(.55,1,.34));
 ROOT.add(tram);tram.open=0;idle.at=0;place(T[STOPS[0]],dirBetween(T[STOPS[0]],T[STOPS[1]]));}
function dirBetween(a,b){const f=((b-a)%1+1)%1;return f<=.5?1:-1}
function place(t,dir){const q=pt(t),q2=pt(t+.002*dir);tram.at(wx(q[0]),0,wz(q[1]));tram.r=[0,Math.atan2(-(q2[1]-q[1]),q2[0]-q[0]),0];tram.t=t;tram.dir=dir}
function doors(v){tram.open=v;tram.doors.forEach(d=>{d.p[0]=d.base+d.side*.05*v})}
let ctrl=false;const idle={leg:0,at:0,phase:'dwell',from:0,to:0,u:0};
function stepIdle(dt){if(ctrl)return;idle.at+=dt;
 if(idle.phase==='dwell'){doors(Math.min(1,tram.open+dt*2));if(idle.at>3){idle.phase='go';idle.at=0;const a=STOPS[idle.leg%4],b=STOPS[(idle.leg+1)%4];idle.from=T[a];idle.to=T[b];idle.dir=dirBetween(idle.from,idle.to);doors(0)}}
 else{const span=((idle.to-idle.from)*idle.dir%1+1)%1,u=Math.min(1,idle.at/6),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;place(idle.from+idle.dir*span*e,idle.dir);spin(dt*(1-Math.abs(.5-u)));
  if(u>=1){idle.phase='dwell';idle.at=0;idle.leg++}}}
const sparks=[];function spark(){if(!tram||typeof S3==='undefined')return;const yaw=tram.r[1],c=Math.cos(yaw),sn=Math.sin(yaw),lx=.31,ly=.3;
 for(let q=0;q<2;q++){const m=mat(Math.random()<.5?'#bfe6ff':'#ffffff',{em:1,unlit:1}),n=N(S3.geo.sph,m,tram.p[0]+c*lx,ly,tram.p[2]-sn*lx).sc(.012);ROOT.add(n);sparks.push({n,v:[(Math.random()-.5)*.8,.4+Math.random()*.5,(Math.random()-.5)*.8],t:0})}}
function stepSparks(dt){for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.t+=dt;if(s.t>.45){s.n.parent&&s.n.parent.remove(s.n);sparks.splice(i,1);continue}s.v[1]-=3*dt;s.n.p=[s.n.p[0]+s.v[0]*dt,s.n.p[1]+s.v[1]*dt,s.n.p[2]+s.v[2]*dt];const k=.012*(1-s.t/.45);s.n.s=[k,k,k]}}
function spin(k){tram.wheels.forEach(w=>{w.r=[Math.PI/2,w.r[1]+k*14,0]})}
async function ride(p,from,to,exit){if(FAST||!S3||!GL)return;build();ctrl=true;const tA=T[from],tB=T[to],dir=dirBetween(tA,tB),span=((tB-tA)*dir%1+1)%1;
 try{
  // The tram brakes into the platform.
  await tween(800,u=>{place(tA-dir*.06*(1-u),dir);spin(.02*(1-u))},u=>1-Math.pow(1-u,3));camT.look=[tram.p[0],0,tram.p[2]];camT.L=Math.min(camT.L,10.5);
  await tween(360,u=>doors(u));
  const tk=tok3[p.id];if(tk){const s0=tk.p.slice(),s1=[tram.p[0],.12,tram.p[2]];await tween(420,u=>{tk.p=[s0[0]+(s1[0]-s0[0])*u,s0[1]+(s1[1]-s0[1])*u+Math.sin(Math.PI*u)*.25,s0[2]+(s1[2]-s0[2])*u]});tk.visible=false}
  try{sfx('tap')}catch(e){}await tween(300,u=>doors(1-u));
  // The camera follows the tram through the bend.
  try{sfx('card')}catch(e){}
  await tween(2600,u=>{place(tA+dir*span*u,dir);spin(.05);if(Math.random()<.45)spark();tram.beamMat.a=.85;camT.look=[tram.p[0],0,tram.p[2]]},u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2);
  await tween(360,u=>doors(u));
  if(tk){tk.p=[tram.p[0],.12,tram.p[2]];tk.visible=true}
  p.pos=exit;camFollow(exit,700);await placeToken(p,true);
  await tween(300,u=>doors(1-u));
 }finally{ctrl=false;idle.phase='dwell';idle.at=0;idle.leg=STOPS.indexOf(to)}}
let wasOn=false;
function redrawBoard(){try{if(S3&&S3.boardCanvas){drawBoard(S3.boardCanvas.getContext('2d'));texUpdate(S3.boardTex)}}catch(e){}}
function step(dt){const want=on();if(want!==wasOn){wasOn=want;redrawBoard()}if(!want){if(tram){tram.visible=false;rails.visible=false;platforms.forEach(x=>x.visible=false)}if(busHidden&&S3&&S3.buses){S3.buses.forEach(b=>b.n.visible=true);busHidden=false}return}
 build();if(!tram)return;tram.visible=rails.visible=true;stepSparks(dt);if(ring&&ring.visible){const k=ring.base*(1+.12*Math.sin(performance.now()*.008));ring.s=[k,.25,k]}tram.beamMat.a+=((ctrl?.85:.45)-tram.beamMat.a)*Math.min(1,dt*3);platforms.forEach(x=>x.visible=true);
 if(S3.buses&&!busHidden){S3.buses.forEach(b=>b.n.visible=false);busHidden=true}stepIdle(dt)}
if(typeof updateCity==='function'){const _u=updateCity;updateCity=function(dt,time){const r=_u.apply(this,arguments);try{step(dt)}catch(e){}return r}}
// Print the stops on the board: a green TRAM STOP ribbon on the inner edge of each transit square.
if(typeof drawBoard==='function'){const _d=drawBoard;drawBoard=function(ctx){const r=_d.apply(this,arguments);try{if(on())STOPS.forEach(i=>{const R=rect(i),s=sideOf(i),cx=R.x+R.w/2,cy=R.y+R.h/2;
  ctx.save();ctx.translate(cx,cy);ctx.rotate([0,Math.PI/2,Math.PI,-Math.PI/2][s]);const h=R.h>R.w?R.h:R.w,w=R.h>R.w?R.w:R.h;
  ctx.translate(0,-(s%2?R.w:R.h)/2-14);ctx.fillStyle='#1e6b4f';ctx.beginPath();ctx.roundRect?ctx.roundRect(-38,-9,76,18,9):ctx.rect(-38,-9,76,18);ctx.fill();
  ctx.fillStyle='#ffe9a8';ctx.font=`800 11px ${FB}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('🚋 TRAM STOP',0,1);ctx.restore()})}catch(e){}return r}}
window.SkylineTramline=Object.freeze({STOPS,FARE,nextStop,exitOf,preview,stationT:()=>({...T}),tramState:()=>tram?{t:+tram.t.toFixed(3),open:tram.open,visible:tram.visible,ctrl}:null});
})();
