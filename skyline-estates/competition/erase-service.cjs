'use strict';
// Account removal for online play. Called with a fresh sign-in just before the player service deletes the account itself.
// Everything stored about the player under skylineV2 goes. Matches shared with another person stay for that person, with
// the leaver replaced by a random one-time id and a neutral name, so nobody's result, reward or running game is lost.
// One transaction per database root (Rankings, then the rest), and running it again changes nothing.
const crypto=require('node:crypto');
const {forget,ROOT:COMMUNITY}=require('./rankings-service.cjs');
const {identityVerifier,ServiceError}=require('../security/service/admission.cjs');
const RECENT_AUTH_SECONDS=300,GONE='Former player';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o),vals=o=>Object.values(o||{}).filter(plain);
const has=(o,k)=>plain(o)&&Object.hasOwn(o,k),drop=(o,k)=>{if(has(o,k))delete o[k]};
const inPair=(key,uid)=>key.split('~').includes(uid);
// A saved match: the seat's name, the game log and on-screen lines. Only text is touched, never option keys or rules data.
function renameMatch(json,ghost,name){let m;try{m=JSON.parse(json)}catch{return json}
 const names=[...new Set([name,...(m.G?.players||[]).filter(p=>p.uid===ghost).map(p=>p.name)])].filter(n=>typeof n==='string'&&n);
 const esc=n=>n.replace(/&/g,'&amp;').replace(/</g,'&lt;'),rx=names.flatMap(n=>[n,esc(n)]).map(n=>new RegExp('(?<![\\p{L}\\p{N}])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\p{N}])','gu'));
 const text=s=>rx.reduce((t,r)=>t.replace(r,GONE),s),deep=v=>typeof v==='string'?text(v):Array.isArray(v)?v.map(deep):plain(v)?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,deep(x)])):v;
 const bold=v=>typeof v==='string'?(v.includes('<b>')?text(v):v):Array.isArray(v)?v.map(bold):plain(v)?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,bold(x)])):v;
 const game=G=>{if(!plain(G))return G;for(const p of G.players||[])if(p.uid===ghost)p.name=GONE;if(G.log)G.log=deep(G.log);return G};
 m.G=game(m.G);if(typeof m.turnStart==='string'){try{m.turnStart=JSON.stringify(game(JSON.parse(m.turnStart)))}catch{}}
 if(m.boundary)m.boundary=bold(m.boundary);return JSON.stringify(m)}
function room(r,uid,ghost,rating){const seat=r.seats.find(s=>s.uid===uid),name=seat.name;let next={...r};delete next.friendDuel; // no rivalry with someone who is gone
 if(next.crews){next.crews={...next.crews};delete next.crews[uid]}
 next=JSON.parse(JSON.stringify(next).split(uid).join(ghost));
 next.seats=next.seats.map(s=>{if(s.uid!==ghost)return s;const {look,...rest}=s;return{...rest,name:GONE,gone:true,...(rating?{rating}:{})}});
 if(next.match)next.match=renameMatch(next.match,ghost,name);next.revision=(r.revision||0)+1;return next}
