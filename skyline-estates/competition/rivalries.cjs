'use strict';
// Rivalries (owner request, 24 Dec 2026): the head-to-head record of two friends in private Skyline Duels.
// Counted by the server in the same transaction that finishes the match, once per room, and never from a client.
// Only private Duels between two people who were accepted friends when it started. Ranked queue matches, AI seats, other
// modes and test rooms never count. A forfeit is a finished Duel (the same rule as ranked). No rewards of any kind.
const KEEP=5;
const pairKey=(a,b)=>[a,b].sort().join('~');
const mutual=(profiles,a,b)=>!!(a!==b&&profiles?.[a]?.friends?.[b]&&profiles?.[b]?.friends?.[a]&&!profiles[a].blocked?.[b]&&!profiles[b].blocked?.[a]);
const eligible=room=>!!(room&&room.friendDuel===true&&room.duel===true&&!room.queued&&!room.test&&room.seats?.length===2&&room.seats.every(s=>s.uid&&!s.ai)&&room.seats[0].uid!==room.seats[1].uid);
function contribute(root,room,result,at){
 if(!eligible(room)||room.status!=='finished'||room.rivalDone)return false;
 const uids=room.seats.map(s=>s.uid),order=result?.order||[];if(order.length!==2||!uids.every(u=>order.some(o=>o.uid===u)))return false;
 const draw=!order[0].bankrupt&&!order[1].bankrupt&&order[0].worth===order[1].worth,winner=draw?null:result.winner;if(!draw&&!uids.includes(winner))return false;
 root.social??={};root.social.rivals??={};const key=pairKey(...uids),r=root.social.rivals[key]??={since:at};
 r.wins??={};if(draw)r.draws=(r.draws||0)+1;else r.wins[winner]=(r.wins[winner]||0)+1;
 r.last=[{at,by:winner||'draw'},...Object.values(r.last||{})].slice(0,KEEP);room.rivalDone=at;return true}
// What one of the two friends sees. Always the mirror image of what the other sees.
function summary(social,uid,other){const r=social?.rivals?.[pairKey(uid,other)];if(!r)return null;
 const wins=r.wins?.[uid]||0,losses=r.wins?.[other]||0,draws=r.draws||0;
 return{wins,losses,draws,total:wins+losses+draws,since:r.since,last:Object.values(r.last||{}).map(x=>({at:x.at,r:x.by==='draw'?'d':x.by===uid?'w':'l'}))}}
function createRivalries({db,clock,engine,fail}){return{
 async commitFinished(room,state,expectedRevision){const result=await engine().result(state);let ok=false;
  await db.ref('skylineV2').transaction(root=>{ok=false;if(root?.lc?.[room.code]?.revision!==expectedRevision)return root;
   const next={...room,finishedAt:clock()};contribute(root,next,result,next.finishedAt);root.lc[room.code]=next;ok=true;return root});
  if(!ok)fail(409,'stale-revision');return room}}}
module.exports={createRivalries,contribute,summary,mutual,eligible,pairKey};
