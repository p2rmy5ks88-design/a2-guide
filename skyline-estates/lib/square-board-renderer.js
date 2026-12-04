/* Skyline Estates: classic square board for Skyline Dominion (48 spaces) and Crown Empire (32 spaces).
   Owner decision 29 Nov 2026: both Career boards use the classic Skyline board look: a square track with cream
   tiles, a colour band on the inner edge, names that read from outside the board, corner squares and a city in
   the middle. Same interface as approved-board-renderer.js, so the rules, saves and app are unchanged.
   Spaces, names, prices and colours come from board_data.json; the old GLB board is not used. Tokens and the
   building stages still load from the board's assets. A Meshy centrepiece can be dropped in later as
   centrepiece.glb in the board's asset folder; until then a hand-built one is used. */
import * as THREE from '../lib/three.module.min.js';
import {GLTFLoader} from '../lib/GLTFLoader.js';
const TOKEN_KEYS=['lion','eagle','horse','ship'];
const STRUCTURES=['stage_0_plot.glb','stage_1_lowrise.glb','stage_2_midrise.glb','stage_3_highrise.glb','stage_4_skyscraper.glb','stage_5_hotel.glb'];
const PALETTE={gold:'#f2c14a',purple:'#9b5de5',blue:'#3a86ff',red:'#e63946',green:'#2a9d58',cream:'#e9dcb8',pink:'#f15bb5',orange:'#f4a259',rose:'#e0607e',teal:'#1aa0a0',brown:'#8a5a32',navy:'#1d3557'};
// Classic board colours, plus each board's own centre theme.
const THEME={
 dominion:{lawn:'#5f9e4a',quay:'#d6c7a3',walk:'#e8dcbf',royal:'#f2c14a',title:'SKYLINE',sub:'DOMINION',tag:'THE CAPITAL CITY BOARD',cell:'#f3e7c6',line:'#8a7a55',ink:'#1b150c',frame:'#1d3557',trim:'#c9a24a',park:'#86cc5c',park2:'#6dbb4a',plaza:'#e9e2cf',water:'#3db2df',accent:'#1d3557',sea:'#2aa3d6',island:'#ecd49b'},
 empire:{lawn:'#6aa452',quay:'#e2cfa0',walk:'#efe1c2',royal:'#ffd36b',title:'CROWN',sub:'EMPIRE',tag:'THE ROYAL CITY BOARD',cell:'#f3e7c6',line:'#8a7a55',ink:'#1b150c',frame:'#6b1d2a',trim:'#d4ab3c',park:'#7cc46a',park2:'#5fae55',plaza:'#efe4cc',water:'#4fb3e6',accent:'#6b1d2a',sea:'#2a8fc0',island:'#e8d29a'}};
