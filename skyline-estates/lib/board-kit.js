/* Board kit (Career Boards 7–10, 6 Dec 2026). Shared plumbing so every new Career board is the classic board with
   the same player panels and menus, its own skin and centrepiece, sharper street colours, a closer camera, a status
   chip in the top right and per-round rules that also run in fast simulations. Each board file calls
   SkylineBoardKit.register({...}) once. */
(function(){'use strict';
if(typeof SQ==='undefined'||window.SkylineBoardKit)return;
const REG={};
const cur=()=>typeof G!=='undefined'&&G&&G.set?REG[G.set.layout]:null;
const sideIdx=i=>Math.floor(i/10);
// Skin, theme, surround, camera, colour bands and the per-frame step, all keyed by the layout.
if(typeof boardSkin==='function'){const _b=boardSkin;boardSkin=function(){const c=cur();return c?c.SKIN:_b.apply(this,arguments)}}
if(typeof surroundFor==='function'){const _s=surroundFor;surroundFor=function(k){const c=cur();return c?Object.assign({key:'p:'+c.layout},c.SKIN.s):_s.apply(this,arguments)}}
if(typeof applyTheme==='function'){const _t=applyTheme;applyTheme=function(k){const c=cur();return _t.call(this,c?c.theme:k)}}
// Repair (7 Dec 2026): earlier builds of Aurora and Boards 7–10 wrote a sky theme ('night', 'rainy'…) into G.set.city,
// which is a city key; city awards and the end of the match then crashed. Saved matches are put back on a real city.
if(typeof startWith==='function'){const _sw=startWith;startWith=function(g){try{const x=g||G;if(x&&x.set&&typeof CITY_DATA!=='undefined'&&!CITY_DATA[x.set.city])x.set.city=CITY_DATA.skyline?'skyline':Object.keys(CITY_DATA)[0]}catch(e){}return _sw.apply(this,arguments)}}
if(typeof camOverview==='function'){const _co=camOverview;camOverview=function(){const r=_co.apply(this,arguments);try{if(cur())camT.L*=.94}catch(e){}return r}}
if(typeof drawCell==='function'){const _dc=drawCell;drawCell=function(ctx,i){_dc.apply(this,arguments);try{const c=cur();if(!c)return;const s=SQ[i];if(!s||s.t!=='prop')return;const r=rect(i),w=CW,h=C,col=c.AGC[s.g]||GC[s.g];
 ctx.save();ctx.translate(r.x+r.w/2,r.y+r.h/2);ctx.rotate(sideOf(i)*Math.PI/2);ctx.globalAlpha=.12;ctx.fillStyle=col;ctx.fillRect(-w/2,-h/2,w,h);ctx.globalAlpha=1;
 ctx.shadowColor=col;ctx.shadowBlur=12;ctx.fillStyle=col;ctx.fillRect(-w/2,-h/2,w,34);ctx.shadowBlur=0;ctx.fillStyle='rgba(255,255,255,.85)';ctx.fillRect(-w/2,-h/2+34,w,2.5);ctx.restore()}catch(e){}}}
if(typeof updateCity==='function'){const _u=updateCity;updateCity=function(dt,time){const r=_u.apply(this,arguments);
 try{for(const c of Object.values(REG)){const active=cur()===c;if(c.step)c.step(dt,time,active);if(active)chip(c)}}catch(e){console.warn('board-kit',e)}return r}}
// New-round hook: runs in normal play and fast simulations alike (advanceTurn is where the round counter moves).
if(typeof advanceTurn==='function'){const _a=advanceTurn;advanceTurn=function(){const r0=G.round,r=_a.apply(this,arguments);try{const c=cur();if(c&&c.onRound&&G.round!==r0)c.onRound(G.round);if(c&&c.onTurn)c.onTurn(P(G.turn))}catch(e){console.warn('board-kit round',e)}return r}}
// Status chip, top right (same place as Skyline Aurora's).
let chipKey='';function chip(c){let el=document.getElementById('boardKitChip');const html=c&&c.chip?c.chip():'';
 if(!html){if(el)el.hidden=true;chipKey='';return}
 if(!el){el=document.createElement('div');el.id='boardKitChip';Object.assign(el.style,{position:'fixed',top:'calc(env(safe-area-inset-top,0px) + 8px)',right:'calc(env(safe-area-inset-right,0px) + 80px)',zIndex:'8',display:'flex',flexDirection:'column',gap:'2px',alignItems:'flex-start',padding:'5px 12px',borderRadius:'14px',maxWidth:'240px',color:'#fff',font:'800 11.5px system-ui',pointerEvents:'none'});document.body.append(el)}
 Object.assign(el.style,{background:c.chipBg||'linear-gradient(90deg,#141a2eee,#24304fee)',border:'1px solid '+(c.chipEdge||'#ffffff55'),boxShadow:'0 0 18px '+(c.chipGlow||'#0006')});
 const key=c.layout+html;if(key!==chipKey){chipKey=key;el.innerHTML=html}el.hidden=false}
// Hide the chip whenever no kit board is active.
setInterval(()=>{if(!cur()){const el=document.getElementById('boardKitChip');if(el)el.hidden=true;chipKey=''}},800);
/* ---------- 3D helpers ---------- */
// The engine's torus stands upright (ring in the XY plane): flatRing lays one on the board.
const flatRing=(m,x,y,z,R,t)=>N(S3.geo.torus,m,x,y,z).sc(R,R,t).rot(Math.PI/2,0,0);
const glowTex=(()=>{let t=null;return()=>t||(t=texFrom(cnv(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)})))})();
function tileGlow(i,col,scale=1.5){const r=rect(i),m=mat('#ffffff',{tex:glowTex(),a:.5,blend:1,unlit:1,layer:2}),n=N(S3.geo.plane,m,wx(r.x+r.w/2),.075,wz(r.y+r.h/2)).sc(r.w*U*scale,1,r.h*U*scale);m.c=hex(col);n.m=m;ROOT.add(n);return n}
function tileXZ(i){const r=rect(i);return[wx(r.x+r.w/2),wz(r.y+r.h/2)]}
function seg(parent,a,b,m,w){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-3;
 const h=new Node().at((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);h.r=[0,Math.atan2(dx,dz),0];const c=N(S3.geo.cyl8,m,0,0,0).sc(w,L,w);c.r=[Math.atan2(Math.hypot(dx,dz),dy),0,0];h.add(c);parent.add(h);return h}
// Short-lived effects: fx(node, ms, tick(t,node)) adds a node and removes it after ms.
const FX=[];function fx(n,ms,tick){if(typeof FAST!=='undefined'&&FAST)return;ROOT.add(n);FX.push({n,at:performance.now(),ms,tick})}
if(typeof updateCity==='function'){const _u2=updateCity;updateCity=function(){const r=_u2.apply(this,arguments);try{const now=performance.now();for(let k=FX.length-1;k>=0;k--){const f=FX[k],t=(now-f.at)/f.ms;if(t>=1){ROOT.remove(f.n);FX.splice(k,1)}else if(f.tick)f.tick(t,f.n)}}catch(e){}return r}}
const name=g=>(typeof GNAME!=='undefined'&&GNAME[g])||g;
const dot=(col)=>`<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${col};box-shadow:0 0 8px ${col};margin-right:5px;vertical-align:-1px"></span>`;
const SIDES=['Bottom','Left','Top','Right'];
const me=()=>{try{return G.players.find(p=>!p.ai&&!p.bankrupt&&(typeof isLocalHuman!=='function'||isLocalHuman(p)))}catch(e){return null}};
const say=m=>{if(!FAST)try{toast(m)}catch(e){}};
function register(c){REG[c.layout]=c;if(c.paint)SKIN_ART[c.SKIN.id]={paint:c.paint,center:c.center};if(c.center)CITY_CENTERS['skin:'+c.SKIN.id]=c.center;c.on=()=>cur()===c;return c}
window.SkylineBoardKit=Object.freeze({register,flatRing,cur,sideIdx,tileGlow,tileXZ,seg,fx,name,dot,SIDES,me,say,REG});
})();
