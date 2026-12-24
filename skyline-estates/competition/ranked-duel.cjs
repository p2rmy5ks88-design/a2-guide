'use strict';
const {look:tokenLook}=require('./token-look.cjs');
const DR=require('./duel-rating.cjs');
const crypto=require('node:crypto');
const Weekend=require('./weekend-tournament.cjs');
const Social=require('./social-service.cjs');
const copy=x=>JSON.parse(JSON.stringify(x));
const day=t=>new Date(t).toISOString().slice(0,10);
const ladder=(root,test,season)=>{root.duel??={};const pool=root.duel[test?'test':'live']??={};return pool['s'+season]??={r:{},m:{},p:{}}};
function record(root,test,uid,at){const season=DR.seasonOf(at),s=ladder(root,test,season);s.r??={};
 return s.r[uid]||{...DR.carry(season>DR.BASE+1?ladder(root,test,season-1).r?.[uid]:null),games:0,wins:0,losses:0,draws:0,streak:0,day:{date:day(at),n:0}}}
// Polls refresh only the heartbeat; they never reset accumulated queue time.
function candidate(q,uid,rating,at){return Object.entries(q.wait||{}).filter(([u,w])=>u!==uid&&at-w.seen<60000&&
 Math.abs(w.rating-rating)<=Math.min(600,150+Math.floor((at-w.at)/15000)*75))
 .sort((a,b)=>Math.abs(a[1].rating-rating)-Math.abs(b[1].rating-rating)||a[1].at-b[1].at||a[0].localeCompare(b[0]))[0]}
function queue(root,test){root.lcq??={};const q=root.lcq[test?'test':'live']??={};q.wait??={};q.matches??={};return q}
// One root transaction makes results, both records, rematch accounting and rewards inseparable.
function settle(root,room,result,at){at=room.finishedAt??at;if(!room.queued||room.status!=='finished'||!room.ranked)return false;
 const s=ladder(root,!!room.test,DR.seasonOf(room.created));s.r??={};s.m??={};s.p??={};if(s.m[room.code]?.result)return false;
 const uids=room.seats.map(s=>s.uid);if(uids.length!==2||uids[0]===uids[1])return false;
 const pair=uids.slice().sort().join('~'),date=day(at),p=s.p[pair]??={};const n=p[date]=(p[date]||0)+1,rated=n<=2;
 // A player who removed their account mid-match: the opponent is rated against their last rating, and nothing is stored for them.
 const seatOf=uid=>room.seats.find(x=>x.uid===uid),rec=uid=>({...record(root,!!room.test,uid,room.created),...(seatOf(uid).gone&&seatOf(uid).rating||{})});
 const a=rec(uids[0]),b=rec(uids[1]),recs={[uids[0]]:a,[uids[1]]:b};
 const order=result.order||[],draw=order.length===2&&!order[0].bankrupt&&!order[1].bankrupt&&order[0].worth===order[1].worth;
 const out={};for(const uid of uids){const me=recs[uid],opp=recs[uids.find(u=>u!==uid)],won=!draw&&result.winner===uid;
  const score=draw?.5:won?1:0,next=rated?DR.glicko2(me,opp,score):{r:me.r,rd:me.rd,vol:me.vol};
  const streak=won?(me.streak||0)+1:0,d=me.day?.date===date?me.day:{date,n:0},reward=DR.reward(won,streak,d);
  if(!seatOf(uid).gone)s.r[uid]={...me,...next,games:me.games+1,wins:me.wins+(won?1:0),losses:me.losses+(!won&&!draw?1:0),draws:(me.draws||0)+(draw?1:0),streak,
   day:{date,n:d.n+(reward.capped?0:1)},name:room.seats.find(x=>x.uid===uid).name,updated:at};
  out[uid]=seatOf(uid).gone?{rated,won,draw}:{before:me.r,after:next.r,rated,won,draw,reward};
 }
 s.m[room.code]={at,uids,winner:draw?null:result.winner,result:out};Weekend.contribute(root,room,out,at,rated);Social.contribute(root,room,out,at,rated);return true}
