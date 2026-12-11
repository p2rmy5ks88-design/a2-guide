/* City Ventures on the classic board (Career Board 2, owner decision 3 Dec 2026).
   The classic game and rules, with one twist: the three streets of each colour are spread over different
   sides of the board, always with other streets between them.

   Charged streets: when one player owns two or three streets of a colour, lightning crawls over those tiles
   and strikes them; a rival who pays rent there is struck too.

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
// Skyline After Hours (Career Board 3, owner decision 4 Dec 2026): each side keeps its colours together except
// for one marked pair of neighbouring streets in two different colours — the Night Market pair
// (8–9, 17–18, 28–29, 38–39). See lib/after-hours.js.
const PLAN_AH=[['brown','brown','sky','sky','brown','sky'],['pink','pink','orange','pink','orange'],['red','red','yellow','yellow','red','yellow'],['green','green','navy','green','navy']];
const ORIG=PROP_IDX.map((i,j)=>({i,j,g:SQ[i].g,p:SQ[i].p,h:SQ[i].h,r:SQ[i].r.slice()}));
function buildMap(plan){const M={},left={};ORIG.forEach(o=>{(left[o.g]=left[o.g]||[]).push(o)});SIDES.forEach((slots,s)=>slots.forEach((i,k)=>{M[i]=left[plan[s][k]].shift()}));
 if(Object.keys(M).length!==PROP_IDX.length||Object.values(left).some(a=>a.length))throw Error('layout plan does not cover every street');return M}
// Career Boards 6–10 (owner request 6 Dec 2026: "change the position of streets in some boards"): each board has its
// own street arrangement. Every colour stays together on one side, so side-based rules (Frost, storms, eruptions,
// the Crown claim) still read naturally, but the colours sit on different sides and in a different order.
const R3=g=>[g,g,g],R2=g=>[g,g];
const PLANS_CAREER={
 aurora:[[...R3('green'),...R3('red')],[...R2('navy'),...R3('yellow')],[...R3('pink'),...R3('sky')],[...R3('brown'),...R2('orange')]],
 monsoon:[[...R3('brown'),...R3('yellow')],[...R3('sky'),...R2('orange')],[...R3('red'),...R3('green')],[...R2('navy'),...R3('pink')]],
 ember:[[...R3('pink'),...R3('green')],[...R3('red'),...R2('navy')],[...R3('yellow'),...R3('brown')],[...R2('orange'),...R3('sky')]],
 orbit:[[...R3('red'),...R3('sky')],[...R2('orange'),...R3('green')],[...R3('brown'),...R3('pink')],[...R3('yellow'),...R2('navy')]],
 crown:[[...R3('yellow'),...R3('pink')],[...R3('brown'),...R2('navy')],[...R3('sky'),...R3('green')],[...R2('orange'),...R3('red')]]};
const MAPS={scatter:buildMap(PLAN),afterhours:buildMap(PLAN_AH)},MAP=MAPS.scatter;
for(const [k,plan] of Object.entries(PLANS_CAREER))MAPS[k]=buildMap(plan);
let active=false,current='';
function rebuildGroups(){for(const k of Object.keys(GROUPS))delete GROUPS[k];SQ.forEach((s,i)=>{if(s.g)(GROUPS[s.g]=GROUPS[s.g]||[]).push(i)})}
function names(){if(typeof CITY==='undefined'||!CITY||!CITY.props)return;PROP_IDX.forEach((i,j)=>{const src=current?MAPS[current][i].j:j;SQ[i].n=CITY.props[src][0];SQ[i].lm=CITY.props[src][1]})}
function apply(layout){const want=MAPS[layout]?layout:'';if(want===current)return false;current=want;active=want==='scatter';
 PROP_IDX.forEach(i=>{const o=want?MAPS[want][i]:ORIG.find(x=>x.i===i);SQ[i].g=o.g;SQ[i].p=o.p;SQ[i].h=o.h;SQ[i].r=o.r.slice()});
 rebuildGroups();names();try{if(typeof S3!=='undefined'&&S3)S3.boardDrawnFor=null}catch(e){}try{if(!active&&cv)cv.hidden=true}catch(e){}return true}
const on=()=>active&&typeof G!=='undefined'&&!!G&&G.set&&G.set.layout==='scatter';
if(typeof applyCity==='function'){const _a=applyCity;applyCity=function(){const r=_a.apply(this,arguments);if(current)names();return r}}
// New matches: lay out the board first, and strip the per-square estate extras the classic seat carries.
if(typeof newGame==='function'){const _n=newGame;newGame=function(cfg){const lay=cfg&&cfg.set&&cfg.set.layout;apply(lay);
 if(MAPS[lay]&&cfg&&Array.isArray(cfg.players))cfg.players.forEach(p=>{p.estate={};p.ep={}});return _n.apply(this,arguments)}}
// Online guests receive the host's match directly (no newGame/startWith): lay the board out before it is drawn.
if(typeof buildBoard==='function'){const _b=buildBoard;buildBoard=function(){try{if(typeof G!=='undefined'&&G&&G.online&&G.set)apply(G.set.layout)}catch(e){}return _b.apply(this,arguments)}}
// Resumed matches carry the layout in G.set.
if(typeof startWith==='function'){const _s=startWith;startWith=function(g){apply(g&&g.set&&g.set.layout);return _s.apply(this,arguments)}}
if(typeof collectEstate==='function'){const _c=collectEstate;collectEstate=function(){if(current&&G&&G.set&&MAPS[G.set.layout])return;return _c.apply(this,arguments)}}

/* ---------- the electric charge ---------- */
// Streets in a chain (the owner holds 2 or 3 of the colour) are charged: lightning crawls over the tile and
// strikes it from the sky now and then, so they read as dangerous squares. When a rival lands on one and pays
// rent, a bolt hits their token. Presentation only.
let cv=null,ctx=null,raf=0,last='',surge={},seed=1,zaps=[];
const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function ensure(){if(cv)return;cv=document.createElement('canvas');cv.id='vsChain';cv.setAttribute('aria-hidden','true');
 Object.assign(cv.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'2'});document.body.appendChild(cv);ctx=cv.getContext('2d')}
