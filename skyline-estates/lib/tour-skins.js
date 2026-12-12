/* Skyline Estates — World Tour city skins (owner request 12 Dec 2026: "each board with its own unique colour and skin
   for that city … premium design look, not boring and not too much for the eyes").
   Each city gets: board colours (tiles, edge, trim), a surround around the board, a painted centre and a 3D centrepiece
   built from simple shapes, plus its own sky/light. Calm palettes: one deep tone, one light tone, one accent.
   Only used while a World Tour match is on (G.set.tour); a tour board wins over an equipped board skin for that match. */
(()=>{
 'use strict';
 if(window.SkylineTourSkins||typeof BOARDS==='undefined'||typeof THEMES==='undefined'||typeof CITY_CENTERS==='undefined')return;
 const TB=window.SkylineTourBoards&&SkylineTourBoards.TB;if(!TB)return;
 const tourKey=()=>{try{return SkylineTourBoards.active()}catch(e){return null}};

 // ---------- painted centre (board texture) ----------
 const font=()=>typeof FD!=='undefined'?FD:'system-ui,sans-serif';
 function painter(P){return (ctx,ph)=>{const r=seeded(P.seed);
  if(ph==='bg'){const g=ctx.createLinearGradient(0,140,0,960);g.addColorStop(0,P.ground[0]);g.addColorStop(1,P.ground[1]);ctx.fillStyle=g;ctx.fillRect(140,140,820,820);
   ctx.fillStyle=P.fleck;for(let k=0;k<160;k++){ctx.globalAlpha=.05+r()*.08;ctx.beginPath();ctx.arc(150+r()*800,150+r()*800,4+r()*14,0,7);ctx.fill()}ctx.globalAlpha=1;return}
  ctx.save();
  // water feature through the centre
  if(P.water){const W=P.water;ctx.strokeStyle=W.c;ctx.lineCap='round';ctx.lineWidth=W.w||40;ctx.beginPath();ctx.moveTo(W.p[0],W.p[1]);ctx.bezierCurveTo(W.p[2],W.p[3],W.p[4],W.p[5],W.p[6],W.p[7]);ctx.stroke();
   ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=2;for(let k=0;k<10;k++){const t=.1+k*.08,x=W.p[0]+(W.p[6]-W.p[0])*t,y=W.p[1]+(W.p[7]-W.p[1])*t+(r()-.5)*16;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+14,y);ctx.stroke()}}
  // parks
  (P.parks||[]).forEach(([x,y,w,h])=>{ctx.fillStyle=P.park;roundRect(ctx,x,y,w,h,14);ctx.fill();ctx.fillStyle='rgba(255,255,255,.12)';roundRect(ctx,x+8,y+8,w-16,h-16,10);ctx.fill()});
  // plaza medallion under the centrepiece
  const [cx,cy]=P.at||[550,595];ctx.fillStyle=P.plaza;ctx.beginPath();ctx.arc(cx,cy,P.rad||120,0,7);ctx.fill();
  ctx.strokeStyle=P.accent;ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,(P.rad||120)-10,0,7);ctx.stroke();
  ctx.globalAlpha=.5;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,(P.rad||120)-20,0,7);ctx.stroke();ctx.globalAlpha=1;
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;ctx.fillStyle=i%2?P.accent:P.deep;ctx.beginPath();ctx.arc(cx+Math.cos(a)*((P.rad||120)-10),cy+Math.sin(a)*((P.rad||120)-10),i%2?3:4.5,0,7);ctx.fill()}
  // wordmark with fine rules
  ctx.fillStyle=P.ink;ctx.font=`800 26px ${font()}`;ctx.textAlign='center';ctx.fillText(P.word,550,P.wy||800);
  const tw=ctx.measureText(P.word).width;ctx.strokeStyle=P.accent;ctx.lineWidth=2;
  [[550-tw/2-70,550-tw/2-16],[550+tw/2+16,550+tw/2+70]].forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(a,(P.wy||800)-9);ctx.lineTo(b,(P.wy||800)-9);ctx.stroke()});
  ctx.fillStyle=P.accent;ctx.font=`700 12px ${font()}`;ctx.fillText(P.sub,550,(P.wy||800)+20);
  ctx.restore()}}

 // ---------- 3D centrepieces (simple shapes, city palette) ----------
 const at=(X,Y)=>new Node().at(wx(X),0,wz(Y));
 const towers=(g,X,Y,list,M)=>{const n=at(X,Y);list.forEach(([x,z,w,h],k)=>{n.add(N(S3.geo.box,M[k%M.length],x,h/2,z).sc(w,h,w),N(S3.geo.box,mat('#ffffff',{spec:.4}),x,h+.015,z).sc(w+.02,.03,w+.02))});g.add(n);S3.shadow(wx(X),wz(Y),.7,g)};
 const plinth=(g,c,rim)=>{const p=at(550,595);p.add(N(S3.geo.cyl,mat(rim,{spec:.8}),0,.015,0).sc(.74,.03,.74),N(S3.geo.cyl,mat(c,{spec:.3}),0,.035,0).sc(.7,.04,.7));g.add(p)};
 const tree=(g,X,Y,c,flat)=>{const t=at(X,Y);t.add(N(S3.geo.cyl8,mat('#6b4a2b'),0,.12,0).sc(.025,.24,.025),N(S3.geo.sph,mat(c),0,flat?.27:.3,0).sc(flat?.22:.13,flat?.05:.13,flat?.22:.13));g.add(t)};
 const C3={
  london(g){const geo=S3.geo,stone=mat('#d8cba8',{spec:.2}),slate=mat('#3a4357'),gold=mat('#c9a24a',{spec:.9});plinth(g,'#2a3346','#c9a24a');
   const t=at(550,595);t.add(N(geo.box,stone,0,.75,0).sc(.32,1.5,.32),N(geo.box,stone,0,1.62,0).sc(.4,.24,.4));
   [[0,.21],[0,-.21],[.21,0],[-.21,0]].forEach(([x,z])=>t.add(N(geo.cyl,mat('#f6f1e2',{em:.25}),x,1.62,z).sc(.11,.012,.11).rot(x?0:Math.PI/2,0,x?Math.PI/2:0)));
   t.add(N(geo.cone4,slate,0,2.02,0).sc(.26,.56,.26),N(geo.cyl8,gold,0,2.36,0).sc(.012,.18,.012));g.add(t);S3.shadow(wx(550),wz(595),.6,g);
   const w=at(735,560);w.add(N(geo.torus,mat('#eef1f6',{spec:.6}),0,.62,0).sc(.48,.48,.3),N(geo.box,mat('#c7ccd6'),.12,.3,0).sc(.03,.62,.03).rot(0,0,.35),N(geo.box,mat('#c7ccd6'),-.12,.3,0).sc(.03,.62,.03).rot(0,0,-.35));g.add(w);
   towers(g,360,740,[[0,0,.26,1.2],[.3,.1,.2,.8],[-.26,.16,.18,.6]],[slate,mat('#5b6b7c'),mat('#c8102e')]);
   [[330,360],[770,360],[340,520],[770,760]].forEach(([X,Y])=>tree(g,X,Y,'#3f7a4a'))},
  paris(g){const geo=S3.geo,br=mat('#6a5a46',{spec:.3}),gold=mat('#c9a96e',{spec:.9});plinth(g,'#e9e1d0','#c9a96e');
   const t=at(550,595);[[.0,.55,.62,1.1],[1.05,.36,.4,.7],[1.62,.2,.22,.6],[2.1,.08,.1,.5]].forEach(([y,s,ss,h])=>{t.add(N(geo.cone4,br,0,y+h/2,0).sc(s,h,s))});
   t.add(N(geo.box,br,0,.82,0).sc(.62,.04,.62),N(geo.box,br,0,1.42,0).sc(.36,.035,.36),N(geo.cyl8,gold,0,2.48,0).sc(.01,.16,.01));g.add(t);S3.shadow(wx(550),wz(595),.65,g);
   [[380,460],[720,460],[380,730],[720,730]].forEach(([X,Y])=>{const f=at(X,Y);f.add(N(geo.cyl,mat('#efe8d8'),0,.05,0).sc(.24,.1,.24),N(geo.cyl,mat('#6f9fc0',{spec:.8}),0,.1,0).sc(.2,.02,.2),N(geo.cyl8,mat('#efe8d8'),0,.2,0).sc(.02,.2,.02));g.add(f)});
   [[330,600],[770,600],[550,360]].forEach(([X,Y])=>tree(g,X,Y,'#5f8f4a'))},
  tokyo(g){const geo=S3.geo,red=mat('#e8463c',{spec:.3}),wh=mat('#f4f1ea'),pink=mat('#f6b5cf');plinth(g,'#1c1d3e','#ff4f9a');
   const t=at(550,595);[[0,.48,.7],[.7,.34,.6],[1.3,.22,.5],[1.8,.12,.4]].forEach(([y,s,h],k)=>t.add(N(geo.cone4,k%2?wh:red,0,y+h/2,0).sc(s,h,s)));
   t.add(N(geo.box,wh,0,.95,0).sc(.42,.08,.42),N(geo.cyl8,mat('#ffd400',{em:1,unlit:1}),0,2.3,0).sc(.015,.22,.015));g.add(t);S3.shadow(wx(550),wz(595),.6,g);
   const tg=at(550,775);tg.add(N(geo.box,red,-.26,.3,0).sc(.05,.6,.05),N(geo.box,red,.26,.3,0).sc(.05,.6,.05),N(geo.box,red,0,.62,0).sc(.72,.05,.07),N(geo.box,red,0,.5,0).sc(.6,.035,.05));g.add(tg);
   [[340,420],[760,420],[330,700],[770,700],[450,360],[650,360]].forEach(([X,Y])=>tree(g,X,Y,'#f6b5cf'));
   towers(g,740,520,[[0,0,.22,1.3],[.26,.12,.18,.9]],[mat('#2c3158',{em:.2}),mat('#3a3f70',{em:.2})])},
  newyork(g){const geo=S3.geo,cg=mat('#9aa3ad',{spec:.6}),dk=mat('#2a2d33',{spec:.4}),gl=mat('#bcd3e6',{spec:.9});plinth(g,'#2a2d33','#fccc0a');
   const t=at(550,595);[[0,0,.34,1.9],[.38,.2,.24,1.3],[-.34,.24,.22,1.05],[.16,-.4,.2,.85],[-.22,-.32,.18,.7]].forEach(([x,z,w,h],k)=>{t.add(N(geo.box,[gl,cg,dk][k%3],x,h/2,z).sc(w,h,w));t.add(N(geo.box,mat('#ffffff',{spec:.4}),x,h+.015,z).sc(w+.02,.03,w+.02))});
   t.add(N(geo.cone4,cg,0,2.05,0).sc(.12,.3,.12),N(geo.cyl8,mat('#fccc0a',{em:1,unlit:1}),0,2.32,0).sc(.012,.22,.012));g.add(t);S3.shadow(wx(550),wz(595),.75,g);
   const pk=at(550,790);pk.add(N(geo.box,mat('#5f9a4a'),0,.02,0).sc(2.2,.04,.5));g.add(pk);[[460,790],[520,790],[600,790],[650,790]].forEach(([X,Y])=>tree(g,X,Y,'#4f8a3e'));
   const yc=[];for(let k=0;k<3;k++){const c=new Node();c.add(N(geo.box,mat('#fccc0a',{spec:.4}),0,.05,0).sc(.2,.08,.1));c.x0=wx(330)+k*1.6;c.at(c.x0,0,wz(420));g.add(c);yc.push(c)}
   g.movers.push(dt=>yc.forEach(c=>{c.p[0]+=dt*.35;if(c.p[0]>wx(780))c.p[0]=wx(320)}))},
  nairobi(g){const geo=S3.geo,cr=mat('#d9c7a2',{spec:.2}),br=mat('#a0522d'),gold=mat('#e3b448',{spec:.9});plinth(g,'#7a4b28','#e3b448');
   const t=at(550,595);t.add(N(geo.cyl,cr,0,.85,0).sc(.24,1.7,.24));for(let k=0;k<8;k++)t.add(N(geo.box,br,0,.2+k*.2,0).sc(.5,.02,.5).rot(0,k*.4,0));
   t.add(N(geo.cyl,cr,0,1.78,0).sc(.36,.06,.36),N(geo.cone,gold,0,1.86,0).sc(.32,.1,.32),N(geo.cyl,mat('#c9a066'),.42,.18,.1).sc(.3,.36,.3),N(geo.cone,mat('#8a5a32'),.42,.42,.1).sc(.34,.14,.34));g.add(t);S3.shadow(wx(550),wz(595),.6,g);
   [[340,420],[760,430],[340,760],[760,760],[460,360],[650,820]].forEach(([X,Y])=>tree(g,X,Y,'#6f8f3a',1))},
  lagos(g){const geo=S3.geo,deck=mat('#f2f2ee',{spec:.2}),cab=mat('#ffffff'),gr=mat('#00875a');plinth(g,'#0f4d3a','#f2b705');
   const br=at(550,610);br.add(N(geo.box,deck,0,.16,0).sc(2.2,.06,.3));[-1,1].forEach(s=>br.add(N(geo.box,deck,s*1.05,.08,0).sc(.12,.16,.34)));
   br.add(N(geo.box,gr,0,.75,0).sc(.08,1.3,.08),N(geo.cone,mat('#f2b705',{spec:.8}),0,1.45,0).sc(.1,.12,.1));
   for(let k=1;k<=5;k++)[-1,1].forEach(s=>{const x=s*k*.19,dy=1.3-.2,L=Math.hypot(dy,x);br.add(N(geo.cyl8,cab,x/2,(1.3+.2)/2,0).sc(.006,L,.006).rot(0,0,-Math.atan2(x,dy)))});
   g.add(br);S3.shadow(wx(550),wz(610),.9,g);
   towers(g,730,760,[[0,0,.24,1.4],[.28,.14,.2,1],[-.26,.18,.18,.7]],[mat('#bfe0d4',{spec:.8}),gr,mat('#f2b705')]);
   [[330,360],[770,360],[330,780],[600,800]].forEach(([X,Y])=>{try{palm(wx(X),wz(Y),.75,g)}catch(e){tree(g,X,Y,'#3f8a4a')}})},
  mumbai(g){const geo=S3.geo,ba=mat('#e8d2a6',{spec:.2}),dm=mat('#d9bf8a',{spec:.3});plinth(g,'#5a1830','#ff9933');
   const t=at(550,595);[-.46,.46].forEach(x=>{t.add(N(geo.box,ba,x,.55,0).sc(.3,1.1,.34),N(geo.cyl,dm,x,1.22,0).sc(.12,.16,.12),N(geo.sph,dm,x,1.32,0).sc(.12,.1,.12))});
   t.add(N(geo.box,ba,0,1.0,0).sc(.66,.22,.34),N(geo.cyl,dm,0,1.18,0).sc(.2,.1,.2),N(geo.sph,mat('#ff9933',{spec:.5}),0,1.28,0).sc(.2,.16,.2),N(geo.box,mat('#7a1f3d'),0,.04,0).sc(1.3,.06,.5));g.add(t);S3.shadow(wx(550),wz(595),.65,g);
   for(let k=0;k<9;k++){const a=Math.PI*(.15+k*.0875),X=550+Math.cos(a)*230,Y=600+Math.sin(a)*190;const l=at(X,Y);l.add(N(geo.cyl8,mat('#e9e4da'),0,.18,0).sc(.008,.36,.008),N(geo.sph,mat('#ffe08a',{em:1,unlit:1}),0,.37,0).sc(.025));g.add(l)}
   [[340,400],[760,400]].forEach(([X,Y])=>{try{palm(wx(X),wz(Y),.75,g)}catch(e){}})},
  brazil(g){const geo=S3.geo,rock=mat('#6f7a5a',{spec:.2}),green=mat('#4f8a3e');plinth(g,'#0b4a3a','#ffd23f');
   const t=at(550,600);t.add(N(geo.sph,rock,-.45,0,0).sc(.55,1.5,.55),N(geo.sph,green,-.45,.02,0).sc(.6,.5,.6),N(geo.sph,rock,.5,0,.1).sc(.36,.85,.36),N(geo.sph,green,.5,.02,.1).sc(.42,.35,.42));
   const cab=N(geo.cyl8,mat('#e9e4da'),.02,.98,.05).sc(.005,1.0,.005).rot(0,0,1.0);t.add(cab);g.add(t);S3.shadow(wx(550),wz(600),.8,g);
   const car=new Node();car.add(N(geo.box,mat('#ffd23f',{spec:.4}),0,0,0).sc(.08,.06,.06));t.add(car);let u=0;g.movers.push(dt=>{u=(u+dt*.08)%1;car.p=[-.4+u*.85,1.36-u*.62,.05]});
   [[340,420],[760,420],[350,760],[750,770]].forEach(([X,Y])=>{try{palm(wx(X),wz(Y),.8,g)}catch(e){tree(g,X,Y,'#3f8a4a')}})}};

 // ---------- the eight skins ----------
 const SK={
  nairobi:{look:'savanna',env:{water:'#4a90a8',island:'#d8c49a',rim:'#c9ad78'},
   board:{cell:'#f6efe0',line:'#6b4a2b',text:'#2a1c10',frame:'#5c3a1e',slab:'#7a4b28',trim:'#e3b448',pave:'#e8dcc2',plot:'#d9c9a6',road:'#8a6a48',lane:'#f6efe0',gold:'#e3b448',logo:['#e3b448','#3a2410'],ribbon:['#1f8a5a','#ffffff']},
   s:{base:'#d6c08e',plinth:'#c9ad78',rim:'#e3b448',water:'#4a90a8',ops:[['speck',['#cdb684','#dfcc9e','#bfa774'],50,.08,.35],['ring',12.6,13.2,'#e3b448']]},
   p:{seed:11,ground:['#d9c38c','#c9ae74'],fleck:'#8a6a3a',park:'#8fa64e',parks:[[330,430,120,80],[650,700,120,80]],water:{c:'#5d9fb5',w:30,p:[300,760,420,700,640,820,800,740]},plaza:'#efe3c6',accent:'#e3b448',deep:'#5c3a1e',ink:'#3a2410',word:'NAIROBI',sub:'SAVANNA EDITION'}},
  lagos:{look:'tropical',env:{water:'#1fa3a3',island:'#e9dfc0',rim:'#f2e8cc'},
   board:{cell:'#f2f6ee',line:'#0f5c43',text:'#0d2a20',frame:'#00875a',slab:'#0f4d3a',trim:'#f2b705',pave:'#e2ead8',plot:'#cfdcc2',road:'#4a5550',lane:'#f2b705',gold:'#f2b705',logo:['#f2b705','#0d2a20'],ribbon:['#00875a','#ffffff']},
   s:{base:'#efe6cc',plinth:'#f2ead2',rim:'#00875a',water:'#1fa3a3',ops:[['speck',['#e9dcb8','#f6efda'],40,.05,.14],['lagoon']]},
   p:{seed:13,ground:['#8cc06a','#6fae55'],fleck:'#2f6a3a',park:'#5f9f4a',parks:[[330,380,110,70]],water:{c:'#2bb3b3',w:56,p:[300,610,430,560,660,660,800,600]},plaza:'#f2ead2',accent:'#f2b705',deep:'#00875a',ink:'#0d2a20',word:'LAGOS',sub:'LAGOON EDITION',wy:808}},
  mumbai:{look:'sunny',env:{water:'#1f7f9a',island:'#ead6b0',rim:'#f3e4c6'},
   board:{cell:'#fbf3e4',line:'#8a2b2b',text:'#2a1010',frame:'#7a1f3d',slab:'#5a1830',trim:'#ff9933',pave:'#efe1c8',plot:'#e2cfac',road:'#6b5a52',lane:'#ff9933',gold:'#ff9933',logo:['#ff9933','#2a0f1f'],ribbon:['#7a1f3d','#ffffff']},
   s:{base:'#e8d4b0',plinth:'#f0e0c4',rim:'#ff9933',water:'#1f7f9a',ops:[['speck',['#e2cca2','#f2e4c8'],40,.05,.16],['ring',12.6,13.2,'#7a1f3d'],['waves','#2f8fae','#1f7f9a',21.5,70]]}},
  brazil:{look:'tropical',env:{water:'#1fa6c8',island:'#f2ecdc',rim:'#f7f2e4'},
   board:{cell:'#f1f7f2',line:'#0b6b4f',text:'#0b2a24',frame:'#0b6b4f',slab:'#0b4a3a',trim:'#ffd23f',pave:'#e6efe5',plot:'#cfe0cf',road:'#4a5a55',lane:'#ffd23f',gold:'#ffd23f',logo:['#ffd23f','#0b2a24'],ribbon:['#1e88e5','#ffffff']},
   s:{base:'#f2ecdc',plinth:'#f6f1e4',rim:'#0b6b4f',water:'#1fa6c8',ops:[['speck',['#ece4cc','#f8f4e8'],40,.05,.14],['waves','#cfc6b0','#f2ecdc',13.4,64],['ring',12.6,13.2,'#ffd23f']]}},
  london:{look:'temperate',env:{sky:'linear-gradient(180deg,#6e8db0 0%,#b9c9da 60%,#eef1f4 100%)',water:'#3f6f86',island:'#cfd3d6',rim:'#b9bec4',sun:['#fff3e0',.55]},
   board:{cell:'#f1f2f4',line:'#2b3446',text:'#141a26',frame:'#1c2436',slab:'#232c40',trim:'#c9a24a',pave:'#e4e6ea',plot:'#d3d7de',road:'#3c4350',lane:'#f1f2f4',gold:'#c9a24a',logo:['#ffffff','#c8102e'],ribbon:['#1c2436','#ffffff']},
   s:{base:'#cdd1d5',plinth:'#2a3346',plinthSpec:.4,rim:'#c9a24a',water:'#3f6f86',ops:[['tiles',1.6,'#d6d9dd','#c6cacf',13,21],['ring',12.6,13.2,'#c9a24a'],['ring',20.6,21.2,'#2a3346'],['waves','#4f7f96','#3f6f86',21.5,70]]},
   p:{seed:17,ground:['#8fae7a','#7a9c68'],fleck:'#3f5a3a',park:'#6f9a5a',parks:[[330,420,120,90],[650,720,120,80]],water:{c:'#4f7f96',w:44,p:[300,700,440,610,640,760,800,660]},plaza:'#e9e6dc',accent:'#c9a24a',deep:'#1c2436',ink:'#1c2436',word:'LONDON',sub:'THAMES EDITION'}},
  paris:{look:'blossom',env:{water:'#5f8fae',island:'#e9e1d0',rim:'#ddd2bc'},
   board:{cell:'#f7f2e8',line:'#2d3a66',text:'#1d2140',frame:'#2d3a66',slab:'#3a4a7a',trim:'#c9a96e',pave:'#ece4d4',plot:'#ddd3bf',road:'#6b6a72',lane:'#f7f2e8',gold:'#c9a96e',logo:['#c9a96e','#2d3a66'],ribbon:['#2d3a66','#ffffff']},
   s:{base:'#e9e1d0',plinth:'#d9ceb5',rim:'#c9a96e',water:'#5f8fae',ops:[['hedges'],['fountain',-20,-20,2.6],['fountain',20,-20,2.6],['fountain',-20,20,2.6],['fountain',20,20,2.6],['ring',12.6,13.2,'#c9a96e']]},
   p:{seed:19,ground:['#a9c28a','#94b276'],fleck:'#55704a',park:'#7fa76a',parks:[[340,440,100,70],[660,440,100,70],[340,700,100,70],[660,700,100,70]],water:{c:'#6f9fc0',w:34,p:[300,560,430,520,660,640,800,580]},plaza:'#f1ead9',accent:'#c9a96e',deep:'#2d3a66',ink:'#2d3a66',word:'PARIS',sub:'BOULEVARD EDITION'}},
  tokyo:{look:'night',env:{},
   board:{cell:'#1c1f3a',line:'#3b3f6b',text:'#f2f0ff',frame:'#0f1124',slab:'#14162b',trim:'#ff4f9a',pave:'#24284a',plot:'#2c3158',road:'#1a1c30',lane:'#ffd400',gold:'#ff6fae',logo:['#ff4f9a','#ffffff'],ribbon:['#ff4f9a','#ffffff'],glow:1},
   s:{base:'#141532',plinth:'#1c1d3e',plinthEm:.2,rim:'#ff4f9a',water:'#1a1550',waterEm:.25,em:.2,ops:[['neon','#36c6ff','#ff4f9a',5]]},
   p:{seed:23,ground:['#22264a','#1a1d3a'],fleck:'#ff4f9a',park:'#2c3a5a',parks:[[330,410,110,70],[660,720,110,70]],water:{c:'#2a2f6a',w:36,p:[300,690,440,620,640,760,800,680]},plaza:'#262a52',accent:'#ff4f9a',deep:'#36c6ff',ink:'#f2f0ff',word:'TOKYO',sub:'NEON EDITION'}},
  newyork:{look:'temperate',env:{sky:'linear-gradient(180deg,#3f7fc0 0%,#a9cbe8 60%,#f2f4f6 100%)',water:'#335f7f',island:'#bfc1c4',rim:'#a9acb0'},
   board:{cell:'#f3f1ec',line:'#2a2d33',text:'#121417',frame:'#121417',slab:'#2a2d33',trim:'#fccc0a',pave:'#dcdad4',plot:'#c9c6bf',road:'#3a3d43',lane:'#fccc0a',gold:'#fccc0a',logo:['#fccc0a','#121417'],ribbon:['#121417','#ffffff']},
   s:{base:'#bfc1c4',plinth:'#2a2d33',rim:'#fccc0a',water:'#335f7f',ops:[['tiles',2,'#c6c8cb','#b4b7bb',13,21],['ring',12.6,13.2,'#fccc0a'],['waves','#3f6f8f','#335f7f',21.5,70]]},
   p:{seed:29,ground:['#b8bcc0','#a7abb0'],fleck:'#4a4e55',park:'#5f9a4a',parks:[[440,760,220,40]],water:{c:'#3f6f8f',w:40,p:[300,420,420,380,640,460,800,400]},plaza:'#e8e6e0',accent:'#fccc0a',deep:'#121417',ink:'#121417',word:'NEW YORK',sub:'SUBWAY EDITION',wy:740}}};
 SK.mumbai.p={seed:31,ground:['#e6d3ad','#dac398'],fleck:'#8a6a3a',park:'#8fae6a',parks:[[330,400,110,70]],water:{c:'#2a8fae',w:60,p:[300,780,420,700,660,700,800,780]},plaza:'#f6ead4',accent:'#ff9933',deep:'#7a1f3d',ink:'#5a1830',word:'MUMBAI',sub:'MARINE EDITION',wy:520};
 SK.brazil.p={seed:37,ground:['#8cc06a','#74ad58'],fleck:'#2f6a3a',park:'#5f9f4a',parks:[[650,380,120,70]],water:{c:'#2ab3d6',w:64,p:[300,760,430,700,660,820,800,760]},plaza:'#f6f1e4',accent:'#ffd23f',deep:'#0b6b4f',ink:'#0b4a3a',word:'RIO · SÃO PAULO',sub:'CARNIVAL EDITION',wy:470};

 const base=THEMES.beach||{};
 for(const id of Object.keys(SK)){const S=SK[id],key='wt_'+id,T=TB[id];if(!T)continue;
  const L=S.look==='night'?THEMES.night:(typeof LOOKS!=='undefined'&&LOOKS[S.look])||base;
  THEMES[key]=Object.assign({},base,L,{night:S.look==='night'?1:0,palms:['tropical','sunny'].includes(S.look)?1:0,mount:0},S.env,{name:T.name,blurb:T.name+' World Tour board',sw:`linear-gradient(135deg,${S.board.frame},${S.board.trim})`});
  BOARDS[key]=Object.assign({},S.board,{tag:T.name.toUpperCase()+' · WORLD TOUR',center:painter(S.p)});
  CITY_CENTERS[key]=g=>{try{C3[id](g)}catch(e){}};
  if(typeof SURR!=='undefined')SURR[key]=S.s}

 // A tour board wins over an equipped premium board skin / surround for that match.
 const themeKey=()=>{const k=tourKey();return k&&BOARDS['wt_'+k]?'wt_'+k:null};
 if(typeof boardSkin==='function'){const _b=boardSkin;boardSkin=function(){return themeKey()?null:_b.apply(this,arguments)}}
 if(typeof surroundFor==='function'){const _s=surroundFor;surroundFor=function(k){const t=themeKey();if(t&&SURR[t])return Object.assign({key:'t:'+t},SURR[t]);return _s.apply(this,arguments)}}
 if(typeof applyTheme==='function'){const _t=applyTheme;applyTheme=function(k){const t=themeKey();return _t.call(this,t||k)}}
 window.SkylineTourSkins={SK,key:id=>BOARDS['wt_'+id]?'wt_'+id:null};
})();
