/* Skyline Estates — classic board moments (owner request 11 Dec 2026). Effects only: no rule, cash or turn changes.
   • Colour set complete: gold light sweeps the set's tiles and a banner names the district.
   • Tower built: fireworks burst over the street.
   • Big rent (SC 100M or more): coins fly from the payer's token to the owner's token.
   • Bankruptcy: dust clouds rise from every street the player owned.
   On the classic board family (Play Solo, Pass & Play, Custom, online rooms, City Ventures, World Tour). Career boards
   with their own skin keep their own effects. Off in fast simulations, hidden tabs and with Reduce motion. */
(()=>{
 'use strict';
 if(window.SkylineClassicFx||typeof updateCity!=='function')return;
 const RENT_FX=100;
 const quiet=()=>typeof FAST!=='undefined'&&FAST||document.hidden||!G||G.sim||(window.SkylineA11y&&SkylineA11y.reduced());
 const classic=()=>{try{if(!G||!G.set)return false;const K=window.SkylineBoardKit;if(K&&K.cur&&K.cur())return false;return G.set.career!=='origins'}catch(e){return false}};

 // ---------- screen positions ----------
 function project(x,y,z){try{const m=CAMM&&CAMM.vp;if(!m||!GL)return null;const cx=m[0]*x+m[4]*y+m[8]*z+m[12],cy=m[1]*x+m[5]*y+m[9]*z+m[13],cw=m[3]*x+m[7]*y+m[11]*z+m[15];if(cw<=0)return null;
  const r=GL.canvas.getBoundingClientRect();return{x:r.left+(cx/cw+1)/2*r.width,y:r.top+(1-cy/cw)/2*r.height}}catch(e){return null}}
 function tilePt(i,h=.2){try{const r=rect(i);return project(wx(r.x+r.w/2),h,wz(r.y+r.h/2))}catch(e){return null}}
 function tokPt(pid){try{const t=tok3&&tok3[pid];if(!t)return null;const W=nodeWorld(t).M;return project(W[12],W[13]+.6,W[14])}catch(e){return null}}

 // ---------- particle layer ----------
 let cv=null,ctx=null,parts=[],raf=0,last=0;
 function ensure(){if(cv)return;cv=document.createElement('canvas');cv.id='classicFx';cv.setAttribute('aria-hidden','true');
  Object.assign(cv.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'31'});document.body.append(cv);ctx=cv.getContext('2d')}
 function kick(){if(raf)return;last=performance.now();raf=requestAnimationFrame(step)}
 function step(now){raf=0;const dt=Math.min(.05,(now-last)/1000);last=now;const dpr=Math.min(2,window.devicePixelRatio||1),W=innerWidth,H=innerHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  parts=parts.filter(p=>(p.t+=dt)<p.life);
  for(const p of parts){const k=p.t/p.life;
   if(p.kind==='coin'){const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,x=p.x0+(p.x1-p.x0)*e,y=p.y0+(p.y1-p.y0)*e-Math.sin(Math.PI*e)*p.arc;
    ctx.globalAlpha=k>.9?(1-k)*10:1;ctx.fillStyle='#f6c53d';ctx.strokeStyle='#9a6a10';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y,p.r*Math.abs(Math.cos(p.t*9))+1,p.r,0,0,Math.PI*2);ctx.fill();ctx.stroke()}
   else{p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.globalAlpha=Math.max(0,1-k);
    if(p.kind==='dust'){ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1+k*1.6),0,Math.PI*2);ctx.fill()}
    else if(p.kind==='ring'){ctx.strokeStyle=p.col;ctx.lineWidth=4*(1-k)+1;ctx.shadowColor=p.col;ctx.shadowBlur=14;ctx.beginPath();ctx.arc(p.x,p.y,p.r+k*46,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0}
    else{ctx.fillStyle=p.col;ctx.shadowColor=p.col;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(p.x,p.y,p.r*(1-k*.5),0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}}}
  ctx.globalAlpha=1;if(parts.length)raf=requestAnimationFrame(step);else ctx.clearRect(0,0,W,H)}
 const add=list=>{ensure();parts.push(...list);kick()};
 const rnd=(a,b)=>a+Math.random()*(b-a);

 function sparkle(pt,col,n=30,spread=160){if(!pt)return;add(Array.from({length:n},(_,k)=>{const a=rnd(0,Math.PI*2),v=rnd(.3,1)*spread;return{kind:'spark',x:pt.x,y:pt.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,g:180,r:rnd(3,6),col:k%3?col:'#fff6d0',t:0,life:rnd(.7,1.2)}}));add([{kind:'ring',x:pt.x,y:pt.y,vx:0,vy:0,g:0,r:8,col,t:0,life:.7}])}
 function firework(pt){if(!pt)return;const cols=['#ffd36b','#ff6b8a','#7fd0ff','#8be3a6','#ffffff'];
  [0,.25,.5].forEach((d,j)=>setTimeout(()=>{const c={x:pt.x+rnd(-30,30),y:pt.y-60-j*22};sparkle(c,cols[(j*2)%cols.length],34,170)},d*1000))}
 function coins(a,b,n){if(!a||!b)return;add(Array.from({length:n},(_,k)=>({kind:'coin',x0:a.x+rnd(-8,8),y0:a.y+rnd(-8,8),x1:b.x+rnd(-8,8),y1:b.y+rnd(-6,6),arc:rnd(50,110),r:rnd(7,9),t:-k*.06,life:.9+k*.06})))}
 function dust(pt){if(!pt)return;add(Array.from({length:14},()=>({kind:'dust',x:pt.x+rnd(-14,14),y:pt.y+rnd(-6,6),vx:rnd(-30,30),vy:rnd(-50,-15),g:-10,r:rnd(5,10),col:'rgba(150,135,115,.55)',t:0,life:rnd(1,1.6)})))}
 function banner(text,sub,col){try{const e=document.createElement('div');e.className='cfx-banner';e.style.setProperty('--c',col||'#f2c457');e.innerHTML=`<b></b><span></span>`;
  e.querySelector('b').textContent=text;e.querySelector('span').textContent=sub||'';document.body.append(e);setTimeout(()=>e.remove(),3000)}catch(x){}}

 // ---------- moments ----------
 // Ownership and tower changes are read from the board each frame (purchases, trades and auctions alike).
 let snap=null,snapG=null;
 function state(){const sets={},towers={};for(const g of Object.keys(GROUPS)){const ids=GROUPS[g],o=G.own[ids[0]]&&G.own[ids[0]].o;if(o>=0&&ids.every(i=>G.own[i].o===o))sets[g]=o}
  G.own.forEach((o,i)=>{if(o&&o.h>=5)towers[i]=o.o});return{sets,towers}}
 function watch(){try{if(!G||!G.own||!GROUPS)return;const now=state();
  if(snapG!==G||!snap){snapG=G;snap=now;return}
  if(!quiet()&&classic()){
   for(const [g,o] of Object.entries(now.sets))if(snap.sets[g]!==o){const p=G.players[o],col=GC[g]||'#f2c457';
    GROUPS[g].forEach((i,k)=>setTimeout(()=>sparkle(tilePt(i),col,22,110),k*140));
    const name=(typeof CITY!=='undefined'&&CITY&&CITY.gname&&CITY.gname[g])||(typeof GNAME!=='undefined'&&GNAME[g])||'Colour';
    banner(`${name} set complete!`,p?`${p.name} can now build here`:'',col)}
   for(const i of Object.keys(now.towers))if(!(i in snap.towers))firework(tilePt(+i,1.2))}
  snap=now}catch(e){}}
 if(typeof updateCity==='function'){const _u=updateCity;updateCity=function(){const r=_u.apply(this,arguments);watch();return r}}

 if(typeof pay==='function'){const _p=pay;pay=async function(p,amt,to,kind){const big=!quiet()&&classic()&&to&&to.id!=null&&amt>=RENT_FX&&!p.bankrupt;const a=big?tokPt(p.id):null,b=big?tokPt(to.id):null;
  const r=await _p.apply(this,arguments);if(big&&r!==false)coins(a,b,Math.min(14,4+Math.floor(amt/100)));return r}}

 if(typeof bankrupt==='function'){const _b=bankrupt;bankrupt=function(p,to){let pts=[];try{if(!quiet()&&classic())pts=propsOf(p.id).map(i=>tilePt(i))}catch(e){}
  const r=_b.apply(this,arguments);try{if(pts.length||(!quiet()&&classic())){pts.forEach((pt,k)=>setTimeout(()=>dust(pt),k*90));banner(`${p.name} is bankrupt`,to?`Everything goes to ${to.name}`:'The bank takes the streets','#c8b8a0')}}catch(e){}return r}}

 const css=document.createElement('style');css.textContent=`
 .cfx-banner{position:fixed;left:50%;top:34%;z-index:39;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 22px;border-radius:16px;background:rgba(11,20,36,.9);border:2px solid var(--c);box-shadow:0 0 26px var(--c),0 10px 24px #0009;pointer-events:none;animation:cfxIn 3s ease-out both;text-align:center}
 .cfx-banner b{font:900 clamp(18px,3.4vw,28px)/1.1 system-ui,sans-serif;color:#fff3d6;text-shadow:0 0 12px var(--c)}
 .cfx-banner span{font:700 13px system-ui,sans-serif;color:#dfe8f2}
 @keyframes cfxIn{0%{opacity:0;transform:translate(-50%,-50%) scale(.7)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}20%{transform:translate(-50%,-50%) scale(1)}82%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%)}}
 html.calm .cfx-banner{animation:none;opacity:1}`;document.head.append(css);

 // Holiday token effects: a short gold spark trail behind a moving token, and a firework burst over it.
 function trail(pid){if(quiet())return;const pt=tokPt(pid);if(!pt)return;add(Array.from({length:4},(_,k)=>({kind:'spark',x:pt.x+rnd(-6,6),y:pt.y+rnd(4,14),vx:rnd(-25,25),vy:rnd(10,50),g:60,r:rnd(2,3.6),col:k%2?'#ffd36b':'#fff6d0',t:0,life:rnd(.45,.8)})))}
 function burst(pid){if(quiet())return;firework(tokPt(pid))}
 window.SkylineClassicFx=Object.freeze({RENT_FX,classic,state,banner,trail,burst,_test:{watch,parts:()=>parts.length}});
})();