function createRankedDuel({db,clock,engine,code5,admit,identity,cleanName,requireClient,fail,turnMs}){
 const read=async()=>{let value;await db.ref('skylineV2').transaction(r=>{value=r||{};return r});return value};
 return{
  async queue(token,b){requireClient(b?.client);const {uid,test}=await admit(token,false),name=cleanName(b.name),lk=tokenLook(b.look);
   for(let attempt=0;attempt<5;attempt++){
    const snapshot=await read(),at=clock(),q=queue(snapshot,test),active=q.matches[uid],r=record(snapshot,test,uid,at).r;
    if(active&&snapshot.lc?.[active]?.status==='playing')return{matched:true,code:active};
    const finished=active&&snapshot.lc?.[active];if(finished?.ranked&&finished.status==='finished'&&!ladder(snapshot,test,DR.seasonOf(finished.created)).m?.[active]?.result){
     const result=await engine().result(JSON.parse(finished.match));await db.ref('skylineV2').transaction(root=>{const room=root?.lc?.[active];if(room?.status==='finished')settle(root,room,result,clock());return root});continue}

    const rival=candidate(q,uid,r,at),code=code5();let room;
    if(rival){const seats=[{uid:rival[0],name:rival[1].name,...(rival[1].look?{look:tokenLook(rival[1].look)}:{})},{uid,name,...(lk?{look:lk}:{})}],state=await engine().create({seats,set:{city:'skyline',mode:'timed',rounds:15,duel:1},seed:crypto.randomBytes(16).toString('hex')});
     room={v:1,rules:2,code,host:seats[0].uid,city:'skyline',status:'playing',seats,created:at,revision:2,duel:true,queued:true,
      ranked:test||snapshot.flags?.duelRanked===true,weekend:snapshot.flags?.weekendTournament===true,deadline:at+turnMs,match:JSON.stringify(state),...(test?{test:true}:{})}}
    let response=null;await db.ref('skylineV2').transaction(root=>{response=null;root??={};const live=queue(root,test),active=live.matches[uid];
     if(active&&root.lc?.[active]?.status==='playing'){response={matched:true,code:active};return root}
     for(const [u,w] of Object.entries(live.wait))if(at-w.seen>=60000)delete live.wait[u];
     const best=candidate(live,uid,r,at);
     if(room){if(!best||best[0]!==rival[0]||JSON.stringify(best[1])!==JSON.stringify(rival[1])||root.lc?.[code])return root;
      if(root.flags?.social===true)room.crews=Object.fromEntries(room.seats.map(s=>[s.uid,root.social?.profiles?.[s.uid]?.crew||null]));
      room.ranked=test||root.flags?.duelRanked===true;room.weekend=root.flags?.weekendTournament===true;
      root.lc??={};root.lc[code]=room;delete live.wait[uid];delete live.wait[rival[0]];live.matches[uid]=live.matches[rival[0]]=code;response={matched:true,code};
     }else{if(best)return root;if(Object.keys(live.wait).length>=500&&!live.wait[uid])fail(503,'queue-full');
      live.wait[uid]={uid,name,...(lk?{look:lk}:{}),rating:r,at:live.wait[uid]?.at||at,seen:at};response={waiting:true,seconds:60}}
     return root});if(response)return response;
   }fail(409,'queue-retry')},
  async cancel(token){const uid=await identity(token);await db.ref('skylineV2').transaction(root=>{if(!root)return root;for(const test of [false,true])delete queue(root,test).wait[uid];return root});return{ok:true}},
  async commitFinished(room,state,expectedRevision){const result=await engine().result(state);let committed=false;
   await db.ref('skylineV2').transaction(root=>{committed=false;if(root?.lc?.[room.code]?.revision!==expectedRevision)return root;const next={...room,finishedAt:clock()};root.lc[room.code]=next;settle(root,next,result,next.finishedAt);committed=true;return root});if(!committed)fail(409,'stale-revision')},
  async settle(room,state){if(!room.queued||!state.over)return;const result=await engine().result(state),at=clock();await db.ref('skylineV2').transaction(root=>{
   const current=root?.lc?.[room.code];if(!current||current.status!=='finished')return root;settle(root,current,result,at);return root})},
  read
 }
}
module.exports={createRankedDuel,candidate,settle,ladder,record,queue,copy};