const ICON={start:'➜',gate:'🏛',market:'📈',tax:'💰',chance:'❔',palace:'👑',transit:'🚆',utility:'💧',garden:'🌳',event:'⭐',jail:'🔒',parking:'🅿',civic:'🏛'};
const money=n=>!n?'':n>=1e6?'SC '+(Math.round(n/1e5)/10)+'M':'SC '+Math.round(n/1000)+'K';
export async function createBoard({canvas,board,source,base,quality='high',onSelect=()=>{}}){
 const T=THEME[board]||THEME.dominion,N=source.spaces.length,n=N/4;
 if(!Number.isInteger(n))throw Error('Square board needs a space count divisible by 4');
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.shadowMap.enabled=quality!=='low';renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene(),light=()=>document.documentElement.classList.contains('light');
 const setSky=()=>{const c=new THREE.Color(light()?'#bfe4fa':'#1c2f4d');scene.background=c;scene.fog=new THREE.Fog(c,34,70)};setSky();
 new MutationObserver(setSky).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 // Image-based light so glass, gold and metal on the supplied models reflect a sky instead of rendering black.
 {const env=new THREE.Scene(),c=document.createElement('canvas');c.width=16;c.height=256;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#9cc8ff');gr.addColorStop(.45,'#c9dcf2');gr.addColorStop(.55,'#d9c49c');gr.addColorStop(1,'#2e3a2c');x.fillStyle=gr;x.fillRect(0,0,16,256);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;env.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide})));
  for(const [px,py,pz] of [[20,30,10],[-25,20,-15],[0,40,-30]]){const b=new THREE.Mesh(new THREE.BoxGeometry(14,6,1),new THREE.MeshBasicMaterial({color:'#ffffff'}));b.position.set(px,py,pz);b.lookAt(0,0,0);env.add(b)}
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(env,.04).texture;pm.dispose()}
 const camera=new THREE.PerspectiveCamera(source.board_camera?.fov_deg||34,1,.1,200);
 scene.add(new THREE.HemisphereLight('#e8f4ff','#5a4a2c',.45));
 const sun=new THREE.DirectionalLight('#ffe9c4',2.4);sun.position.set(-12,22,10);sun.castShadow=renderer.shadowMap.enabled;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:60});sun.shadow.bias=-.0008;scene.add(sun);
 // ---------- layout: corners at 0, n, 2n, 3n; start bottom-right; play runs left along the bottom (classic) ----------
 const S=20,C=2.5,W=(S-2*C)/(n-1),H=S/2;
 const tiles=[];
 for(let i=0;i<N;i++){const side=Math.floor(i/n),k=i%n;let x,z,w=W,d=C,ang,nx,nz;
  if(k===0){w=C;const cx=[H-C/2,-(H-C/2),-(H-C/2),H-C/2][side],cz=[H-C/2,H-C/2,-(H-C/2),-(H-C/2)][side];x=cx;z=cz;ang=[0,Math.PI/2,Math.PI,-Math.PI/2][side];nx=[0,-1,0,1][side];nz=[1,0,-1,0][side]}
  else{const t=H-C-W*(k-.5);if(side===0){x=t;z=H-C/2}else if(side===1){x=-(H-C/2);z=t}else if(side===2){x=-t;z=-(H-C/2)}else{x=H-C/2;z=-t}
   ang=[0,Math.PI/2,Math.PI,-Math.PI/2][side];nx=[0,-1,0,1][side];nz=[1,0,-1,0][side]}
  tiles.push({i,x,z,w,d,ang,nx,nz,corner:k===0,side})}
 // ---------- the printed board ----------
 const PX=quality==='low'?2048:3072,sc=PX/S,cv=document.createElement('canvas');cv.width=cv.height=PX;const g=cv.getContext('2d');
 const FONT=`'Outfit','Manrope',system-ui,-apple-system,sans-serif`;
 g.fillStyle=T.cell;g.fillRect(0,0,PX,PX);
 // centre
 const ic=C*sc,inner=PX-2*ic;g.save();g.translate(ic,ic);
 const grad=g.createLinearGradient(0,0,0,inner);grad.addColorStop(0,T.park);grad.addColorStop(1,T.park2);g.fillStyle=grad;g.fillRect(0,0,inner,inner);
 let seed=board==='empire'?7:3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let k=0;k<420;k++){g.fillStyle=`rgba(${rnd()<.5?'40,110,50':'170,220,120'},${.08+rnd()*.12})`;g.beginPath();g.arc(rnd()*inner,rnd()*inner,6+rnd()*26,0,7);g.fill()}
 const m=inner/2;g.fillStyle=T.plaza;
 if(board==='empire'){// royal gardens: cross paths, parterres and a round fountain court
  g.fillRect(m-60,40,120,inner-80);g.fillRect(40,m-60,inner-80,120);
  for(const [qx,qy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){g.save();g.translate(m+qx*inner*.24,m+qy*inner*.24);g.fillStyle='#2f7a3e';g.fillRect(-inner*.16,-inner*.14,inner*.32,inner*.28);g.fillStyle=T.park;g.fillRect(-inner*.14,-inner*.12,inner*.28,inner*.24);
   const cols=['#e84a6f','#f2c14a','#9b6ad6','#ff8a4a'];for(let k=0;k<70;k++){g.fillStyle=cols[k%4];g.beginPath();g.arc((rnd()-.5)*inner*.24,(rnd()-.5)*inner*.2,7,0,7);g.fill()}g.restore()}
  g.fillStyle=T.plaza;g.beginPath();g.arc(m,m,inner*.17,0,7);g.fill();const wg=g.createRadialGradient(m,m,10,m,m,inner*.14);wg.addColorStop(0,'#9fe0f5');wg.addColorStop(1,T.water);g.fillStyle=wg;g.beginPath();g.arc(m,m,inner*.14,0,7);g.fill();g.strokeStyle=T.trim;g.lineWidth=10;g.stroke();
 }else{// capital city: ring road around a central plaza with a river and four city blocks
  g.fillStyle=T.water;g.beginPath();g.moveTo(0,inner*.08);g.bezierCurveTo(inner*.3,0,inner*.6,inner*.18,inner,inner*.06);g.lineTo(inner,inner*.13);g.bezierCurveTo(inner*.6,inner*.26,inner*.3,inner*.07,0,inner*.15);g.fill();
  g.strokeStyle='#5f646b';g.lineWidth=70;g.lineJoin='round';g.strokeRect(inner*.16,inner*.16,inner*.68,inner*.68);g.strokeStyle='#f4f0e2';g.lineWidth=6;g.setLineDash([36,30]);g.strokeRect(inner*.16,inner*.16,inner*.68,inner*.68);g.setLineDash([]);
  g.fillStyle=T.plaza;g.beginPath();g.arc(m,m,inner*.15,0,7);g.fill();g.strokeStyle=T.trim;g.lineWidth=10;g.stroke();
  for(let k=0;k<12;k++){const a=k/12*Math.PI*2;g.strokeStyle='rgba(29,53,87,.35)';g.lineWidth=5;g.beginPath();g.moveTo(m+Math.cos(a)*inner*.05,m+Math.sin(a)*inner*.05);g.lineTo(m+Math.cos(a)*inner*.14,m+Math.sin(a)*inner*.14);g.stroke()}
 }
 // logo banner, like the classic board
 g.save();g.translate(m,inner*.74);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 g.font=`900 ${Math.round(inner*.1)}px ${FONT}`;g.lineWidth=Math.round(inner*.018);g.strokeStyle=T.accent;g.strokeText(T.title,0,0);g.fillStyle=T.trim;g.fillText(T.title,0,0);
 const bw=inner*.46,bh=inner*.065,by=inner*.085;g.fillStyle=T.accent;g.beginPath();g.roundRect(-bw/2,by-bh/2,bw,bh,bh*.3);g.fill();g.fillStyle='#fff';g.font=`800 ${Math.round(bh*.55)}px ${FONT}`;g.fillText(T.sub,0,by);
 g.fillStyle=T.accent;g.font=`800 ${Math.round(inner*.022)}px ${FONT}`;g.fillText(T.tag,0,by+bh*.9);g.restore();
 g.restore();
 // inner frame line
 g.strokeStyle=T.line;g.lineWidth=6;g.strokeRect(ic,ic,inner,inner);
 // tiles, drawn in a local frame where the outer edge is at the bottom so names read from outside the board
 const wrap=(text,maxW,font)=>{g.font=font;const words=text.split(/\s+/),lines=[''];for(const w of words){const t=lines.at(-1)?lines.at(-1)+' '+w:w;if(g.measureText(t).width>maxW&&lines.at(-1))lines.push(w);else lines[lines.length-1]=t}return lines};
 for(const t of tiles){const sp=source.spaces[t.i],tw=t.w*sc,td=t.d*sc;g.save();g.translate((t.x+H)*sc,(t.z+H)*sc);g.rotate(t.ang);
  g.fillStyle=T.cell;g.fillRect(-tw/2,-td/2,tw,td);g.strokeStyle=T.line;g.lineWidth=4;g.strokeRect(-tw/2,-td/2,tw,td);g.textAlign='center';g.textBaseline='middle';g.fillStyle=T.ink;
  const own=sp.kind==='property'||(sp.price_sc>0&&!['tax'].includes(sp.kind)&&sp.kind!=='start');
  if(t.corner){const icon=sp.kind==='start'?'GO':ICON[sp.kind]||'★';g.font=`900 ${Math.round(td*.3)}px ${FONT}`;if(sp.kind==='start'){g.fillStyle='#e63946'}g.fillText(icon,0,-td*.08);g.fillStyle=T.ink;
   const L=wrap(sp.name.toUpperCase(),tw*.86,`800 ${Math.round(td*.095)}px ${FONT}`);L.slice(0,2).forEach((l,j)=>g.fillText(l,0,td*.26+j*td*.11));if(sp.kind==='start'){g.font=`700 ${Math.round(td*.07)}px ${FONT}`;g.fillText('COLLECT SALARY',0,td*.42)}}
  else{const band=own&&sp.kind==='property';if(band){g.fillStyle=PALETTE[sp.palette]||T.accent;g.fillRect(-tw/2,-td/2,tw,td*.22);g.strokeStyle=T.line;g.strokeRect(-tw/2,-td/2,tw,td*.22)}
   g.fillStyle=T.ink;const top=band?-td*.5+td*.22:-td*.5,fs=Math.round(Math.min(tw*.19,td*.12));
   if(!band){g.font=`${Math.round(td*.2)}px ${FONT}`;g.fillText(ICON[sp.kind]||'★',0,top+td*.2)}
   let f=fs,L;for(;f>12;f-=2){L=wrap(sp.name.toUpperCase(),tw*.88,`800 ${f}px ${FONT}`);if(L.length<=3&&L.every(l=>g.measureText(l).width<=tw*.9))break}const y0=top+(band?td*.13:td*.42);L.slice(0,3).forEach((l,j)=>g.fillText(l,0,y0+j*f*1.15));
   const price=money(sp.price_sc);if(price){g.font=`700 ${Math.round(fs*.95)}px ${FONT}`;g.fillText((sp.kind==='tax'?'PAY ':'')+price,0,td*.4)}}
  g.restore()}
 const boardTex=new THREE.CanvasTexture(cv);boardTex.colorSpace=THREE.SRGBColorSpace;boardTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
 const boardRoot=new THREE.Group();scene.add(boardRoot);
 // Career clean-up (4 Dec 2026): like the classic board, every space is its own raised slab with a dark seam,
 // and the centre is a separate park plate. All tops sample the one printed board texture.
 const printed=new THREE.MeshStandardMaterial({map:boardTex,roughness:.82}),slabSide=mat(T.cell,{roughness:.8}),seam=mat('#2a2116',{roughness:.9});
 const baseSlab=new THREE.Mesh(new THREE.BoxGeometry(S,.3,S),seam);baseSlab.position.y=-.15;baseSlab.receiveShadow=true;boardRoot.add(baseSlab);
 const uvTop=(geo,cx,cz)=>{const pos=geo.attributes.position,nor=geo.attributes.normal,uv=geo.attributes.uv;for(let k=0;k<pos.count;k++)if(nor.getY(k)>.9)uv.setXY(k,(cx+pos.getX(k)+H)/S,1-(cz+pos.getZ(k)+H)/S);uv.needsUpdate=true};
 const GAP=.045;
 for(const t of tiles){const along=t.side%2&&!t.corner,w=(t.corner?C:along?C:t.w)-GAP,d=(t.corner?C:along?t.w:C)-GAP,geo=new THREE.BoxGeometry(w,.16,d);uvTop(geo,t.x,t.z);
  const slab=new THREE.Mesh(geo,[slabSide,slabSide,printed,slabSide,slabSide,slabSide]);slab.position.set(t.x,.08,t.z);slab.receiveShadow=true;slab.castShadow=true;boardRoot.add(slab)}
 {const inn=S-2*C-GAP,geo=new THREE.BoxGeometry(inn,.06,inn);uvTop(geo,0,0);const park=new THREE.Mesh(geo,[seam,seam,printed,seam,seam,seam]);park.position.y=.03;park.receiveShadow=true;boardRoot.add(park)}
 const frame=new THREE.Mesh(new THREE.BoxGeometry(S+1,.42,S+1),mat(T.frame,{roughness:.55}));frame.position.y=-.24;frame.receiveShadow=true;boardRoot.add(frame);
 const trim=new THREE.Mesh(new THREE.BoxGeometry(S+.5,.36,S+.5),mat(T.trim,{metalness:.5,roughness:.35}));trim.position.y=-.19;boardRoot.add(trim);
 const island=new THREE.Mesh(new THREE.CylinderGeometry(S*.98,S*1.06,.6,96),mat(T.lawn||T.island,{roughness:1}));island.position.y=-.72;island.receiveShadow=true;scene.add(island);
 const quay=new THREE.Mesh(new THREE.TorusGeometry(S*1.0,.16,10,128),mat(T.quay||'#d8ccb0',{roughness:.8}));quay.rotation.x=Math.PI/2;quay.position.y=-.44;scene.add(quay);
 const walk=new THREE.Mesh(new THREE.RingGeometry(S*.76,S*.86,128),mat(T.walk||'#e6dcc3',{roughness:.9}));walk.rotation.x=-Math.PI/2;walk.position.y=-.415;walk.receiveShadow=true;scene.add(walk);
 const sea=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:T.sea,roughness:.4,metalness:.1}));sea.rotation.x=-Math.PI/2;sea.position.y=-.95;scene.add(sea);
 // palms around the island
 const palm=(x,z,s)=>{const p=new THREE.Group();p.position.set(x,-.42,z);p.scale.setScalar(s);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.06,.1,1.6,6),mat('#8a6a42'));trunk.position.y=.8;p.add(trunk);
  for(let k=0;k<6;k++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.14,1,4),mat('#3f9a4a'));leaf.position.set(Math.cos(k)*.38,1.55,Math.sin(k)*.38);leaf.rotation.set(Math.sin(k)*1.1,0,-Math.cos(k)*1.1);p.add(leaf)}scene.add(p)};
 const V5='./assets/approved-v5/',v5=new GLTFLoader(),loadV5=url=>new Promise((ok,fail)=>v5.load(V5+url,gl=>{gl.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});ok(gl.scene)},undefined,fail));
 const fitH=(obj,h)=>{const b=new THREE.Box3().setFromObject(obj),sz=b.getSize(new THREE.Vector3());obj.scale.setScalar(h/Math.max(sz.y,.01));const b2=new THREE.Box3().setFromObject(obj);obj.position.y-=b2.min.y;return obj};
 let palmGLB=null,lampGLB=null;try{[palmGLB,lampGLB]=await Promise.all([loadV5('props/palm.glb'),loadV5('props/street_lamp.glb')])}catch(e){}
 for(let k=0;k<20;k++){const a=k/20*Math.PI*2+.2,r=S*.66+(k%3)*.7;if(palmGLB){const p=fitH(palmGLB.clone(true),1.9+(k%3)*.35);const g2=new THREE.Group();g2.add(p);g2.position.set(Math.cos(a)*r,-.42,Math.sin(a)*r);g2.rotation.y=k*1.3;scene.add(g2)}else palm(Math.cos(a)*r,Math.sin(a)*r,.9+(k%2)*.3)}
 if(lampGLB)for(let k=0;k<24;k++){const a=k/24*Math.PI*2,r=S*.81,l=fitH(lampGLB.clone(true),1.25);const g2=new THREE.Group();g2.add(l);g2.position.set(Math.cos(a)*r,-.415,Math.sin(a)*r);scene.add(g2);const glow=new THREE.PointLight(T.royal||'#ffd27a',.0);g2.add(glow)}
 // ---------- centrepiece (Meshy model if present, else hand-built) ----------
 const loader=new GLTFLoader(),load=url=>new Promise((ok,fail)=>loader.load(base+'/'+url,gl=>{gl.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});ok(gl.scene)},undefined,fail));
 const centre=new THREE.Group();centre.position.z=-1.2;scene.add(centre);let meshyCentre=false;
 if(source.centrepiece)try{const cp=await load(source.centrepiece);const b=new THREE.Box3().setFromObject(cp),sz=b.getSize(new THREE.Vector3());cp.scale.setScalar(5.2/Math.max(sz.x,sz.z,.01));cp.position.y=-b.min.y*cp.scale.x;centre.add(cp);meshyCentre=true}catch(e){}
 if(!meshyCentre)try{
  if(board==='empire'){const pal=fitH(await loadV5('buildings/grand_boulevard_palace.glb'),2.6);centre.add(pal);centre.position.z=-1.0}
  else{const tower=fitH(await loadV5('buildings/financial_tower_spire.glb'),6.4);centre.add(tower);
   const crown=await loadV5('buildings/financial_tower_crown.glb');for(let k=0;k<4;k++){const a=k/4*Math.PI*2+Math.PI/4,c=fitH(crown.clone(true),3.1);const g2=new THREE.Group();g2.add(c);g2.position.set(Math.cos(a)*3.1,0,Math.sin(a)*3.1);g2.rotation.y=-a;centre.add(g2)}}
  // A marble plaza with a gold rim under the centrepiece, and a reflecting ring of water.
  const R0=board==='empire'?2.9:2.55;const plaza=new THREE.Mesh(new THREE.CylinderGeometry(R0,R0+.08,.14,64),mat('#efe8da',{roughness:.35}));plaza.position.y=.07;plaza.receiveShadow=true;centre.add(plaza);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(R0+.04,.05,10,96),mat(T.trim,{metalness:.85,roughness:.25}));rim.rotation.x=Math.PI/2;rim.position.y=.14;centre.add(rim);
  const pool=new THREE.Mesh(new THREE.RingGeometry(R0*.62,R0*.86,64),new THREE.MeshStandardMaterial({color:'#2f9fd0',roughness:.08,metalness:.4,transparent:true,opacity:.9}));pool.rotation.x=-Math.PI/2;pool.position.y=.145;centre.add(pool);
  // City blocks between the ring road and the plaza, built from the same development models as the streets.
  if(board!=='empire'){const dev=await Promise.all(['dev_2_midrise_L2.glb','dev_3_highrise_L3.glb','dev_4_highrise_L4.glb','dev_1_midrise_L1.glb'].map(f=>loadV5('buildings/'+f)));
   const spots=[[-4.4,-4.3],[-2.9,-4.7],[4.4,-4.3],[2.9,-4.7],[-4.4,-1.2],[4.4,-1.2],[-4.4,1.7],[4.4,1.7]];
   spots.forEach(([x,z],k)=>{const b=fitH(dev[k%4].clone(true),1.1+(k%3)*.4);const g2=new THREE.Group();g2.add(b);g2.position.set(x,0,z+1.2);g2.rotation.y=(k%4)*Math.PI/2;centre.add(g2)})}
  if(palmGLB)for(let k=0;k<8;k++){const a=k/8*Math.PI*2+Math.PI/8,p=fitH(palmGLB.clone(true),1.4);const g2=new THREE.Group();g2.add(p);g2.position.set(Math.cos(a)*(board==='empire'?3.9:4.5),0,Math.sin(a)*(board==='empire'?3.9:4.5));centre.add(g2)}
  meshyCentre=true;
 }catch(e){console.warn('supplied centrepiece unavailable',e)}
 if(!meshyCentre){const gold=mat(T.trim,{metalness:.7,roughness:.3}),white=mat('#f4f1e8'),glass=mat(board==='empire'?'#c9e4f2':'#9ec5e0',{metalness:.3,roughness:.2});
  if(board==='empire'){// palace: tiered drum, colonnade, gold dome and crown
   const base1=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.8,.35,40),white);base1.position.y=.18;centre.add(base1);
   for(let k=0;k<16;k++){const a=k/16*Math.PI*2,col=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,1.1,10),white);col.position.set(Math.cos(a)*1.35,.9,Math.sin(a)*1.35);centre.add(col)}
   const drum=new THREE.Mesh(new THREE.CylinderGeometry(1.45,1.45,.22,40),white);drum.position.y=1.55;centre.add(drum);const dome=new THREE.Mesh(new THREE.SphereGeometry(1.15,40,20,0,Math.PI*2,0,Math.PI/2),gold);dome.position.y=1.65;centre.add(dome);
   const crown=new THREE.Group();crown.position.y=2.85;const band=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.22,24,1,true),gold);crown.add(band);for(let k=0;k<6;k++){const a=k/6*Math.PI*2,pt=new THREE.Mesh(new THREE.ConeGeometry(.09,.32,6),gold);pt.position.set(Math.cos(a)*.42,.25,Math.sin(a)*.42);crown.add(pt);const gem=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),mat(['#e63946','#3a86ff','#2a9d58'][k%3],{metalness:.3,roughness:.2}));gem.position.set(Math.cos(a)*.43,0,Math.sin(a)*.43);crown.add(gem)}centre.add(crown);
   for(const [x,z] of [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2]]){const t=new THREE.Mesh(new THREE.ConeGeometry(.45,1.4,10),mat('#2f7a3e'));t.position.set(x,.7,z);centre.add(t)}
  }else{// capital tower with glass shaft, gold crown and spire, ringed by smaller towers
   const tiers=[[1.2,1.6],[1,1.4],[.82,1.2],[.64,1]];let y=0;tiers.forEach(([w,h],k)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),k%2?white:glass);b.position.y=y+h/2;centre.add(b);const ring=new THREE.Mesh(new THREE.BoxGeometry(w+.08,.07,w+.08),gold);ring.position.y=y+h;centre.add(ring);y+=h});
   const spire=new THREE.Mesh(new THREE.ConeGeometry(.22,1.3,8),gold);spire.position.y=y+.65;centre.add(spire);
   for(let k=0;k<8;k++){const a=k/8*Math.PI*2+.4,h=1.1+(k%3)*.5,b=new THREE.Mesh(new THREE.BoxGeometry(.6,h,.6),k%2?white:glass);b.position.set(Math.cos(a)*3.1,h/2,Math.sin(a)*3.1);centre.add(b)}
   for(let k=0;k<10;k++){const a=k/10*Math.PI*2,t=new THREE.Mesh(new THREE.SphereGeometry(.32,10,8),mat('#3f8a4a'));t.position.set(Math.cos(a)*4.4,.45,Math.sin(a)*4.4);centre.add(t)}
  }
  centre.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})}
 // ---------- tiles for picking, tokens and buildings ----------
 const spaceMeshes=new Map(),clickable=[],pickMat=new THREE.MeshBasicMaterial({visible:false});
 for(const t of tiles){const w=t.side%2&&!t.corner?C:t.w,d=t.side%2&&!t.corner?t.w:C;const pm=new THREE.Mesh(new THREE.BoxGeometry(t.corner?C:w,.06,t.corner?C:d),pickMat);pm.position.set(t.x,.13,t.z);pm.userData.spaceId=t.i;scene.add(pm);spaceMeshes.set(t.i,pm);clickable.push(pm)}
 const tokenRoots=[];for(let i=0;i<4;i++){const mesh=await load('tokens/'+TOKEN_KEYS[i]+'.glb');const bb=new THREE.Box3().setFromObject(mesh),dim=bb.getSize(new THREE.Vector3()),norm=.8/Math.max(dim.x,dim.y,dim.z,.01);mesh.scale.setScalar(norm);
  const pawn=new THREE.Group();pawn.add(mesh);mesh.position.y=-bb.min.y*norm+.07;const baseMesh=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.07,20),mat([0xe8a629,0x297ccc,0x228455,0x824db2][i],{metalness:.22,roughness:.43}));baseMesh.position.y=.035;pawn.add(baseMesh);pawn.userData.seat=i;tokenRoots.push(pawn);scene.add(pawn)}
 // Development stages use the supplied Origins buildings (lot → mid-rise → high-rise → skyscraper); the
 // board's own small stage models remain the fallback.
 const DEV=['dev_0_lot.glb','dev_1_midrise_L1.glb','dev_2_midrise_L2.glb','dev_3_highrise_L3.glb','dev_4_highrise_L4.glb','dev_5_skyscraper_L5.glb'];
 const prefabs=[];let suppliedStages=false;try{const got=await Promise.all(DEV.map(f=>loadV5('buildings/'+f)));got.forEach((g2,i)=>prefabs[i]=g2);suppliedStages=true}catch(e){for(let i=0;i<STRUCTURES.length;i++)try{prefabs[i]=await load('buildings/'+STRUCTURES[i])}catch(e2){if(i<5)throw e2}}
 const along=t=>t.side%2?[0,1]:[1,0];
 const pawnAt=(idx,seat)=>{const t=tiles[idx],o=(seat%2?.28:-.28)*Math.min(1,t.w/1.2),q=seat<2?.05:.42,[ax,az]=along(t);return new THREE.Vector3(t.x+ax*o+t.nx*q*(t.corner?.6:1),.17,t.z+az*o+t.nz*q*(t.corner?.6:1))};
 const buildAt=idx=>{const t=tiles[idx];return new THREE.Vector3(t.x-t.nx*(C*.3),0,t.z-t.nz*(C*.3))};
 const OWNER_COL=['#e8a629','#297ccc','#228455','#824db2'];
 // ---------- royal effects: gold bursts on buying and building, a crown shimmer on whole districts ----------
 const fxGroup=new THREE.Group();scene.add(fxGroup);const bursts=[];
 const sparkTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,220,120,.9)');gr.addColorStop(1,'rgba(255,200,80,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
 const sparkMat=new THREE.SpriteMaterial({map:sparkTex,color:T.royal||'#ffd36b',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
 // Each board has its own celebration: Dominion bursts in gold and crowns its districts; Empire showers rose
 // petals and sets off royal fireworks.
 const EMPIRE=board==='empire',PETALS=['#e63946','#ff8fab','#ffd36b','#c77dff','#ffffff'];
 const petalTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();x.ellipse(16,16,7,13,.5,0,Math.PI*2);x.fill();return new THREE.CanvasTexture(c)})();
 function fx(kind,idx,owner){if(reduceMotionFx.matches)return;const t=tiles[idx];if(!t)return;const n=kind==='upgrade'?26:kind==='district'?40:18,parts=[];
  for(let k=0;k<n;k++){let sp;
   if(EMPIRE&&kind!=='district'){sp=new THREE.Sprite(new THREE.SpriteMaterial({map:petalTex,color:PETALS[k%PETALS.length],transparent:true,depthWrite:false}));sp.scale.setScalar(.16+Math.random()*.1);sp.position.set(t.x+(Math.random()-.5)*1.4,2.2+Math.random()*1.2,t.z+(Math.random()-.5)*1.4);sp.userData.v=new THREE.Vector3((Math.random()-.5)*.4,-.9-Math.random()*.6,(Math.random()-.5)*.4);sp.userData.petal=Math.random()*6}
   else if(EMPIRE){sp=new THREE.Sprite(sparkMat.clone());sp.material.color.set(PETALS[k%4]);sp.scale.setScalar(.2+Math.random()*.12);const a=Math.random()*Math.PI*2,e=Math.random()*Math.PI-Math.PI/2,v=2.2+Math.random();sp.position.set(t.x,3,t.z);sp.userData.v=new THREE.Vector3(Math.cos(a)*Math.cos(e)*v,Math.sin(e)*v,Math.sin(a)*Math.cos(e)*v);sp.userData.fw=1}
   else{sp=new THREE.Sprite(sparkMat.clone());sp.scale.setScalar(.22+Math.random()*.18);const a=Math.random()*Math.PI*2,v=.8+Math.random()*1.6;sp.position.set(t.x,.3,t.z);sp.userData.v=new THREE.Vector3(Math.cos(a)*v*.5,1.6+Math.random()*2.2,Math.sin(a)*v*.5)}
   fxGroup.add(sp);parts.push(sp)}
  const ring=new THREE.Mesh(new THREE.RingGeometry(.3,.42,48),new THREE.MeshBasicMaterial({color:kind==='buy'&&owner!=null?OWNER_COL[owner]:T.royal||'#ffd36b',transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.position.set(t.x,.18,t.z);fxGroup.add(ring);
  bursts.push({parts,ring,at:performance.now(),life:kind==='district'?1700:1200});dirtyFx=true}
 let dirtyFx=false;const reduceMotionFx=matchMedia('(prefers-reduced-motion: reduce)');
 function stepFx(now,dt){for(let b=bursts.length-1;b>=0;b--){const B=bursts[b],u=(now-B.at)/B.life;if(u>=1){B.parts.forEach(p=>{fxGroup.remove(p);p.material.dispose()});fxGroup.remove(B.ring);B.ring.geometry.dispose();B.ring.material.dispose();bursts.splice(b,1);continue}
   B.parts.forEach(p=>{const d=p.userData;if(d.petal!=null){d.petal+=dt*5;p.position.x+=Math.sin(d.petal)*dt*.6;p.material.rotation=d.petal;p.position.addScaledVector(d.v,dt)}else{d.v.y-=(d.fw?1.4:4.2)*dt;if(d.fw)d.v.multiplyScalar(1-dt*1.2);p.position.addScaledVector(d.v,dt)}p.material.opacity=1-u*u});B.ring.scale.setScalar(1+u*4);B.ring.material.opacity=(1-u)*.9}
  // Whole districts glow with a slow gold shimmer around their tiles.
  shimmer.forEach(m=>{if(m.userData.flag){m.rotation.y=Math.sin(now*.004+m.userData.ph)*.35}else if(m.userData.crown){m.rotation.y+=dt*1.2;m.position.y=m.userData.y+Math.sin(now*.003+m.userData.ph)*.08}else m.material.opacity=.35+.3*Math.sin(now*.003+m.userData.ph)});return bursts.length>0||shimmer.length>0}
 const shimmer=[];let districtKey='';
 function districts(properties){const by={};source.spaces.forEach((sp,i)=>{if(sp.kind==='property')(by[sp.palette]=by[sp.palette]||[]).push(i)});const full=[];
  for(const [pal,ids] of Object.entries(by)){const o=properties[ids[0]]?.owner;if(o!=null&&o>=0&&ids.every(i=>properties[i]&&properties[i].owner===o))full.push({pal,ids,o})}
  const key=full.map(f=>f.pal+f.o).join('|');if(key===districtKey)return;const prev=districtKey;districtKey=key;
  shimmer.splice(0).forEach(m=>{fxGroup.remove(m);m.geometry.dispose();m.material.dispose()});
  for(const f of full){if(!prev.split('|').includes(f.pal+f.o))f.ids.forEach(i=>fx('district',i));
   f.ids.forEach((i,k)=>{const t=tiles[i],along=t.side%2&&!t.corner,w=along?C:t.w,d=along?t.w:C,shape=new THREE.EdgesGeometry(new THREE.BoxGeometry(w-.02,.01,d-.02));
    const m=new THREE.LineSegments(shape,new THREE.LineBasicMaterial({color:T.royal||'#ffd36b',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.set(t.x,.17,t.z);m.userData.ph=k*1.3+i;fxGroup.add(m);shimmer.push(m);
    if(!EMPIRE){// a small gold crown floats over every street of a whole Dominion district
     const crown=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:'#f2c14a',metalness:.9,roughness:.25,emissive:'#6a4a00',emissiveIntensity:.4});
     const band=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.08,20,1,true),gold);band.material.side=THREE.DoubleSide;crown.add(band);
     for(let q=0;q<5;q++){const a=q/5*Math.PI*2,pt=new THREE.Mesh(new THREE.ConeGeometry(.04,.12,6),gold);pt.position.set(Math.cos(a)*.16,.09,Math.sin(a)*.16);crown.add(pt)}
     crown.userData={crown:true,y:.75,ph:k*1.7+i};crown.position.set(t.x,.75,t.z);crown.geometry={dispose(){}};crown.material={dispose(){}};fxGroup.add(crown);shimmer.push(crown)}
    else{// Empire: a royal banner rises on each street of a whole district
     const flag=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.7,6),new THREE.MeshStandardMaterial({color:'#d4ab3c',metalness:.8,roughness:.3}));pole.position.y=.35;flag.add(pole);
     const cloth=new THREE.Mesh(new THREE.PlaneGeometry(.3,.2),new THREE.MeshStandardMaterial({color:OWNER_COL[f.o]||'#6b1d2a',side:THREE.DoubleSide,roughness:.6}));cloth.position.set(.15,.58,0);flag.add(cloth);
     flag.userData={crown:true,flag:true,y:.17,ph:k+i};flag.position.set(t.x+.25,.17,t.z+.25);flag.geometry={dispose(){}};flag.material={dispose(){}};fxGroup.add(flag);shimmer.push(flag)}})}}
 const structures=new Map();
 const renderTokens=players=>players.forEach(p=>{const mesh=tokenRoots[p.id];if(!mesh)return;mesh.visible=!p.bankrupt;if(!mesh.userData.inMotion)mesh.position.copy(pawnAt(p.pos,p.id))});
 const resetBuildings=properties=>{for(const [i,p] of Object.entries(properties)){const idx=+i,old=structures.get(idx);if(p.owner<0){if(old){scene.remove(old);structures.delete(idx)}continue}
   if(old?.userData.stage===p.stage&&old?.userData.owner===p.owner)continue;if(old)scene.remove(old);const prefab=prefabs[Math.min(p.stage,prefabs.length-1)];if(!prefab)continue;
   const inner=prefab.clone(true),b=new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3());inner.scale.setScalar(Math.min(W*.7,1)/Math.max(b.x,b.z,.01));const b2=new THREE.Box3().setFromObject(inner);inner.position.y-=b2.min.y;
   const obj=new THREE.Group();obj.add(inner);const plate=new THREE.Mesh(new THREE.CylinderGeometry(Math.min(W*.42,.5),Math.min(W*.46,.54),.05,28),mat(OWNER_COL[p.owner]||'#ccc',{metalness:.3,roughness:.4}));plate.position.y=.025;obj.add(plate);inner.position.y+=.05;
   const at=buildAt(idx);obj.position.set(at.x,.16,at.z);obj.rotation.y=tiles[idx].ang;obj.userData={stage:p.stage,owner:p.owner};scene.add(obj);structures.set(idx,obj);
   if(old&&old.userData.owner===p.owner&&p.stage>old.userData.stage)fx('upgrade',idx);else if(!old)fx('buy',idx,p.owner)}
  for(const [i,obj] of [...structures.entries()])if(!properties[i]||properties[i].owner<0){scene.remove(obj);structures.delete(i)}};
 // ---------- selection and camera ----------
 const selectedMark=new THREE.Mesh(new THREE.RingGeometry(.5,.6,40),new THREE.MeshBasicMaterial({color:0xffe787,side:THREE.DoubleSide,transparent:true,opacity:.95,depthTest:false}));selectedMark.rotation.x=-Math.PI/2;selectedMark.renderOrder=50;selectedMark.visible=false;scene.add(selectedMark);
 let selected=0,mode='whole',moving=false,overviewZoom=1;const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const target=new THREE.Vector3(0,0,0),desired=new THREE.Vector3(),OV_POS=new THREE.Vector3(0,S*1.18,S*1.02),OV_T=new THREE.Vector3(0,0,.4);
 // The square board has its own overview; publish it so callers that read board_camera see the real camera.
 source.board_camera=Object.assign({},source.board_camera,{overview_position:OV_POS.toArray(),target:OV_T.toArray()});
 let worldW=0,worldH=0,last=performance.now(),lastRender=0,raf=0;
 const choose=idx=>{selected=idx;const t=tiles[idx];selectedMark.visible=true;selectedMark.scale.setScalar(Math.min(t.w,C)/1.2);selectedMark.position.set(t.x,.18,t.z)};
 const overview=()=>{mode='whole';target.copy(OV_T)};
 const close=idx=>{choose(idx);mode='close';const t=tiles[idx];target.set(t.x,.3,t.z)};
 const calcEye=()=>{if(mode==='whole')return OV_POS;const t=tiles[selected],d=11,a=54*Math.PI/180;return new THREE.Vector3(target.x+t.nx*d*Math.cos(a),target.y+d*Math.sin(a),target.z+t.nz*d*Math.cos(a))};
 function tick(now){raf=requestAnimationFrame(tick);if(document.hidden)return;if(now-lastRender<(moving||bursts.length||hits.length?16:50))return;lastRender=now;const dt=Math.min(.1,(now-last)/1000||.016);last=now;const al=1-Math.exp(-dt*7);stepFx(now,dt);stepHazards(now,dt);
  desired.copy(calcEye());camera.position.lerp(desired,al);const v=camera.userData.look||OV_T.clone();v.lerp(target,al);camera.userData.look=v;
  camera.zoom=THREE.MathUtils.lerp(camera.zoom,mode==='whole'?overviewZoom:1,al);camera.updateProjectionMatrix();camera.up.set(0,1,0);camera.lookAt(v);camera.updateMatrixWorld();
  selectedMark.material.opacity=.78+.18*Math.sin(now*.004);renderer.render(scene,camera)}
 camera.position.copy(OV_POS);camera.lookAt(OV_T);target.copy(OV_T);
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
 const onPointer=e=>{if(moving)return;const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);const hits=ray.intersectObjects(clickable,false);if(hits.length){const idx=hits[0].object.userData.spaceId;choose(idx);onSelect(idx)}};
 canvas.addEventListener('pointerup',onPointer,{passive:true});
 const fitCam=camera.clone();
 const resize=()=>{const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,quality==='high'?3:quality==='medium'?2:1.5);worldW=Math.max(1,r.width);worldH=Math.max(1,r.height);
  renderer.setPixelRatio(dpr);renderer.setSize(worldW,worldH,false);camera.aspect=worldW/worldH;camera.updateProjectionMatrix();
  fitCam.aspect=camera.aspect;fitCam.zoom=1;fitCam.position.copy(OV_POS);fitCam.lookAt(OV_T);fitCam.updateProjectionMatrix();fitCam.updateMatrixWorld();let ex=0,ey=0;
  for(const [x,z] of [[-H-.5,-H-.5],[H+.5,-H-.5],[-H-.5,H+.5],[H+.5,H+.5]]){const p=new THREE.Vector3(x,0,z).project(fitCam);ex=Math.max(ex,Math.abs(p.x));ey=Math.max(ey,Math.abs(p.y))}
  overviewZoom=Math.min(1.6,.94/Math.max(ex,ey,.01))};
 // Keep reflections subtle: the sky map should add sheen to glass and gold, not wash the board out.
 const tame=root=>root.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m&&m.isMeshStandardMaterial)m.envMapIntensity=m.metalness>.4?.9:.25})});tame(scene);prefabs.forEach(p=>p&&tame(p));
 addEventListener('resize',resize);resize();choose(0);raf=requestAnimationFrame(tick);
 // ---------- landing hazards (4 Dec 2026) ----------
 // Dominion: a gold Royal Guard gate stands on every owned street of a district where one owner holds 3+;
 // landing there flashes red and the gate bars slam down. Empire: owned harbour streets carry a slow whirlpool;
 // landing there spins it up and the token is pulled back. Mirrors approved-board-rules.js.
 const WATER=/Harbor|Harbour|Quay|River/i,hazards=new Map();let hazardKey='',lastFx=0;const hits=[];
 const gateProto=(()=>{const g=new THREE.Group(),gm=new THREE.MeshStandardMaterial({color:'#e8b938',metalness:.85,roughness:.3,emissive:'#5a3c00',emissiveIntensity:.35});
  for(const x of[-.26,.26]){const pil=new THREE.Mesh(new THREE.BoxGeometry(.07,.5,.07),gm);pil.position.set(x,.25,0);g.add(pil);const cap=new THREE.Mesh(new THREE.ConeGeometry(.06,.1,4),gm);cap.position.set(x,.55,0);g.add(cap)}
  const bar=new THREE.Mesh(new THREE.BoxGeometry(.6,.05,.05),gm);bar.position.y=.44;bar.name='bar';g.add(bar);for(let k=-2;k<=2;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.02,.3,.02),gm);sp.position.set(k*.1,.29,0);sp.name='spike';g.add(sp)}return g})();
 const swirlTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);for(let a=0;a<3;a++){x.rotate(Math.PI*2/3);x.beginPath();for(let t=0;t<1;t+=.02){const r=6+t*56,an=t*5;x.lineTo(Math.cos(an)*r,Math.sin(an)*r)}x.strokeStyle='rgba(255,255,255,1)';x.lineWidth=9;x.lineCap='round';x.stroke()}return new THREE.CanvasTexture(c)})();
 function hazardList(properties){const out=[];source.spaces.forEach((sp,i)=>{const o=properties[i];if(sp.kind!=='property'||!o||o.owner==null||o.owner<0)return;
  if(board==='dominion'){const n=source.spaces.filter(x=>x.kind==='property'&&x.palette===sp.palette&&properties[x.id]?.owner===o.owner).length;if(n>=3)out.push({i,kind:'gate'})}
  else if(board==='empire'&&WATER.test(sp.name))out.push({i,kind:'whirlpool'})});return out}
 function hazardsSync(properties){const list=hazardList(properties),key=list.map(h=>h.kind+h.i).join('|');if(key===hazardKey)return;hazardKey=key;
  hazards.forEach(o=>fxGroup.remove(o));hazards.clear();
  for(const h of list){const t=tiles[h.i];let o;
   if(h.kind==='gate'){o=gateProto.clone(true);o.scale.setScalar(1.45);const along=t.side%2&&!t.corner;o.rotation.y=along?Math.PI/2:0;o.position.set(t.x+t.nx*C*.28,.16,t.z+t.nz*C*.28)}
   else{o=new THREE.Mesh(new THREE.CircleGeometry(Math.min(t.w,C)*.42,40),new THREE.MeshBasicMaterial({map:swirlTex,color:'#1f8fd6',transparent:true,opacity:.95,depthWrite:false}));o.rotation.x=-Math.PI/2;o.position.set(t.x,.17,t.z)}
   o.userData={kind:h.kind,i:h.i,spin:1};fxGroup.add(o);hazards.set(h.i,o)}}
 function landing(state){const f=state.landingFx;if(!f||f.seq===lastFx)return;const first=lastFx===0&&f.seq>1;lastFx=f.seq;if(first)return;
  const t=tiles[f.space];if(!t)return;const ring=new THREE.Mesh(new THREE.RingGeometry(.25,.38,48),new THREE.MeshBasicMaterial({color:f.kind==='gate'?'#ff3b4d':'#5fd0ff',transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.position.set(t.x,.2,t.z);fxGroup.add(ring);
  hits.push({ring,at:performance.now(),kind:f.kind,i:f.space,player:f.player});try{navigator.vibrate&&navigator.vibrate(f.kind==='gate'?[30,40,60]:[20,30,20,30,20])}catch(e){}
  if(!reduceMotionFx.matches)fx(f.kind==='gate'?'upgrade':'buy',f.space)}
 function stepHazards(now,dt){hazards.forEach(o=>{if(o.userData.kind==='whirlpool'){o.userData.spin+=(1-o.userData.spin)*dt*1.5;o.rotation.z-=dt*o.userData.spin*1.6}else{const bar=o.getObjectByName('bar');if(bar)bar.position.y+=(.44-bar.position.y)*dt*4}});
  for(let k=hits.length-1;k>=0;k--){const h=hits[k],u=(now-h.at)/1100;if(u>=1){fxGroup.remove(h.ring);h.ring.geometry.dispose();h.ring.material.dispose();hits.splice(k,1);continue}
   h.ring.scale.setScalar(1+u*5);h.ring.material.opacity=1-u;const o=hazards.get(h.i);
   if(o&&h.kind==='whirlpool')o.userData.spin=9;if(o&&h.kind==='gate'&&u<.15){const bar=o.getObjectByName('bar');if(bar)bar.position.y=.12}
   const tok=tokenRoots[h.player];if(tok&&h.kind==='whirlpool')tok.rotation.y+=dt*14*(1-u)}
  return hazards.size>0||hits.length>0}
 const sync=state=>{renderTokens(state.players);resetBuildings(state.properties);districts(state.properties);hazardsSync(state.properties);landing(state);choose(state.selected)};
 const move=async(seat,route,duration=135)=>{const mesh=tokenRoots[seat];if(!mesh||!route?.length)return;moving=true;mesh.userData.inMotion=true;const track=seat===0&&!reduceMotion.matches;
  try{let prev=mesh.position.clone();for(const tileId of route){const next=pawnAt(tileId,seat),start=performance.now();if(track){choose(tileId);mode='close'}
    await new Promise(done=>{const step=now=>{const t=Math.min(1,(now-start)/Math.max(20,duration)),k=t*t*(3-2*t);mesh.position.lerpVectors(prev,next,k);mesh.position.y+=reduceMotion.matches?0:.24*Math.sin(Math.PI*k);if(track)target.set(mesh.position.x,.3,mesh.position.z);if(t<1)requestAnimationFrame(step);else done()};requestAnimationFrame(step)});
    prev=next.clone();if(track)close(tileId)}}finally{mesh.userData.inMotion=false;moving=false}};
 const projectTile=id=>{const t=tiles[id],p=new THREE.Vector3(t.x,0,t.z).project(camera),r=canvas.getBoundingClientRect();return{x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2,visible:p.z>-1&&p.z<1}};
 const stats=()=>({spaces:spaceMeshes.size,buffer:[canvas.width,canvas.height],css:[worldW,worldH],dpr:renderer.getPixelRatio(),selected,mode,playingAssets:true,squareBoard:true,meshyCentre,detailAssets:true,tokens:tokenRoots.length,stagePrefabs:prefabs.filter(Boolean).length,structuresShown:structures.size,suppliedStages,effects:()=>({bursts:bursts.length,shimmer:shimmer.length,hazards:hazards.size,hits:hits.length}),cameraUp:camera.up.toArray(),physicalDevice:false});
 const destroy=()=>{cancelAnimationFrame(raf);canvas.removeEventListener('pointerup',onPointer);removeEventListener('resize',resize);renderer.dispose()};
 return {source,boardRoot,scene,camera,renderer,spaceMeshes,sync,choose,overview,close,move,resize,projectTile,stats,destroy};
}
