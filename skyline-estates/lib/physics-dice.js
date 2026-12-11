/* Physics dice (Dec 2026)
   The dice on the classic board now tumble with real rigid-body physics: gravity, bounces off the table,
   friction, spin, and dice knocking into each other. The RESULT is never decided by physics: the game's roll
   (server or local RNG) chooses the faces first. We simulate a throw, see which face ended up on top, then rotate
   the die's starting orientation by the matching symmetry of the cube. A cube looks and moves the same under
   that rotation, so the throw plays out identically and lands on the chosen face.
   Also: rent payments spill coins that bounce and roll before sweeping to the owner.
   Presentation only; FAST / reduced motion / Settings › Physics dice off use the original animation. */
(function(){'use strict';
if(typeof throwDice!=='function'||window.SkylinePhysicsDice)return;
const H=.29,R=.58,G_=32,DT=1/240,REST=.012;          // half size, side, gravity (board units), step, shadow height
const CORNERS=[];for(const x of[-H,H])for(const y of[-H,H])for(const z of[-H,H])CORNERS.push([x,y,z]);
/* ---------- tiny quaternion / vector kit ---------- */
const qmul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const qnorm=q=>{const n=Math.hypot(...q)||1;return q.map(v=>v/n)};
const qconj=q=>[q[0],-q[1],-q[2],-q[3]];
const qaxis=(ax,a)=>{const s=Math.sin(a/2),n=Math.hypot(...ax)||1;return[Math.cos(a/2),ax[0]/n*s,ax[1]/n*s,ax[2]/n*s]};
const qrot=(q,v)=>{const p=qmul(qmul(q,[0,...v]),qconj(q));return[p[1],p[2],p[3]]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function qmat(q){const[w,x,y,z]=q;return[[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]]}
// board Euler: R = Ry·Rx·Rz  →  x = asin(-m12), y = atan2(m02, m22), z = atan2(m10, m11)
function euler(q){const m=qmat(q);return[Math.asin(Math.max(-1,Math.min(1,-m[1][2]))),Math.atan2(m[0][2],m[2][2]),Math.atan2(m[1][0],m[1][1])]}
function fromEuler(x,y,z){return qmul(qmul(qaxis([0,1,0],y),qaxis([1,0,0],x)),qaxis([0,0,1],z))}
// the body axis that points up when face v is on top (read from the board's own FACEUP table)
function localUp(v){const[ax,az]=FACEUP[v];const q=fromEuler(ax,0,az);return snapAxis(qrot(qconj(q),[0,1,0]))}
function snapAxis(v){let k=0;for(let i=1;i<3;i++)if(Math.abs(v[i])>Math.abs(v[k]))k=i;const o=[0,0,0];o[k]=Math.sign(v[k])||1;return o}
// a cube symmetry S (in body frame) with S·from = to
function symmetry(from,to){const d=dot(from,to);if(d>.5)return[1,0,0,0];if(d<-.5){const p=Math.abs(from[0])<.5?[1,0,0]:[0,1,0];return qaxis(cross(from,p),Math.PI)}return qaxis(cross(from,to),Math.PI/2)}

/* ---------- the simulation ---------- */
function simulate(bodies){
  const IINV=1/(R*R/6);           // isotropic inverse inertia of a unit-mass cube
  const frames=[],hits=[];let t=0,still=0;const sampleEvery=4;   // record at 60 fps
  for(let step=0;step<240*1.45;step++){
    for(const b of bodies){
      b.v[1]-=G_*DT;
      b.p=[b.p[0]+b.v[0]*DT,b.p[1]+b.v[1]*DT,b.p[2]+b.v[2]*DT];
      const w=b.w,qd=qmul([0,w[0],w[1],w[2]],b.q);b.q=qnorm(b.q.map((v,i)=>v+qd[i]*DT*.5));
      // ground contacts at the corners: restitution + Coulomb friction, sequential impulses
      let deepest=0;
      for(const c of CORNERS){
        const r=qrot(b.q,c),y=b.p[1]+r[1];if(y>=0)continue;deepest=Math.min(deepest,y);
        const vel=[b.v[0]+(w[1]*r[2]-w[2]*r[1]),b.v[1]+(w[2]*r[0]-w[0]*r[2]),b.v[2]+(w[0]*r[1]-w[1]*r[0])];
        if(vel[1]<0){
          const n=[0,1,0],rn=cross(r,n),k=1+IINV*dot(rn,rn),e=vel[1]<-1.2?.38:0,jn=-(1+e)*vel[1]/k;
          b.v[1]+=jn;const dw=cross(r,[0,jn,0]);for(let i=0;i<3;i++)w[i]+=dw[i]*IINV;
          if(jn>.25)hits.push({t:t,k:b.k,j:jn});
          const vt=[vel[0],0,vel[2]],vtl=Math.hypot(vt[0],vt[2]);
          if(vtl>1e-5){const tdir=[vt[0]/vtl,0,vt[2]/vtl],rt=cross(r,tdir),kt=1+IINV*dot(rt,rt),jt=Math.min(vtl/kt,.5*jn);
            b.v[0]-=tdir[0]*jt;b.v[2]-=tdir[2]*jt;const dwt=cross(r,[-tdir[0]*jt,0,-tdir[2]*jt]);for(let i=0;i<3;i++)w[i]+=dwt[i]*IINV}
        }
      }
      if(deepest<0)b.p[1]-=deepest*.8;
      // light air/rolling drag so the throw settles within about a second and a half
      const onGround=b.p[1]<H*1.75;const lin=onGround?.984:.999,ang=onGround?.968:.998;
      b.v[0]*=lin;b.v[2]*=lin;for(let i=0;i<3;i++)w[i]*=ang;
    }
    // dice knock into each other (bounding spheres, soft)
    for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
      const a=bodies[i],b=bodies[j],d=[b.p[0]-a.p[0],b.p[1]-a.p[1],b.p[2]-a.p[2]],L=Math.hypot(...d),min=R*1.08;
      if(L<min&&L>1e-6){const n=d.map(v=>v/L),rv=dot([b.v[0]-a.v[0],b.v[1]-a.v[1],b.v[2]-a.v[2]],n);
        if(rv<0){const jn=-(1.4)*rv/2;for(let k=0;k<3;k++){a.v[k]-=n[k]*jn;b.v[k]+=n[k]*jn}if(jn>.3)hits.push({t:t,k:a.k,j:jn})}
        const push=(min-L)/2;for(let k=0;k<3;k++){a.p[k]-=n[k]*push;b.p[k]+=n[k]*push}}
    }
    t+=DT;
    if(step%sampleEvery===0)frames.push(bodies.map(b=>({p:b.p.slice(),q:b.q.slice()})));
    const calm=bodies.every(b=>Math.hypot(...b.v)<.06&&Math.hypot(...b.w)<.25&&b.p[1]<H+.03);
    still=calm?still+1:0;if(still>24&&t>.55)break;
  }
  // End the bounded presentation path at rest, just as throwDice's existing final settle does.
  // A cube can still rock on a corner at the time limit; that is not its displayed resting pose.
  if(frames.length){const final=frames[frames.length-1];for(const f of final){f.p[1]=H;f.q=flatten(f.q)}}
  return{frames,hits};
}
// settle exactly flat on the face that is up (keeps the yaw it landed with)
function flatten(q){const up=snapAxis(qrot(qconj(q),[0,1,0])),wu=qrot(q,up),fix=qaxis(cross(wu,[0,1,0]),Math.acos(Math.max(-1,Math.min(1,dot(wu,[0,1,0])))));
  return Math.hypot(...cross(wu,[0,1,0]))<1e-6?q:qnorm(qmul(fix,q))}

const enabled=()=>PREF.physicsDice!==false&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const _throw=throwDice;
throwDice=async function(d){
  if(FAST||!S3||!enabled())return _throw.apply(this,arguments);
  try{
    sfx('dice');
    const yaw=camS.yaw,fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
    const L=camS.L,near=Math.min(3.2,L*.22),base=[camS.look[0]+fx*near,camS.look[2]+fz*near];
    const dice=d.sv?S3.dice.concat([S3.sdie]):S3.dice;S3.sdie.visible=false;S3.sdie.sh.visible=false;const vals=[d[0],d[1],d.sv];
    let best=null;
    for(let tryN=0;tryN<4&&!best;tryN++){
      const bodies=dice.map((die,k)=>{const off=k===2?0:k?.46:-.46,fw=k===2?.6:0,end=[base[0]+rx*off-fx*fw,base[1]+rz*off-fz*fw],start=[end[0]+fx*2.4,end[1]+fz*2.4];
        const sp=1.9+Math.random()*.5;return{k,end,p:[start[0],.95+Math.random()*.35,start[1]],v:[(end[0]-start[0])*sp,1.2+Math.random()*1.4,(end[1]-start[1])*sp],
          w:[(Math.random()-.5)*26,(Math.random()-.5)*14,(Math.random()-.5)*26],q:qnorm([Math.random()-.5,Math.random()-.5,Math.random()-.5,Math.random()-.5])}});
      const q0=bodies.map(b=>b.q.slice()),sim=simulate(bodies);
      const last=sim.frames[sim.frames.length-1];
      const ok=bodies.every((b,k)=>Math.hypot(last[k].p[0]-b.end[0],last[k].p[2]-b.end[1])<1.7);
      if(ok||tryN===3)best={sim,q0,bodies};
    }
    const{sim,bodies}=best,F=sim.frames,lastF=F[F.length-1];
    // the symmetry that makes each die land on its chosen face
    const SYM=dice.map((die,k)=>{const qf=lastF[k].q,upSim=snapAxis(qrot(qconj(qf),[0,1,0]));return symmetry(localUp(vals[k]),upSim)});
    const finalQ=dice.map((die,k)=>flatten(qmul(lastF[k].q,SYM[k])));
    dice.forEach(die=>{die.visible=true;die.sh.visible=true});
    let hitI=0,lastHop=-1;const hits=sim.hits.sort((a,b)=>a.t-b.t),mineTurn=(()=>{try{return isLocalHuman(P(G.turn))}catch(e){return false}})();
    const dur=(F.length-1)/60*1000,settle=.18;
    await tween(dur,u=>{
      const fi=Math.min(F.length-1,Math.max(0,Math.min(1,u))*(F.length-1)),i0=Math.floor(fi),i1=Math.min(F.length-1,i0+1),f=fi-i0,ts=fi/60;
      dice.forEach((die,k)=>{const a=F[i0][k],b=F[i1][k],p=a.p.map((v,j)=>v+(b.p[j]-v)*f);
        let q=qmul(dot(a.q,b.q)<0?a.q.map(v=>-v):a.q,SYM[k]);const qb=qmul(b.q,SYM[k]);q=qnorm(q.map((v,j)=>v+((dot(q,qb)<0?-qb[j]:qb[j])-v)*f));
        const tail=Math.max(0,(u-(1-settle))/settle);if(tail>0){const qf=finalQ[k];q=qnorm(q.map((v,j)=>v+((dot(q,qf)<0?-qf[j]:qf[j])-v)*tail));p[1]=p[1]+(H-p[1])*tail}
        die.p=[p[0],Math.max(H*.98,p[1]),p[2]];die.r=euler(q);
        const lift=Math.max(0,p[1]-H);die.sh.p=[p[0],REST,p[2]];die.sh.s=[1-Math.min(.5,lift*.5),1,1-Math.min(.5,lift*.5)]});
      while(hitI<hits.length&&hits[hitI].t<=ts){const h=hits[hitI++];if(ts-lastHop>.07&&h.j>.45){lastHop=ts;sfx('hop');if(mineTurn&&h.j>1.4)try{SkylineFeel.pattern('tick')}catch(e){}}}
    },x=>x);
    dice.forEach((die,k)=>{die.r=euler(finalQ[k]);die.p=[die.p[0],H,die.p[2]]});
    showDiceHud(d);await sleep(300);
  }catch(e){console.warn('physics dice',e);return _throw.apply(this,arguments)}
};

/* ---------- coins that spill on rent ---------- */
if(typeof flyCash==='function'){const _fly=flyCash;flyCash=function(from,to){
  if(FAST||!enabled()||typeof cardPt!=='function')return _fly.apply(this,arguments);
  try{const a=cardPt(from),b=to==null?[LW()/2,LH()/2]:cardPt(to),floor=a[1]+70,coins=[];
    for(let k=0;k<7;k++){const n=document.createElement('div');n.className='pd-coin';n.textContent=(CUR.pre||'').trim().slice(0,2)||'$';document.body.append(n);
      coins.push({n,x:a[0],y:a[1],vx:(Math.random()-.3)*260,vy:-260-Math.random()*240,r:Math.random()*360,vr:(Math.random()-.5)*720,bounces:0,delay:k*.05})}
    const t0=performance.now();let prev=t0;
    const step=now=>{const dt=Math.min(.033,(now-prev)/1000),T=(now-t0)/1000;prev=now;let alive=false;
      for(const c of coins){if(T<c.delay){alive=true;continue}const age=T-c.delay;
        if(age<.75){c.vy+=1500*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.r+=c.vr*dt;if(c.y>floor&&c.vy>0){c.y=floor;c.vy*=-.42;c.vx*=.7;c.vr*=.6;c.bounces++}c.sx=c.x;c.sy=c.y}
        else{const k=Math.min(1,(age-.75)/.45),e=k*k*(3-2*k);c.x=c.sx+(b[0]-c.sx)*e;c.y=c.sy+(b[1]-c.sy)*e-Math.sin(k*Math.PI)*50;c.n.style.opacity=String(1-Math.max(0,k-.8)*5)}
        if(age<1.22)alive=true;else if(c.n.isConnected)c.n.remove();
        c.n.style.transform=`translate(${c.x}px,${c.y}px) rotate(${c.r}deg)`}
      if(alive)requestAnimationFrame(step);else coins.forEach(c=>c.n.remove())};
    requestAnimationFrame(step);
  }catch(e){return _fly.apply(this,arguments)}}}
const css=document.createElement('style');css.id='skyline-physics-dice';css.textContent=`.pd-coin{position:fixed;left:-13px;top:-13px;z-index:31;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;pointer-events:none;
 background:radial-gradient(circle at 35% 30%,#fff2b8,#f1c64e 45%,#b8861f);box-shadow:inset 0 -2px 0 #8d6518,0 3px 6px #0006;color:#6b4a0c;font:900 11px system-ui,sans-serif}`;document.head.append(css);
window.SkylinePhysicsDice=Object.freeze({simulate,symmetry,localUp,euler,fromEuler,qrot,qconj,qmul,snapAxis,flatten});
})();
