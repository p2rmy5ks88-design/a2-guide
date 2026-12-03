/* City Ventures on the classic board (Career Board 2, owner decision 3 Dec 2026).
   The classic game and rules, with one twist: the three streets of each colour are spread over different
   sides of the board, always with other streets between them. When one player owns two or three streets of
   a colour, an electric chain arcs between them across the board.

   The layout swaps which colour group, prices and street names sit on each of the 22 street squares.
   SQ positions, corners, transit and utilities do not move, so movement, rent and building rules are the
   classic ones. Because the Collection, rarity and street mastery are stored per square, a scattered
   match carries no estate bonuses and records no street mastery (the board page used to work that way too).
   Presentation and layout only; turned on by G.set.layout === 'scatter'. */
(function(){'use strict';
if(typeof SQ==='undefined'||typeof PROP_IDX==='undefined'||window.SkylineVenturesScatter)return;
// Board sides (street squares only) and the colour order on each side. Every colour is on 2 or 3 different
// sides, so no two streets of one colour are ever next to each other.
const SIDES=[[1,2,4,7,8,9],[11,13,15,17,18],[21,22,24,27,28,29],[31,33,34,38,39]];
const PLAN=[['brown','sky','red','yellow','green','navy'],['brown','pink','orange','red','yellow'],['brown','sky','pink','yellow','green','navy'],['sky','pink','orange','red','green']];
const ORIG=PROP_IDX.map((i,j)=>({i,j,g:SQ[i].g,p:SQ[i].p,h:SQ[i].h,r:SQ[i].r.slice()}));
const MAP={};{const left={};ORIG.forEach(o=>{(left[o.g]=left[o.g]||[]).push(o)});SIDES.forEach((slots,s)=>slots.forEach((i,k)=>{MAP[i]=left[PLAN[s][k]].shift()}));
 if(Object.keys(MAP).length!==PROP_IDX.length||Object.values(left).some(a=>a.length))throw Error('ventures scatter plan does not cover every street');}
let active=false;
function rebuildGroups(){for(const k of Object.keys(GROUPS))delete GROUPS[k];SQ.forEach((s,i)=>{if(s.g)(GROUPS[s.g]=GROUPS[s.g]||[]).push(i)})}
function names(){if(typeof CITY==='undefined'||!CITY||!CITY.props)return;PROP_IDX.forEach((i,j)=>{const src=active?MAP[i].j:j;SQ[i].n=CITY.props[src][0];SQ[i].lm=CITY.props[src][1]})}
function apply(layout){const want=layout==='scatter';if(want===active)return false;active=want;
 PROP_IDX.forEach(i=>{const o=active?MAP[i]:ORIG.find(x=>x.i===i);SQ[i].g=o.g;SQ[i].p=o.p;SQ[i].h=o.h;SQ[i].r=o.r.slice()});
 rebuildGroups();names();try{if(typeof S3!=='undefined'&&S3)S3.boardDrawnFor=null}catch(e){}return true}
const on=()=>active&&typeof G!=='undefined'&&!!G&&G.set&&G.set.layout==='scatter';
if(typeof applyCity==='function'){const _a=applyCity;applyCity=function(){const r=_a.apply(this,arguments);if(active)names();return r}}
// New matches: lay out the board first, and strip the per-square estate extras the classic seat carries.
if(typeof newGame==='function'){const _n=newGame;newGame=function(cfg){const lay=cfg&&cfg.set&&cfg.set.layout;apply(lay);
 if(lay==='scatter'&&cfg&&Array.isArray(cfg.players))cfg.players.forEach(p=>{p.estate={};p.ep={}});return _n.apply(this,arguments)}}
// Resumed matches carry the layout in G.set.
if(typeof startWith==='function'){const _s=startWith;startWith=function(g){apply(g&&g.set&&g.set.layout);return _s.apply(this,arguments)}}
if(typeof collectEstate==='function'){const _c=collectEstate;collectEstate=function(){if(on())return;return _c.apply(this,arguments)}}

/* ---------- the electric chain ---------- */
let cv=null,ctx=null,raf=0,last='',surge={},seed=1;
const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function ensure(){if(cv)return;cv=document.createElement('canvas');cv.id='vsChain';cv.setAttribute('aria-hidden','true');
 Object.assign(cv.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'2'});document.body.appendChild(cv);ctx=cv.getContext('2d')}
function proj(x,y,z){try{const m=CAMM&&CAMM.vp;if(!m)return null;const cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],cw=m[3]*x+m[7]*y+m[11]*z+m[15];if(cw<=0)return null;
 const r=GL.canvas.getBoundingClientRect();return[r.left+(cx/cw+1)/2*r.width,r.top+(1-cy/cw)/2*r.height]}catch(e){return null}}
