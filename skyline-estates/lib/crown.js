/* Skyline Crown 👑 (Career Board 10, the finale, 6 Dec 2026). The classic board in a royal burgundy and gold skin
   with the Crown Vault in the middle. Every tax and fee paid to the bank goes into the vault (it opens at SC 200M).
   At the start of your turn, if you own whole colours on two different sides of the board and the vault holds at
   least SC 100M, you claim it all. Each round a Royal Decree brings back an effect from an earlier board:
   Aurora (one colour ×1.5 rent), Monsoon (one side +25%) or Ventures (a pair of one colour +25%).
   Active when G.set.layout === 'crown'. */
(function(){'use strict';
const K=window.SkylineBoardKit;if(!K||window.SkylineCrown)return;
const CX=550,CY=625,START=200,MIN_CLAIM=100,SIDES_NEEDED=2;
const ORDER=['pink','sky','green','orange','navy','red','brown','yellow'];
const AGC={brown:'#3fe6c8',sky:'#c9f55a',pink:'#ffb86a',orange:'#ff7448',red:'#ff4fb8',yellow:'#b896ff',green:'#5cb6ff',navy:'#ffd84a'};
const vault=()=>{if(G.crownVault==null)G.crownVault=START;return G.crownVault};
const decree=(r=G.round||0)=>{const k=r%3;return k===0?{k:'aurora',g:ORDER[Math.floor(r/3)%8]}:k===1?{k:'storm',side:r%4}:{k:'chain'}};
const ownedCount=(o,g)=>GROUPS[g].filter(j=>G.own[j].o===o).length;
function decreeX(i){const s=SQ[i],o=G.own[i];if(!s||s.t!=='prop'||!o||o.o<0)return 1;const d=decree();
 if(d.k==='aurora')return s.g===d.g?1.5:1;if(d.k==='storm')return K.sideIdx(i)===d.side?1.25:1;return ownedCount(o.o,s.g)>=2?1.25:1}
function sidesWithSets(p){const sides=new Set();for(const g of Object.keys(GROUPS)){const gr=GROUPS[g];if(gr.every(j=>G.own[j].o===p.id))sides.add(K.sideIdx(gr[0]))}return sides.size}
const SKIN={id:'crown',name:'Royal Crown',
 board:{cell:'#3a0f1f',line:'#ffd36b',text:'#fff4dc',frame:'#1f0610',slab:'#2a0a16',trim:'#ffd36b',pave:'#4a1628',plot:'#561b30',road:'#1f0610',lane:'#ffd36b',gold:'#ffd36b',logo:['#ffffff','#1f0610'],ribbon:['#ffd36b','#1f0610'],tag:'CROWN EDITION',glow:1},
 s:{base:'#e9d7b0',plinth:'#c9a35a',plinthSpec:.9,rim:'#ffd36b',water:'#5a1630',ops:[['tiles',1.4,'#f1e2c0','#e2cd9c',13,21],['ring',12.6,13.2,'#c9a35a'],['ring',20.6,21.2,'#ffd36b'],['waves','#7a2040','#5a1630',21.5,70]]}};
function paint(ctx,ph){const r=seeded(101);
 if(ph==='bg'){const g=ctx.createRadialGradient(550,550,60,550,550,620);g.addColorStop(0,'#5a1630');g.addColorStop(1,'#2a0a16');ctx.fillStyle=g;ctx.fillRect(140,140,820,820);
  ctx.strokeStyle='rgba(255,211,107,.07)';ctx.lineWidth=2;for(let x=160;x<960;x+=40)for(let y=160;y<960;y+=40){ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+8,y);ctx.lineTo(x,y+8);ctx.lineTo(x-8,y);ctx.closePath();ctx.stroke()}return}
 ctx.fillStyle='rgba(255,211,107,.18)';ctx.beginPath();ctx.arc(CX,CY,170,0,7);ctx.fill();ctx.strokeStyle='#ffd36b';ctx.lineWidth=4;ctx.beginPath();ctx.arc(CX,CY,160,0,7);ctx.stroke();ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(CX,CY,148,0,7);ctx.stroke();
 for(let k=0;k<24;k++){const a=k/24*Math.PI*2;ctx.fillStyle=k%2?'#ffd36b':'#fff1c4';ctx.beginPath();ctx.arc(CX+Math.cos(a)*154,CY+Math.sin(a)*154,3,0,7);ctx.fill()}
 ctx.fillStyle='#fff1c4';ctx.font=`700 20px ${FD}`;ctx.textAlign='center';ctx.fillText('THE CROWN VAULT',CX,CY+196)}
function center(g){const geo=S3.geo,gold=mat('#ffcf5a',{spec:1,em:.25}),deep=mat('#7a1a3a',{spec:.5}),base=new Node().at(wx(CX),0,wz(CY));
 base.add(N(geo.cyl,deep,0,.08,0).sc(.75,.16,.75),N(geo.cyl,gold,0,.17,0).sc(.78,.03,.78),N(geo.cyl,deep,0,.34,0).sc(.55,.3,.55));
 const crown=new Node().at(0,.5,0);crown.add(N(geo.cyl,gold,0,.08,0).sc(.5,.16,.5));const jewels=['#ff3b6b','#3bd1ff','#5cff8a','#b07bff'];
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2;crown.add(N(geo.cone,gold,Math.cos(a)*.46,.3,Math.sin(a)*.46).sc(.09,.28,.09),N(geo.sph,mat(jewels[k%4],{em:.9,spec:1}),Math.cos(a)*.48,.1,Math.sin(a)*.48).sc(.055))}
 const coins=new Node().at(0,.2,0);const cm=mat('#ffd36b',{spec:1,em:.35});for(let k=0;k<12;k++)coins.add(N(geo.cyl,cm,(k%3-1)*.12,k*.035,((k/3|0)%2-.5)*.1).sc(.09,.02,.09));crown.add(coins);
 const beam=N(geo.cyl,mat('#fff1c4',{em:1,unlit:1,a:.12,blend:1,layer:2}),0,2.4,0).sc(.25,4,.25);
 [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([x,z],k)=>{base.add(N(geo.cyl8,gold,x,.45,z).sc(.025,.9,.025),N(geo.box,mat(k%2?'#7a1a3a':'#ffd36b',{em:.2}),x+.14,.75,z).sc(.26,.3,.01))});
 base.add(crown,beam);g.add(base);g.movers.push((dt,t)=>{crown.r=[0,t*.3,0];crown.p[1]=.5+Math.sin(t*1.1)*.03;const v=typeof G!=='undefined'&&G?vault():START,n=Math.max(1,Math.min(12,Math.round(v/60)));coins.kids.forEach((c,k)=>c.visible=k<n);beam.mat.a=.08+.05*Math.sin(t*1.5)});g.crown={crown}}
