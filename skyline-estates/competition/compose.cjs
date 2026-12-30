'use strict';
// Separate competition function. It never imports Apple, wallet or profile IAP.
const {Readable}=require('node:stream');
const crypto=require('node:crypto');
const {createAdmissionService,ServiceError,identityVerifier}=require('../security/service/admission.cjs');
const {createStartService}=require('../security/service/start-service.cjs');
const {createTurnService}=require('../security/service/turn-service.cjs');
const {createRollPlanService}=require('../security/service/roll-plans.cjs');
const {createGameViewService}=require('../security/service/game-view.cjs');
const {createOperationService}=require('../security/service/operation-service.cjs');
const {createHttpHandler}=require('../security/service/http.cjs');
const {createCompetitionService,settings,CITIES}=require('./service.cjs');
const {createLivingCityService}=require('./living-city-service.cjs');
const {createWeekendService}=require('./weekend-tournament.cjs');
const {createSocialService}=require('./social-service.cjs');
const {createEraseService}=require('./erase-service.cjs');
const {createRankingsService}=require('./rankings-service.cjs');
const TOKENS=['🚌','🛺','🏍️','🥁','🍲','🦅'],COLORS=['#f6c400','#ff5d73','#41c8ff','#6be38b','#c08bff','#ff9a3c'];
function composeCompetition({db,verifyIdToken,clock=Date.now,allowedOrigins=new Set(['https://p2rmy5ks88-design.github.io','capacitor://localhost','http://localhost','https://localhost']),randomBytes,operationLimit=30}){
 const options={db,verifyIdToken,clock,operationLimit,...(randomBytes?{randomBytes}:{})},competition=createCompetitionService(options),admission=createAdmissionService({...options,maxPlayers:2,invitationLifetimeMs:7*864e5});
 const original=admission.execute;admission.execute=async(token,action,b)=>{if(action==='create'){const city=b?.settings?.city;if(!CITIES.includes(city)||Object.keys(b.settings).length!==Object.keys(settings(city)).length||Object.entries(settings(city)).some(([k,v])=>b.settings[k]!==v))throw new ServiceError(400,'standard-settings-required')}return original(token,action,b)};
 const resolveRoster=(_root,room)=>Object.values(room.seats).sort((a,b)=>a.seat-b.seat).map((s,i)=>({uid:s.uid,name:s.name,tok:TOKENS[i],col:COLORS[i],ai:false,tl:1,fin:null,ch:null,estate:{}}));
 const start=createStartService({...options,resolveRoster}),originalStart=start.startGame;
 start.startGame=async(token,b)=>{const lobby=await start.readLobby(token,{code:b.code});if(lobby.seats.length!==2)throw new ServiceError(409,'exactly-two-players-required');return originalStart(token,b)};
 const gameServices={start,turns:createTurnService(options),plans:createRollPlanService(options),views:createGameViewService(options),operations:createOperationService(options)};
 const gameHandler=createHttpHandler(admission,{allowedOrigins,gameServices});
 const livingCity=createLivingCityService({db,verifyIdToken,clock});
 const weekend=createWeekendService({db,verifyIdToken,clock}),social=createSocialService({db,verifyIdToken,clock});
 livingCity.socialView=(t,b)=>social.view(t,b);livingCity.socialAct=(t,b)=>social.act(t,b);
 const rankings=createRankingsService({db,verifyIdToken,social,clock}),rankingRoutes={'/v3/rankings/view':'view','/v3/rankings/join':'join','/v3/rankings/ping':'ping','/v3/rankings/leave':'leave','/v3/rankings/friend':'friend','/v3/rankings/block':'block','/v3/rankings/unblock':'unblock','/v3/rankings/report':'report','/v3/rankings/friends':'friends','/v3/rankings/card':'card','/v3/rankings/share':'share','/v3/rankings/unshare':'unshare'};
 const eraser=createEraseService({db,verifyIdToken,clock});livingCity.eraseAccount=(t,b)=>eraser.erase(t,b);
 livingCity.weekendView=(t,b)=>weekend.view(t,b);livingCity.weekendClaim=(t,b)=>weekend.claim(t,b);
 const verifyIdentity=identityVerifier(verifyIdToken);
 async function limitV3(token){const uid=await verifyIdentity(token),key=crypto.createHash('sha256').update(uid).digest('hex'),at=clock();let denied=false;
  await db.ref('skylineV2').transaction(root=>{denied=false;root??={};root.v3Rate??={};for(const [k,v] of Object.entries(root.v3Rate))if(at-v.at>864e5)delete root.v3Rate[k];const old=root.v3Rate[key],r=old&&at-old.at<60000?old:{at,n:0};if(r.n>=600){denied=true;return root}root.v3Rate[key]={at:r.at,n:r.n+1};return root});if(denied)throw new ServiceError(429,'slow-down')}
 const lcRoutes={'/v3/account/erase':'eraseAccount','/v3/social/view':'socialView','/v3/social/act':'socialAct','/v3/weekend/view':'weekendView','/v3/weekend/claim':'weekendClaim','/v3/lc/create':'create','/v3/lc/join':'join','/v3/lc/start':'start','/v3/lc/act':'act','/v3/lc/state':'state','/v3/lc/me':'me','/v3/lc/audit':'audit','/v3/lc/timeout':'timeout','/v3/lc/queue':'queue','/v3/lc/queue-cancel':'queueCancel','/v3/duel/me':'duelMe','/v3/duel/leaderboard':'duelBoard','/v3/duel/claim':'duelClaim'};
 const routes={'/v1/competition/me':'getProfile','/v1/competition/profile':'updateProfile','/v1/competition/ingest':'ingest','/v1/competition/rankings':'rankings','/v1/competition/community':'community','/v1/competition/project/claim':'claimProject'};
 async function handler(req,res){
  const path=(req.url||'/').split('?')[0].replace(/^\/skylineCompetition(?=\/)/,'');
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const origin=req.headers.origin;if(origin&&!allowedOrigins.has(origin))return res.writeHead(403).end();if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin')}
  if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET, POST');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');return res.writeHead(204).end()}
  const send=(status,data)=>res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(data));
  if(req.method==='GET'&&path==='/v1/competition/capabilities'){const cap=competition.capabilities();try{const lc=await livingCity.capabilities();cap.rulesets={...cap.rulesets,livingCity:{...cap.rulesets.livingCity,...lc.livingCity}}}catch{}try{const sc=await livingCity.seasonContent();if(sc)cap.seasonContent=sc}catch{}try{const ib=await livingCity.inbox();if(ib)cap.inbox=ib}catch{}return send(200,cap)}
  if(req.method==='POST'&&(lcRoutes[path]||rankingRoutes[path])){try{
   if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw new ServiceError(415,'json-required');
   let body;if(req.body&&typeof req.body==='object')body=req.body;else{let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>8192)throw new ServiceError(413,'body-too-large')}try{body=JSON.parse(raw)}catch{throw new ServiceError(400,'invalid-json')}}
   if(Buffer.byteLength(JSON.stringify(body))>8192)throw new ServiceError(413,'body-too-large');const token=/^Bearer ([^\s]+)$/.exec(req.headers.authorization||'')?.[1]||'';
   if(rankingRoutes[path])return send(200,await rankings[rankingRoutes[path]](token,body)); // own limit and own store: never touches the live games
   await limitV3(token);return send(200,await livingCity[lcRoutes[path]](token,body));
  }catch(e){return send(e instanceof ServiceError?e.status:503,{error:e instanceof ServiceError?e.code:'temporarily-unavailable'})}}
  if(req.method==='POST'&&routes[path]){try{
   if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw new ServiceError(415,'json-required');
   let body;if(req.body&&typeof req.body==='object')body=req.body;else{let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>8192)throw new ServiceError(413,'body-too-large')}try{body=JSON.parse(raw)}catch{throw new ServiceError(400,'invalid-json')}}
   if(Buffer.byteLength(JSON.stringify(body))>8192)throw new ServiceError(413,'body-too-large');const token=/^Bearer ([^\s]+)$/.exec(req.headers.authorization||'')?.[1]||'';
   return send(200,await competition[routes[path]](token,body));
  }catch(e){return send(e instanceof ServiceError?e.status:503,{error:e instanceof ServiceError?e.code:'temporarily-unavailable'})}}
  // Cloud Functions parses request bodies before the framework-independent
  // audited HTTP handler sees them. Recreate its bounded input stream exactly.
  if(req.body&&typeof req.body==='object'){const raw=Buffer.from(JSON.stringify(req.body));if(raw.length>8192)return send(413,{error:'body-too-large'});const stream=Readable.from([raw]);Object.assign(stream,{headers:req.headers,url:path,method:req.method,socket:req.socket});return gameHandler(stream,res)}
  req.url=path;return gameHandler(req,res);
 }
 return {handler,competition,admission,livingCity,...gameServices};
}
module.exports={composeCompetition};
