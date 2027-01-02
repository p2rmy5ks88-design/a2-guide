'use strict';
// Rankings on Home (owner request 27 Dec 2026): players who choose to appear, by level, plus who played this week.
// For fun only: the level comes from the player's own game, so nothing here pays a reward or touches Leagues.
// Own database root, so opening the list or saying "I played today" never rewrites the live games in skylineV2.
//   m/<uid>  {id,name,xp,tok,tl,ch,seen,since}   people who joined (removed when they leave or delete the account)
//   c/<uid>  a player's own profile card (token, trophies, wins, Career, collection, estate), shown to their mutual friends, and to everyone only with all: true
//   b/<uid>/<other>  blocks      r/<target>/<reporter>  {why,name,at}      ban/<uid> true (owner, by hand)
//   off true (owner, by hand) switches the feature off
const crypto=require('node:crypto');
const {ServiceError}=require('../security/service/admission.cjs');
const {nickname}=require('./nickname.cjs');
// The consent text says "whether you played this week", so that is all others ever learn about when someone plays.
const ROOT='skylineCommunity',DAY=864e5,WEEK=7*DAY,KEEP=180*DAY,TOP=100,MAX_XP=6e6,NAME_REPORTS=3,PER_MINUTE=40,MAX_LINKS=200;
const ID=/^[a-f0-9]{12}$/,CH=/^avatar_(0[1-9]|1\d|2[0-5])$/,TOK=/^[\p{Extended_Pictographic}\u200d\ufe0f]{1,8}$/u,WHY=['name','cheat','other'];
const fail=(s,c)=>{throw new ServiceError(s,c)},level=xp=>Math.floor((1+Math.sqrt(1+xp/37.5))/2);
function fields(b,allowed){if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!allowed.includes(k)))fail(400,'invalid-fields')}
function card(b){const {xp,tok,tl,ch}=b;if(!Number.isSafeInteger(xp)||xp<0||typeof tok!=='string'||!TOK.test(tok)||!Number.isInteger(tl)||tl<1||tl>6||!CH.test(ch||''))fail(400,'invalid-card');return{name:nickname(b.name),xp:Math.min(xp,MAX_XP),tok,tl,ch}}
// The profile a player shares with friends. Counts and known item ids only, each within the game's own limits.
const COUNTS={wins:1e6,games:1e6,p:200,g:200,s:200,b:200,aw:200,dice:60,fin:60,surr:60,lands:40},LATER={on:1e6,ow:1e6,cw:20,ms:2000,evo:255,bd:3},SLUG=/^[a-z0-9_-]{1,40}$/i,FRAME=/^(c:)?[a-z0-9_-]{1,40}$/;
function profile(b){const out=card(b);if(b.fx!=null){if(typeof b.fx!=='string'||!TOK.test(b.fx))fail(400,'invalid-card');out.fx=b.fx}
 if(b.fr!=null){if(typeof b.fr!=='string'||!FRAME.test(b.fr))fail(400,'invalid-card');out.fr=b.fr}
 for(const [k,max] of Object.entries(COUNTS)){if(!Number.isSafeInteger(b[k])||b[k]<0||b[k]>max)fail(400,'invalid-card');out[k]=b[k]}
 if(!Array.isArray(b.toks)||b.toks.length>40||!Array.isArray(b.best)||b.best.length>6)fail(400,'invalid-card');
 out.toks=b.toks.map(t=>{if(!Array.isArray(t)||t.length!==2||typeof t[0]!=='string'||!TOK.test(t[0])||!Number.isInteger(t[1])||t[1]<1||t[1]>6)fail(400,'invalid-card');return[t[0],t[1]]});
 out.best=b.best.map(x=>{if(typeof x!=='string'||!SLUG.test(x))fail(400,'invalid-card');return x});
 // Online games finished and won, and Career boards won: newer parts, so older apps may leave them out.
 for(const [k,max] of Object.entries(LATER))if(b[k]!=null){if(!Number.isSafeInteger(b[k])||b[k]<0||b[k]>max)fail(400,'invalid-card');out[k]=b[k]}if((out.ow||0)>(out.on||0))fail(400,'invalid-card');
 // Estate: one rarity (0 = not collected) and one mastery level for each of the 22 streets.
 if(b.est!=null){fields(b.est,['l','m']);const row=(a,max)=>{if(!Array.isArray(a)||a.length!==22||a.some(n=>!Number.isInteger(n)||n<0||n>max))fail(400,'invalid-card');return[...a]};out.est={l:row(b.est.l,5),m:row(b.est.m,3)}}
 return out}