function centre(i){const r=rect(i);return[wx(r.x+r.w/2),.16,wz(r.y+r.h/2)]}
// Links: for each colour, the owner's streets in board order (2 → one link, 3 → a closed triangle of power).
function links(){const out=[];if(!G)return out;for(const g of Object.keys(GROUPS)){const by={};GROUPS[g].forEach(i=>{const o=G.own[i];if(o&&o.o>=0&&!o.m)(by[o.o]=by[o.o]||[]).push(i)});
 for(const [o,list] of Object.entries(by))if(list.length>=2){const full=list.length===GROUPS[g].length;for(let k=0;k<list.length-1;k++)out.push({g,o:+o,a:list[k],b:list[k+1],full});if(full&&list.length>2)out.push({g,o:+o,a:list[list.length-1],b:list[0],full})}}return out}
function bolt(pts,w,col,alpha){ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()}
function draw(now){raf=requestAnimationFrame(draw);if(!on()||document.hidden||!$('#ui')||$('#ui').hidden){if(cv)cv.hidden=true;return}
 ensure();cv.hidden=false;const dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const L=links(),key=L.map(l=>l.g+l.o+':'+l.a+'-'+l.b).join('|');
 if(key!==last){for(const l of L){const k=l.g+l.o;if(!last.includes(k+':'+l.a+'-'+l.b)){surge[k]=now;if(typeof isLocalHuman==='function'&&isLocalHuman(G.players[l.o])){try{haptic&&haptic(l.full?'success':'medium')}catch(e){}try{sfx(l.full?'build':'coin')}catch(e){}}}}last=key}
 if(!L.length)return;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;seed=1+Math.floor(now/(reduce?600:70));
 ctx.lineCap='round';ctx.lineJoin='round';ctx.globalCompositeOperation='lighter';
 for(const l of L){const A=centre(l.a),B=centre(l.b),lift=.35+Math.hypot(A[0]-B[0],A[2]-B[2])*.07,col=GC[l.g]||'#9fe0ff',s=surge[l.g+l.o]?Math.max(0,1-(now-surge[l.g+l.o])/1400):0;
  const N=22,pts=[];for(let k=0;k<=N;k++){const t=k/N,x=A[0]+(B[0]-A[0])*t,z=A[2]+(B[2]-A[2])*t,y=A[1]+(B[1]-A[1])*t+Math.sin(Math.PI*t)*lift,p=proj(x,y,z);if(!p){pts.length=0;break}
   const j=(k===0||k===N)?0:(rnd()-.5)*(l.full?9:6)*(1+s*2);pts.push([p[0]+j,p[1]+j*.6])}
  if(pts.length<2)continue;const mine=typeof isLocalHuman==='function'&&isLocalHuman(G.players[l.o]);ctx.globalAlpha=1;const dim=mine?1:.55,flick=(.55+.45*Math.sin(now*.02+l.a)*Math.sin(now*.013+l.b))*dim;
  ctx.shadowColor=col;ctx.shadowBlur=18+s*20;bolt(pts,(l.full?14:9)+s*10,col,.22*flick+.25*s);ctx.shadowBlur=8;bolt(pts,(l.full?5:3.4)+s*3,col,.85*flick+.15);ctx.shadowBlur=0;bolt(pts,1.6+s,'#ffffff',.95);
  // Small forks crackle off the main arc.
  for(let f=0;f<(l.full?4:2);f++){const k=1+Math.floor(rnd()*(pts.length-2)),o=pts[k],br=[o];let x=o[0],y=o[1];for(let m=0;m<3;m++){x+=(rnd()-.5)*22;y+=(rnd()-.3)*16;br.push([x,y])}bolt(br,1.2,col,.7*flick);bolt(br,.6,'#fff',.6*flick)}
  // A spark travels along the chain; endpoints crackle like live terminals.
  const t=((now/(l.full?520:800))+l.a*.13)%1,q=pts[Math.min(pts.length-1,Math.round(t*(pts.length-1)))];ctx.globalAlpha=.9;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(q[0],q[1],2.4+s*3,0,Math.PI*2);ctx.fill();
  for(const e of [pts[0],pts[pts.length-1]]){ctx.globalAlpha=.35+.3*flick+s*.4;ctx.fillStyle=col;ctx.beginPath();ctx.arc(e[0],e[1],5+s*9+(l.full?3:0),0,Math.PI*2);ctx.fill()}}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
raf=requestAnimationFrame(draw);
window.SkylineVenturesScatter=Object.freeze({apply,active:()=>active,map:()=>Object.fromEntries(Object.entries(MAP).map(([i,o])=>[i,{g:o.g,from:o.i}])),links,sides:SIDES});
})();
