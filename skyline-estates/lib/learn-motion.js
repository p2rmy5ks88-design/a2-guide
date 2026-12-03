/* How to Play in motion (Dec 2026): four short looping explainers drawn live on canvas, in the game's colours.
   1. A full colour set doubles the rent.   2. Houses and towers raise it step by step.
   3. Rarity and mastery add a percentage.  4. The district set bonus pays back half the first house.
   They run only while visible, pause off screen, and show a still final frame with reduced motion. */
(function(){'use strict';
if(typeof paneLearn!=='function'||window.SkylineLearnMotion)return;
const GOLD='#f2c457',INK='#0d1736',CARD='#fffaf0',GREEN='#3fbf7f',RAR=[['Common','#9ea9b6'],['Rare','#3d9aff'],['Epic','#b852f4'],['Legendary','#e4b74e'],['Mythic','#f07abf']];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),seg=(t,a,b)=>clamp((t-a)/(b-a)),ease=t=>{t=clamp(t);return t*t*(3-2*t)},back=t=>{t=clamp(t);const s=1.7;return 1+(s+1)*Math.pow(t-1,3)+s*Math.pow(t-1,2)};
const money=n=>'SC '+(n>=1000?(n/1000).toFixed(n%1000?2:1).replace(/\.0+$/,'')+'B':Math.round(n)+'M');
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function deed(c,x,y,w,h,col,name,o={}){c.save();c.globalAlpha*=o.a??1;rr(c,x,y,w,h,8);c.fillStyle=CARD;c.fill();c.save();c.clip();c.fillStyle=col;c.fillRect(x,y,w,h*.26);c.restore();
  c.fillStyle='#22283a';c.font=`800 ${Math.round(w*.15)}px system-ui,-apple-system,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(name,x+w/2,y+h*.45);
  if(o.owner){c.fillStyle=o.owner;c.beginPath();c.arc(x+w-10,y+h-11,6.5,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}
  if(o.gem){c.fillStyle=o.gem;c.beginPath();c.moveTo(x+11,y+h-18);c.lineTo(x+17,y+h-11);c.lineTo(x+11,y+h-4);c.lineTo(x+5,y+h-11);c.closePath();c.fill()}
  c.restore()}
function houses(c,x,base,n,s=1){for(let k=0;k<n;k++){const hx=x+k*13*s;c.fillStyle='#3fbf7f';c.fillRect(hx,base-9*s,10*s,9*s);c.beginPath();c.moveTo(hx-1.5*s,base-9*s);c.lineTo(hx+5*s,base-15*s);c.lineTo(hx+11.5*s,base-9*s);c.closePath();c.fillStyle='#2b9a62';c.fill()}}
function tower(c,x,base,h,col='#e0484d'){c.fillStyle=col;c.fillRect(x,base-h,22,h);c.fillStyle='rgba(255,255,255,.75)';for(let r=0;r<Math.floor(h/9);r++)for(let k=0;k<2;k++)c.fillRect(x+4+k*9,base-h+5+r*9,5,4)}
function pill(c,x,y,text,o={}){c.save();c.font=`800 ${o.size||15}px system-ui,-apple-system,sans-serif`;const w=c.measureText(text).width+20,h=(o.size||15)+13;c.translate(x,y);if(o.s)c.scale(o.s,o.s);
  rr(c,-w/2,-h/2,w,h,h/2);c.fillStyle=o.bg||'rgba(255,255,255,.12)';c.fill();if(o.ring){c.strokeStyle=o.ring;c.lineWidth=2;c.stroke()}c.fillStyle=o.fg||'#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(text,0,1);c.restore()}
function coins(c,x0,y0,x1,y1,p,n=5){for(let k=0;k<n;k++){const q=clamp(p*1.4-k*.08);if(q<=0||q>=1)continue;const x=x0+(x1-x0)*q,y=y0+(y1-y0)*q-Math.sin(q*Math.PI)*40;c.fillStyle=GOLD;c.beginPath();c.arc(x,y,6,0,7);c.fill();c.strokeStyle='#a87a16';c.lineWidth=1.5;c.stroke()}}
function token(c,x,y){c.fillStyle='#ffd34d';c.beginPath();c.arc(x,y,9,0,7);c.fill();c.strokeStyle='#1d2440';c.lineWidth=2.5;c.stroke()}

/* each scene: draw(c,W,H,t) with t looping over `len` seconds; `end` = a time that shows the whole idea (reduced motion) */
const SCENES=[
 {id:'set',title:'Own the whole colour set',text:'Owning every street of one colour doubles the rent, even before you build.',len:6.4,end:5.2,
  draw(c,W,H,t){const cw=64,ch=82,gap=12,x0=W/2-(cw*3+gap*2)/2,y0=34,col='#e38b4a',names=['LAGOS','ABUJA','ACCRA'];
   for(let k=0;k<3;k++){const own=t>2.2+k*.35;deed(c,x0+k*(cw+gap),y0,cw,ch,col,names[k],{owner:own?'#2f8cff':null,a:ease(seg(t,k*.2,k*.2+.4))})}
   const hop=seg(t,.9,1.6),tx=x0-26+(cw/2+26+cw+gap)*ease(hop),ty=y0+ch+16-Math.sin(hop*Math.PI)*24;token(c,tx,ty);
   const dbl=t>3.6;pill(c,W/2,y0+ch+46,dbl?'Rent ×2 = SC 8M':'Rent SC 4M',{bg:dbl?'rgba(242,196,87,.2)':'rgba(255,255,255,.12)',ring:dbl?GOLD:null,fg:dbl?'#ffe29a':'#fff',s:dbl?back(seg(t,3.6,4.1))*.15+.85+.0:ease(seg(t,1.5,1.9)),size:15});
   if(t>2.2&&t<3.5)pill(c,W/2,18,'Full set!',{bg:'rgba(47,140,255,.25)',fg:'#cfe4ff',size:12,s:ease(seg(t,2.9,3.2))});
   coins(c,tx,ty,W-20,10,seg(t,4.1,5.3))}},
 {id:'build',title:'Houses, then a tower',text:'With a full set you can build. Each house raises the rent a lot; four houses make way for a tower.',len:7,end:6,
  draw(c,W,H,t){const x=26,y=40,cw=78,ch=96;deed(c,x,y,cw,ch,'#3f9a8c','KENYATTA');
   const vals=[8,20,50,130,180,225],labels=['Full set','1 house','2 houses','3 houses','4 houses','Tower'],step=Math.min(5,Math.floor(clamp((t-.6)/.85,0,5.99)));
   if(step<5)houses(c,x+6,y-2,step,1);else{const k=ease(seg(t,.6+5*.85,.6+5*.85+.35));tower(c,x+cw/2-11,y-2,30*k+2)}
   const bx=128,bw=W-bx-18,bh=H-70,by=28;
   vals.forEach((v,k)=>{const on=k<=step,h=bh*v/225*(on?ease(seg(t,.6+k*.85,.6+k*.85+.35)):0),w=(bw-5*6)/6,xx=bx+k*(w+6);c.fillStyle='rgba(255,255,255,.08)';c.fillRect(xx,by,w,bh);c.fillStyle=k===5?'#e0484d':'#3fbf7f';c.fillRect(xx,by+bh-h,w,h)});
   pill(c,bx+bw/2,by+bh+22,labels[step]+': rent '+money(vals[step]),{size:13,bg:'rgba(255,255,255,.12)'})}},
 {id:'rarity',title:'Rarity and mastery',text:'Upgrade a street in Portfolio to raise its rent in every match: up to +25% at Mythic, plus up to +5% for mastery.',len:7.2,end:6.6,
  draw(c,W,H,t){const x=24,y=36,cw=78,ch=96,lv=Math.min(4,Math.floor(clamp((t-.4)/1,0,4.99))),boost=[0,5,10,15,25][lv],gold=t>5.6;
   deed(c,x,y,cw,ch,'#3f5f9e','FIFTH AVE',{gem:RAR[lv][1]});
   if(lv===4){c.fillStyle=GOLD;c.beginPath();const cx=x+cw/2,cy=y-10;c.moveTo(cx-14,cy+6);c.lineTo(cx-14,cy-6);c.lineTo(cx-7,cy);c.lineTo(cx,cy-9);c.lineTo(cx+7,cy);c.lineTo(cx+14,cy-6);c.lineTo(cx+14,cy+6);c.closePath();c.fill()}
   RAR.forEach(([n,col],k)=>{const yy=30+k*21,on=k<=lv;c.fillStyle=on?col:'rgba(255,255,255,.15)';c.beginPath();c.arc(126,yy,6,0,7);c.fill();c.fillStyle=on?'#fff':'rgba(255,255,255,.35)';c.font=`${k===lv?800:600} 13px system-ui,-apple-system,sans-serif`;c.textAlign='left';c.textBaseline='middle';c.fillText(n,138,yy)});
   pill(c,W-62,52,'+'+(boost+(gold?5:0))+'% rent',{size:15,bg:lv===4?'rgba(240,122,191,.22)':'rgba(255,255,255,.12)',ring:lv===4?'#f07abf':null,s:ease(seg(t,.4+lv,.7+lv))*.1+.9});
   if(gold)pill(c,W-62,92,'🥇 Gold mastery +5%',{size:11,bg:'rgba(242,196,87,.18)',fg:'#ffe29a',s:ease(seg(t,5.6,6))})}},
 {id:'setbonus',title:'District set bonus',text:'Get every street of a district to Epic or better in Portfolio: in each match, the first house there pays back half its price.',len:6.6,end:5.6,
  draw(c,W,H,t){const cw=60,ch=78,gap=10,x0=W/2-(cw*3+gap*2)/2,y0=40,names=['SHIBUYA','GINZA','ROPPONGI'];
   for(let k=0;k<3;k++){const ep=t>.6+k*.45;deed(c,x0+k*(cw+gap),y0,cw,ch,'#d9708f',names[k],{gem:ep?RAR[2][1]:RAR[0][1],owner:'#2f8cff'})}
   if(t>2.2){c.save();c.globalAlpha=ease(seg(t,2.2,2.6))*(.55+.45*Math.sin(t*5));c.strokeStyle='#b852f4';c.lineWidth=3;rr(c,x0-6,y0-6,cw*3+gap*2+12,ch+12,12);c.stroke();c.restore();pill(c,W/2,20,'Set bonus',{size:12,bg:'rgba(184,82,244,.25)',fg:'#ecd3ff'})}
   if(t>3)houses(c,x0+cw/2-5,y0-2,1,1);
   if(t>3)pill(c,W/2-50,y0+ch+30,'House SC 50M',{size:12,s:ease(seg(t,3,3.3))});
   if(t>3.8)pill(c,W/2+58,y0+ch+30,'+SC 25M back',{size:12,bg:'rgba(63,191,127,.22)',ring:GREEN,fg:'#bff3d6',s:back(seg(t,3.8,4.3))*.15+.85});
   coins(c,x0+cw/2,y0,W/2+58,y0+ch+30,seg(t,3.8,4.8),4)}}];

function mount(T){const body=T.querySelector('.tv2-body .tv2-bh');if(!body||T.querySelector('.lm-wrap'))return;
  const wrap=document.createElement('section');wrap.className='lm-wrap';wrap.setAttribute('aria-label','See it in motion');
  wrap.innerHTML='<h3 class="lm-h">See it in motion</h3><div class="lm-grid">'+SCENES.map(s=>`<figure class="lm-card" data-lm="${s.id}"><canvas aria-hidden="true"></canvas><figcaption><b>${s.title}</b><span>${s.text}</span></figcaption></figure>`).join('')+'</div>';
  body.after(wrap);
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items=[...wrap.querySelectorAll('.lm-card')].map(f=>({f,cv:f.querySelector('canvas'),s:SCENES.find(x=>x.id===f.dataset.lm),vis:false,t0:performance.now()}));
  const size=it=>{const r=it.cv.getBoundingClientRect(),d=Math.min(2.5,window.devicePixelRatio||1),w=Math.max(10,Math.round(r.width)),h=Math.round(w*.6);if(it.cv.width!==Math.round(w*d)){it.cv.width=Math.round(w*d);it.cv.height=Math.round(h*d);it.cv.style.height=h+'px'}it.W=w;it.H=h;it.d=d};
  const draw=(it,t)=>{size(it);const c=it.cv.getContext('2d');c.setTransform(it.d,0,0,it.d,0,0);c.clearRect(0,0,it.W,it.H);const g=c.createRadialGradient(it.W/2,it.H*.2,10,it.W/2,it.H*.5,it.W*.8);g.addColorStop(0,'#2b3e78');g.addColorStop(1,'#0d1736');c.fillStyle=g;c.fillRect(0,0,it.W,it.H);
    c.save();const k=it.W/300;c.scale(k,k);it.s.draw(c,300,180,t);c.restore()};
  if(reduce||!window.requestAnimationFrame){items.forEach(it=>draw(it,it.s.end));wrap.classList.add('lm-still');return}
  let io=null;if('IntersectionObserver' in window){io=new IntersectionObserver(es=>es.forEach(e=>{const it=items.find(x=>x.f===e.target);if(it)it.vis=e.isIntersecting}),{threshold:.15});items.forEach(it=>io.observe(it.f))}else items.forEach(it=>it.vis=true);
  items.forEach(it=>draw(it,it.s.end));
  const loop=now=>{if(!wrap.isConnected){io&&io.disconnect();return}for(const it of items)if(it.vis&&!document.hidden)draw(it,((now-it.t0)/1000)%it.s.len);requestAnimationFrame(loop)};requestAnimationFrame(loop)}
const _pl=paneLearn;paneLearn=function(T){const r=_pl.apply(this,arguments);try{const tab=(typeof setup!=='undefined'&&setup.learnTab)||'standard';if(tab==='standard'||tab==='classic')mount(T)}catch(e){console.warn('learn motion',e)}return r};
const css=document.createElement('style');css.id='skyline-learn-motion';css.textContent=`
.lm-wrap{margin:6px 0 14px}.lm-h{margin:0 0 8px;font:800 15px/1.2 var(--display,'Outfit',system-ui,sans-serif)}
.lm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.lm-card{margin:0;border-radius:14px;overflow:hidden;background:#0d1736;border:1px solid rgba(242,196,87,.35)}
.lm-card canvas{display:block;width:100%}
.lm-card figcaption{padding:8px 10px 10px;background:rgba(127,140,170,.12)}.lm-card b{display:block;font:800 13px/1.2 var(--display,'Outfit',sans-serif)}
.lm-card span{display:block;margin-top:3px;font:600 11.5px/1.4 var(--body,'Manrope',sans-serif);opacity:.85}`;document.head.append(css);
window.SkylineLearnMotion=Object.freeze({scenes:SCENES.map(s=>s.id)});
})();