/* ---------- decree glows and the claim celebration ---------- */
let glows=[],lastKey='';
function relight(){glows.forEach(n=>ROOT.remove(n));glows=[];for(let i=1;i<40;i++)if(decreeX(i)>1)glows.push(K.tileGlow(i,'#ffd36b'))}
function step(dt,time,active){if(!active){if(glows.length){glows.forEach(n=>ROOT.remove(n));glows=[];lastKey=''}return}
 const key=JSON.stringify(decree())+G.own.map(o=>o.o).join();if(key!==lastKey){lastKey=key;relight()}glows.forEach((n,q)=>{n.m.a=.3+.2*Math.sin(time*2.2+q)})}
function fireworks(){if(FAST||!S3||!S3.geo)return;const cols=['#ffd36b','#ff4fb8','#5cb6ff','#5cff8a','#ffffff'];
 for(let b=0;b<6;b++){const n=new Node().at(wx(CX)+(Math.random()-.5)*3,2+Math.random(),wz(CY)+(Math.random()-.5)*3),m=mat(cols[b%5],{em:1.8,unlit:1,a:1,blend:1,layer:2});for(let k=0;k<14;k++)n.add(N(S3.geo.sph,m,0,0,0).sc(.04));
  const dirs=n.kids.map(()=>{const a=Math.random()*7,e=Math.random()*2-1;return[Math.cos(a)*Math.sqrt(1-e*e),e,Math.sin(a)*Math.sqrt(1-e*e)]});
  K.fx(n,1400+b*150,t=>{const u=Math.max(0,t*1.15-.1*(b%3));n.kids.forEach((d,k)=>{d.p=[dirs[k][0]*u*1.2,dirs[k][1]*u*1.2-u*u*.6,dirs[k][2]*u*1.2]});m.a=1-t})}
 try{sfx('win')}catch(e){try{sfx('coin')}catch(e2){}}}
/* ---------- rules ---------- */
function tryClaim(p){if(!p||p.bankrupt||vault()<MIN_CLAIM||sidesWithSets(p)<SIDES_NEEDED)return false;const a=G.crownVault;G.crownVault=0;p.cash+=a;p.crownClaims=(p.crownClaims||0)+1;
 try{float(p.id,a)}catch(e){}log(`👑 ${p.name} opens the Crown Vault: +${fmt(a)}`);K.say(`👑 ${p.name} claims the Crown Vault! +${fmt(a)}`);fireworks();try{renderRoster()}catch(e){}return true}
const c=K.register({layout:'crown',theme:'obudu',SKIN,AGC,paint,center,step,chipBg:'linear-gradient(90deg,#1f0610ee,#5a1630ee)',chipEdge:'#ffd36b88',chipGlow:'#ffd36b55',
 onTurn:p=>{tryClaim(p)},
 chip:()=>{const d=decree(),m=K.me();const txt=d.k==='aurora'?`Aurora: ${K.dot(AGC[d.g])}${K.name(d.g)} ×1.5`:d.k==='storm'?`Monsoon: ${K.SIDES[d.side]} side +25%`:'Ventures: pairs of a colour +25%';
  return `<span>👑 Vault ${fmt(vault())}</span><span style="opacity:.9">📜 Decree · ${txt}</span><span style="opacity:.8">Whole colours on 2 sides to claim${m?` · you ${sidesWithSets(m)}/2`:''}</span>`}});
if(typeof rentFor==='function'){const _r=rentFor;rentFor=function(i){const r=_r.apply(this,arguments);if(!r||!c.on())return r;const x=decreeX(i);return x>1?Math.round(r*x):r}}
if(typeof pay==='function'){const _pay=pay;pay=async function(p,amt,to,kind){const r=await _pay.apply(this,arguments);
 try{if(c.on()&&r!==false&&kind==='fee'&&!to&&amt>0){vault();G.crownVault+=amt;if(G.set.pot&&G.pot>=amt)G.pot-=amt}}catch(e){}return r}}
window.SkylineCrown=Object.freeze({START,MIN_CLAIM,SIDES_NEEDED,vault,decree,decreeX,sidesWithSets,tryClaim,AGC});
})();
