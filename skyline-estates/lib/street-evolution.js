/* Street Evolution (owner request 30 Dec 2026): master every street of a district (Building Mastery) and its buildings
   change on your board. Eight designs, one per district, after the owner's artwork (items/board/evo-1…8). The tower gets
   its own 3D model, the smaller buildings get the district's paint. Looks only: levels, rents and saves are untouched.
   The base keeps the owner's colour. Only your own streets on this device, so rivals' boards and online play do not change.
   Loads after building-mastery.js and board-buildings.js. */
(()=>{'use strict';
const B=window.SkylineBuildingMastery,BB=window.SkylineBoardBuildings;if(!B||window.SkylineStreetEvolution)return;
const GK=Object.keys(GROUPS),number=g=>GK.indexOf(g)+1,known=c=>CITY_DATA[c]?c:'skyline',pic=n=>`items/board/evo-${n}.webp`;
const unlocked=(c,g)=>{const d=B.district(c,g);return d.all>0&&d.have===d.all};
const on=(c,g)=>unlocked(c,g)&&PREF.estateLook?.[c]?.[g]!==0;
// 1-8 when this street shows its evolved look, otherwise 0.
const look=(c,i)=>SQ[i]?.t==='prop'&&on(known(c),SQ[i].g)?number(SQ[i].g):0;
const me=g=>g.players.find(p=>!p.ai&&(!g.online||p.uid===NET.me));
const inMatch=i=>{try{return G&&!G.sim&&G.own[i].o>=0&&me(G)?.id===G.own[i].o?look(G.set.city,i):0}catch(e){return 0}};
// The picture of a building in the match: the evolved tower, otherwise the normal one.
const picture=(i,h)=>{const n=h===5?inMatch(i):0;return n?pic(n):`items/board/bld-${h}.webp`};
// For the player card: one bit per district that shows its evolved look.
const mask=(c=known(setup.city))=>GK.reduce((n,g,k)=>n|(on(c,g)?1<<k:0),0);

/* ---------- 3D ---------- */
//        wall       accent     roof       trim       glass
const PAL=[null,
 ['#f3eadb','#11704f','#0e5b41','#ecd08a','#ffffff'],
 ['#f6fbfb','#18a3a6','#0f8790','#ffffff','#7fe6e6'],
 ['#fdf1d8','#ec8a1f','#dd7616','#fff7e4','#ffe9c4'],
 ['#fff3ea','#f27f6c','#e76c5b','#ffffff','#ffe3d6'],
 ['#de8274','#8f2a2c','#6d7b83','#f1e6d3','#fff0dc'],
 ['#f1e9f6','#6d40a6','#573088','#fbf6ff','#efe2ff'],
 ['#94a8dc','#35c4ff','#1b2b58','#d7e4ff','#a9c8ff'],
 ['#8d8274','#dcab3d','#221f1f','#e6bb58','#ffe2a0']];
if(BB){
 const Y0=.11;
 // The district's paint on the normal models: same shapes and textures, tinted materials.
 const kits=n=>{const C=S3.EK||(S3.EK={});if(C[n])return C[n];const K=BB.kit(),F=FM(),P=PAL[n],k=C[n]=Object.assign({},K);
  const tint=(name,c,o)=>{const m=Object.assign({},K[name],{c:hex(c),...o});if(['side','hside','town','flat','flatDim','hotel','tower'].includes(name))Object.defineProperty(m,'em',{enumerable:true,configurable:true,get:()=>F.lit.em>.3?.4:.1});k[name]=m};
  for(const w of['stone','wall','side','hside','town','flat','flatDim','hotel'])tint(w,P[0]);tint('trim',P[3]);tint('terra',P[1]);tint('tiles',P[2],{tex:null});tint('dark',P[2]);tint('tower',P[4]);tint('wood',P[1]);tint('path','#6a6470');
  k.accent=mat(P[1],{spec:.7,em:.2});k.roof=mat(P[2],{spec:.6,em:.12});k.pearl=mat(P[3],{spec:.3,em:.12});k.glass=mat(n===2?'#25b9bd':n===7?'#20438c':'#2b5a6e',{spec:1,em:.12});k.neon=mat('#4fd0ff',{em:.85});k.pink=mat('#f6a8c8',{spec:.1,em:.06});k.silver=mat('#b8c2c9',{spec:1});k.black=mat('#1c1a1c',{spec:.9});return k};
 const at=(p,g,m,x,y,z,a,b,c,r)=>{const q=N(S3.geo[g],m,x,y,z).sc(a,b,c);if(r)q.rot(...r);p.add(q);return q};
 const bush=(p,K,x,y,z,r,h=r)=>at(p,'sph',K.leaf,x,y+h*.7,z,r,h,r);
 const palm=(p,K,x,y,z,h)=>{at(p,'cyl8',K.pot,x,y+h/2,z,.011,h,.011);for(let k=0;k<7;k++){const a=k*Math.PI*2/7;at(p,'box',K.leaf,x+Math.cos(a)*.055,y+h-.012,z+Math.sin(a)*.055,.125,.01,.034,[0,-a,-.42])}};
 const blossom=(p,K,x,y,z,h)=>{at(p,'cyl8',K.pot,x,y+h*.25,z,.012,h*.5,.012);for(const[a,b,c]of[[0,.7,0],[-.05,.6,.03],[.05,.62,-.02]])at(p,'sph',K.pink,x+a,y+h*b,z+c,h*.24,h*.22,h*.24)};
 const gate=(p,K,w=.13,h=.18)=>{bBox(p,K.lamp,0,Y0,.226,w,h,.012);bBox(p,K.gold,0,Y0+h,.24,w+.07,.022,.07);for(const s of[-1,1])bBox(p,K.gold,s*(w/2+.02),Y0,.258,.02,h,.02);bBox(p,K.pearl,0,Y0,.27,w+.08,.018,.05)};
 const garden=(p,K,palms=true)=>{for(const s of[-1,1]){bBox(p,K.pot,s*.21,Y0,.245,.13,.03,.06);bush(p,K,s*.18,Y0+.01,.25,.035);bush(p,K,s*.24,Y0+.01,.25,.04);if(palms){palm(p,K,s*.25,Y0,.245,.28);palm(p,K,s*.26,Y0,.16,.22)}}};
 // A blade that leans and narrows to a tip: the leaf crown and the sails.
 const blade=(p,m,rim,x,y,z,w,h,lean,d,n=26)=>{for(let k=0;k<n;k++){const t=k/n,W=w*Math.sqrt(Math.max(.02,1-Math.pow(t,1.7))),X=x+lean*t*t;bBox(p,m,X,y+h*t,z,W,h/n+.004,d);bBox(p,rim,X-W/2,y+h*t,z,.016,h/n+.006,d+.012);bBox(p,rim,X+W/2,y+h*t,z,.012,h/n+.006,d+.012)}};
 const TOWER=[null,
 // 1 · emerald: stepped limestone, green panels, leaf crown
 (p,K)=>{const y=Y0,Z=-.03,slab=(w,d,h)=>{bBox(p,K.tower,0,y,Z,w-.03,h,d+.012);bBox(p,K.tower,0,y,Z,w+.012,h,d-.03);for(const a of[-1,1])for(const b of[-1,1])bBox(p,K.wall,a*(w/2-.014),y,Z+b*(d/2-.014),.04,h+.02,.04);bBox(p,K.wall,0,y+h,Z,w,.02,d);bBox(p,K.leaf,0,y+h+.018,Z,w*.94,.022,d*.94)};
  slab(.54,.32,.4);slab(.42,.42,.62);slab(.3,.34,.95);for(const s of[-1,1]){bBox(p,K.accent,s*.235,y,Z+.17,.045,.38,.012);bBox(p,K.accent,s*.17,y,Z+.222,.05,.6,.012);bBox(p,K.accent,s*.115,y+.2,Z+.18,.05,.9,.014);bBox(p,K.gold,s*.08,y+.2,Z+.19,.014,1,.016)}
  bBox(p,K.tower,0,y+.2,Z+.18,.14,.86,.012);blade(p,K.accent,K.gold,-.1,y+.95,Z+.06,.16,.34,-.02,.05);blade(p,K.accent,K.gold,.1,y+.95,Z+.08,.15,.26,.06,.05);blade(p,K.accent,K.gold,0,y+.97,Z,.2,.62,.09,.06);gate(p,K);garden(p,K);return y+1.6},
 // 2 · lagoon: a big glass sail beside a small one on a curved white podium
 (p,K)=>{const y=Y0;at(p,'cyl',K.pearl,0,y+.1,-.02,.28,.2,.24);at(p,'cyl',K.lamp,0,y+.09,-.02,.283,.12,.243);at(p,'cyl',K.pearl,0,y+.21,-.02,.29,.025,.25);
  const sail=(x,z,w,h,lean,d)=>{const n=36;for(let k=0;k<n;k++){const t=k/n,l=x-w/2+lean*t*t*t+.05*Math.sin(t*3),W=w*(1-.3*Math.sin(t*2.2)*.6)*(t>.62?Math.sqrt(Math.max(.03,1-Math.pow((t-.62)/.38,2))):1);bBox(p,k%6===5?K.pearl:K.glass,l+W/2,y+.2+h*t,z,W,h/n+.003,d*(1-.35*t));bBox(p,K.pearl,l,y+.2+h*t,z,.05,h/n+.006,d*(1-.35*t)+.03);bBox(p,K.gold,l-.026,y+.2+h*t,z,.01,h/n+.006,d*(1-.35*t)+.034);if(k%6===2&&t<.8)bBox(p,K.lamp,l+W*.55,y+.2+h*t,z,W*.7,h/n*.8,d*(1-.35*t)+.01)}};
  sail(.06,-.03,.34,1.28,.24,.3);sail(-.15,.05,.17,.72,.13,.2);for(const[x,z]of[[-.2,.13],[.2,.13],[-.24,-.05],[.25,-.02]])bush(p,K,x,y+.22,z,.035);gate(p,K);garden(p,K);return y+1.42},
 // 3 · saffron: palace with domes and arches
 (p,K)=>{const y=Y0,dome=(m,x,Y,z,r)=>{at(p,'sph',m,x,Y+r*.55,z,r,r*.95,r);at(p,'cone',m,x,Y+r*1.55,z,r*.5,r*.6,r*.5);at(p,'cone',K.gold,x,Y+r*2.05,z,r*.13,r*.7,r*.13)};
  bBox(p,K.hside,0,y,-.05,.54,.42,.38);bBox(p,K.trim,0,y+.42,-.05,.57,.03,.41);bBox(p,K.terra,0,y+.39,-.05,.56,.025,.4);for(const s of[-1,1]){for(const X of[.105,.19]){bBox(p,K.lamp,s*X,y+.05,.146,.05,.1,.008);at(p,'cyl',K.lamp,s*X,y+.15,.146,.025,.008,.025,[Math.PI/2,0,0]);bBox(p,K.lamp,s*X,y+.24,.146,.05,.08,.008);at(p,'cyl',K.lamp,s*X,y+.32,.146,.025,.008,.025,[Math.PI/2,0,0])}
   at(p,'cyl',K.trim,s*.25,y+.27,.12,.045,.54,.045);dome(K.pearl,s*.25,y+.54,.12,.062);at(p,'cyl',K.trim,s*.24,y+.27,-.21,.045,.54,.045);dome(K.pearl,s*.24,y+.54,-.21,.055)}
  bBox(p,K.trim,0,y,.15,.2,.47,.03);bBox(p,K.terra,0,y,.158,.15,.36,.03);at(p,'cyl',K.lamp,0,y+.27,.17,.055,.012,.055,[Math.PI/2,0,0]);bBox(p,K.lamp,0,y,.17,.11,.27,.012);
  bBox(p,K.trim,0,y+.45,-.05,.32,.09,.28);at(p,'cyl',K.trim,0,y+.62,-.05,.13,.17,.13);for(let k=0;k<10;k++){const a=k*Math.PI/5;bBox(p,K.lamp,Math.cos(a)*.128,y+.57,-.05+Math.sin(a)*.128,.03,.09,.03)}at(p,'cyl',K.gold,0,y+.71,-.05,.142,.022,.142);dome(K.accent,0,y+.7,-.05,.18);for(let k=0;k<8;k++){const a=k*Math.PI/4;at(p,'cyl8',K.gold,Math.cos(a)*.176,y+.8,-.05+Math.sin(a)*.176,.006,.14,.006)}
  bBox(p,K.pearl,0,y,.24,.2,.02,.12);garden(p,K);return y+1.2},
 // 4 · coral: two wings of wavy balconies, planted terraces
 (p,K)=>{const y=Y0,fl=.145;for(const[s,n]of[[-1,8],[1,6]]){for(let k=0;k<n;k++){const yy=y+k*fl,o=Math.sin(k*1.1+s)*.018,r=k?1:1.15;at(p,'cyl',K.tower,s*.14+o,yy+fl/2,-.03,.115*r,fl,.165*r);at(p,'cyl',k%3===1?K.accent:K.pearl,s*.14+o*1.7,yy+fl,-.02,.145*r,.034,.2*r);if(k%2)for(const z of[.13,.05])bush(p,K,s*.14+o*1.7+s*.1,yy+fl,z,.022)}
   const t=y+n*fl;bush(p,K,s*.1,t,.05,.045);bush(p,K,s*.18,t,-.06,.05);palm(p,K,s*.15,t,0,.2)}
  bBox(p,K.lamp,0,y,.05,.08,1.06,.1);for(const s of[-1,1])bBox(p,K.gold,s*.045,y,.09,.014,1.16,.03);blade(p,K.accent,K.gold,.01,y+1.04,.05,.1,.26,.05,.05);at(p,'cyl',K.accent,0,y+.2,.02,.29,.02,.25);gate(p,K);garden(p,K);return y+1.36},
 // 5 · ruby: brick townhouse hotel around a glass atrium, silver roofs
 (p,K)=>{const y=Y0,h=.82;for(const s of[-1,1]){bBox(p,K.hside,s*.175,y,-.03,.19,h,.42);bBox(p,K.hotel,s*.175,y,.182,.185,h,.012);bBox(p,K.trim,s*.175,y+h,-.03,.215,.035,.45);bBox(p,K.trim,s*.175,y+.2,-.03,.205,.018,.44);for(let k=0;k<4;k++)bBox(p,k===3?K.silver:K.roof,s*.175,y+h+.035+k*.045,-.03,.2-k*.03,.046,.42-k*.03);bBox(p,K.lamp,s*.175,y+h+.05,.18,.05,.08,.02);bBox(p,K.trim,s*.175,y+h+.13,.18,.07,.018,.03);
   for(let k=1;k<4;k++)bBox(p,K.leaf,s*.175,y+k*.2+.03,.2,.14,.026,.022)}
  bBox(p,K.tower,0,y,.02,.15,1,.42);for(const s of[-1,1])bBox(p,K.silver,s*.078,y,.03,.016,1,.43);for(let k=1;k<6;k++)bBox(p,K.gold,0,y+k*.18,.234,.15,.01,.008);at(p,'cyl',K.lamp,0,y+1,.02,.074,.45,.074,[Math.PI/2,0,0]);for(const z of[-.19,-.05,.09,.225])at(p,'cyl',K.silver,0,y+1,z,.082,.016,.082,[Math.PI/2,0,0]);at(p,'cone',K.gold,0,y+1.14,.02,.02,.14,.02);gate(p,K,.12);garden(p,K,false);for(const s of[-1,1])palm(p,K,s*.25,Y0,.24,.24);return y+1.24},
 // 6 · violet: pearl palace under a tall slate mansard
 (p,K)=>{const y=Y0,h=.7;bBox(p,K.hside,0,y,-.03,.52,h,.42);bBox(p,K.hotel,0,y,.183,.51,h,.012);for(const x of[-.262,-.088,.088,.262])bBox(p,K.accent,x*.96,y+.2,.193,.02,h-.24,.012);for(const s of[-1,1])bBox(p,K.accent,s*.264,y+.2,-.03,.012,h-.24,.12);bBox(p,K.trim,0,y+.19,-.03,.55,.02,.45);bBox(p,K.trim,0,y+h,-.03,.56,.04,.46);bBox(p,K.gold,0,y+h+.04,-.03,.55,.012,.45);
  const n=9;for(let k=0;k<n;k++){const t=k/n,w=.53-.26*Math.pow(t,.75),d=.43-.22*Math.pow(t,.75);bBox(p,K.roof,0,y+h+.05+k*.05,-.03,w,.052,d);for(const a of[-1,1])for(const b of[-1,1])bBox(p,K.gold,a*w/2,y+h+.05+k*.05,-.03+b*d/2,.014,.054,.014)}bBox(p,K.gold,0,y+h+.5,-.03,.3,.022,.24);bBox(p,K.trim,0,y+h+.522,-.03,.24,.03,.18);
  for(const x of[-.18,.18]){bBox(p,K.trim,x,y+h+.05,.17,.09,.16,.05);bBox(p,K.lamp,x,y+h+.07,.198,.05,.1,.006);at(p,'cyl',K.gold,x,y+h+.21,.17,.045,.05,.03,[Math.PI/2,0,0])}bBox(p,K.trim,0,y,.19,.17,h+.3,.05);bBox(p,K.tower,0,y+.22,.218,.11,h+.06,.008);for(const s of[-1,1])bBox(p,K.gold,s*.06,y+.22,.22,.01,h+.06,.012);at(p,'cyl',K.lamp,0,y+h+.29,.19,.055,.068,.045,[Math.PI/2,0,0]);at(p,'cyl',K.gold,0,y+h+.3,.186,.085,.055,.065,[Math.PI/2,0,0]);gate(p,K);garden(p,K,false);for(const s of[-1,1])at(p,'cone',K.leaf,s*.255,y+.13,.24,.045,.26,.045);return y+1.26},
 // 7 · midnight: twin towers, sky bridge, neon and blossom
 (p,K)=>{const y=Y0;for(const s of[-1,1]){const x=s*.175,h=s<0?1.12:1.04;bBox(p,K.wall,x,y,-.03,.21,.3,.34);bBox(p,K.tower,x,y,-.03,.15,h,.26);for(const a of[-1,1]){bBox(p,K.roof,x+a*.082,y,-.03,.026,h+.04,.29);bBox(p,K.neon,x+a*.097,y+.04,.115,.008,h,.008);bBox(p,K.gold,x+a*.066,y,.112,.012,h+.02,.012)}for(let k=1;k<9;k++)bBox(p,K.pearl,x,y+k*h/9,-.03,.152,.008,.265);blade(p,K.glass,K.gold,x,y+h,-.03,.19,.36,.07,.2);blade(p,K.neon,K.neon,x-.02,y+h+.02,.075,.012,.28,.055,.01);bush(p,K,x-.09,y+.3,.1,.035);bush(p,K,x+.09,y+.3,.1,.035);bBox(p,K.lamp,x,y,.142,.1,.18,.012);bBox(p,K.gold,x,y+.18,.17,.16,.02,.09)}
  bBox(p,K.lamp,0,y+.8,-.03,.24,.07,.12);bBox(p,K.gold,0,y+.775,-.03,.25,.025,.15);bBox(p,K.gold,0,y+.87,-.03,.25,.022,.15);bBox(p,K.pearl,0,y,.1,.14,.016,.34);for(const s of[-1,1])blossom(p,K,s*.24,y,.235,.26);blossom(p,K,0,y,.16,.18);for(const s of[-1,1])bBox(p,K.leaf,s*.11,y,.25,.1,.04,.04);return y+1.5},
 // 8 · gold: black marble art deco with a diamond on top
 (p,K)=>{const y=Y0,Z=-.03;for(const[w,h]of[[.46,.28],[.38,.92],[.29,1.12],[.2,1.28],[.12,1.4]]){bBox(p,K.black,0,y,Z,w,h,w*.9);bBox(p,K.gold,0,y+h,Z,w+.014,.016,w*.9+.014);for(const a of[-1,1])for(const b of[-1,1])bBox(p,K.gold,a*w*.42,y,Z+b*w*.455,.016,h+.03,.01)}
  for(const s of[-1,1]){bBox(p,K.tower,s*.13,y+.28,Z+.176,.045,.6,.008);bBox(p,K.tower,s*.196,y+.28,Z,.008,.6,.16);bBox(p,K.gold,s*.075,y+.2,Z+.18,.018,1.02,.014)}bBox(p,K.tower,0,y+.2,Z+.18,.12,.92,.01);for(const s of[-.03,.03])bBox(p,K.gold,s,y+.2,Z+.188,.008,1.0,.008);
  for(let k=0;k<3;k++)for(const s of[-1,1])bBox(p,K.gold,s*(.05+k*.035),y+1.08-k*.07,Z+.14,.02,.2-k*.04,.02);at(p,'cone4',K.gold,0,y+1.56,Z,.055,.16,.055);at(p,'cone4',K.gold,0,y+1.45,Z,.055,.07,.055,[Math.PI,0,0]);bBox(p,K.lamp,0,y+1.4,Z,.05,.03,.05);gate(p,K,.12,.2);garden(p,K,false);for(const s of[-1,1])at(p,'cone',K.leaf,s*.25,y+.12,.24,.042,.24,.042);return y+1.66}];
 BB.evolved={kit:kits,tower:TOWER};
 if(typeof updateCell==='function'){const _u=updateCell;updateCell=function(i){const was=BB.look,wr=BB.roof,street=SQ[i]?.t==='prop';BB.look=street?inMatch(i):0;BB.roof=street?GC[SQ[i].g]:null;try{return _u.apply(this,arguments)}finally{BB.look=was;BB.roof=wr}}}
}

/* ---------- mastery screen and the reveal ---------- */
function row(c,g){const d=B.district(c,g),n=number(g),got=unlocked(c,g),shown=on(c,g);return`<div class="bm-task bm-dist${got?' done':''}"><i class="bm-evo"><img src="${pic(n)}" alt=""></i><div><b>Street Evolution</b><small>${got?'This district has its own building design':'Master every street here to unlock this look'}</small></div><div class="bm-n">${got?`<button type="button" class="btn" data-evo="${g}" aria-pressed="${shown}">${shown?'Evolved look':'Original look'}</button>`:`${d.have} / ${d.all} <small>+${B.DISTRICT.toLocaleString('en-US')} Coins</small>`}</div></div>`}
function toggle(c,g){const L=((PREF.estateLook??={})[c]??={});L[g]=on(c,g)?0:1;savePref();try{if(G&&typeof S3!=='undefined'&&S3)GROUPS[g].forEach(i=>updateCell(i))}catch(e){}return on(c,g)}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-evo]');if(!b)return;const c=known(setup.city),g=b.dataset.evo,now=toggle(c,g);b.setAttribute('aria-pressed',now);b.textContent=loc(now?'Evolved look':'Original look');const im=b.closest('.bm-body')?.querySelector('.bm-left img');if(im){const box=im.closest('.evo-live');if(box)window.SkylineTokenLive?.stop();im.src=now?pic(number(g)):'items/board/bld-5.webp';if(box){box.onclick=null;if(now)alive(box,number(g))}}try{sfx('tap')}catch(x){}});
// My Estate: all eight designs in one row, grey until the district is mastered, with the streets done so far.
function strip(c){const got=GK.filter(g=>unlocked(c,g)).length;return`<section class="ep2-evo"><header><h3>Street Evolution</h3>${window.SkylineNews?.tag('evo')||''}<span>${got} / 8</span></header><div class="evo-row">${GK.map(g=>{const d=B.district(c,g),u=unlocked(c,g),steps=GROUPS[g].reduce((n,i)=>n+B.street(c,i).done,0),max=GROUPS[g].length*9;return`<button type="button" class="${u?'got':''}" data-evo-view="${g}" style="--g:${GC[g]}"><span class="evo-pic"><img src="${pic(number(g))}" alt="" loading="lazy">${u?'':'<i aria-hidden="true">🔒</i>'}</span><b>${esc(CITY_DATA[c].gname[g])}</b><span class="evo-bar" aria-hidden="true"><i style="width:${steps/max*100}%"></i></span><small>${u?'✓':d.have+' / '+d.all}</small></button>`}).join('')}</div></section>`}
// The same life as a token on a player card: it moves by itself and answers a tap.

const alive=(box,n)=>{const im=box?.querySelector('img');const LV=window.SkylineTokenLive;if(!im||!LV)return;const go=()=>{if(im.isConnected)LV.start(im,'evo-'+n)};requestAnimationFrame(go);box.onclick=()=>{if(LV.state()?.slug!=='evo-'+n)go();if(LV.poke())try{sfx('tap')}catch(e){}}};
const live=(n,cls='')=>`<span class="evo-live ${cls}"><img src="${pic(n)}" alt=""></span>`;
// Results screen: one line for the district that moved most in this match. A tap opens it large.
function result(res){const e=res?.mastery?.streets?.evo;if(!e||!GROUPS[e.g])return'';const u=e.done>=e.all;return`<button type="button" class="evo-res${u?' got':''}" data-evo-view="${e.g}" style="--g:${GC[e.g]}"><img src="${pic(number(e.g))}" alt=""><span><small>Street Evolution</small><b>${esc(CITY_DATA[known(G?.set?.city)].gname[e.g])}</b><i class="evo-bar" aria-hidden="true"><i style="width:${e.done/e.all*100}%"></i></i></span><span class="evo-rn"><b>${e.done} / ${e.all}</b><em>+${e.plus}</em></span></button>`}
// One design up close: the hotel, and every street that still needs work. A street opens its Building Mastery.
async function view(g,c=known(setup.city)){if(!GROUPS[g])return;window.SkylineNews?.done('evo');document.querySelectorAll('.ep2-evo .sn-tag').forEach(x=>x.remove());const u=unlocked(c,g),d=B.district(c,g),C=CITY_DATA[c];
 const shown=modal({cls:'wide bm-modal evo-view',html:`<div class="bm-head"><div class="mh">Street Evolution</div><span>${esc(C.gname[g])}</span><div class="slotbar"></div></div><div class="bm-body"><div class="bm-left${u?' full':''}" style="--g:${GC[g]}">${live(number(g))}<b class="bm-pill m${u?4:0}">${u?'Unlocked':'Locked'}</b><p>${u?'Your buildings in this district use this look':'Master every street here to unlock this look'}</p></div>
  <div class="bm-tasks">${GROUPS[g].map(i=>{const s=B.street(c,i);return`<button type="button" class="bm-task evo-st" data-bm="${i}"><i aria-hidden="true">${s.full?'⭐':'🏠'}</i><div><b>${esc(C.props[PROP_IDX.indexOf(i)][0])}</b><small>${s.full?'Street mastered':'Building Mastery'}</small></div><div class="bm-n">${s.done} / 9 <em aria-hidden="true">›</em></div><div class="bm-bar"><span style="width:${s.done/9*100}%"></span></div></button>`}).join('')}${u?row(c,g):`<p class="tb-note">Own a street, build it all the way up and collect rent there to master it.</p>`}</div></div>`,btns:[{k:'x',label:'Close'}]});alive(document.querySelector('.evo-view .evo-live'),number(g));await shown}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-evo-view]');if(b)view(b.dataset.evoView)});
