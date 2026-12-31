/* Tokens travel nose first, and vehicles roll on the board (owner report 31 Dec 2026: "moving with their back instead of front",
   "why are the vehicles not driving with their tires on the floor").
   A board token is one picture that always turns to the camera. It is now mirrored so that its front points the way it travels on
   the screen, and the vehicles use a picture without the marble display stand, kept flat on the ground. Presentation only. */
(()=>{'use strict';
if(window.SkylineTokenDrive||typeof drawScene!=='function'||typeof boardTex!=='function'||typeof tokenModel!=='function')return;
// Which way each picture looks: 1 right, -1 left. Round things (drum, pot, crown, mask, barrel, rockets) have no front.
const LOOKS={bus:1,taxi:1,scooter:1,train:1,horse:1,jet:1,canoe:1,sailboat:1,eagle:1,tuktuk:-1,'ascendant-tuk-tuk-express':1,'ascendant-tidewing':-1};
const CUT=new Set(['bus','taxi','scooter','train','tuktuk','horse']),WHEELS=new Set(['bus','taxi','scooter','train','tuktuk','ascendant-tuk-tuk-express']);
{const _b=boardTex;boardTex=function(slug,cb){return _b.call(this,CUT.has(slug)?'road-'+slug:slug,cb)}}
{const _m=tokenModel;tokenModel=function(tok,col,slug){const t=_m.apply(this,arguments);if(t&&t.bq){t.bq.slug=slug||TOK_SLUG[tok];t.bq.side=1;const ring=t.kids?.[2];if(ring&&(CUT.has(t.bq.slug)||WHEELS.has(t.bq.slug))){ring.s=[.255,.255,.012];ring.p=[0,.014,0]}}return t}}
let MIRROR=null;const mirror=()=>MIRROR||(MIRROR=mkGeo([-.5,0,0,0,0,1,1,0, .5,0,0,0,0,1,0,0, .5,1,0,0,0,1,0,1, -.5,1,0,0,0,1,1,1],[0,1,2,0,2,3]));
const at=i=>{const r=rect((i%40+40)%40);return[wx(r.x+r.w/2),wz(r.y+r.h/2)]};
// 1 when a step (dx,dz) goes right on the screen, -1 left, 0 when it is mostly towards or away from the camera.
function screenSide(dx,dz){const fx=CAMV.look[0]-CAMV.pos[0],fz=CAMV.look[2]-CAMV.pos[2],n=Math.hypot(dx,dz)*Math.hypot(fx,fz);if(!n)return 0;const s=(dx*-fz+dz*fx)/n;return s>.14?1:s<-.14?-1:0}
function pose(){if(!G||!S3||!G.players)return;for(const p of G.players){const t=tok3[p.id],q=t&&t.bq;if(!q||!q.slug)continue;
  const looks=LOOKS[q.slug],was=q.at,dx=was?t.p[0]-was[0]:0,dz=was?t.p[2]-was[1]:0;q.at=[t.p[0],t.p[2]];
  if(looks){const moving=S3.mover===p.id&&Math.hypot(dx,dz)>.0015; // making room for others on a square is not driving
   let s;if(moving)s=screenSide(dx,dz);else{const a=at(p.pos),b=at(p.pos+1);s=screenSide(b[0]-a[0],b[1]-a[1])}
   if(s)q.side=s;const geo=q.side===looks?bQuad():mirror();if(q.geo!==geo)q.geo=geo}
  // The pictures look down on the vehicle, so its footprint reaches towards the camera: stand it in the middle of its ring.
  if(CUT.has(q.slug)||WHEELS.has(q.slug)){const cx=CAMV.pos[0]-t.p[0],cz=CAMV.pos[2]-t.p[2],n=Math.hypot(cx,cz)||1,y=t.r[1]+(t.m?t.m.r[1]:0),ux=cx/n*.2,uz=cz/n*.2;q.p=[ux*Math.cos(y)-uz*Math.sin(y),.022,ux*Math.sin(y)+uz*Math.cos(y)]}
  if(WHEELS.has(q.slug)&&!t.moving){if(t.p[1]>.012)t.p[1]=.012;if(t.m)t.m.r=t.m.r.map(v=>Math.max(-.05,Math.min(.05,v)))}}}
{const _d=drawScene;drawScene=function(){try{pose()}catch(e){}return _d.apply(this,arguments)}}
window.SkylineTokenDrive=Object.freeze({LOOKS,screenSide,side:id=>{const q=tok3[id]?.bq;return q?{slug:q.slug,side:q.side,front:LOOKS[q.slug]?(q.geo===bQuad()?1:-1)*LOOKS[q.slug]:0}:null}});
})();
