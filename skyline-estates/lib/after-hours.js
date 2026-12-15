/* Skyline After Hours 🌙 (Career Board 3, owner decision 4 Dec 2026; replaces Crossroads Capital).
   The classic board and rules. lib/ventures-scatter.js lays the streets out so each side has one marked pair of
   neighbouring streets in two different colours (8–9, 17–18, 28–29, 38–39). Own both streets of a pair and a
   Night Market opens behind them: awnings unfold and warm string lights switch on.
   Rule: the first time each round a rival pays rent at one of your markets, the city pays you a bonus of 15% of
   that rent; the rival pays normal rent. At most one bonus per owner per round.
   Active when G.set.layout === 'afterhours'. The markets are real objects in the classic 3D scene. */
(function(){'use strict';
if(typeof SQ==='undefined'||window.SkylineAfterHours)return;
const PAIRS=[[8,9],[17,18],[28,29],[38,39]],RATE=.15;
const on=()=>typeof G!=='undefined'&&!!G&&G.set&&G.set.layout==='afterhours';
function ownerOf(k){if(!on())return -1;const [a,b]=PAIRS[k],A=G.own[a],B=G.own[b];return A&&B&&A.o>=0&&A.o===B.o&&!A.m&&!B.m&&!(P(A.o)||{}).bankrupt?A.o:-1}
function markets(){return PAIRS.map((pair,k)=>({pair,owner:ownerOf(k)}))}
const marketAt=i=>PAIRS.findIndex(p=>p.includes(i));
// One bonus per owner per round (kept per match; a resumed match may pay one extra in the round it resumes).
const paid=new Map();
if(typeof pay==='function'){const _pay=pay;pay=async function(p,amt,to,kind){const r=await _pay.apply(this,arguments);
 try{if(on()&&kind==='rent'&&p&&to&&amt>0&&!to.bankrupt){const k=marketAt(p.pos);if(k>=0&&ownerOf(k)===to.id){const key=G.masteryId+':'+to.id;
   if(paid.get(key)!==G.round){paid.set(key,G.round);const bonus=Math.max(1,Math.round(amt*RATE));
    if(typeof log==='function')log(`🌙 Night Market bonus: the city paid ${to.name} ${fmt(bonus)}`);
    if(!FAST){try{toast(`🌙 Night Market! ${to.name} +${fmt(bonus)} from the city`)}catch(e){}try{sfx('coin')}catch(e){}try{if(typeof isLocalHuman==='function'&&isLocalHuman(to))SkylineFeel.haptic('success')}catch(e){}flare(k)}
    await collect(to,bonus)}}}}catch(e){}
 return r}}

/* ---------- the 3D Night Markets ---------- */
let built=false,nodes=[],lastKey='';
const AW=[['#e23b2e','#fff4e0'],['#2e6fd6','#fff4e0'],['#f2b632','#3a2410'],['#2fbf5d','#fff4e0']];
// Board px for a point on side s: `along` follows the side, `depth` is the distance in from the board edge.
function bp(s,along,depth){return s===0?[along,1100-depth]:s===1?[depth,along]:s===2?[along,depth]:[1100-depth,along]}
function stripeTex(a,b){return texFrom(cnv(64,64,c=>{for(let k=0;k<8;k++){c.fillStyle=k%2?b:a;c.fillRect(k*8,0,8,64)}c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,54,64,10)}))}
let glowT=null;const glowTex=()=>glowT||(glowT=texFrom(cnv(64,64,c=>{const g=c.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(255,214,140,.95)');g.addColorStop(.45,'rgba(255,170,80,.45)');g.addColorStop(1,'rgba(255,150,60,0)');c.fillStyle=g;c.fillRect(0,0,64,64)})));
function build(){if(built||typeof S3==='undefined'||!S3||!S3.geo)return;built=true;const geo=S3.geo,M=S3.M;
 PAIRS.forEach(([a,b],k)=>{const s=sideOf(a),ra=rect(a),rb=rect(b),ca=s%2?ra.y+ra.h/2:ra.x+ra.w/2,cb=s%2?rb.y+rb.h/2:rb.x+rb.w/2,mid=(ca+cb)/2,yaw=-s*Math.PI/2;
  const g=new Node();g.visible=false;g.open=0;g.k=k;g.awnings=[];g.bulbs=[];g.bulbMats=[];
  const [X,Y]=bp(s,mid,246);g.at(wx(X),0,wz(Y));g.r=[0,yaw,0];g.s=[1.3,1.3,1.3];
  const wood=mat('#7a4f2a',{spec:.1}),post=mat('#3b3b44',{spec:.3});
  [-1,1].forEach((d,q)=>{const st=new Node().at(d*.24,0,0);const tex=stripeTex(...AW[(k+q)%AW.length]);
   st.add(N(geo.box,wood,0,.06,0).sc(.3,.12,.16),N(geo.box,mat('#f4e2bf'),0,.125,0).sc(.32,.012,.18));
   [[-.15,-.08],[.15,-.08],[-.15,.08],[.15,.08]].forEach(([x,z])=>st.add(N(geo.box,post,x,.14,z).sc(.012,.28,.012)));
   // little goods on the counter
   for(let n=0;n<3;n++)st.add(N(geo.sph,mat(['#ff8a3d','#ffd34d','#7bd389','#ff5d73'][(n+k+q)%4],{spec:.4}),-.09+n*.09,.15,.02).sc(.03));
   const aw=new Node().at(0,.29,.02);aw.add(N(geo.box,mat('#ffffff',{tex}),0,0,0).sc(.36,.016,.24).rot(-.28,0,0));aw.s=[1,.01,1];st.add(aw);g.awnings.push(aw);
   const lamp=mat('#ffd27a',{em:0,unlit:1});st.add(N(geo.sph,lamp,0,.24,.0).sc(.022));g.bulbMats.push(lamp);
   g.add(st)});
  // String lights between two poles across the pair
  [-1,1].forEach(d=>g.add(N(geo.cyl8,post,d*.56,.2,-.04).sc(.01,.4,.01)));
  for(let n=0;n<=10;n++){const t=n/10,x=-.56+t*1.12,y=.4-Math.sin(Math.PI*t)*.09;const m=mat(['#ffd27a','#ffb35c','#fff1c4'][n%3],{em:0,unlit:1});g.bulbMats.push(m);const bulb=N(geo.sph,m,x,y,-.04).sc(.016);g.add(bulb);g.bulbs.push(bulb)}
  // A pennant in the owner's colour
  const flagMat=mat('#ffffff');g.flagMat=flagMat;g.add(N(geo.cyl8,post,.62,.24,.06).sc(.008,.48,.008),N(geo.box,flagMat,.68,.43,.06).sc(.12,.07,.01));
  // A warm pool of light on the ground under the market.
  g.glowMat=mat('#ffffff',{tex:glowTex(),a:0,blend:1,unlit:1,layer:2});g.add(N(geo.plane,g.glowMat,0,.012,0).sc(1.7,1,.9));
  ROOT.add(g);nodes.push(g)});}
function sync(){if(!on()){nodes.forEach(n=>n.visible=false);lastKey='';return}build();const ms=markets(),key=ms.map(m=>m.owner).join(',');
 if(key!==lastKey){const before=lastKey.split(',');lastKey=key;ms.forEach((m,k)=>{const n=nodes[k];if(!n)return;
  if(m.owner>=0){n.visible=true;n.flagMat.c=hex(P(m.owner).col);if(before[k]!==String(m.owner)){n.open=0;if(!FAST&&G.round>0){try{toast(`🌙 ${P(m.owner).name} opened a Night Market!`)}catch(e){}if(typeof isLocalHuman==='function'&&isLocalHuman(P(m.owner))){try{SkylineFeel.haptic('success')}catch(e){}}}}}
  else{n.visible=false;n.open=0}})}}
const flares=[],lanterns=[];
function flare(k){flares.push({k,t:0});const g=nodes[k];if(!g||typeof S3==='undefined'||!S3)return;
 for(let q=0;q<7;q++){const m=mat(['#ffb04a','#ff8a3d','#ffd27a'][q%3],{em:1,unlit:1,a:.99,blend:1}),n=new Node();n.add(N(S3.geo.box,m,0,0,0).sc(.05,.07,.05),N(S3.geo.box,mat('#7a3b12',{a:.99,blend:1}),0,.04,0).sc(.055,.008,.055));
  const a=q/7*Math.PI*2,x=g.p[0]+Math.cos(a)*.35,z=g.p[2]+Math.sin(a)*.25;ROOT.add(n);lanterns.push({n,m,x,z,t:-q*.12,ph:q*1.3})}}
function step(dt,time){if(!nodes.length&&!on())return;sync();
 nodes.forEach(n=>{if(!n.visible)return;n.open=Math.min(1,n.open+dt*.9);const u=n.open,ease=1-Math.pow(1-u,3);
  n.awnings.forEach((a,q)=>{const v=Math.min(1,Math.max(0,ease*1.4-q*.3));a.s=[1,Math.max(.01,v),1];a.r=[(1-v)*-1.2,0,0]});
  const lights=Math.max(0,(u-.45)/.55),f=flares.find(x=>x.k===n.k),boost=f?Math.max(0,1-f.t):0,L=n.bulbMats.length;
  // The string lights switch on one by one, then twinkle.
  n.bulbMats.forEach((m,q)=>{const on=Math.min(1,Math.max(0,lights*1.6-q/L));m.em=on*(.6+.4*Math.sin(time*3+q*1.7))+boost*.8});
  n.bulbs.forEach((b,q)=>{const on=Math.min(1,Math.max(0,lights*1.6-(q+2)/L)),s=.024*(on>0?on*(1+boost*.8):0.001);b.s=[s,s,s]});
  n.glowMat.a=Math.min(.99,lights*(.55+.08*Math.sin(time*2.2+n.k))+boost*.4)});
 // Sky lanterns drift up from a market when its owner is paid a bonus.
 for(let i=lanterns.length-1;i>=0;i--){const l=lanterns[i];l.t+=dt;const u=l.t/3.2;if(u>=1){l.n.parent&&l.n.parent.remove(l.n);lanterns.splice(i,1);continue}
  l.n.p=[l.x+Math.sin(l.t*1.6+l.ph)*.08,.25+l.t*.55,l.z+Math.cos(l.t*1.3+l.ph)*.06];l.m.a=Math.min(.99,(1-u)*1.4);l.m.em=.8+.2*Math.sin(l.t*9+l.ph)}
 for(let i=flares.length-1;i>=0;i--){flares[i].t+=dt*.8;if(flares[i].t>=1)flares.splice(i,1)}}
if(typeof updateCity==='function'){const _u=updateCity;updateCity=function(dt,time){const r=_u.apply(this,arguments);try{step(dt,time)}catch(e){}return r}}
// Mark the market pairs on the printed board: a gold bracket along the inner edge joining the two streets,
// with a crescent moon badge in the middle.
function inner(i){const r=rect(i),s=sideOf(i);return s===0?[r.x+r.w/2,r.y+6]:s===1?[r.x+r.w-6,r.y+r.h/2]:s===2?[r.x+r.w/2,r.y+r.h-6]:[r.x+6,r.y+r.h/2]}
if(typeof drawBoard==='function'){const _d=drawBoard;drawBoard=function(ctx){const r=_d.apply(this,arguments);try{if(on()){PAIRS.forEach(([a,b])=>{const A=inner(a),B=inner(b),m=[(A[0]+B[0])/2,(A[1]+B[1])/2];
  ctx.save();ctx.strokeStyle='#d9a93a';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.stroke();
  ctx.fillStyle='#14234a';ctx.beginPath();ctx.arc(m[0],m[1],13,0,7);ctx.fill();ctx.strokeStyle='#d9a93a';ctx.lineWidth=2.5;ctx.stroke();
  ctx.fillStyle='#ffd77a';ctx.beginPath();ctx.arc(m[0]-1.5,m[1],7.5,0,7);ctx.fill();ctx.fillStyle='#14234a';ctx.beginPath();ctx.arc(m[0]+2.5,m[1]-2,6.5,0,7);ctx.fill();ctx.restore()})}}catch(e){}return r}}
// The Career boards on the classic board (City Ventures, After Hours, Tramline) always use the Sapphire Marina
// skin (owner decision 4 Dec 2026); the player's own equipped skin is untouched for other matches.
const CAREER_SKIN=()=>typeof G!=='undefined'&&!!G&&G.set&&(['circuit','crossroads','dominion','empire','aurora','monsoon','ember','orbit','crown'].includes(G.set.career)||G.set.layout==='scatter')&&!G.over;
if(typeof boardSkin==='function'){const _b=boardSkin;boardSkin=function(){if(CAREER_SKIN()){const P=SURROUND_PREMIUM.find(x=>x.id==='sapphire');if(P&&P.board&&SKIN_ART.sapphire)return P}return _b.apply(this,arguments)}}
window.SkylineAfterHours=Object.freeze({PAIRS,RATE,markets,ownerOf,sync,nodes:()=>nodes.filter(n=>n.visible).length});
})();