const PROFILE_KEYS=['name','xp','tok','tl','ch','fx','fr','est','toks','best',...Object.keys(COUNTS),...Object.keys(LATER)];
// Everything about one person, for account removal: their entry, their blocks and reports, and those that name them.
function forget(root,uid){if(!root)return root;for(const k of ['m','c','b','r','ban'])if(root[k])delete root[k][uid];for(const k of ['b','r'])for(const list of Object.values(root[k]||{}))if(list&&typeof list==='object')delete list[uid];return root}
function createRankingsService({db,verifyIdToken,social,clock=Date.now,randomBytes=crypto.randomBytes}){
 const hits=new Map();
 async function who(token,{account=true}={}){if(typeof token!=='string'||!token||token.length>8192)fail(401,'unauthenticated');let c;try{c=await verifyIdToken(token,true)}catch{fail(401,'unauthenticated')}
  const uid=c?.uid||'';if(!/^[A-Za-z0-9_-]{1,128}$/.test(uid)||['__proto__','prototype','constructor'].includes(uid))fail(403,'unsupported-identity');
  const guest=c.firebase?.sign_in_provider==='anonymous';if(guest&&account)fail(403,'account-required');
  const at=clock(),h=hits.get(uid);if(hits.size>5000)hits.clear();if(!h||at-h.at>=60000)hits.set(uid,{at,n:1});else if(++h.n>PER_MINUTE)fail(429,'slow-down');return uid}
 async function tx(fn){let out;await db.ref(ROOT).transaction(root=>{const before=root;root=root?{...root}:{};if(root.off===true)fail(403,'rankings-off');const r={value:null,write:false};r.value=fn(root,()=>{r.write=true});out=r.value;return r.write?root:before===null?undefined:before});return out}
 const blocked=(root,a,b)=>!!(root.b?.[a]?.[b]||root.b?.[b]?.[a]);
 const shown=(root,uid,p)=>Object.values(root.r?.[uid]||{}).filter(r=>r.why==='name'&&r.name===p.name).length>=NAME_REPORTS?'Player':p.name;
 const all=root=>Object.entries(root.m||{}).filter(([u,p])=>!root.ban?.[u]&&clock()-p.seen<KEEP).sort((a,b)=>b[1].xp-a[1].xp||a[1].since-b[1].since||a[0].localeCompare(b[0]));
 const recent=(list)=>list.filter(([,p])=>clock()-p.seen<WEEK);
 const mine=(root,uid,list=all(root))=>{const i=list.findIndex(([u])=>u===uid);return{joined:i>=0,...(i>=0?{rank:i+1,level:level(list[i][1].xp)}:{}),total:list.length,blocked:Object.keys(root.b?.[uid]||{}).length,sharing:!!root.c?.[uid],everyone:root.c?.[uid]?.all===true}};
 const shared=c=>{const{xp,at,all,...rest}=c;return{...rest,level:level(xp)}};
 const byId=(root,id)=>{if(!ID.test(id||''))fail(400,'invalid-code');const e=Object.entries(root.m||{}).find(([,p])=>p.id===id);if(!e||root.ban?.[e[0]])fail(404,'player-unavailable');return e};
 const prune=root=>{for(const [u,p] of Object.entries(root.m||{}))if(clock()-p.seen>=KEEP)delete root.m[u]};
 return{
  async view(token,b={}){const uid=await who(token,{account:false});fields(b,[]);return tx(root=>{const list=all(root),row=([u,p],i)=>({id:p.id,name:shown(root,u,p),level:level(p.xp),tok:p.tok,tl:p.tl,ch:p.ch,rank:i+1,week:clock()-p.seen<WEEK,you:u===uid});
   const ranked=list.map((e,i)=>({u:e[0],seen:e[1].seen,row:row(e,i)})),visible=ranked.filter(e=>e.u===uid||!blocked(root,uid,e.u));
   return{you:mine(root,uid,list),mine:ranked.find(e=>e.u===uid)?.row||null,week:recent(list).length,levels:visible.slice(0,TOP).map(e=>e.row),active:visible.filter(e=>e.row.week).slice(0,TOP).map(e=>e.row)}})},
  async join(token,b){const uid=await who(token);fields(b,['name','xp','tok','tl','ch']);const c=card(b);return tx((root,write)=>{if(root.ban?.[uid])fail(403,'not-available');prune(root);root.m??={};const old=root.m[uid];let id=old?.id;
    if(!id){const used=new Set(Object.values(root.m).map(p=>p.id));for(let i=0;i<8&&!id;i++){const n=randomBytes(6).toString('hex');if(!used.has(n))id=n}if(!id)fail(503,'code-collision')}
    root.m[uid]={...c,id,seen:clock(),since:old?.since||clock()};write();return mine(root,uid)})},
  // "I'm playing": only for people who joined, and stored at most once an hour unless their card changed.
  async ping(token,b){const uid=await who(token);fields(b,['name','xp','tok','tl','ch']);const c=card(b);return tx((root,write)=>{const old=root.m?.[uid];if(old&&(clock()-old.seen>=36e5||Object.keys(c).some(k=>c[k]!==old[k]))){root.m[uid]={...old,...c,seen:clock()};write()}return mine(root,uid)})},
  async leave(token,b={}){const uid=await who(token);fields(b,[]);return tx((root,write)=>{if(root.m?.[uid]){delete root.m[uid];write()}return mine(root,uid)})},
  async friend(token,b){const uid=await who(token);fields(b,['id','name']);const name=nickname(b.name);const [other,p]=await tx(root=>{const e=byId(root,b.id);if(e[0]===uid||blocked(root,uid,e[0]))fail(404,'player-unavailable');return e});return social.link(uid,'request',other,name,p.name)},
  // Friends: your list, their shared cards, and open requests. A card appears only while you are mutual friends.
  async friends(token,b={}){const uid=await who(token,{account:false});fields(b,[]);const s=await social.friends(uid);return tx(root=>({sharing:!!root.c?.[uid],everyone:root.c?.[uid]?.all===true,requests:s.requests,friends:s.friends.map(({uid:u,...f})=>{const c=root.c?.[u];if(!c||blocked(root,uid,u))return{...f,card:null};return{...f,card:shared(c)}})}))},
  // One player's card, opened from the list. Friends-only cards stay with friends: everyone else gets null and sees just
  // what the list already shows. Opening it to everyone is that player's own, separate choice (all: true in share).
  async card(token,b){const uid=await who(token,{account:false});fields(b,['id']);const find=root=>{const e=byId(root,b.id);if(blocked(root,uid,e[0]))fail(404,'player-unavailable');const c=root.c?.[e[0]];return{u:e[0],open:c?.all===true||e[0]===uid,card:c?{...shared(c),name:shown(root,e[0],e[1])}:null}};
   const r=await tx(find);if(!r.card||r.open)return{card:r.card};const s=await social.friends(uid);return{card:s.friends.some(f=>f.uid===r.u)?r.card:null}},
  // Sharing starts only when this account says so itself (opt: true). A call without it may refresh a card that is already
  // shared, never create one: app 1.0.5 can still carry the "yes" of another account that used the same device.
  async share(token,b){const uid=await who(token);fields(b,[...PROFILE_KEYS,'opt','all']);if(b.opt!=null&&b.opt!==true||b.all!=null&&(b.all!==true||b.opt!==true))fail(400,'invalid-card');const{opt,all,...sent}=b,c=profile(sent);return tx((root,write)=>{const old=root.c?.[uid];if(!opt&&!old)return{sharing:false,everyone:false};const everyone=opt?all===true:old.all===true;(root.c??={})[uid]={...c,...(everyone?{all:true}:{}),at:clock()};write();return{sharing:true,everyone}})},
  async unshare(token,b={}){const uid=await who(token);fields(b,[]);return tx((root,write)=>{if(root.c?.[uid]){delete root.c[uid];write()}return{sharing:false,everyone:false}})},
  async block(token,b){const uid=await who(token);fields(b,['id','name']);const name=nickname(b.name);const e=await tx((root,write)=>{const e=byId(root,b.id);if(e[0]===uid)fail(404,'player-unavailable');const list=(root.b??={})[uid]??={};if(!list[e[0]]&&Object.keys(list).length>=MAX_LINKS)fail(409,'list-full');list[e[0]]=true;write();return e});
   try{await social.link(uid,'block',e[0],name,e[1].name)}catch(x){if(!(x instanceof ServiceError)||x.code!=='social-disabled')throw x}return{blocked:true}},
  async unblock(token,b={}){const uid=await who(token);fields(b,[]);const list=await tx((root,write)=>{const l=Object.keys(root.b?.[uid]||{});if(l.length){delete root.b[uid];write()}return l});if(list.length)try{await social.unblock(uid,list)}catch(x){if(!(x instanceof ServiceError)||x.code!=='social-disabled')throw x}return{blocked:0}},
  async report(token,b){const uid=await who(token);fields(b,['id','why']);if(!WHY.includes(b.why))fail(400,'invalid-fields');return tx((root,write)=>{const [u,p]=byId(root,b.id);if(u===uid)fail(404,'player-unavailable');root.r??={};const mineCount=Object.values(root.r).filter(l=>l?.[uid]).length;if(!root.r[u]?.[uid]&&mineCount>=MAX_LINKS)fail(409,'list-full');(root.r[u]??={})[uid]={why:b.why,name:p.name,at:clock()};write();return{reported:true}})}
 }
}
module.exports={createRankingsService,forget,level,ROOT,NAME_REPORTS};
