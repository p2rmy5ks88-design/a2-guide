/* Skyline Estates — Accessibility pack (owner request 11 Dec 2026). Settings → Accessibility.
   Builds on the existing PREF.a11y {text:'std'|'large', motion:boolean} and applyA11y() (classes bigtext / calm):
   • Colour-blind streets (PREF.a11y.cb): a colour-blind-safe street palette (Okabe–Ito based) on every board, plus a
     white shape on each colour band (circle, triangle, square, diamond, star, plus, ring, bar), so colours never have
     to be told apart by hue alone.
   • Extra large text (PREF.a11y.text === 'xl'): Large plus a further step for game text.
   • Reduce motion now also follows the phone's Reduce Motion setting and turns off confetti and fireworks.
   Presentation only: no game rule changes. */
(()=>{
 'use strict';
 if(window.SkylineA11y||typeof GC==='undefined')return;
 const GROUPS8=['brown','sky','pink','orange','red','yellow','green','navy'];
 const CB={brown:'#8c510a',sky:'#56b4e9',pink:'#cc79a7',orange:'#e69f00',red:'#d55e00',yellow:'#f0e442',green:'#009e73',navy:'#0072b2'};
 const CB_BRIGHT={brown:'#c98a3a',sky:'#7fd0ff',pink:'#f29fd0',orange:'#ffbf2e',red:'#ff7a2e',yellow:'#fff36b',green:'#2fd6a4',navy:'#3a9eff'};
 const SHAPE={brown:'circle',sky:'triangle',pink:'square',orange:'diamond',red:'star',yellow:'plus',green:'ring',navy:'bar'};
 const GLYPH={circle:'●',triangle:'▲',square:'■',diamond:'◆',star:'★',plus:'✚',ring:'◯',bar:'▬'};
 const ORIG_GC={...GC},skinOrig=new Map();
 const osReduce=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const A=()=>(typeof PREF!=='undefined'&&PREF&&PREF.a11y&&typeof PREF.a11y==='object')?PREF.a11y:{};
 const cbOn=()=>A().cb===true;
 const reduced=()=>!!A().motion||!!osReduce.matches;

 function skins(){const out=[];try{const K=window.SkylineBoardKit;if(K&&K.REG)for(const c of Object.values(K.REG))if(c&&c.AGC&&!out.includes(c.AGC))out.push(c.AGC)}catch(e){}
  try{const S=window.SkylineAurora;if(S&&S.AGC&&!out.includes(S.AGC))out.push(S.AGC)}catch(e){}return out}
 let applied=null;
 function palette(){const on=cbOn();if(applied===on)return false;applied=on;Object.assign(GC,on?CB:ORIG_GC);
  for(const m of skins()){if(!skinOrig.has(m))skinOrig.set(m,{...m});Object.assign(m,on?CB_BRIGHT:skinOrig.get(m))}return true}
 function redraw(){try{if(typeof S3!=='undefined'&&S3)S3.boardDrawnFor=null}catch(e){}
  try{if(typeof G!=='undefined'&&G&&!G.over&&typeof buildBoard==='function'&&document.querySelector('#ui')&&!document.querySelector('#ui').hidden)buildBoard()}catch(e){}
  try{if(typeof G!=='undefined'&&G&&typeof renderRoster==='function')renderRoster()}catch(e){}}
 function sync(){const h=document.documentElement,a=A();h.classList.toggle('a11y-cb',cbOn());h.classList.toggle('xltext',a.text==='xl');
  if(a.text==='xl')h.classList.add('bigtext');h.classList.toggle('calm',reduced());if(palette())redraw()}

 // Existing applyA11y(): keep its classes, then add ours.
 if(typeof applyA11y==='function'){const _a=applyA11y;applyA11y=function(){const r=_a.apply(this,arguments);try{sync()}catch(e){}return r}}

 // Shapes on the colour band of every street square (the 2D board texture also used by the 3D board).
 function shape(ctx,kind,r){ctx.beginPath();
  if(kind==='circle')ctx.arc(0,0,r,0,Math.PI*2);
  else if(kind==='ring'){ctx.arc(0,0,r,0,Math.PI*2);ctx.moveTo(r*.5,0);ctx.arc(0,0,r*.5,0,Math.PI*2,true)}
  else if(kind==='triangle'){ctx.moveTo(0,-r);ctx.lineTo(r*.95,r*.75);ctx.lineTo(-r*.95,r*.75);ctx.closePath()}
  else if(kind==='square')ctx.rect(-r*.8,-r*.8,r*1.6,r*1.6);
  else if(kind==='diamond'){ctx.moveTo(0,-r);ctx.lineTo(r,0);ctx.lineTo(0,r);ctx.lineTo(-r,0);ctx.closePath()}
  else if(kind==='star'){for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,q=k%2?r*.45:r;ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q)}ctx.closePath()}
  else if(kind==='plus'){const w=r*.38;ctx.rect(-r,-w,r*2,w*2);ctx.rect(-w,-r,w*2,r*2)}
  else if(kind==='bar')ctx.rect(-r*1.1,-r*.38,r*2.2,r*.76);
  ctx.fill('evenodd');ctx.stroke()}
 if(typeof drawCell==='function'){const _dc=drawCell;drawCell=function(ctx,i){const r=_dc.apply(this,arguments);
  try{if(!cbOn())return r;const s=SQ[i];if(!s||s.t!=='prop'||!SHAPE[s.g])return r;const q=rect(i);
   ctx.save();ctx.translate(q.x+q.w/2,q.y+q.h/2);ctx.rotate(sideOf(i)*Math.PI/2);ctx.translate(0,-C/2+17);
   ctx.fillStyle='#ffffff';ctx.strokeStyle='rgba(0,0,0,.55)';ctx.lineWidth=2;shape(ctx,SHAPE[s.g],10);ctx.restore()}catch(e){}return r}}

 // Reduce motion: no confetti or fireworks.
 try{if(typeof confetti==='function'){const _c=confetti;confetti=function(){if(reduced())return;return _c.apply(this,arguments)}}}catch(e){}
 try{if(typeof fireworks==='function'){const _f=fireworks;fireworks=function(){if(reduced())return;return _f.apply(this,arguments)}}}catch(e){}

 const css=document.createElement('style');css.id='a11y-css';css.textContent=`
 html.xltext #title,html.xltext #modals{zoom:1.26}
 html.xltext .pcard,html.xltext #prompt,html.xltext #log,html.xltext #round{zoom:1.22}
 html.calm #confetti{display:none!important}
 .a11y-swatch{display:flex;flex-wrap:wrap;gap:5px}.a11y-swatch i{display:inline-flex;align-items:center;justify-content:center;width:24px;height:18px;border-radius:5px;color:#fff;font-style:normal;font-size:11px;text-shadow:0 1px 2px #0008}`;
 document.head.appendChild(css);

 const swatch=()=>`<span class="a11y-swatch" aria-hidden="true">${GROUPS8.map(g=>`<i style="background:${GC[g]}">${cbOn()?GLYPH[SHAPE[g]]:''}</i>`).join('')}</span>`;
 try{osReduce.addEventListener&&osReduce.addEventListener('change',()=>{try{applyA11y()}catch(e){sync()}})}catch(e){}
 try{applyA11y()}catch(e){sync()}
 window.SkylineA11y=Object.freeze({CB,CB_BRIGHT,SHAPE,GLYPH,cbOn,reduced,swatch,sync});
})();