function proj(x,y,z){try{const m=CAMM&&CAMM.vp;if(!m)return null;const cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],cw=m[3]*x+m[7]*y+m[11]*z+m[15];if(cw<=0)return null;
 const r=GL.canvas.getBoundingClientRect();return[r.left+(cx/cw+1)/2*r.width,r.top+(1-cy/cw)/2*r.height]}catch(e){return null}}
const Y=.14;
function corners(i){const r=rect(i);return[[r.x,r.y],[r.x+r.w,r.y],[r.x+r.w,r.y+r.h],[r.x,r.y+r.h]].map(([X,Z])=>proj(wx(X),Y,wz(Z)))}
function centre(i){const r=rect(i);return[wx(r.x+r.w/2),Y,wz(r.y+r.h/2)]}
// Charged streets: every street whose owner holds at least two of its colour.
function charged(){const out=[];if(!G)return out;for(const g of Object.keys(GROUPS)){const by={};GROUPS[g].forEach(i=>{const o=G.own[i];if(o&&o.o>=0&&!o.m)(by[o.o]=by[o.o]||[]).push(i)});
 for(const [o,list] of Object.entries(by))if(list.length>=2){const full=list.length===GROUPS[g].length;list.forEach(i=>out.push({i,g,o:+o,full,n:list.length}))}}return out}
// Chain links (kept for tests and the Hints panel): consecutive charged streets of one owner and colour.
function links(){const out=[],seen={};for(const c of charged()){const k=c.g+c.o;(seen[k]=seen[k]||[]).push(c)}
 for(const list of Object.values(seen)){for(let k=0;k<list.length-1;k++)out.push({g:list[0].g,o:list[0].o,a:list[k].i,b:list[k+1].i,full:list[0].full});if(list[0].full&&list.length>2)out.push({g:list[0].g,o:list[0].o,a:list[list.length-1].i,b:list[0].i,full:true})}return out}
