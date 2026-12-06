/* Skyline Ember Isle 🌋 (Career Board 8, 6 Dec 2026). The classic board in an obsidian skin with glowing lava cracks
   and a volcano in the middle. Every 4 rounds it erupts onto one side (forecast in the chip): lava knocks one house
   off each built street there, unless its owner holds that side's transit station (the lava shield). Each eruption
   also leaves 3 ember gems on that side; land on one to collect SC 60M.
   Active when G.set.layout === 'ember'. */
(function(){'use strict';
const K=window.SkylineBoardKit;if(!K||window.SkylineEmber)return;
const CX=550,CY=625,EVERY=4,GEMS=3,GEM_CASH=60;
const AGC={brown:'#ff9a5c',sky:'#ffd65c',pink:'#ff7fb0',orange:'#ff5a2a',red:'#ff2f5a',yellow:'#c48dff',green:'#5cc8ff',navy:'#ffe14d'};
const nextRound=()=>(Math.floor((G.round||0)/EVERY)+1)*EVERY;
const sideFor=r=>Math.floor(r/EVERY)%4;
const shielded=(i,o)=>{const st=K.sideIdx(i)*10+5;return !!SQ[st]&&G.own[st]&&G.own[st].o===o};
const SKIN={id:'ember',name:'Obsidian Ember',
 board:{cell:'#1d1414',line:'#ff8a3d',text:'#fff1e6',frame:'#0d0808',slab:'#140c0c',trim:'#ffb347',pave:'#2a1a16',plot:'#33201a',road:'#120a09',lane:'#ff6a2b',gold:'#ffb347',logo:['#ffffff','#0d0808'],ribbon:['#ff6a2b','#0d0808'],tag:'EMBER ISLE EDITION',glow:1},
 s:{base:'#3a302c',plinth:'#2a2220',plinthSpec:.5,rim:'#ff8a3d',water:'#3a1a10',ops:[['tiles',1.4,'#3d3330','#2f2724',13,21],['ring',12.6,13.2,'#ff6a2b'],['ring',20.6,21.2,'#ffb347'],['waves','#5a2414','#3a1a10',21.5,70]]}};
function paint(ctx,ph){const r=seeded(83);
 if(ph==='bg'){ctx.fillStyle='#1a1110';ctx.fillRect(140,140,820,820);for(let k=0;k<200;k++){ctx.fillStyle=`rgba(255,${120+r()*80|0},60,${.04+r()*.08})`;ctx.beginPath();ctx.arc(140+r()*820,140+r()*820,1+r()*2.5,0,7);ctx.fill()}return}
 const g=ctx.createRadialGradient(CX,CY,10,CX,CY,190);g.addColorStop(0,'#3a1a10');g.addColorStop(1,'rgba(26,17,16,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(CX,CY,190,0,7);ctx.fill();
 ctx.lineCap='round';for(let k=0;k<14;k++){let a=k/14*Math.PI*2+r()*.3,x=CX+Math.cos(a)*60,y=CY+Math.sin(a)*60;ctx.beginPath();ctx.moveTo(x,y);
  for(let q=0;q<6;q++){a+=(r()-.5)*.6;x+=Math.cos(a)*22;y+=Math.sin(a)*22;ctx.lineTo(x,y)}ctx.strokeStyle='rgba(255,90,30,.35)';ctx.lineWidth=9;ctx.stroke();ctx.strokeStyle='#ffb347';ctx.lineWidth=2.5;ctx.stroke()}
 ctx.fillStyle='#ffd9b8';ctx.font=`700 20px ${FD}`;ctx.textAlign='center';ctx.fillText('EMBER PEAK',CX,CY+178)}
function center(g){const geo=S3.geo,base=new Node().at(wx(CX),0,wz(CY));const rock=mat('#3b2f2b',{spec:.15}),rock2=mat('#4a3b35',{spec:.1});
 base.add(N(geo.cone,rock,0,.55,0).sc(1,1.1,1),N(geo.cone,rock2,.25,.25,.15).sc(.45,.5,.45),N(geo.cone,rock2,-.3,.22,-.1).sc(.4,.45,.4));
 const lava=mat('#ff6a1a',{em:1.6,unlit:1});const crater=N(geo.cyl,lava,0,1.06,0).sc(.2,.03,.2);base.add(crater);
 const flows=[];for(let k=0;k<5;k++){const a=k/5*Math.PI*2+.4;const f=N(geo.box,lava,Math.cos(a)*.3,.55,Math.sin(a)*.3).sc(.05,.6,.05);f.r=[Math.sin(a)*.72,0,-Math.cos(a)*.72];base.add(f);flows.push(f)}
 const smoke=[];const sm=mat('#6b6260',{a:.5,blend:1});for(let k=0;k<7;k++){const n=N(geo.sph,sm,0,1,0).sc(.12);n.ph=k/7;base.add(n);smoke.push(n)}
 g.add(base);g.movers.push((dt,t)=>{lava.em=1.3+.4*Math.sin(t*3);smoke.forEach(n=>{const u=(t*.18+n.ph)%1;n.p=[Math.sin(u*6+n.ph*9)*.12*u,1.15+u*1.6,Math.cos(u*5)*.1*u];const s=.1+u*.35;n.s=[s,s,s]});});
 g.ember={base,lava}}
/* ---------- effects ---------- */
let built=false,gemNodes={},glows=[],hotUntil=0;const lavaM=()=>mat('#ff5a1a',{em:1.8,unlit:1});
function syncGems(active){const want=new Set(active?(G.emberGems||[]):[]);for(const k of Object.keys(gemNodes)){if(!want.has(+k)){ROOT.remove(gemNodes[k]);delete gemNodes[k]}}
 for(const i of want){if(gemNodes[i])continue;const [x,z]=K.tileXZ(i),n=new Node().at(x,.25,z),m=mat('#ff8a3d',{em:1.4,spec:1,a:.92,blend:1});n.add(N(S3.geo.cone4,m,0,.1,0).sc(.13,.2,.13),N(S3.geo.cone4,m,0,-.1,0).sc(.13,.2,.13).rot(Math.PI,0,0),K.flatRing(mat('#ff8a3d',{em:1.2,unlit:1,a:.6,blend:1}),0,-.2,0,.18,.05));ROOT.add(n);gemNodes[i]=n}}
function step(dt,time,active){if(!active){if(built){syncGems(false);glows.forEach(n=>n.visible=false)}return}built=true;syncGems(true);
 Object.values(gemNodes).forEach((n,q)=>{n.r=[0,time*1.6+q,0];n.p[1]=.25+Math.sin(time*2+q)*.04});
 const hot=performance.now()<hotUntil;glows.forEach((n,q)=>{n.visible=hot;n.m.a=.5+.3*Math.sin(time*6+q)});if(!hot&&glows.length){glows.forEach(n=>ROOT.remove(n));glows=[]}}
function eruptFx(side){if(FAST||!S3||!S3.geo)return;const top=[wx(CX),1.1,wz(CY)];glows.forEach(n=>ROOT.remove(n));glows=[];for(let i=side*10+1;i<side*10+10;i++)glows.push(K.tileGlow(i,'#ff5a1a',1.6));hotUntil=performance.now()+4200;
 for(let k=0;k<16;k++){const i=side*10+1+(k%9),[x,z]=K.tileXZ(i),n=N(S3.geo.sph,lavaM(),top[0],top[1],top[2]).sc(.07+Math.random()*.05),dl=k*60,
  tx=x+(Math.random()-.5)*.4,tz=z+(Math.random()-.5)*.4,h=1.6+Math.random();K.fx(n,1300+dl,(t)=>{const u=Math.max(0,(t*(1300+dl)-dl)/1300);n.p=[top[0]+(tx-top[0])*u,top[1]+(.05-top[1])*u+Math.sin(u*Math.PI)*h,top[2]+(tz-top[2])*u]})}
 const c=S3.centers&&S3.centers['skin:ember'];if(c&&c.ember){const L=c.ember.lava;K.fx(new Node(),1500,t=>{L.em=3-t*1.6})}
 try{sfx('card')}catch(e){}}
function sparkle(i){if(FAST||!S3||!S3.geo)return;const [x,z]=K.tileXZ(i),n=new Node().at(x,.1,z),m=mat('#ffd08a',{em:1.6,unlit:1,a:.9,blend:1,layer:2});for(let k=0;k<10;k++)n.add(N(S3.geo.sph,m,0,0,0).sc(.035));
 K.fx(n,800,(t)=>{n.kids.forEach((d,k)=>{const a=k/10*Math.PI*2;d.p=[Math.cos(a)*t*.5,Math.sin(t*Math.PI)*.4+t*.2,Math.sin(a)*t*.5]});m.a=.9*(1-t)})}
/* ---------- rules ---------- */
function erupt(r){const side=sideFor(r);let lost=0,saved=0;
 for(let i=side*10+1;i<side*10+10;i++){const s=SQ[i],o=G.own[i];if(!s||s.t!=='prop'||o.o<0||o.h<=0)continue;if(shielded(i,o.o)){saved++;continue}
  if(o.h===5){if(G.houses<4)continue;G.hotels++;G.houses-=4;o.h=4}else{o.h--;G.houses++}lost++;try{updateCell(i,true)}catch(e){}}
 const free=[];for(let i=side*10+1;i<side*10+10;i++)if(!(G.emberGems||[]).includes(i))free.push(i);G.emberGems=(G.emberGems||[]).slice(-6);
 for(let k=0;k<GEMS&&free.length;k++)G.emberGems.push(free.splice(Math.floor(Math.random()*free.length),1)[0]);
 G.emberEruptions=(G.emberEruptions||0)+1;log(`🌋 Ember Peak erupts onto the ${K.SIDES[side]} side: ${lost} house${lost===1?'':'s'} lost${saved?`, ${saved} shielded by a station`:''}, ${GEMS} ember gems scattered`);
 K.say(`🌋 Eruption! Lava hits the ${K.SIDES[side]} side`);eruptFx(side);try{renderRoster()}catch(e){}return{side,lost,saved}}
const c=K.register({layout:'ember',theme:'harmattan',SKIN,AGC,paint,center,step,chipBg:'linear-gradient(90deg,#1a0c08ee,#3a160cee)',chipEdge:'#ff8a3d88',chipGlow:'#ff5a1a55',
 onRound:r=>{if(r>0&&r%EVERY===0)erupt(r)},
 chip:()=>{const n=nextRound()-(G.round||0),m=K.me();return `<span>🌋 Eruption in ${n} round${n===1?'':'s'} · <span style="color:#ffb347">${K.SIDES[sideFor(nextRound())]} side</span></span><span style="opacity:.85">🚉 Own that side's station to shield it</span><span style="opacity:.85">💎 Gems on board ${(G.emberGems||[]).length}${m?` · yours ${m.emberGems||0}`:''}</span>`}});
// Gems are picked up on arrival, before the square's own action (a Lucky Break card may move you on).
if(typeof land==='function'){const _land=land;land=async function(p){
 try{if(c.on()&&p&&!p.bankrupt&&(G.emberGems||[]).includes(p.pos)){G.emberGems=G.emberGems.filter(i=>i!==p.pos);p.cash+=GEM_CASH;p.emberGems=(p.emberGems||0)+1;try{float(p.id,GEM_CASH)}catch(e){}
  log(`💎 ${p.name} collects an ember gem: +${fmt(GEM_CASH)}`);K.say(`💎 Ember gem! +${fmt(GEM_CASH)}`);sparkle(p.pos);try{sfx('coin');renderRoster()}catch(e){}}}catch(e){console.warn('ember',e)}
 return _land.apply(this,arguments)}}
window.SkylineEmber=Object.freeze({EVERY,GEMS,GEM_CASH,nextRound,sideFor,shielded,erupt,AGC});
})();