// Once per district: the old tower is wrapped, then the new one stands there.
let showing=false,due=0; // another pop-up on Home goes first; the reveal waits for its turn
async function reveal(){if(showing||$('#modals').children.length||G&&!G.over&&$('#title').hidden)return;const c=known(setup.city),seen=((PREF.estateSeen??={})[c]??=[]),g=GK.find(x=>unlocked(c,x)&&!seen.includes(x));if(!g)return;showing=true;seen.push(g);savePref();const n=number(g);
 try{setTimeout(()=>{try{sfx('win');confetti()}catch(e){}},1500);const shown=modal({cls:'evo-modal',html:`<div class="mh"><span>${esc(CITY_DATA[c].gname[g])}</span> <span>has evolved!</span></div><div class="evo-stage"><img class="evo-old" src="items/board/bld-5.webp" alt=""><span class="evo-wrap" aria-hidden="true"></span>${live(n,'evo-new')}</div><p>You mastered every street here. Your buildings in this district now have their own design.</p>`,btns:[{k:'x',label:'Great!',primary:true}]});setTimeout(()=>alive(document.querySelector('.evo-modal .evo-live'),n),2300);await shown}finally{showing=false}}
if(typeof homeTab==='function'){const _h=homeTab;homeTab=function(k){const r=_h.apply(this,arguments);if(k==='play'){clearTimeout(due);let left=20;const turn=()=>{if($('#title').hidden)return;if($('#modals').children.length&&!showing&&left-->0){due=setTimeout(turn,1500);return}reveal().catch(()=>{})};due=setTimeout(turn,1800)}return r}}
const st=document.createElement('style');st.id='skyline-street-evolution';st.textContent=`
.bm-evo{overflow:hidden}.bm-evo img{width:100%;height:100%;object-fit:contain}.bm-dist .btn{margin:0;width:auto;min-height:44px;padding:0 12px;font-size:12.5px;white-space:normal;max-width:150px;line-height:1.15}
.evo-modal{text-align:center}.evo-stage{position:relative;overflow:hidden;height:min(250px,46vh);margin:6px 0}.evo-stage img{position:absolute;inset:0;margin:auto;height:100%;object-fit:contain}
.evo-wrap{position:absolute;inset:4% 0 12%;margin:auto;width:min(170px,30vh);border-radius:8px;background:repeating-linear-gradient(90deg,#c9a45c 0 4px,transparent 4px 26px),repeating-linear-gradient(0deg,#c9a45c 0 4px,transparent 4px 26px),#e9e1cfdd;animation:evoWrap 2.2s both}
.evo-old,.evo-wrap{pointer-events:none}.evo-live{position:relative;display:block;aspect-ratio:1;cursor:pointer}.evo-live img{display:block;width:100%!important;height:100%!important;max-height:none!important;object-fit:contain}.evo-stage .evo-live{position:absolute;inset:0;margin:auto;height:100%}.evo-view .evo-live{width:min(100%,44vh,230px)}
.evo-old{animation:evoOld 2.2s both}.evo-new{animation:evoNew 2.2s both;filter:drop-shadow(0 0 18px #ffd76b88)}
@keyframes evoWrap{0%{transform:scaleY(0);transform-origin:bottom}35%,60%{transform:scaleY(1);transform-origin:bottom}60.1%{transform-origin:top}100%{transform:translateY(110%) scaleY(1);opacity:0}}@keyframes evoOld{0%,36%{opacity:1}40%,100%{opacity:0}}@keyframes evoNew{0%,48%{opacity:0}52%{opacity:1;transform:scale(.96)}100%{opacity:1;transform:none}}
html.calm .evo-stage *{animation-duration:.01s!important}@media(prefers-reduced-motion:reduce){.evo-stage *{animation-duration:.01s!important}}
.ep2-evo{border:1px solid #d6aa5a;border-radius:18px;padding:9px 12px 10px;background:linear-gradient(100deg,#1d4352,#10263a)}.ep2-evo header{display:flex;align-items:center;gap:8px;margin-bottom:6px}.ep2-evo header h3{font-size:15px!important}.ep2-evo header>span:last-child{margin-left:auto;font-weight:800;color:#f4d28b}
.evo-row{display:grid;grid-template-columns:repeat(8,minmax(74px,1fr));gap:6px;overflow-x:auto;scrollbar-width:none}.evo-row button{position:relative;display:grid;justify-items:center;gap:2px;min-width:0;min-height:44px;padding:4px 3px 5px;border-radius:12px;border:1px solid color-mix(in srgb,var(--g) 60%,#28566b);background:#0b2131;color:#f2f5f7;font:inherit;cursor:pointer}.evo-row .got{border-color:#e9c46a;box-shadow:inset 0 0 0 1px #e9c46a}
.evo-pic{position:relative;display:block;width:58px;height:58px}.evo-pic img{width:100%;height:100%;object-fit:contain}.evo-row button:not(.got) .evo-pic img{filter:grayscale(.85) brightness(.8)}.evo-pic i{position:absolute;right:-4px;bottom:0;font-style:normal;font-size:13px}.evo-row b{max-width:100%;font-size:11.5px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.evo-row small{font-size:11px;font-weight:700;color:#f4d28b}.evo-bar{width:80%;height:4px;border-radius:4px;background:#ffffff24;overflow:hidden}.evo-bar i{display:block;height:100%;background:#7fe0a8}
html.light #title .ep2-evo h3{color:#13284a}html.light .ep2-evo{background:linear-gradient(100deg,#fff8e6,#fff)}html.light .evo-row button{background:#fff;color:#13284a}#title .ep2-evo .evo-row small{color:#f4d28b}html.light #title .ep2-evo .evo-row small,html.light #title .ep2-evo header>span:last-child{color:#7a5410}html.light .evo-bar{background:#13284a22}html.light .evo-bar i{background:#2f8f5f}
@media(max-height:500px){.ep2-evo{padding:6px 10px 7px}.ep2-evo header{margin-bottom:3px}.evo-row button{padding:2px 3px 3px;gap:1px}.evo-pic{width:42px;height:42px}}
@media(max-width:700px){#title .ep2-evo{order:-1}}
.evo-res{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;margin:8px 0 4px;padding:4px 12px 4px 6px;border-radius:14px;border:1px solid #d6aa5a;background:linear-gradient(100deg,#1d4352,#10263a);color:#f2f5f7;font:inherit;text-align:left;cursor:pointer}.evo-res>img{width:52px;height:52px;object-fit:contain;flex:none}.evo-res>span:first-of-type{flex:1;min-width:0;display:grid;gap:2px}.evo-res small{font-size:11.5px;color:#c7d5e2}.evo-res b{font-size:14.5px;line-height:1.15}.evo-res .evo-bar{width:100%;height:6px}.evo-rn{display:grid;justify-items:end;white-space:nowrap}.evo-rn em{font-style:normal;font-weight:800;font-size:14px;color:#7fe0a8}
html.light .evo-res{background:linear-gradient(100deg,#fff8e6,#fff);color:#13284a}html.light .evo-res small{color:#4a5f7a}html.light .evo-rn em{color:#1f7a4d}
.evo-st{width:100%;min-height:44px;font:inherit;text-align:left;cursor:pointer}.evo-st .bm-bar{grid-column:2/-1}.evo-st .bm-n em{font-style:normal;font-size:16px}.evo-view .bm-left p{max-width:200px}
`;document.head.append(st);
window.SkylineStreetEvolution=Object.freeze({strip,view,result,live,alive,look,on,unlocked,number,pic,picture,mask,row,toggle,reveal,districts:GK});
})();
