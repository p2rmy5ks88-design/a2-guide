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
let cv=null,cx=null,raf=0,last=0,t=0,still=false,mode='lagos';
const calm=()=>document.documentElement.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
function fit(){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 const k=Math.max(w/W,h/H);let px=.5,py=.5;try{const ph=cv.parentNode.querySelector('.hd-photo'),bp=getComputedStyle(ph).backgroundPosition.split(' ');px=parseFloat(bp[0])/100;py=parseFloat(bp[1]||'50')/100;if(isNaN(px))px=.5;if(isNaN(py))py=.5}catch(e){}return{k,ox:(w-W*k)*px,oy:(h-H*k)*py}}
function draw(){if(mode==='coral'){cbDraw();return}const {k,ox,oy}=fit();const c=cx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(k,0,0,k,ox,oy);c.globalCompositeOperation='lighter';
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

/* ---- Coral Bay Promenade (owner-supplied Living Harbour v2, 17 Dec 2026) ----
   A 16-second loop: palm fronds flex in the breeze, sunlit ripples travel across the water (both by shifting thin
   strips of the photo inside soft masks), and a white yacht and a small blue launch cruise opposite ways with wakes.
   Horizon, marina, terrace and camera stay still. Masks and boat lanes are normalised to art/home-coral-bay.webp. */
const CB={W:1280,H:720,plate:null,masks:null,buf:null,loading:false};
const CB_LAYERS=[
 {kind:'water',points:[[0.077,0.524],[0.22,0.522],[0.48,0.539],[0.77,0.556],[0.941,0.547],[0.965,0.639],[0.90,0.676],[0.56,0.669],[0.14,0.648],[0.039,0.637],[0.02,0.568]]},
 {kind:'palm',anchor:0.231,points:[[0.746,0],[1,0],[1,0.318],[0.956,0.326],[0.925,0.275],[0.889,0.271],[0.865,0.398],[0.789,0.365],[0.744,0.261],[0.737,0.16]]}];
const CB_BOATS=[{path:[0.035,0.630,0.965,0.599],start:0.0,end:0.97,scale:1.0,accent:'#975745',roof:'#fbfaf1'},
 {path:[0.930,0.564,0.065,0.556],start:0.155,end:0.995,scale:0.56,accent:'#28516a',roof:'#fff7dd'}];
function cbLoad(src){if(CB.plate||CB.loading)return;CB.loading=true;const img=new Image();img.onload=()=>{const {W,H}=CB,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
  const plate=mk();plate.getContext('2d').drawImage(img,0,0,W,H);CB.buf=mk();
  CB.masks=CB_LAYERS.map(l=>{const mask=mk(),m=mask.getContext('2d'),ys=l.points.map(q=>q[1]*H),xs=l.points.map(q=>q[0]*W);m.filter='blur(8px)';m.beginPath();l.points.forEach(([x,y],i)=>i?m.lineTo(x*W,y*H):m.moveTo(x*W,y*H));m.closePath();m.fill();
   return {...l,mask,lo:Math.max(0,Math.floor(Math.min(...ys)-15)),hi:Math.min(H,Math.ceil(Math.max(...ys)+15)),left:Math.max(0,Math.floor(Math.min(...xs)-23)),right:Math.min(W,Math.ceil(Math.max(...xs)+23))}});
  CB.plate=plate;CB.loading=false;still=false;if(cv)draw();kick()};img.onerror=()=>{CB.loading=false};img.src=src}
function cbBoats(c,u,W,H){for(const [i,s] of [...CB_BOATS.entries()].reverse()){const k=(u-s.start)/(s.end-s.start);if(k<=0||k>=1)continue;
  const [x0,y0,x1,y1]=s.path,dir=Math.sign(x1-x0),size=s.scale,x=(x0+(x1-x0)*k)*W,y=(y0+(y1-y0)*k)*H+Math.sin(k*11*Math.PI)*0.7,vis=Math.min(1,k*14,(1-k)*14);
  c.save();c.translate(x,y);c.scale(dir*size,size);const wake=c.createLinearGradient(-158,0,-12,0);wake.addColorStop(0,'rgba(217,255,255,0)');wake.addColorStop(.42,'rgba(226,255,255,.39)');wake.addColorStop(1,'rgba(252,255,255,.84)');
  c.globalAlpha=vis;c.strokeStyle=wake;c.lineCap='round';for(const side of [-1,1]){c.beginPath();c.moveTo(-26,2);c.quadraticCurveTo(-70,4,-153,6+side*16);c.lineWidth=2.2;c.stroke()}
  for(let n=0;n<28;n++){const drift=(n/28+k*4.5)%1,xx=-25-125*drift,yy=4+Math.sin(n*2.39)*(2+13*drift);c.fillStyle='rgba(233,255,255,'+((1-drift)*(.27+.27*Math.abs(Math.sin(n*7.3))))+')';c.fillRect(xx,yy,1.5+3*(1-drift),n%3===0?1.5:.85)}
  const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([px,py],j)=>j?c.lineTo(px,py):c.moveTo(px,py));c.closePath();c.fill()};
  poly([[-38,3],[35,0],[22,7],[-27,9]],'rgba(7,70,83,.51)');poly([[-33,-7],[36,-11],[29,-3],[17,2],[-27,4]],'#b2c1c2');poly([[-33,-7],[36,-11],[30,-7],[19,-3],[-30,0]],'#fff9e9');poly([[-30,0],[19,-3],[27,-5],[18,1],[-28,3]],s.accent);
  poly(i===0?[[-22,-8],[-14,-19],[7,-20],[21,-10]]:[[-24,-8],[-17,-24],[9,-25],[23,-10]],'#bed6d6');poly(i===0?[[-15,-17],[-2,-18],[-3,-11],[-19,-10]]:[[-18,-20],[-5,-21],[-5,-11],[-21,-10]],'#436477');
  poly(i===0?[[0,-18],[7,-18],[17,-12],[-1,-11]]:[[-2,-21],[10,-22],[20,-12],[-3,-11]],'#648d9b');poly(i===0?[[-17,-19],[7,-21],[12,-19],[-21,-17]]:[[-19,-24],[10,-26],[14,-23],[-22,-21]],s.roof);c.restore()}}
