'use strict';
const {identityVerifier,ServiceError}=require('../security/service/admission.cjs');
const DAY=864e5;
function windowAt(at){const d=new Date(at),mid=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()),start=mid-((d.getUTCDay()+2)%7)*DAY;
 return{key:'w'+new Date(start).toISOString().slice(0,10),start,end:start+3*DAY,next:start+7*DAY,active:at>=start&&at<start+3*DAY}}
const rows=e=>Object.entries(e.rows||{}).map(([uid,r])=>({uid,...r})).sort((a,b)=>b.points-a.points||b.wins-a.wins||a.uid.localeCompare(b.uid));
function contribute(root,room,out,at,rated){const w=windowAt(room.created);if(!rated||!room.ranked||!room.weekend||!w.active||at>=w.end||at<room.created)return false;
 root.weekend??={};const pool=root.weekend[room.test?'test':'live']??={},e=pool[w.key]??={start:w.start,end:w.end,rows:{},matches:{}};
 e.matches??={};e.rows??={};if(e.finalized||e.matches[room.code])return false;e.matches[room.code]=true;
 const date=new Date(at).toISOString().slice(0,10);for(const seat of room.seats){if(seat.gone)continue;const r=e.rows[seat.uid]??={name:seat.name,points:0,wins:0,games:0,days:{}};r.days??={};
  if((r.days[date]||0)>=10)continue;const result=out[seat.uid];r.name=seat.name;r.points+=result.won?10:result.draw?4:2;r.wins+=result.won?1:0;r.games++;r.days[date]=(r.days[date]||0)+1}
 return true}
function finalize(root,at){for(const pool of Object.values(root.weekend||{}))for(const e of Object.values(pool))if(!e.finalized&&at>=e.end){
 const ranked=rows(e);e.podium=ranked.slice(0,3).map((r,i)=>({rank:i+1,name:r.name,points:r.points,wins:r.wins}));e.awards={};
 ranked.forEach((r,i)=>{if(r.games>=3)e.awards[r.uid]=i===0?'weekend-champion':i<10?'weekend-finalist':'weekend-contender'});e.finalized=at}}
function createWeekendService({db,verifyIdToken,clock=Date.now}){const identity=identityVerifier(verifyIdToken);
 const transact=async(fn)=>{let response;await db.ref('skylineV2').transaction(root=>{root??={};response=fn(root);return root});return response};
 const view=(root,uid)=>{const w=windowAt(clock()),pool=root.weekend?.live||{},e=pool[w.key]||{rows:{}};
  const ranked=rows(e),index=ranked.findIndex(r=>r.uid===uid),row=(r,i)=>({rank:i+1,name:r.name,points:r.points,wins:r.wins,games:r.games,you:r.uid===uid});
  return{enabled:root.flags?.weekendTournament===true,...w,top:ranked.slice(0,50).map(row),you:index>=0?row(ranked[index],index):null,
   hall:Object.entries(pool).filter(([,v])=>v.finalized).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,12).map(([key,v])=>({key,podium:v.podium||[],badge:v.awards?.[uid]||null,claimed:!!v.claimed?.[uid]})),
   badges:root.weekendBadges?.[uid]||{}}};
 return{
  async view(token,b={}){const uid=await identity(token);if(!b||Object.keys(b).length)throw new ServiceError(400,'invalid-fields');return transact(root=>{finalize(root,clock());return view(root,uid)})},
  async claim(token,b){const uid=await identity(token);if(!b||Object.keys(b).some(k=>k!=='key'))throw new ServiceError(400,'invalid-fields');if(!/^w\d{4}-\d{2}-\d{2}$/.test(b?.key))throw new ServiceError(400,'invalid-event');
   return transact(root=>{finalize(root,clock());const e=root.weekend?.live?.[b.key],badge=e?.awards?.[uid];if(!e?.finalized||!badge)throw new ServiceError(409,'reward-not-ready');
    e.claimed??={};if(!e.claimed[uid]){e.claimed[uid]=clock();root.weekendBadges??={};root.weekendBadges[uid]??={};root.weekendBadges[uid][b.key]=badge}return{badge,cosmetic:true}})}
 }
}
module.exports={windowAt,contribute,finalize,createWeekendService};