function erase(root,uid,ghost){if(!plain(root))return;const key=hash(uid);
 // friends, invitations, blocks, crews, badges, rivalries
 const s=root.social;if(s){const own=s.profiles?.[uid];if(own?.code&&s.codes?.[own.code]===uid)delete s.codes[own.code];drop(s.profiles,uid);drop(s.badges,uid);
  for(const p of vals(s.profiles))for(const k of ['friends','requests','blocked','invites'])drop(p[k],uid);
  for(const k of Object.keys(s.rivals||{}))if(inPair(k,uid))delete s.rivals[k];
  for(const [code,c] of Object.entries(s.crews||{})){if(!plain(c))continue;drop(c.members,uid);
   if(c.owner===uid)c.owner=Object.keys(c.members||{}).sort((a,b)=>c.members[a].joined-c.members[b].joined||a.localeCompare(b))[0]||null;
   for(const w of vals(c.weeks)){drop(w.members,uid);for(const k of Object.keys(w.days||{}))if(k.startsWith(uid+'~'))delete w.days[k]}
   if(!Object.keys(c.members||{}).length&&own?.crew===code)delete s.crews[code]}}
 // matches (before the ladder, so an opponent mid-match keeps a fair rating against the leaver)
 for(const [code,r] of Object.entries(root.lc||{})){if(!Array.isArray(r?.seats)||!r.seats.some(x=>x?.uid===uid))continue;
  if(r.status==='lobby'){if(r.host===uid)delete root.lc[code];else root.lc[code]={...r,seats:r.seats.filter(x=>x.uid!==uid),revision:(r.revision||0)+1};continue}
  const ladder=root.duel?.[r.test?'test':'live']||{},rec=r.queued&&Object.keys(ladder).sort((a,b)=>+b.slice(1)-+a.slice(1)).map(k=>ladder[k]?.r?.[uid]).find(Boolean);
  root.lc[code]=room(r,uid,ghost,rec&&r.status==='playing'?{r:rec.r,rd:rec.rd,vol:rec.vol}:null)}
 for(const q of vals(root.lcq)){drop(q.wait,uid);drop(q.matches,uid)}
 // ranked ladders, every season
 for(const pool of vals(root.duel))for(const l of vals(pool)){drop(l.r,uid);for(const k of Object.keys(l.p||{}))if(inPair(k,uid))delete l.p[k];
  for(const m of vals(l.m)){if(Array.isArray(m.uids))m.uids=m.uids.map(u=>u===uid?ghost:u);if(m.winner===uid)m.winner=ghost;drop(m.result,uid);drop(m.claimed,uid)}}
 // Weekend Cup: rows, badges and the name on a finished podium (places are kept)
 for(const pool of vals(root.weekend))for(const e of vals(pool)){if(e.finalized&&has(e.rows,uid)){const at=Object.entries(e.rows).map(([u,r])=>({u,...r})).sort((a,b)=>b.points-a.points||b.wins-a.wins||a.u.localeCompare(b.u)).findIndex(r=>r.u===uid),spot=Object.values(e.podium||{}).find(p=>p?.rank===at+1);
   if(spot&&spot.name===e.rows[uid].name)spot.name=GONE}
  // Keep the row's place for the others in a finished Cup, without the person.
  if(e.finalized&&has(e.rows,uid)){const {points,wins,games}=e.rows[uid];e.rows[ghost]={name:GONE,points,wins,games}}
  drop(e.rows,uid);drop(e.awards,uid);drop(e.claimed,uid)}
 drop(root.weekendBadges,uid);
 // verified season records and rate limits are stored under a hash of the player id
 for(const k of ['profiles','limits'])drop(root.competition?.[k],key);drop(root.v3Rate,key);
 // two-player classic rooms cannot continue without the player
 const sv=root.service;for(const [code,r] of Object.entries(root.rooms||{}))if(r?.members?.[uid]!==undefined||JSON.stringify(r).includes(uid)){delete root.rooms[code];for(const [k,t] of Object.entries(sv||{}))if(!['operations','limits'].includes(k))drop(t,code)}
 for(const k of ['operations','limits'])drop(sv?.[k],key)}
function createEraseService({db,verifyIdToken,clock=Date.now,randomBytes=crypto.randomBytes}){const identity=identityVerifier(verifyIdToken);
 return{async erase(token,b){const uid=await identity(token);if(!plain(b)||Object.keys(b).length)throw new ServiceError(400,'invalid-fields');
  let c;try{c=await verifyIdToken(token,true)}catch{throw new ServiceError(401,'unauthenticated')}
  if(!Number.isSafeInteger(c?.auth_time)||clock()/1000-c.auth_time>RECENT_AUTH_SECONDS)throw new ServiceError(401,'recent-sign-in-required');
  const ghost='gone-'+randomBytes(12).toString('hex');
  // Rankings live in their own root. Each step is safe to repeat, so a retry after a failure finishes the job.
  await db.ref(COMMUNITY).transaction(root=>root?forget(root,uid):undefined);
  await db.ref('skylineV2').transaction(root=>{root??={};erase(root,uid,ghost);return root});return{removed:true}}}}
module.exports={createEraseService,erase,GONE,RECENT_AUTH_SECONDS};