function cbDraw(){const {W,H,plate,buf}=CB;if(!plate)return false;const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2,1920/Math.max(1,r.width),1080/Math.max(1,r.height));
  const sw=Math.max(1,Math.round(r.width*d)),sh=Math.max(1,Math.round(r.height*d));if(cv.width!==sw||cv.height!==sh){cv.width=sw;cv.height=sh}
  const c=cx,s=Math.max(sw/W,sh/H),tau=Math.PI*2;c.globalCompositeOperation='source-over';c.globalAlpha=1;c.setTransform(s,0,0,s,(sw-W*s)/2,(sh-H*s)/2);c.drawImage(plate,0,0);if(calm()){cv.dataset.ready='';return true}
  const a=(((t%16)+16)%16)/16*tau,b=buf.getContext('2d');
  for(const l of CB.masks){b.globalCompositeOperation='source-over';b.clearRect(l.left,l.lo,l.right-l.left,l.hi-l.lo);
   for(let y=l.lo;y<l.hi;y+=4){const h=Math.min(4,H-y),dx=l.kind==='water'?6.2*Math.sin(.113*y-a*6)+2.3*Math.sin(.041*y+a*4):(9.8*Math.sin(a*2+.025*y)+3.6*Math.sin(a*4+.039*y))*Math.min(1,Math.abs(y/H-l.anchor)/.14);
    b.drawImage(plate,l.left,y,l.right-l.left,h,l.left+dx,y,l.right-l.left,h)}
   b.globalCompositeOperation='destination-in';b.drawImage(l.mask,0,0);b.globalCompositeOperation='source-over';c.globalAlpha=l.kind==='water'?.74:.93;
   c.drawImage(buf,l.left,l.lo,l.right-l.left,l.hi-l.lo,l.left,l.lo,l.right-l.left,l.hi-l.lo);c.globalAlpha=1}
  cbBoats(c,a/tau,W,H);cv.dataset.ready='';return true}
function loop(now){raf=0;if(!cv||!cv.isConnected){cv=null;return}const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
 if(document.hidden){last=0;return}if(calm()){if(!still){t=30;draw();still=true}return}still=false;t+=dt;if(mode!=='coral'||(now-(loop.at||0))>=32){loop.at=now;draw()}raf=requestAnimationFrame(loop)}
function kick(){if(!raf&&cv)raf=requestAnimationFrame(loop)}
function attach(){const B=document.querySelector('#title .home>.hd-bg.art:not(.day)');if(!B){if(cv&&!cv.isConnected)cv=null;return}const m=B.classList.contains('coral')?'coral':'lagos';let c=B.querySelector('canvas.hd-live');
 if(c&&c.dataset.mode!==m){c.remove();c=null}
 if(!c){c=document.createElement('canvas');c.className='hd-live'+(m==='coral'?' coral':'');c.dataset.mode=m;c.setAttribute('aria-hidden','true');const ph=B.querySelector('.hd-photo');ph?ph.after(c):B.append(c)}
 if(m==='coral'){const u=(B.querySelector('.hd-photo').style.backgroundImage.match(/url\(["']?([^"')]+)/)||[])[1]||'art/home-coral-bay.webp';cbLoad(u)}
 if(c!==cv){cv=c;cx=c.getContext('2d');mode=m;still=false;last=0}kick()}
const st=document.createElement('style');st.textContent=`#title .home.hd-on .hd-bg canvas.hd-live{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}#title .home.hd-on .hd-bg canvas.hd-live.coral{opacity:0}#title .home.hd-on .hd-bg canvas.hd-live.coral[data-ready]{opacity:1}`;document.head.append(st);
let q=0;new MutationObserver(()=>{if(!q)q=setTimeout(()=>{q=0;attach()},250)}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',kick);
window.SkylineHomeAlive={attach,frame:s=>{t=s;if(cv)draw()}};
attach();
})();
