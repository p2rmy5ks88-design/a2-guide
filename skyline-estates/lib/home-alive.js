/* Living Home background (Dec 2026).
   Draws a gentle, always-on layer over the Lagos evening photo: twinkling tower windows, shimmering water,
   drifting clouds, travelling bridge lights, a blinking pylon beacon and small boats crossing the lagoon.
   Presentation only. Paused when the Home is hidden or the tab is in the background; a still frame is drawn
   when Reduce Motion is on (html.calm or the system setting). Coordinates are in the 1920x1080 art space and
   mapped with the same "cover, centre" fit the photo uses. */
(()=>{
'use strict';
const W=1920,H=1080;
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};
// Tower faces (x0,x1,yTop,yBottom) traced from art/home-lagos.jpg
const TOWERS=[[262,340,300,480],[360,430,270,480],[460,544,194,480],[576,656,156,480],[676,744,340,480],[764,850,296,480],[894,950,344,480],[960,1010,366,480],[1060,1096,416,480]];
const WIN=[];TOWERS.forEach(([a,b,t,btm])=>{const n=Math.round((b-a)*(btm-t)/900);for(let i=0;i<n;i++)WIN.push({x:a+rnd()*(b-a),y:t+rnd()*(btm-t),p:rnd()*6.28,s:.25+rnd()*.9,w:rnd()<.3})});
const CLOUDS=Array.from({length:5},(_,i)=>({x:rnd()*W,y:60+rnd()*300,r:140+rnd()*220,v:4+rnd()*6,a:.05+rnd()*.06,h:i%2?'255,170,200':'190,170,255'}));
const BOATS=[{y:600,v:16,len:22,t0:0},{y:560,v:-10,len:14,t0:40}];
const DECK=[860,1660],DECKY=499,PY=[1264,200];
let cv=null,cx=null,raf=0,last=0,t=0,still=false;
const calm=()=>document.documentElement.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
function fit(){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 const k=Math.max(w/W,h/H);let px=.5,py=.5;try{const ph=cv.parentNode.querySelector('.hd-photo'),bp=getComputedStyle(ph).backgroundPosition.split(' ');px=parseFloat(bp[0])/100;py=parseFloat(bp[1]||'50')/100;if(isNaN(px))px=.5;if(isNaN(py))py=.5}catch(e){}return{k,ox:(w-W*k)*px,oy:(h-H*k)*py}}
function draw(){const {k,ox,oy}=fit();const c=cx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(k,0,0,k,ox,oy);c.globalCompositeOperation='lighter';
 // clouds: soft tinted puffs drifting right, wrapping round
 CLOUDS.forEach(o=>{const x=((o.x+o.v*t)%(W+2*o.r))-o.r,g=c.createRadialGradient(x,o.y,0,x,o.y,o.r);g.addColorStop(0,`rgba(${o.h},${o.a})`);g.addColorStop(1,`rgba(${o.h},0)`);c.fillStyle=g;c.fillRect(x-o.r,o.y-o.r*.5,o.r*2,o.r);});
 // windows twinkle
 WIN.forEach(o=>{const v=.5+.5*Math.sin(o.p+t*o.s);if(v<.55)return;c.fillStyle=o.w?`rgba(235,245,255,${(v-.55)*1.9})`:`rgba(255,214,140,${(v-.55)*2})`;c.fillRect(o.x,o.y,4,5)});
 // water shimmer: short horizontal glints sliding along the lagoon
 for(let i=0;i<70;i++){const y=540+((i*37)%150),sp=8+(i%5)*3,x=360+((i*211+t*sp*(i%2?1:-1))%1300+1300)%1300,a=.08+.12*Math.max(0,Math.sin(t*1.3+i));c.fillStyle=`rgba(255,${200+(i%3)*20},${150+(i%4)*25},${a})`;c.fillRect(x,y,14+(i%4)*8,1.6)}
 // bridge: cars as warm/white lights moving along the deck, beacon on the pylon
 for(let i=0;i<9;i++){const L=DECK[1]-DECK[0],d=(i*L/9+t*40*(i%2?1:-1))%L,x=DECK[0]+(d+L)%L;c.fillStyle=i%2?'rgba(255,240,220,.85)':'rgba(255,120,90,.8)';c.beginPath();c.arc(x,DECKY+(i%2?0:3),3.4,0,6.28);c.fill()}
 const b=.5+.5*Math.sin(t*2.4);const g=c.createRadialGradient(PY[0],PY[1],0,PY[0],PY[1],18);g.addColorStop(0,`rgba(255,80,70,${.25+.6*b})`);g.addColorStop(1,'rgba(255,80,70,0)');c.fillStyle=g;c.fillRect(PY[0]-18,PY[1]-18,36,36);
 // boats with lights and a fading wake
 BOATS.forEach(o=>{const span=1300,x=360+(((o.t0+t)*o.v)%span+span)%span,dir=Math.sign(o.v);
  const w=c.createLinearGradient(x,0,x-dir*120,0);w.addColorStop(0,'rgba(255,230,200,.35)');w.addColorStop(1,'rgba(255,230,200,0)');c.fillStyle=w;c.fillRect(Math.min(x,x-dir*120),o.y+3,120,1.6);
  c.fillStyle='rgba(255,236,200,.9)';c.fillRect(x-o.len/2,o.y,o.len,2.4);c.fillStyle='rgba(255,90,80,.9)';c.fillRect(x+dir*o.len/2-1,o.y-3,2,2)});
 c.globalCompositeOperation='source-over'}
function loop(now){raf=0;if(!cv||!cv.isConnected){cv=null;return}const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
 if(document.hidden){last=0;return}if(calm()){if(!still){t=30;draw();still=true}return}still=false;t+=dt;draw();raf=requestAnimationFrame(loop)}
function kick(){if(!raf&&cv)raf=requestAnimationFrame(loop)}
function attach(){const B=document.querySelector('#title .home>.hd-bg.art:not(.day)');if(!B){return}let c=B.querySelector('canvas.hd-live');if(!c){c=document.createElement('canvas');c.className='hd-live';c.setAttribute('aria-hidden','true');const ph=B.querySelector('.hd-photo');ph?ph.after(c):B.append(c)}
 if(c!==cv){cv=c;cx=c.getContext('2d');still=false;last=0}kick()}
const st=document.createElement('style');st.textContent=`#title .home.hd-on .hd-bg canvas.hd-live{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}`;document.head.append(st);
let q=0;new MutationObserver(()=>{if(!q)q=setTimeout(()=>{q=0;attach()},250)}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',kick);
window.SkylineHomeAlive={attach,frame:s=>{t=s;if(cv)draw()}};
attach();
})();
