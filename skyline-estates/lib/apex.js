/* Skyline Apex 🏗️ (Career Board 5, owner decision 4 Dec 2026; replaces Crown Empire).
   The classic board and rules on Sapphire Marina, but the players build the centrepiece: the Grand Apex rises on
   the marina island in three stages, Podium → Tower → Crown.
   - The two tax squares become Civic Works. Landing there opens a sealed auction for the next stage (no tax).
   - To bid you need streets on at least two sides of the board, and you can hold only one stage.
   - Every eligible player bids in secret (at least the reserve). The highest bid wins and is paid now in Skyline
     Cash; ties go to the player who landed, then seat order after them.
   - Payout, disclosed up front: at match end a solvent stage holder receives their bid plus the stage bonus
     (Podium +150, Tower +250, Crown +400). It counts in net worth during the match and is added before the
     winner is decided. A bankrupt holder loses it; their section stays built.
   The 3D: a crane swings, the cable lowers the section, it locks with a flash, the holder's colour lights its tier
   and glows on the water; the Crown fires a beam. About 4 s, tap to skip. Active when G.set.layout === 'apex'. */
(function(){'use strict';
if(typeof SQ==='undefined'||window.SkylineApex)return;
const STAGES=[{name:'Podium',reserve:200,bonus:150},{name:'Tower',reserve:300,bonus:250},{name:'Crown',reserve:400,bonus:400}];
const CIVIC=SQ.map((s,i)=>s.t==='tax'?i:-1).filter(i=>i>=0);
const on=()=>typeof G!=='undefined'&&!!G&&G.set&&G.set.layout==='apex';
const holder=k=>G.players.find(p=>p.apexStage===k)||null;
const nextStage=()=>STAGES.findIndex((_,k)=>!holder(k));
const sides=p=>new Set(PROP_IDX.filter(i=>G.own[i].o===p.id).map(i=>Math.floor(i/10))).size;
const canBid=(p,k)=>!p.bankrupt&&p.apexStage==null&&sides(p)>=2&&p.cash>=STAGES[k].reserve;
const payout=p=>p.apexStage==null?0:p.apexBid+STAGES[p.apexStage].bonus;

/* ---------- rules ---------- */
function aiBid(p,k){const S=STAGES[k],spare=p.cash-320-S.reserve;if(spare<0)return 0;
 const lean={investor:.75,builder:.45,trader:.35}[p.style||p.aiStyle]||.5;return Math.round((S.reserve+Math.min(spare,S.bonus*2)*lean*(.6+Math.random()*.4))/10)*10}
async function humanBid(p,k,lander){const S=STAGES[k];let val=S.reserve;
 const key=await modal({cls:'apex-bid',html:`<div class="mh">🏗️ Civic Works · ${S.name}</div>
  <div class="mtxt" style="text-align:left;line-height:1.45">${p.name}, sealed bid for the <b>${S.name}</b> of the Grand Apex.<br>
  Reserve <b>${fmt(S.reserve)}</b>. Pay now; at match end, if you are still solvent, you get <b>your bid + ${fmt(S.bonus)}</b>.<br>
  <small style="opacity:.75">Bids are secret. One stage per player. ${lander===p?'You landed here, so you win ties.':''}</small></div>
  <label style="display:block;margin:10px 0 4px;font-weight:800">Your bid: <span id="apexVal">${fmt(val)}</span></label>
  <input id="apexRange" type="range" min="${S.reserve}" max="${Math.max(S.reserve,Math.floor(p.cash/10)*10)}" step="10" value="${S.reserve}" style="width:100%">`,
  btns:[{k:'bid',label:'🔒 Seal bid',primary:true},{k:'pass',label:'Pass'}],tdef:'pass',
  onMount:pn=>{const r=pn.querySelector('#apexRange'),o=pn.querySelector('#apexVal');r.oninput=()=>{val=+r.value;o.textContent=fmt(val)}}});
 return key==='bid'?val:0}
async function civic(p){const k=nextStage();
 if(k<0){if(!FAST)toast('🏗️ Civic Works: the Grand Apex is complete');return}
 const S=STAGES[k],seats=[...Array(G.players.length).keys()].map(j=>G.players[(p.id+j)%G.players.length]),eligible=seats.filter(q=>canBid(q,k));
 if(!eligible.length){if(!FAST)toast(`🏗️ Civic Works: nobody can bid for the ${S.name} yet (streets on two sides needed)`);log(`Civic Works: no eligible bidders for the ${S.name}`);return}
 if(!FAST)toast(`🏗️ Sealed auction for the ${S.name}`);
 await hardHat(p);
 const bids=[];for(const q of eligible){const b=q.ai?aiBid(q,k):await humanBid(q,k,p);if(b>=S.reserve&&b<=q.cash)bids.push({q,b})}
 if(!bids.length){log(`Civic Works: nobody bid for the ${S.name}`);if(!FAST)toast(`No bids for the ${S.name}`);return}
 // Highest wins; ties go to the lander, then seat order after them (bids is already in that order).
 const top=Math.max(...bids.map(x=>x.b)),win=bids.find(x=>x.b===top);
 log(`🏗️ ${S.name} bids: `+bids.map(x=>`${x.q.name} ${fmt(x.b)}`).join(', '));
 await reveal(S,bids,win);
 await pay(win.q,win.b,null,'fee');if(win.q.bankrupt)return;
 win.q.apexStage=k;win.q.apexBid=win.b;log(`🏗️ ${win.q.name} won the ${S.name} for ${fmt(win.b)} (payout at the end: ${fmt(win.b+S.bonus)})`);
 if(!FAST)toast(`🏗️ ${win.q.name} builds the ${S.name}!`);renderRoster();await lift(k,win.q);
 if(k===2)await toppingOut()}
// Topping out (owner decision 4 Dec 2026): when the Crown seats, fireworks rise from the marina and every
// stage holder still in the game receives a SC 25M ceremony bonus.
const CEREMONY=25;
async function toppingOut(){if(G.apexToppedOut)return;G.apexToppedOut=true;fireworks();log('🎆 Topping-out ceremony: every Apex stage holder receives '+fmt(CEREMONY));
 for(const q of G.players)if(q.apexStage!=null&&!q.bankrupt)await collect(q,CEREMONY)}
if(typeof land==='function'){const _land=land;land=async function(p,d,o2){if(on()&&p&&CIVIC.includes(p.pos)&&!p.inJail){try{await civic(p)}catch(e){console.warn('apex',e)}return}return _land.apply(this,arguments)}}
// Apex shadow (owner decision 4 Dec 2026): once the Crown is built, the Apex casts its shadow over one side of the
// board, moving one side each round. A rival who pays rent on a street in the shadow also pays the Crown holder an
// extra 10% of that rent.
const SHADOW=.1;
const shadeSide=()=>on()&&holder(2)?G.round%4:-1;
const inShade=i=>shadeSide()>=0&&SQ[i]&&SQ[i].t==='prop'&&Math.floor(i/10)===shadeSide();
if(typeof pay==='function'){const _pay=pay;pay=async function(p,amt,to,kind){const r=await _pay.apply(this,arguments);
 try{const h=holder(2);if(on()&&kind==='rent'&&h&&!h.bankrupt&&p&&p!==h&&!p.bankrupt&&amt>0&&inShade(p.pos)){const extra=Math.max(1,Math.round(amt*SHADOW));
  log(`🌗 Apex shadow: ${p.name} pays ${h.name} an extra ${fmt(extra)}`);if(!FAST)try{toast(`🌗 Apex shadow! +${fmt(extra)} to ${h.name}`)}catch(e){}await _pay(p,extra,h,'fee')}}catch(e){}
 return r}}
if(typeof netWorth==='function'){const _nw=netWorth;netWorth=function(p){const v=_nw.apply(this,arguments);return on()&&p&&!p.bankrupt&&!p.apexPaid?v+payout(p):v}}
if(typeof finish==='function'){const _f=finish;finish=async function(){try{if(on())for(const p of G.players)if(p.apexStage!=null&&!p.bankrupt&&!p.apexPaid){const v=payout(p);p.apexPaid=true;p.cash+=v;log(`🏗️ Grand Apex payout: ${p.name} receives ${fmt(v)}`)}}catch(e){}return _f.apply(this,arguments)}}
if(typeof renderRoster==='function'){const _rr=renderRoster;renderRoster=function(){const r=_rr.apply(this,arguments);try{if(on())G.players.forEach(p=>{const c=document.getElementById('pc'+p.id);if(!c||p.apexStage==null)return;let b=c.querySelector('.apexChip');if(!b){b=document.createElement('span');b.className='apexChip';c.append(b)}
 b.textContent='🏗️ '+STAGES[p.apexStage].name;b.title='Apex payout at the end: '+fmt(payout(p));if(getComputedStyle(c).position==='static')c.style.position='relative';Object.assign(b.style,{position:'absolute',right:'10px',bottom:'-7px',width:'auto',height:'auto',lineHeight:'1',whiteSpace:'nowrap',font:'800 9px system-ui',padding:'2px 6px',borderRadius:'999px',background:'#f2c14a',color:'#2a1c00',pointerEvents:'none',zIndex:'2'})})}catch(e){}return r}}

/* ---------- Civic Works on the printed board ---------- */
if(typeof drawBoard==='function'){const _d=drawBoard;drawBoard=function(ctx){const r=_d.apply(this,arguments);try{if(on())CIVIC.forEach(i=>{const R=rect(i),s=sideOf(i);
  const g=ctx.createLinearGradient(R.x,R.y,R.x+R.w,R.y+R.h);g.addColorStop(0,'#ffe08a');g.addColorStop(1,'#f2b632');ctx.fillStyle=g;ctx.fillRect(R.x+2,R.y+2,R.w-4,R.h-4);
  ctx.strokeStyle='#b8860b';ctx.lineWidth=3;ctx.strokeRect(R.x+4,R.y+4,R.w-8,R.h-8);
  ctx.save();ctx.translate(R.x+R.w/2,R.y+R.h/2);ctx.rotate([0,Math.PI/2,Math.PI,-Math.PI/2][s]);ctx.fillStyle='#2a1c00';ctx.textAlign='center';ctx.textBaseline='middle';
  // a yellow hard hat
  ctx.fillStyle='#ffd21a';ctx.strokeStyle='#8a6400';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,-6,19,Math.PI,0);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(0,-5,27,6,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#f0b400';ctx.fillRect(-3,-25,6,19);ctx.fillStyle='#2a1c00';ctx.font=`800 15px ${FB}`;ctx.fillText('CIVIC',0,24);ctx.fillText('WORKS',0,42);ctx.restore()})}catch(e){}return r}}

/* ---------- the Grand Apex, its crane and the lift ---------- */
let built=false,root=null,crane=null,sections=[],bands=[],glow=null,beam=null,lighthouse=null,lifting=null;const CX=550,CY=595;
const JIB_Y=3.3,TOP=[.42,1.66,2.78];
function findLighthouse(){try{const c=S3.centers&&S3.centers['skin:sapphire'];if(!c)return null;return c.kids.find(n=>n.kids&&n.kids.length>=5&&Math.abs(n.p[0]-wx(CX))<.01&&Math.abs(n.p[2]-wz(CY))<.01)||null}catch(e){return null}}
const glowTex=()=>texFrom(cnv(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}));
function ring(geo,m,r,y,h=.025){return N(geo.cyl,m,0,y,0).sc(r,h,r)}
function build(){if(built||typeof S3==='undefined'||!S3||!S3.geo)return;built=true;const geo=S3.geo;
 const marble=mat('#f4f2ec',{spec:.35}),gold=mat('#e2b33c',{spec:.95,em:.12}),glass=mat('#3d7fc2',{spec:1,em:.05}),glassL=mat('#9fd2f5',{spec:1,em:.3}),dark=mat('#25324a',{spec:.5}),steel=mat('#f0b429',{spec:.6});
 root=new Node().at(wx(CX),0,wz(CY));
 // Plaza (always there): marble disc with a gold edge, steps and lamps.
 root.add(N(geo.cyl,gold,0,.025,0).sc(.63,.05,.63),N(geo.cyl,marble,0,.04,0).sc(.6,.05,.6));
 for(let q=0;q<8;q++){const a=q/8*Math.PI*2+Math.PI/8;root.add(N(geo.cyl8,dark,Math.cos(a)*.53,.14,Math.sin(a)*.53).sc(.012,.18,.012),N(geo.sph,mat('#fff1c4',{em:1,unlit:1}),Math.cos(a)*.53,.24,Math.sin(a)*.53).sc(.028))}
 // Stage 1: Podium
 const pod=new Node();pod.add(N(geo.cyl,marble,0,.11,0).sc(.5,.1,.5),N(geo.cyl,glass,0,.24,0).sc(.45,.16,.45),N(geo.cyl,marble,0,.35,0).sc(.5,.05,.5));
 for(let q=0;q<12;q++){const a=q/12*Math.PI*2;pod.add(N(geo.box,gold,Math.cos(a)*.455,.24,Math.sin(a)*.455).sc(.02,.16,.02))}
 pod.add(N(geo.box,marble,0,.09,.52).sc(.34,.06,.1),N(geo.box,gold,0,.24,.46).sc(.16,.12,.02));
 // Stage 2: Tower
 const tow=new Node();tow.add(N(geo.cyl,glass,0,1.0,0).sc(.34,1.2,.34));for(let q=0;q<10;q++){const a=q/10*Math.PI*2;tow.add(N(geo.box,gold,Math.cos(a)*.345,1.0,Math.sin(a)*.345).sc(.016,1.2,.016))}
 [.62,1.0,1.38].forEach(y=>tow.add(ring(geo,gold,.355,y,.02)));tow.add(N(geo.cyl,marble,0,1.62,0).sc(.38,.06,.38));
 // Stage 3: Crown
 const cro=new Node();cro.add(N(geo.cone,glassL,0,2.04,0).sc(.32,.72,.32),ring(geo,gold,.34,1.69,.04));for(let q=0;q<6;q++){const a=q/6*Math.PI*2;cro.add(N(geo.box,gold,Math.cos(a)*.2,2.0,Math.sin(a)*.2).sc(.014,.6,.014).rot(Math.sin(a)*.42,0,-Math.cos(a)*.42))}
 cro.add(N(geo.cyl8,gold,0,2.55,0).sc(.018,.42,.018),N(geo.sph,mat('#fff6c8',{em:1,unlit:1}),0,2.76,0).sc(.05));
 sections=[pod,tow,cro];
 const bandY=[.39,1.66,1.73],bandR=[.51,.39,.35];sections.forEach((s,k)=>{s.visible=false;const bm=mat('#ffffff',{em:0,unlit:1});const b=N(geo.torus,bm,0,bandY[k],0).sc(bandR[k],.5,bandR[k]);b.visible=false;s.add(b);bands.push({n:b,m:bm,r:bandR[k]});root.add(s)});
 glow=N(geo.plane,mat('#ffffff',{tex:glowTex(),a:0,blend:1,unlit:1,layer:2}),0,.02,0).sc(3.2,1,3.2);root.add(glow);
 beam=N(geo.cyl,mat('#fff2b8',{em:1,unlit:1,a:0,blend:1}),0,5,0).sc(.05,4.4,.05);beam.visible=false;root.add(beam);
 ROOT.add(root);
 // Tower crane on the pier: lattice mast, slewing jib, counterweight, cab, trolley and cable.
 crane=new Node().at(wx(CX)-1.15,0,wz(CY)-.8);crane.add(N(geo.box,dark,0,.05,0).sc(.34,.1,.34),N(geo.box,steel,0,JIB_Y/2,0).sc(.075,JIB_Y,.075));
 for(let y=.25;y<JIB_Y-.1;y+=.25)crane.add(N(geo.box,steel,0,y,0).sc(.11,.014,.11),N(geo.box,steel,0,y+.12,0).sc(.012,.25,.11).rot(0,0,.5));
 const d=Math.hypot(wx(CX)-crane.p[0],wz(CY)-crane.p[2]);crane.reach=d;
 const jib=new Node().at(0,JIB_Y,0);jib.add(N(geo.box,steel,(d+.3)/2,0,0).sc(d+.3,.06,.06),N(geo.box,steel,-.36,0,0).sc(.72,.06,.06),N(geo.box,dark,-.62,-.07,0).sc(.16,.16,.16),N(geo.box,mat('#f6f0e2'),.08,-.08,0).sc(.14,.12,.12),N(geo.cone4,steel,0,.22,0).sc(.07,.36,.07));
 jib.add(N(geo.box,dark,d,-.05,0).sc(.09,.04,.09));const cable=N(geo.box,dark,d,0,0).sc(.008,1,.008);jib.add(cable);
 crane.add(jib);crane.jib=jib;crane.cable=cable;ROOT.add(crane);
 crane.target=Math.atan2(-(wz(CY)-crane.p[2]),wx(CX)-crane.p[0]);crane.home=crane.target+1.6;jib.r=[0,crane.home,0];setCable(.5);}
function setCable(len){crane.cable.p[1]=-len/2;crane.cable.s=[.008,Math.max(.01,len),.008]}
// Where the jib tip is, relative to the Apex root, for a given slew angle.
function tipAt(yaw){const x=crane.p[0]+Math.cos(yaw)*crane.reach,z=crane.p[2]-Math.sin(yaw)*crane.reach;return[x-root.p[0],z-root.p[2]]}
function sync(){const want=on();if(!want){if(root){root.visible=crane.visible=false}if(lighthouse)lighthouse.visible=true;return}
 build();if(!root)return;root.visible=crane.visible=true;if(!lighthouse)lighthouse=findLighthouse();if(lighthouse)lighthouse.visible=false;
 if(!lifting)sections.forEach((s,k)=>{const h=holder(k);s.visible=!!h;const b=bands[k];b.n.visible=!!h;if(h)b.m.c=hex(h.col)})}
function step(dt,time){sync();if(!root||!on())return;
 bands.forEach((b,k)=>{if(b.n.visible&&!lifting){const h=holder(k);b.m.em=h&&h.bankrupt?.15:.8+.2*Math.sin(time*2+k)}});
 const done=STAGES.every((_,k)=>holder(k));if(!lifting){beam.visible=done;if(done)beam.mat.a=.16+.06*Math.sin(time*1.5);
  const lit=bands.filter(b=>b.n.visible).length;glow.mat.a+=((lit?.1+.07*lit:0)-glow.mat.a)*Math.min(1,dt*2)}}
if(typeof updateCity==='function'){const _u=updateCity;updateCity=function(dt,time){const r=_u.apply(this,arguments);try{step(dt,time)}catch(e){}return r}}
async function lift(k,p){if(FAST||typeof S3==='undefined'||!S3)return;build();sync();const sec=sections[k],band=bands[k];lifting={k};let skip=false;
 const onTap=()=>{skip=true};addEventListener('pointerdown',onTap,true);
 const T=async(ms,fn,ease)=>{if(skip){fn(1);return}await tween(ms,u=>{if(!skip)fn(ease?ease(u):u)})};
 const smooth=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
 try{camT.look=[root.p[0],0,root.p[2]];camT.L=Math.min(camT.L,10);
  const j=crane.jib,from=crane.home,to=crane.target,H=1.1;
  sec.visible=true;band.n.visible=false;
  // Pick-up: the section hangs from the hook, high above the deck, and the crane slews it over the plaza.
  const place=(yaw,off)=>{const [x,z]=tipAt(yaw);sec.p=[x,off,z];setCable(JIB_Y-(off+TOP[k])-.05)};
  place(from,H);try{sfx('tap')}catch(e){}
  await T(1000,u=>{const y=from+(to-from)*u;j.r=[0,y,0];place(y,H+Math.sin(u*Math.PI)*.05)},smooth);
  // Lower it: the cable pays out until the section seats on the stack.
  await T(1200,u=>place(to,H*(1-u)),u=>1-Math.pow(1-u,3));
  sec.p=[0,0,0];try{sfx('build')}catch(e){}try{if(typeof isLocalHuman==='function'&&isLocalHuman(p))SkylineFeel.haptic('success')}catch(e){}
  // Lock: the holder's colour lights its tier and glows across the water.
  band.m.c=hex(p.col);band.n.visible=true;glow.mat.c=hex(p.col);
  await T(700,u=>{band.m.em=2.2*(1-u)+.8*u;const s=band.r*(1+.3*(1-u));band.n.s=[s,.5,s];glow.mat.a=.6*(1-u)+.2*u});
  if(k===2){beam.visible=true;await T(900,u=>{beam.mat.a=.55*(1-u)+.18;beam.s=[.05+.07*(1-u),4.4*u+.01,.05+.07*(1-u)];beam.p[1]=2.8+2.2*u});if(!FAST)toast('👑 The Grand Apex is complete!')}
  await T(800,u=>{j.r=[0,to+(from-to)*u,0];setCable(.5+(JIB_Y-TOP[k]-.55)*(1-u))},smooth);
 }finally{removeEventListener('pointerdown',onTap,true);lifting=null;sec.p=[0,0,0];setCable(.5);crane.jib.r=[0,crane.home,0];sync()}}
/* ---------- extra effects (owner request 4 Dec 2026: add them all) ---------- */
// Window lights: every built stage carries rows of windows that switch on floor by floor, then twinkle.
const winRows=[];let extrasBuilt=false,scaffold=null,workers=[],sparks=[],sweep=null,shade=null,shimmer=null,fw=[],hat=null,warn=[];
function buildExtras(){if(extrasBuilt||!root)return;extrasBuilt=true;const geo=S3.geo;
 const floors=[[0,[.2,.28]],[1,[.55,.75,.95,1.15,1.35,1.52]],[2,[1.85,2.0]]];
 floors.forEach(([k,ys])=>ys.forEach((y,f)=>{const r=k===0?.452:k===1?.343:.26-(y-1.85)*.35,n=k===2?8:14,m=mat('#ffe7a3',{em:0,unlit:1});
  for(let q=0;q<n;q++){const a=q/n*Math.PI*2+f*.11;sections[k].add(N(geo.box,m,Math.cos(a)*r,y,Math.sin(a)*r).sc(.035,.05,.035).rot(0,-a,0))}winRows.push({k,f,m,on:0})}));
 // Scaffolding, a welding torch and site workers mark the next stage being prepared.
 scaffold=new Node();const pipe=mat('#d9dde3',{spec:.6});for(let q=0;q<8;q++){const a=q/8*Math.PI*2;scaffold.add(N(geo.box,pipe,Math.cos(a)*.46,.5,Math.sin(a)*.46).sc(.012,1,.012))}
 for(let y=.15;y<1;y+=.22)scaffold.add(N(geo.torus,pipe,0,y,0).sc(.46,.15,.46));root.add(scaffold);
 for(let q=0;q<3;q++){const w=new Node();w.add(N(geo.cyl8,mat(['#ff7a1a','#2e6fd6','#2fbf5d'][q]),0,.05,0).sc(.02,.07,.02),N(geo.sph,mat('#ffd21a',{spec:.5}),0,.1,0).sc(.022));w.a=q*2.1;w.sp=.35+q*.12;root.add(w);workers.push(w)}
 // The Crown's searchlight and the shadow over the board.
 sweep=new Node();sweep.beamMat=mat('#fff2c4',{em:1,unlit:1,a:0,blend:1,layer:2});const swing=new Node();swing.add(N(geo.cone,sweep.beamMat,0,-1.3,0).sc(.55,2.6,.55));sweep.add(swing);sweep.swing=swing;sweep.visible=false;ROOT.add(sweep);
 const shTex=texFrom(cnv(64,64,c=>{const g=c.createLinearGradient(0,0,0,64);g.addColorStop(0,'rgba(10,20,45,0)');g.addColorStop(.35,'rgba(10,20,45,.5)');g.addColorStop(1,'rgba(10,20,45,.6)');c.fillStyle=g;c.fillRect(0,0,64,64)}));
 shade=N(geo.plane,mat('#ffffff',{tex:shTex,a:0,blend:1,unlit:1,layer:1}),0,.03,0);shade.visible=false;ROOT.add(shade);
 shimmer=N(geo.plane,mat('#f2c14a',{a:0,blend:1,unlit:1,layer:2}),0,.035,0);shimmer.visible=false;ROOT.add(shimmer)}
function stepExtras(dt,time){if(!root||!on())return;buildExtras();
 // 1. Window lights
 winRows.forEach(w=>{const built=sections[w.k].visible&&!(lifting&&lifting.k===w.k);w.on=built?Math.min(1,w.on+dt*.8):0;const lit=Math.max(0,Math.min(1,w.on*4-w.f*.45));w.m.em=lit*(.75+.25*Math.sin(time*2.3+w.f*1.7+w.k))});
 // 2. Construction life between lifts
 const next=nextStage(),building=next>=0&&!lifting;scaffold.visible=building&&next>0;if(scaffold.visible){const top=TOP[next-1];scaffold.p=[0,top,0];scaffold.s=[next===2?.75:1,next===1?1.3:.5,next===2?.75:1]}
 workers.forEach(w=>{w.visible=building;w.a+=dt*w.sp;w.p=[Math.cos(w.a)*.56,.06,Math.sin(w.a)*.56];w.r=[0,-w.a,0]});
 if(building&&next>0&&!FAST&&Math.random()<dt*14){const a=Math.random()*Math.PI*2,r=next===1?.44:.32,y=TOP[next-1]+.02;const m=mat(Math.random()<.5?'#ffd27a':'#ffffff',{em:1,unlit:1});const n=N(S3.geo.sph,m,Math.cos(a)*r,y,Math.sin(a)*r).sc(.014);root.add(n);sparks.push({n,v:[(Math.random()-.5)*.6,.5+Math.random()*.4,(Math.random()-.5)*.6],t:0})}
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.t+=dt;if(s.t>.5){root.remove(s.n);sparks.splice(i,1);continue}s.v[1]-=3*dt;s.n.p=s.n.p.map((v,j)=>v+s.v[j]*dt);const k=.014*(1-s.t*2);s.n.s=[k,k,k]}
 // 3. Rivalry glow: the leading holder's tier pulses faster; a bankrupt holder's tier flickers grey
 const lead=standings().find(q=>!q.bankrupt);bands.forEach((b,k)=>{if(!b.n.visible||lifting)return;const h=holder(k);if(!h)return;
  if(h.bankrupt){b.m.c=hex('#8a8f98');b.m.em=Math.random()<.08?.6:.1}else{b.m.c=hex(h.col);b.m.em=.75+.3*Math.sin(time*(h===lead?6:2)+k)}});
 // Crown searchlight sweep
 const crown=!!holder(2)&&!(lifting&&lifting.k===2);sweep.visible=crown;if(crown){sweep.p=[root.p[0],2.76,root.p[2]];sweep.r=[0,time*.5,0];sweep.swing.r=[0,0,1.05];sweep.beamMat.a=.12+.04*Math.sin(time*3)}
 // 6. The Apex shadow
 const sd=shadeSide();shade.visible=shimmer.visible=sd>=0;if(sd>=0){const ids=[...Array(9).keys()].map(q=>sd*10+1+q),rs=ids.map(rect);
  const x0=Math.min(...rs.map(r=>r.x)),x1=Math.max(...rs.map(r=>r.x+r.w)),y0=Math.min(...rs.map(r=>r.y)),y1=Math.max(...rs.map(r=>r.y+r.h));
  shimmer.p=[wx((x0+x1)/2),.035,wz((y0+y1)/2)];shimmer.s=[(x1-x0)*U,1,(y1-y0)*U];shimmer.r=[0,0,0];shimmer.mat.a=.1+.07*Math.sin(time*2.4);
  const cx=(x0+x1)/2,cy=(y0+y1)/2,dx=cx-CX,dy=cy-CY,L=Math.hypot(dx,dy);shade.p=[wx(CX+dx*.55),.03,wz(CY+dy*.55)];shade.s=[1.6,1,L*U*1.05];shade.r=[0,Math.atan2(dx,dy),0];shade.mat.a=Math.min(.99,shade.mat.a+dt)}else shade.mat.a=0;
 // 7. Fireworks
 for(let i=fw.length-1;i>=0;i--){const f=fw[i];f.t+=dt;if(f.t<0)continue;if(f.t>2.2){f.parts.forEach(n=>ROOT.remove(n));fw.splice(i,1);continue}
  if(f.t<.6){const u=f.t/.6;f.parts.forEach(n=>{n.p=[f.x,u*f.h,f.z];n.s=[.03,.03,.03]})}else{const u=(f.t-.6)/1.6;f.parts.forEach((n,q)=>{const a=q/f.parts.length*Math.PI*2,e=(q%3-1)*.6;n.p=[f.x+Math.cos(a)*Math.cos(e)*u*.9,f.h+Math.sin(e)*u*.9-u*u*.5,f.z+Math.sin(a)*Math.cos(e)*u*.9];const k=.035*(1-u);n.s=[k,k,k];n.mat.em=1-u})}}
 // 4. Civic Works warning lights
 warn.forEach(w=>{w.t-=dt;w.n.visible=w.t>0&&Math.floor(w.t*8)%2===0;if(w.t<=0){ROOT.remove(w.n)}});warn=warn.filter(w=>w.t>0);
 if(hat&&hat.t!=null){hat.t+=dt;const t=tok3[hat.pid];if(t){const u=Math.min(1,hat.t/.45),y=t.p[1]+.42+(1-u)*1.4-Math.sin(Math.min(1,hat.t*2.2)*Math.PI)*0.0;hat.n.p=[t.p[0],u<1?y:t.p[1]+.42+Math.max(0,.06*Math.sin((hat.t-.45)*14))*Math.exp(-(hat.t-.45)*5),t.p[2]]}if(hat.t>2.4){hat.n.visible=false;hat.t=null}}}
if(typeof updateCity==='function'){const _u2=updateCity;updateCity=function(dt,time){const r=_u2.apply(this,arguments);try{stepExtras(dt,time)}catch(e){}return r}}
function fireworks(){if(FAST||typeof S3==='undefined'||!S3||!root)return;const cols=['#ff5d73','#ffd34d','#6fd3ff','#9b5de5','#2bb875','#ffffff'];
 for(let k=0;k<7;k++){const parts=[],c=cols[k%cols.length];for(let q=0;q<26;q++){const n=N(S3.geo.sph,mat(c,{em:1,unlit:1}),0,0,0).sc(.03);ROOT.add(n);parts.push(n)}
  const a=k/7*Math.PI*2;fw.push({parts,x:root.p[0]+Math.cos(a)*1.4,z:root.p[2]+Math.sin(a)*1.1,h:2.4+Math.random()*1.2,t:-k*.28})}
 try{sfx('win')}catch(e){}try{SkylineFeel.haptic('success')}catch(e){}}
async function hardHat(p){if(FAST||typeof S3==='undefined'||!S3)return;buildExtras();const geo=S3.geo;
 if(!hat){const n=new Node(),y=mat('#ffd21a',{spec:.6});n.add(N(geo.sph,y,0,.04,0).sc(.13,.09,.13),N(geo.cyl,y,0,0,0).sc(.19,.015,.19),N(geo.box,mat('#e0a800'),0,.1,0).sc(.03,.06,.2));ROOT.add(n);hat={n}}
 hat.n.visible=true;hat.t=0;hat.pid=p.id;const r=rect(p.pos);
 for(const [dx,dy] of [[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]]){const n=N(geo.sph,mat('#ffb020',{em:1,unlit:1}),wx(r.x+r.w*(.5+dx)),.12,wz(r.y+r.h*(.5+dy))).sc(.05);ROOT.add(n);warn.push({n,t:2})}
 try{sfx('hop')}catch(e){}await sleep(650)}
// 5. Sealed-envelope reveal: one envelope per bid flies to the centre, then they open lowest to highest.
async function reveal(S,bids,win){if(FAST||!bids.length)return;const sorted=[...bids].sort((a,b)=>a.b-b.b||(a===win?1:b===win?-1:0));
 const box=document.createElement('div');box.className='apexReveal';box.setAttribute('role','status');Object.assign(box.style,{position:'fixed',inset:'0',display:'grid',placeItems:'center',zIndex:60,pointerEvents:'auto',background:'radial-gradient(circle,#0b1424b0,#0b142400 70%)'});
 const row=document.createElement('div');Object.assign(row.style,{display:'flex',gap:'14px',alignItems:'flex-end'});box.append(row);document.body.append(box);let skip=false;box.onclick=()=>{skip=true};
 const wait=ms=>skip?Promise.resolve():sleep(ms);
 const cards=sorted.map(x=>{const c=document.createElement('div');Object.assign(c.style,{width:'96px',height:'64px',borderRadius:'10px',background:'linear-gradient(160deg,#f6ecd2,#e2cfa0)',border:'2px solid '+x.q.col,boxShadow:'0 8px 20px #0008',display:'grid',placeItems:'center',font:'800 13px system-ui',color:'#3a2a10',transform:'translateY(60vh) scale(.6)',transition:'transform .55s cubic-bezier(.2,.9,.3,1.2), background .3s',position:'relative'});
  c.innerHTML='<span style="font-size:24px">✉️</span>';const nm=document.createElement('div');nm.textContent=x.q.name;Object.assign(nm.style,{position:'absolute',top:'-20px',left:0,right:0,textAlign:'center',color:'#fff',font:'800 12px system-ui',textShadow:'0 1px 3px #000'});c.append(nm);row.append(c);return c});
 for(let i=0;i<cards.length;i++){await wait(120);cards[i].style.transform='none';try{sfx('card')}catch(e){}}
 await wait(700);
 for(let i=0;i<cards.length;i++){const x=sorted[i],c=cards[i],isWin=x===win;if(isWin){try{sfx('dice')}catch(e){}await wait(650)}
  c.firstChild.textContent=fmt(x.b);c.firstChild.style.fontSize='15px';c.style.background=isWin?'linear-gradient(160deg,#ffe08a,#f2b632)':'#e9e2d0';
  if(isWin){c.style.transform='scale(1.25)';c.style.boxShadow='0 0 0 3px #fff,0 0 30px #f2c14a';try{sfx('win')}catch(e){}}else try{sfx('tap')}catch(e){}
  await wait(isWin?1100:450)}
 box.style.transition='opacity .3s';box.style.opacity='0';await wait(300);box.remove()}
window.SkylineApex=Object.freeze({shadeSide,inShade,SHADOW,CEREMONY,toppingOut,fireworks,hardHat,reveal,STAGES,CIVIC,canBid,nextStage,holder,payout,sides,civic,aiBid,lift,state:()=>({built:STAGES.map((_,k)=>holder(k)?.id??-1),lighthouseHidden:!!lighthouse&&!lighthouse.visible,visible:!!root&&root.visible})});
})();
