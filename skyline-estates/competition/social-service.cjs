'use strict';
const crypto=require('node:crypto');
const {identityVerifier,ServiceError}=require('../security/service/admission.cjs');
const fail=(s,c)=>{throw new ServiceError(s,c)},CODE=/^[A-F0-9]{16}$/;
const {nickname}=require('./nickname.cjs');
const Rivals=require('./rivalries.cjs');
function week(at){const d=new Date(at),t=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-((d.getUTCDay()+6)%7)*864e5;return new Date(t).toISOString().slice(0,10)}
function contribute(root,room,out,at,rated){if(room.test||!rated||!room.ranked||!room.crews)return;const s=root.social;if(!s)return;const w=week(at),date=new Date(at).toISOString().slice(0,10);
 for(const seat of room.seats){const code=room.crews[seat.uid],crew=s.crews?.[code];if(!crew?.members?.[seat.uid]||s.profiles?.[seat.uid]?.crew!==code)continue;
  crew.weeks??={};const p=crew.weeks[w]??={points:0,games:0,members:{},days:{}};p.members??={};p.days??={};const key=seat.uid+'~'+date;if((p.days[key]||0)>=10)continue;
  const result=out[seat.uid];p.points+=result.won?10:result.draw?4:2;p.games++;p.members[seat.uid]=(p.members[seat.uid]||0)+1;p.days[key]=(p.days[key]||0)+1}
}
function createSocialService({db,verifyIdToken,clock=Date.now,randomBytes=crypto.randomBytes}){
 const identity=identityVerifier(verifyIdToken),newCode=()=>randomBytes(8).toString('hex').toUpperCase();
 function init(root){root.social??={};const s=root.social;s.profiles??={};s.codes??={};s.crews??={};return s}
 function profile(s,uid,name){let p=s.profiles[uid];if(!p){if(!name)fail(400,'name-required');let code;for(let i=0;i<8;i++){const c=newCode();if(!s.codes[c]){code=c;break}}if(!code)fail(503,'code-collision');p=s.profiles[uid]={code,name:nickname(name),friends:{},requests:{},blocked:{},invites:{}};s.codes[code]=uid}
  for(const k of ['friends','requests','blocked','invites'])p[k]??={};if(name!==undefined)p.name=nickname(name);return p}
 const mutual=(s,uid,other)=>!!(s.profiles[uid]?.friends?.[other]&&s.profiles[other]?.friends?.[uid]&&!s.profiles[uid]?.blocked?.[other]&&!s.profiles[other]?.blocked?.[uid]);
 function rate(p){if(!p.rate||clock()-p.rate.at>=60000)p.rate={at:clock(),n:0};if(++p.rate.n>90)fail(429,'slow-down')}
 const clean=p=>({code:p.code,name:p.name,online:clock()-(p.seen||0)<90000});
 function view(s,uid){const p=s.profiles[uid],code=p.crew,c=code&&s.crews[code],w=week(clock()),r=c?.weeks?.[w]||{points:0,games:0};
  const sorted=Object.entries(s.crews).filter(([,v])=>Object.keys(v.members||{}).length).map(([key,v])=>({name:v.name,points:v.weeks?.[w]?.points||0,games:v.weeks?.[w]?.games||0,you:key===code,key})).sort((a,b)=>b.points-a.points||a.key.localeCompare(b.key));
  const row=([key,v])=>({name:v.name,online:clock()-(s.profiles[key]?.seen||0)<90000,owner:key===c.owner});
  return{code:p.code,name:p.name,friends:Object.keys(p.friends).filter(u=>mutual(s,uid,u)).map(u=>({...clean(s.profiles[u]),rival:Rivals.summary(s,uid,u)})),
   requests:Object.keys(p.requests).filter(u=>s.profiles[u]&&!p.blocked[u]&&!s.profiles[u].blocked?.[uid]).map(u=>({code:s.profiles[u].code,name:s.profiles[u].name})),
   invites:Object.entries(p.invites).filter(([u,v])=>mutual(s,uid,u)&&v.until>clock()).map(([u,v])=>({code:s.profiles[u].code,name:s.profiles[u].name,room:v.room,until:v.until})),
   crew:c?{code,name:c.name,owner:c.owner===uid,members:Object.entries(c.members).map(row),progress:{points:r.points,games:r.games,goal:20,contributed:!!r.members?.[uid]},badge:!!s.badges?.[uid]?.[w]}:null,
   week:w,leaderboard:sorted.slice(0,50).map(({key,...v},i)=>({...v,rank:i+1})),you:sorted.findIndex(v=>v.you)+1}
 }
 async function tx(uid,fn){let result;await db.ref('skylineV2').transaction(root=>{root??={};if(root.flags?.social!==true)fail(403,'social-disabled');const s=init(root);result=fn(root,s);return root});return result}
 function fields(b,allowed){if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!allowed.includes(k)))fail(400,'invalid-fields')}
 return{
  // From Rankings: the other player is known by their public entry, so no friend code changes hands. Same limits and rules
  // as a request by code. If they already asked, this accepts, because both want it.
  async link(uid,action,u,name,otherName){return tx(uid,(_root,s)=>{const p=profile(s,uid,name);rate(p);const other=s.profiles[u]||profile(s,u,otherName);for(const k of ['friends','requests','blocked','invites'])other[k]??={};
   if(action==='block'){for(const k of ['friends','requests','invites']){delete p[k][u];delete other[k][uid]}p.blocked[u]=true;return{state:'blocked'}}
   if(p.blocked[u]||other.blocked[uid])fail(404,'player-unavailable');if(mutual(s,uid,u))return{state:'friends'};if(Object.keys(p.friends).length>=100||Object.keys(other.requests).length>=20)fail(409,'friends-full');
   if(p.requests[u]){if(Object.keys(other.friends).length>=100)fail(409,'friends-full');p.friends[u]=other.friends[uid]=true;delete p.requests[u];delete other.requests[uid];return{state:'friends'}}
   other.requests[uid]=other.requests[uid]||clock();return{state:'sent'}})},
  // For the friends page: who is a mutual friend and who is asking. Reads only, and never creates a social profile.
  async friends(uid){let out={friends:[],requests:[]};await db.ref('skylineV2').transaction(root=>{out={friends:[],requests:[]};if(root?.flags?.social!==true)fail(403,'social-disabled');const s=root.social,p=s?.profiles?.[uid];
   if(p)out={friends:Object.keys(p.friends||{}).filter(u=>mutual(s,uid,u)).map(u=>({uid:u,...clean(s.profiles[u]),crew:s.crews?.[s.profiles[u].crew]?.name||null})),requests:Object.keys(p.requests||{}).filter(u=>s.profiles[u]&&!p.blocked?.[u]&&!s.profiles[u].blocked?.[uid]).map(u=>({code:s.profiles[u].code,name:s.profiles[u].name}))};return undefined});return out},
  async unblock(uid,list){return tx(uid,(_root,s)=>{for(const u of list)if(s.profiles[uid]?.blocked)delete s.profiles[uid].blocked[u]})},
  async view(token,b={}){const uid=await identity(token);fields(b,['name']);return tx(uid,(_root,s)=>{const p=profile(s,uid,b.name);rate(p);p.seen=clock();return view(s,uid)})},
  async act(token,b){const uid=await identity(token);fields(b,['action','code','room']);if(typeof b.action!=='string')fail(400,'invalid-action');
   return tx(uid,(root,s)=>{const p=profile(s,uid);rate(p);const action=b.action;
    const target=()=>{if(!CODE.test(b.code||''))fail(400,'invalid-code');const u=s.codes[b.code];if(!u||u===uid||!s.profiles[u])fail(404,'player-unavailable');return u};
    if(['request','accept','decline','remove','block','invite','acceptInvite','declineInvite'].includes(action)){
     const u=target(),other=profile(s,u);if(['request','accept','invite','acceptInvite'].includes(action)&&(p.blocked[u]||other.blocked[uid]))fail(404,'player-unavailable');
     if(action==='request'){if(!mutual(s,uid,u)){if(Object.keys(other.requests).length>=20||Object.keys(p.friends).length>=100)fail(409,'friends-full');other.requests[uid]=clock()}}
     if(action==='accept'){if(!p.requests[u])fail(409,'request-not-found');if(Object.keys(p.friends).length>=100||Object.keys(other.friends).length>=100)fail(409,'friends-full');p.friends[u]=other.friends[uid]=true;delete p.requests[u];delete other.requests[uid]}
     if(action==='decline')delete p.requests[u];
     if(action==='remove'||action==='block'){delete p.friends[u];delete other.friends[uid];delete p.requests[u];delete other.requests[uid];delete p.invites[u];delete other.invites[uid];if(action==='block')p.blocked[u]=true}
     if(action==='invite'){if(!mutual(s,uid,u))fail(403,'friends-only');const room=root.lc?.[b.room];if(!room||room.status!=='lobby'||!room.seats.some(v=>v.uid===uid))fail(409,'lobby-required');if(room.seats.length>=4)fail(409,'room-full');other.invites[uid]={room:b.room,until:clock()+600000}}
     if(action==='acceptInvite'){const inv=p.invites[u],room=inv&&root.lc?.[inv.room];if(!mutual(s,uid,u)||!inv||inv.until<=clock())fail(409,'invite-expired');if(!room||room.status!=='lobby'||!room.seats.some(v=>v.uid===u)||room.seats.length>=4)fail(409,'room-unavailable');delete p.invites[u];return{room:inv.room}}
     if(action==='declineInvite')delete p.invites[u];
    }else if(action==='createCrew'){if(p.crew)fail(409,'already-in-crew');let code;for(let i=0;i<8;i++){const c=newCode();if(!s.crews[c]){code=c;break}}if(!code)fail(503,'code-collision');
     s.crews[code]={name:'Skyline Crew '+code.slice(-4),owner:uid,created:clock(),members:{[uid]:{name:p.name,joined:clock()}},weeks:{}};p.crew=code;
    }else if(action==='joinCrew'){if(p.crew)fail(409,'already-in-crew');const c=CODE.test(b.code||'')&&s.crews[b.code];if(!c)fail(404,'crew-not-found');c.members??={};if(Object.keys(c.members).length>=20)fail(409,'crew-full');c.members[uid]={name:p.name,joined:clock()};if(!c.owner)c.owner=uid;p.crew=b.code;
    }else if(action==='leaveCrew'){const c=p.crew&&s.crews[p.crew];if(c){delete c.members[uid];if(c.owner===uid)c.owner=Object.keys(c.members).sort((a,b)=>c.members[a].joined-c.members[b].joined||a.localeCompare(b))[0]||null}delete p.crew;
    }else if(action==='claimCrew'){const c=p.crew&&s.crews[p.crew],w=week(clock()),r=c?.weeks?.[w];if(!r||r.games<20||!r.members?.[uid])fail(409,'goal-not-ready');s.badges??={};s.badges[uid]??={};s.badges[uid][w]='crew-city-builders';
    }else fail(400,'invalid-action');return view(s,uid)
   })}
 }
}
module.exports={createSocialService,contribute,week,nickname};
