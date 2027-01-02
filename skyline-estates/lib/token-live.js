/* Living tokens (owner request 28 Dec 2026): the token on a player card moves. Wings beat, sails fill, wheels turn,
   chimneys smoke, and a tap gets a reaction. The game's own token pictures are bent on the graphics chip, so the
   art stays exactly as drawn and nothing new has to be downloaded. The marble base always stays still.
   Reduce Motion, or a device without WebGL, keeps the plain picture. Presentation only. */
(()=>{'use strict';
if(window.SkylineTokenLive)return;
const MAX=8,TAU=Math.PI*2,sin=Math.sin;
const calm=()=>document.documentElement.classList.contains('calm')||matchMedia('(prefers-reduced-motion: reduce)').matches;
const beat=(t,hz)=>Math.pow(Math.max(0,sin(t*hz*TAU)),6);
// Two ways to move a part. All positions are fractions of the picture, y pointing down.
// bend: everything beyond a pivot, growing along a direction (wings, sails, a whole body above its feet).
// part: an oval that turns, shifts or swells (wheels, a head, a drum skin). soft 0..1 is where its edge starts to fade.
// floor: a bend that points sideways stops above this height, so it can never pull the marble along.
const bend=(px,py,dx,dy,len,ang=0,sx=0,sy=0,floor=9)=>[0,px,py,dx,dy,len,ang,sx,sy,0,floor];
const part=(cx,cy,rx,ry,soft,ang=0,sx=0,sy=0,sc=0)=>[1,cx,cy,rx,ry,soft,ang,sx,sy,sc,0];
const wheel=(cx,cy,rx,ry,t)=>part(cx,cy,rx,ry,.92,t);
const drive=(t,k,y,wheels,speed=5)=>[bend(.5,y,0,-1,.55,.006*sin(t*2.1)+.02*k*sin(t*17),.004*sin(t*1.7),-.006*Math.abs(sin(t*7.5))-.012*Math.abs(sin(t*4.1))*(.4+k)),...wheels.map(w=>wheel(...w,t*(speed+9*k)))];
// k is how excited the token is: 1 right after a tap, fading to 0.
const LIFE={
 eagle:{base:.8,move:(t,k)=>{const f=(.09+.24*k)*sin(t*(2.6+7*k))+.03*sin(t*1.3);return[bend(.5,.8,0,-1,.5,0,0,-.012*sin(t*2.6)-.03*k),bend(.48,.42,-.79,-.6,.46,f,0,0,.78),bend(.66,.36,.86,-.5,.34,-f,0,0,.78),part(.72,.33,.1,.1,.2,.1*sin(t*.9)+.12*k*sin(t*9),.008*sin(t*.9))]},fx:(p,k)=>k>.3&&p('feather',.5,.35,.5)},
 horse:{base:.72,move:(t,k)=>[bend(.42,.8,.1,-1,.5,-.025*k*(1+sin(t*9)),.004*sin(t*2),-.008*Math.abs(sin(t*3))-.03*k),bend(.66,.38,.5,-.86,.34,.05*sin(t*1.6)+.14*k*sin(t*8)),bend(.27,.32,-1,.12,.26,.16*sin(t*2.4)+.2*k*sin(t*10),0,0,.62),part(.58,.12,.13,.12,.1,0,.012*sin(t*3.1),.008*sin(t*2.3)),part(.64,.64,.08,.12,.3,.12*sin(t*3+1)+.25*k*sin(t*11))],fx:(p,k)=>k>.2&&p('dust',.35,.82,.6)},
 sailboat:{base:.8,move:t=>[bend(.52,.8,0,-1,.55,.035*sin(t*1.3),0,-.006*sin(t*2.6)),part(.42,.27,.24,.32,.1,0,.014*sin(t*1.9),0,.05*sin(t*1.9)),part(.73,.34,.18,.3,.1,0,.012*sin(t*1.9+.7),0,.05*sin(t*1.9+.7))],fx:p=>{p('drop',.86,.78,.25);p('drop',.2,.78,.12)}},
 canoe:{base:.86,move:(t,k)=>[bend(.5,.92,0,-1,.5,.035*sin(t*1.4),.01*sin(t*.7),-.008*Math.abs(sin(t*1.4))),part(.41,.8,.15,.17,.15,.1*sin(t*2.2)+.2*k*sin(t*7),.02*sin(t*2.2))],fx:p=>p('drop',.42,.88,.3)},
 'ascendant-tidewing':{base:2,move:(t,k)=>[bend(.5,.95,0,-1,.7,.05*sin(t*1.2),0,-.012*sin(t*2.4)),part(.43,.36,.28,.3,.1,0,.016*sin(t*1.8),0,.06*sin(t*1.8)),part(.7,.5,.13,.18,.1,0,.012*sin(t*1.8+.8),0,.06*sin(t*1.8+.8)),part(.18,.64,.13,.12,.2,.08*sin(t*1.5)+.15*k*sin(t*8)),part(.48,.95,.36,.06,.2,0,.02*sin(t*3))],fx:p=>{p('drop',.24,.94,.5);p('drop',.7,.94,.4);p('spark',.2,.6,.08)}},
 jet:{base:.72,move:(t,k)=>[bend(.5,.76,0,-1,.14,.045*sin(t*1.1)+.1*k*sin(t*4),.008*sin(t*.8),-.01*sin(t*1.7)-.02*k)],fx:(p,k)=>{p('streak',.2,.5,.5+k);p('streak',.05,.62,.25+k);p('streak',.4,.36,.2+k)}},
 rocket:{base:.8,move:(t,k)=>[bend(.49,.86,0,-1,.16,.006*sin(t*2),(.002+.007*k)*sin(t*47),-.012*Math.abs(sin(t*2))-.05*k)],fx:(p,k)=>{p('flame',.49,.82-.03*k,1+3*k);p('smoke',.4,.9,.35+k);p('smoke',.58,.9,.35+k)}},
 firework:{base:.72,move:(t,k)=>[bend(.45,.75,.3,-.95,.5,.02*sin(t*2)+.05*k*sin(t*21),.003*sin(t*31),-.02*k)],fx:(p,k)=>{p('spark',.7,.05,.7+5*k);p('spark',.86,.28,.4+2*k)}},
 train:{base:.82,move:(t,k)=>[bend(.5,.86,0,-1,.5,.004*sin(t*9),.004*sin(t*9),-.008*Math.abs(sin(t*9))-.01*k),wheel(.652,.778,.034,.062,t*(4+8*k))],fx:(p,k)=>{p('smoke',.685,.1,1+2*k);p('steam',.6,.8,.25+k)}},
 taxi:{base:.8,move:(t,k)=>drive(t,k,.8,[[.115,.64,.022,.05],[.443,.768,.036,.068]]),fx:(p,k)=>{p('dust',.04,.7,.35+k);p('glow',.61,.6,.05+k);p('glow',.94,.57,.05+k)}},
 bus:{base:.78,move:(t,k)=>drive(t,k,.82,[[.184,.728,.018,.04],[.424,.805,.02,.045]]),fx:(p,k)=>{p('dust',.04,.68,.35+k);p('glow',.62,.78,.05+k);p('glow',.89,.75,.05+k)}},
 tuktuk:{base:.76,move:(t,k)=>drive(t,k,.8,[[.227,.787,.03,.045],[.832,.725,.022,.042]]),fx:(p,k)=>{p('dust',.93,.76,.35+k);p('glow',.375,.555,.05+k);p('glow',.14,.535,.05+k)}},
 scooter:{base:.76,move:(t,k)=>drive(t,k,.84,[[.755,.735,.055,.095]]),fx:(p,k)=>{p('dust',.12,.7,.35+k);p('glow',.735,.08,.05+k)}},
 'ascendant-tuk-tuk-express':{base:2,move:(t,k)=>drive(t,k,.86,[[.175,.822,.042,.052],[.612,.885,.04,.06]],6),fx:(p,k)=>{p('dust',.04,.88,.5+k);p('glow',.88,.7,.06+k);p('spark',.5,.3,.12+k)}},
 drum:{base:.8,move:(t,k)=>{const b=beat(t,1.05)+.6*beat(t+.3,1.05)+k*Math.abs(sin(t*20));return[bend(.5,.84,0,-1,.5,.02*sin(t*3.3),0,-.012*b),part(.845,.52,.12,.27,.2,0,0,0,.09*b)]},fx:(p,k,t)=>{if(beat(t,1.05)>.8)p('ring',.86,.52,3);p('note',.86,.3,.12+k)}},
 'ascendant-crownbeat':{base:2,move:(t,k)=>{const b=beat(t,1.1)+.6*beat(t+.28,1.1)+k*Math.abs(sin(t*20));return[bend(.5,.95,0,-1,.7,.025*sin(t*3.4),0,-.02*b),part(.5,.28,.23,.09,.2,0,0,.01*b,.07*b)]},fx:(p,k,t)=>{if(beat(t,1.1)>.8)p('ring',.5,.26,3);p('note',.5,.15,.15+k);p('spark',.5,.12,.15+k)}},
 mask:{base:.8,move:(t,k)=>[bend(.5,.84,0,-1,.6,.02*sin(t*1.4)+.05*k*sin(t*9)),bend(.36,.5,.1,-1,.5,.07*sin(t*1.7)+.1*k*sin(t*8)),bend(.32,.52,-.9,-.4,.34,.08*sin(t*2.1+1),0,0,.76)],fx:(p,k)=>{p('spark',.72,.32,.15+k);p('spark',.28,.52,.12+k)}},
 crown:{base:.82,move:(t,k)=>[bend(.5,.84,0,-1,.6,.018*sin(t*1.5)+.04*k*sin(t*12),0,-.008*sin(t*2)-.02*k)],fx:(p,k)=>[[.5,.1],[.22,.4],[.78,.4],[.5,.6],[.35,.7],[.66,.7]].forEach(q=>p('spark',q[0],q[1],.06+.4*k))},
 pot:{base:.82,move:(t,k)=>{const r=Math.max(0,sin(t*1.9))+k;return[bend(.5,.44,0,-1,.05,.014*r*sin(t*31),0,-.012*r*Math.abs(sin(t*23)))]},fx:(p,k)=>{p('steam',.3,.34,.4+k);p('steam',.68,.34,.4+k);p('steam',.5,.22,.25+k)}},
 barrel:{base:.8,move:(t,k)=>[bend(.5,.83,0,-1,.6,.022*sin(t*1.8)+.07*k*sin(t*7),0,-.004*Math.abs(sin(t*3.6)))],fx:(p,k)=>{p('spark',.42,.08,.12+k);p('spark',.66,.4,.08+k)}}
};
// The eight evolved hotels (owner request 30 Dec 2026). The house itself only stretches on a tap; palms sway, windows twinkle and each city has its own touch.
const tall=(k,t,y=.76,side=0)=>bend(.5,y,0,-1,.7,side*.006*sin(t*1.2),0,-.05*k*Math.abs(sin(t*8)));
const palm=(x,y,t,k,r=.065)=>part(x,y,r,r*.95,.15,.13*sin(t*1.7+x*9)+.3*k*sin(t*9+x*5),.004*sin(t*1.7+x*9));
const lit=(p,k,L)=>L.forEach(q=>p('win',q[0],q[1],.16+.8*k));
const joy=(p,k,x,y)=>{if(k>.15){p('spark',x,y,5*k);p('spark',x-.16,y+.1,2*k);p('spark',x+.16,y+.1,2*k)}};
Object.assign(LIFE,{
 'evo-1':{base:.75,move:(t,k)=>[tall(k,t),palm(.26,.65,t,k),palm(.345,.68,t,k),palm(.57,.685,t,k),palm(.75,.66,t,k)],fx:(p,k)=>{lit(p,k,[[.47,.35],[.47,.5],[.64,.45],[.31,.58],[.69,.56],[.46,.7]]);p('spark',.53,.06,.12);joy(p,k,.53,.08)}},
 'evo-2':{base:.75,move:(t,k)=>[tall(k,t),part(.61,.35,.2,.3,.1,0,.007*sin(t*1.5),0,.022*sin(t*1.5)+.04*k*sin(t*8)),palm(.23,.6,t,k),palm(.575,.665,t,k),palm(.77,.61,t,k)],fx:(p,k)=>{lit(p,k,[[.6,.33],[.58,.45],[.62,.55],[.4,.35],[.46,.68],[.7,.7]]);p('spark',.74,.05,.12);joy(p,k,.72,.06)}},
 'evo-3':{base:.75,move:(t,k)=>[tall(k,t),part(.5,.31,.16,.13,.3,0,0,0,.012*sin(t*1.6)+.06*k*Math.abs(sin(t*8))),part(.285,.42,.07,.06,.3,0,0,0,.07*k*Math.abs(sin(t*8+1))),part(.695,.42,.07,.06,.3,0,0,0,.07*k*Math.abs(sin(t*8+2))),palm(.2,.65,t,k),palm(.35,.685,t,k),palm(.575,.7,t,k),palm(.775,.655,t,k)],fx:(p,k)=>{lit(p,k,[[.5,.43],[.48,.6],[.3,.6],[.69,.6],[.47,.72]]);p('spark',.49,.17,.16);p('spark',.28,.35,.06);p('spark',.69,.35,.06);joy(p,k,.49,.18)}},
 'evo-4':{base:.75,move:(t,k)=>[tall(k,t),palm(.35,.08,t,k,.07),palm(.68,.215,t,k),palm(.2,.645,t,k),palm(.59,.665,t,k),palm(.795,.66,t,k),palm(.715,.545,t,k,.045)],fx:(p,k)=>{lit(p,k,[[.4,.28],[.4,.44],[.65,.33],[.66,.45],[.46,.69],[.63,.7]]);p('note',.5,.1,.05+k);joy(p,k,.55,.08)}},
 'evo-5':{base:.76,move:(t,k)=>[tall(k,t),palm(.24,.665,t,k),palm(.665,.7,t,k)],fx:(p,k)=>{lit(p,k,[[.47,.28],[.47,.42],[.47,.56],[.29,.38],[.6,.4],[.31,.52],[.6,.54],[.46,.7]]);p('steam',.36,.16,.18+k);p('steam',.68,.17,.18+k);joy(p,k,.53,.05)}},
 'evo-6':{base:.76,move:(t,k)=>[tall(k,t),part(.48,.24,.09,.09,.4,0,0,0,.03*k*Math.abs(sin(t*9)))],fx:(p,k)=>{lit(p,k,[[.48,.25],[.48,.41],[.48,.54],[.31,.33],[.62,.34],[.3,.5],[.62,.5],[.47,.7]]);p('spark',.42,.06,.09);p('spark',.6,.06,.09);joy(p,k,.52,.06)}},
 'evo-7':{base:.76,move:(t,k)=>[tall(k,t),part(.255,.69,.075,.05,.2,.05*sin(t*1.6),.004*sin(t*1.6)+.012*k*sin(t*12)),part(.495,.69,.05,.045,.2,.05*sin(t*1.6+1),.004*sin(t*1.6+1)+.012*k*sin(t*12)),part(.69,.72,.075,.05,.2,.05*sin(t*1.6+2),.004*sin(t*1.6+2)+.012*k*sin(t*12))],fx:(p,k)=>{lit(p,k,[[.36,.4],[.36,.55],[.62,.4],[.62,.55],[.5,.27]]);p('neon',.3,.15,.12+k);p('neon',.62,.14,.12+k);p('petal',.25,.67,.28+2*k);p('petal',.69,.69,.28+2*k);p('petal',.5,.67,.14+k);joy(p,k,.5,.06)}},
 'evo-8':{base:.76,move:(t,k)=>[tall(k,t),part(.495,.08,.05,.07,.3,0,0,0,.05*Math.max(0,sin(t*2))+.12*k*Math.abs(sin(t*9)))],fx:(p,k,t)=>{lit(p,k,[[.5,.33],[.5,.45],[.5,.57],[.36,.48],[.64,.48],[.5,.68]]);if(sin(t*2)>.7)p('glow',.495,.08,.9);p('spark',.495,.06,.2);joy(p,k,.495,.06)}}
});
const VS='attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
const FS=`precision highp float;varying vec2 v;uniform sampler2D s;uniform vec4 A[${MAX}];uniform vec4 B[${MAX}];uniform vec4 C[${MAX}];uniform float g;uniform float base;
vec2 rot(vec2 p,float a){float c=cos(a),n=sin(a);return vec2(c*p.x+n*p.y,-n*p.x+c*p.y);}
void main(){vec2 p=v;for(int i=0;i<${MAX};i++){vec4 a=A[i],b=B[i],c=C[i];if(b.w<.5)continue;
 if(b.x<.5){vec2 d=p-a.xy;float w=smoothstep(0.,1.,dot(d,a.zw)/b.y)*(1.-smoothstep(b.z-.12,b.z,p.y));p=a.xy+rot(d-c.yz*w,c.x*w);}
 else{vec2 q=(p-a.xy)/a.zw;float w=1.-smoothstep(b.y,1.,length(q));q=rot(q-c.yz/a.zw*w,c.x*w)/(1.+c.w*w);p=a.xy+q*a.zw;}}
 if(p.x<0.||p.y<0.||p.x>1.||p.y>1.){gl_FragColor=vec4(0.);return;}
 vec4 t=texture2D(s,p);float l=exp(-pow((v.x+v.y*.55-g)*9.,2.))*step(v.y,base);gl_FragColor=vec4(t.rgb+l*.28*t.a*(.35+t.rgb),t.a);}`;
const P={smoke:{n:26,life:2.1,r:[.02,.085],vy:-.16,vx:-.05,c:'225,228,235',a:.5},steam:{n:18,life:1.6,r:[.012,.05],vy:-.13,vx:.01,c:'255,255,255',a:.42},dust:{n:16,life:.9,r:[.012,.05],vy:-.03,vx:-.16,c:'214,196,160',a:.4},
 flame:{n:40,life:.32,r:[.034,.006],vy:.34,vx:0,c:'255,176,46',a:.85,add:1},spark:{n:14,life:.9,r:[.016,.002],vy:-.04,vx:0,spread:.16,c:'255,226,130',a:1,star:1},drop:{n:16,life:.7,r:[.008,.004],vy:-.16,vx:0,spread:.12,g:.55,c:'150,225,255',a:.85},
 streak:{n:12,life:.5,r:[.004,.002],vy:0,vx:-.9,c:'255,255,255',a:.55,line:.12},glow:{n:10,life:.8,r:[.03,.07],vy:0,vx:0,c:'255,236,170',a:.5,add:1},ring:{n:12,life:.8,r:[.05,.24],vy:0,vx:0,c:'255,224,138',a:.6,ring:1},
 note:{n:10,life:1.6,r:[.03,.03],vy:-.16,vx:.03,spread:.05,c:'255,224,138',a:1,tune:1},win:{n:10,life:1.2,r:[.012,.03],vy:0,vx:0,spread:.002,c:'255,228,150',a:.75,add:1},neon:{n:10,life:1,r:[.03,.08],vy:0,vx:0,c:'70,190,255',a:.45,add:1},petal:{n:14,life:1.9,r:[.011,.008],vy:.05,vx:.05,spread:.12,c:'255,170,205',a:.95},feather:{n:14,life:1.5,r:[.014,.01],vy:.09,vx:0,spread:.24,c:'214,170,84',a:.9}};
let now=null;
function stop(){const s=now;now=null;if(!s)return;cancelAnimationFrame(s.raf);try{s.gl.getExtension('WEBGL_lose_context')?.loseContext()}catch(e){}s.cv.remove();s.fx.remove();s.img.style.opacity=''}
// img: the plain picture already on the page, inside a square box. It stays there for layout and for screen readers.
function start(img,slug){stop();const L=LIFE[slug];if(!L||calm()||!img||!img.parentElement)return false;
 const box=img.parentElement,cv=document.createElement('canvas'),fx=document.createElement('canvas');cv.className='tl-cv';fx.className='tl-fx';cv.setAttribute('aria-hidden','true');fx.setAttribute('aria-hidden','true');
 const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl)return false;
 const sh=(k,src)=>{const o=gl.createShader(k);gl.shaderSource(o,src);gl.compileShader(o);return o},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return false;gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const at=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
 const u=n=>gl.getUniformLocation(pr,n),U={A:u('A'),B:u('B'),C:u('C'),g:u('g'),base:u('base')},S={img,cv,fx,gl,raf:0,k:0,t:0,frames:0,bits:[],slug,last:0};now=S;
 const c=fx.getContext('2d'),A=new Float32Array(MAX*4),B=new Float32Array(MAX*4),C=new Float32Array(MAX*4);
 const spawn=dt=>(type,x,y,rate)=>{const d=P[type];if(Math.random()<rate*6*dt&&S.bits.length<140){const s=d.spread||.03;S.bits.push({d,x:x+(Math.random()-.5)*.02,y:y+(Math.random()-.5)*.02,vx:d.vx*(.7+Math.random()*.6)+(Math.random()-.5)*s,vy:d.vy*(.7+Math.random()*.6)+(Math.random()-.5)*s*.6,t:0,life:d.life*(.75+Math.random()*.5),n:(Math.random()*2)|0})}};
 function frame(ms){if(now!==S)return;if(!img.isConnected||calm()){stop();return}S.raf=requestAnimationFrame(frame);const dt=Math.min(.05,(ms-(S.last||ms))/1000);S.last=ms;S.t+=dt;S.k=Math.max(0,S.k-dt*.75);const t=S.t;
  const px=Math.round(Math.min(900,cv.clientWidth*Math.min(3,devicePixelRatio||1)));if(!px)return;if(cv.width!==px||cv.height!==px){cv.width=cv.height=px;fx.width=fx.height=Math.round(px*1.3*.66)}
  B.fill(0);L.move(t,S.k).slice(0,MAX).forEach((o,i)=>{A.set([o[1],o[2],o[3],o[4]],i*4);B.set([o[0],o[5],o[10],1],i*4);C.set([o[6],o[7],o[8],o[9]],i*4)});
  gl.viewport(0,0,px,px);gl.uniform4fv(U.A,A);gl.uniform4fv(U.B,B);gl.uniform4fv(U.C,C);gl.uniform1f(U.g,-.6+((t*.42)%2.6));gl.uniform1f(U.base,L.base);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(!S.frames++){img.style.opacity='0'}
  if(L.fx)L.fx(spawn(dt),S.k,t);const w=fx.width,q=w/1.3;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,w);c.setTransform(q,0,0,q,q*.15,q*.15);
  S.bits=S.bits.filter(b=>{b.t+=dt;if(b.t>=b.life)return false;const d=b.d,e=b.t/b.life,r=d.r[0]+(d.r[1]-d.r[0])*e;if(d.g)b.vy+=d.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;c.globalCompositeOperation=d.add?'lighter':'source-over';c.globalAlpha=d.a*(1-e)*Math.min(1,e*8);
   if(d.ring){c.strokeStyle=`rgb(${d.c})`;c.lineWidth=.008;c.beginPath();c.arc(b.x,b.y,r,0,TAU);c.stroke()}
   else if(d.line){const g=c.createLinearGradient(b.x,0,b.x+d.line,0);g.addColorStop(0,`rgba(${d.c},0)`);g.addColorStop(1,`rgb(${d.c})`);c.fillStyle=g;c.fillRect(b.x,b.y,d.line,r)}
   else if(d.tune){c.fillStyle=c.strokeStyle=`rgb(${d.c})`;c.lineWidth=.008;for(let i=0;i<=b.n;i++){const x=b.x+i*.045;c.beginPath();c.ellipse(x,b.y,.017,.012,-.4,0,TAU);c.fill();c.beginPath();c.moveTo(x+.015,b.y);c.lineTo(x+.015,b.y-.06);c.stroke()}c.lineWidth=.014;c.beginPath();c.moveTo(b.x+.012,b.y-.06);c.lineTo(b.x+(b.n?.063:.035),b.y-(b.n?.06:.045));c.stroke()}
   else if(d.star){c.fillStyle=`rgb(${d.c})`;c.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8,l=i%2?r*.3:r*1.5;c.lineTo(b.x+Math.cos(a)*l,b.y+Math.sin(a)*l)}c.closePath();c.fill()}
   else{const g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,r);g.addColorStop(0,`rgb(${d.c})`);g.addColorStop(1,`rgba(${d.c},0)`);c.fillStyle=g;c.beginPath();c.arc(b.x,b.y,r,0,TAU);c.fill()}
   return true});c.globalAlpha=1}
 function go(){if(now!==S)return;try{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);box.append(cv,fx);S.raf=requestAnimationFrame(frame)}catch(e){console.warn('Living token',e);stop()}}
 cv.addEventListener('webglcontextlost',()=>{if(now===S)stop()});if(img.complete&&img.naturalWidth)go();else img.addEventListener('load',go,{once:true});return true}
// A tap: the token answers, with a light buzz.
function poke(){if(!now)return false;now.k=1;try{SkylineFeel.haptic('tap')}catch(e){}return true}
const st=document.createElement('style');st.textContent='.tl-cv,.tl-fx{position:absolute;pointer-events:none}.tl-cv{inset:0;width:100%;height:100%;filter:drop-shadow(0 6px 10px #0009)}.tl-fx{left:-15%;top:-15%;width:130%;height:130%}';document.head.append(st);
window.SkylineTokenLive=Object.freeze({start,stop,poke,has:s=>!!LIFE[s],state:()=>now?{slug:now.slug,frames:now.frames,k:now.k,bits:now.bits.length}:null,step:(s,t,k)=>LIFE[s].move(t,k)});
})();