function path(a,b,amp,steps){const pts=[];for(let k=0;k<=steps;k++){const t=k/steps,j=(k===0||k===steps)?0:(rnd()-.5)*amp;const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;pts.push([a[0]+dx*t-dy/l*j,a[1]+dy*t+dx/l*j])}return pts}
function stroke(pts,w,col,alpha,blur){ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=w;ctx.shadowColor=col;ctx.shadowBlur=blur||0;ctx.beginPath();pts.forEach((p,k)=>k?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.shadowBlur=0}
function boltDown(top,bot,col,w,alpha){const p=path(top,bot,Math.hypot(bot[0]-top[0],bot[1]-top[1])*.18,14);stroke(p,w*3.2,col,alpha*.35,24);stroke(p,w,col,alpha,10);stroke(p,Math.max(1,w*.4),'#fff',alpha);
 for(let f=0;f<3;f++){const o=p[3+Math.floor(rnd()*8)],br=[o];let x=o[0],y=o[1];for(let m=0;m<3;m++){x+=(rnd()-.5)*20;y+=rnd()*14;br.push([x,y])}stroke(br,1.3,col,alpha*.8,6)}}
function tokenScreen(pid){try{const t=tok3&&tok3[pid];if(!t)return null;const W=nodeWorld(t).M;return proj(W[12],W[13]+.25,W[14])}catch(e){return null}}
function draw(now){raf=requestAnimationFrame(draw);if(!on()||document.hidden||!$('#ui')||$('#ui').hidden){if(cv)cv.hidden=true;return}
 ensure();cv.hidden=false;const dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const C=charged(),key=C.map(c=>c.i+':'+c.o).join('|');
 if(key!==last){const prev=new Set(last.split('|'));for(const c of C)if(!prev.has(c.i+':'+c.o)){surge[c.i]=now;if(typeof isLocalHuman==='function'&&isLocalHuman(G.players[c.o])){try{SkylineFeel.haptic(c.full?'success':'medium')}catch(e){}try{sfx(c.full?'build':'coin')}catch(e){}}}last=key}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;seed=1+Math.floor(now/(reduce?700:60));ctx.lineCap='round';ctx.lineJoin='round';ctx.globalCompositeOperation='lighter';
 for(const c of C){const q=corners(c.i);if(q.some(p=>!p))continue;const col=GC[c.g]||'#9fe0ff',s=surge[c.i]?Math.max(0,1-(now-surge[c.i])/1600):0,mine=typeof isLocalHuman==='function'&&isLocalHuman(G.players[c.o]),k=(c.full?1:.7)*(mine?1:.8);
  const flick=.55+.45*Math.sin(now*.021+c.i*1.7)*Math.sin(now*.017+c.i);
  // Charged rim around the tile.
  stroke([...q,q[0]],c.full?3:2,col,(.35+.4*flick)*k+s*.4,14);
  // Lightning crawling across the tile surface.
  for(let a=0;a<(c.full?3:2);a++){const e1=Math.floor(rnd()*4),e2=(e1+1+Math.floor(rnd()*3))%4,t1=rnd(),t2=rnd(),A=[q[e1][0]+(q[(e1+1)%4][0]-q[e1][0])*t1,q[e1][1]+(q[(e1+1)%4][1]-q[e1][1])*t1],B=[q[e2][0]+(q[(e2+1)%4][0]-q[e2][0])*t2,q[e2][1]+(q[(e2+1)%4][1]-q[e2][1])*t2];
   const p=path(A,B,10,9);stroke(p,2.4,col,.75*flick*k,10);stroke(p,.9,'#fff',.8*flick*k)}
  // A strike from the sky every few seconds (more often on a whole colour), always on a surge.
  const period=c.full?1900:3200,ph=(now+c.i*733)%period,strike=s>.75||ph<140;
  if(strike&&!reduce){const ctr=centre(c.i),bot=proj(...ctr),top=proj(ctr[0]+(rnd()-.5)*.6,ctr[1]+2.6,ctr[2]);if(bot&&top){boltDown(top,bot,col,c.full?3.2:2.4,1);ctx.globalAlpha=.5;ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(bot[0],bot[1],26,11,0,0,Math.PI*2);ctx.fill()}}}
 // Rivals who pay rent on a charged street get struck.
 zaps=zaps.filter(z=>now-z.at<900);for(const z of zaps){const t=(now-z.at)/900,p=tokenScreen(z.pid);if(!p)continue;const top=[p[0]+(rnd()-.5)*30,p[1]-H*.45];
  if(t<.55)boltDown(top,p,z.col,4.2,1-t);ctx.globalAlpha=(1-t)*.8;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p[0],p[1],10+t*46,0,Math.PI*2);ctx.fill();
  for(let k=0;k<10;k++){const a=k/10*Math.PI*2+z.at,r=12+t*60;ctx.fillStyle=z.col;ctx.globalAlpha=(1-t);ctx.fillRect(p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r*.6,3,3)}}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
// Rule (owner decision 4 Dec 2026): a charged street — the owner holds two streets of a colour but not the
// whole colour — takes +25% rent. A whole colour pays the classic double rent and can be built on.
const CHARGE_BONUS=.25;
function chargedPartial(i){if(!on())return false;const s=SQ[i],o=G.own[i];if(!s||s.t!=='prop'||!o||o.o<0||o.m)return false;const n=GROUPS[s.g].filter(j=>G.own[j].o===o.o&&!G.own[j].m).length;return n>=2&&n<GROUPS[s.g].length}
if(typeof rentFor==='function'){const _r=rentFor;rentFor=function(i){const r=_r.apply(this,arguments);return r&&chargedPartial(i)?Math.round(r*(1+CHARGE_BONUS)):r}}
if(typeof pay==='function'){const _pay=pay;pay=async function(p,amt,to,kind){
 try{if(on()&&kind==='rent'&&p&&to&&amt>0){const i=p.pos,c=charged().find(x=>x.i===i&&x.o===to.id);if(c){zaps.push({pid:p.id,col:GC[c.g]||'#9fe0ff',at:performance.now()});
  try{if(typeof isLocalHuman==='function'&&isLocalHuman(p))SkylineFeel.haptic('heavy')}catch(e){}try{sfx('rent')}catch(e){}
  try{if(typeof figG==='function')figG(p.id,'sulk',1.6)}catch(e){}setTimeout(()=>{try{const q=tokenScreen(p.id);if(!q)return;const d=document.createElement('div');d.className='vsZap';d.textContent=c.full?'⚡ Zapped!':'⚡ Zapped! +25% rent';Object.assign(d.style,{position:'fixed',left:q[0]+'px',top:(q[1]-30)+'px',transform:'translate(-50%,-50%)',font:'800 15px system-ui',color:'#fff',padding:'4px 10px',borderRadius:'12px',background:'#141c33e6',border:'1.5px solid '+(GC[c.g]||'#9fe0ff'),boxShadow:'0 0 14px '+(GC[c.g]||'#9fe0ff'),zIndex:30,pointerEvents:'none',transition:'transform .9s ease-out, opacity .9s ease-in'});document.body.append(d);requestAnimationFrame(()=>{d.style.transform='translate(-50%,-160%)';d.style.opacity='0'});setTimeout(()=>d.remove(),1000)}catch(e){}},60);}}}catch(e){}
 return _pay.apply(this,arguments)}}
raf=requestAnimationFrame(draw);
window.SkylineVenturesScatter=Object.freeze({apply,layout:()=>current,mapFor:k=>MAPS[k]&&Object.fromEntries(Object.entries(MAPS[k]).map(([i,o])=>[i,o.g])),chargedPartial,CHARGE_BONUS,active:()=>active,charged,zaps:()=>zaps.length,map:()=>Object.fromEntries(Object.entries(MAP).map(([i,o])=>[i,{g:o.g,from:o.i}])),links,sides:SIDES});
})();
