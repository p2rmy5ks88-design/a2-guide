/* Connects the game's local save (PREF) to the unified cloud profile and the
   App Store. Does nothing unless window.SKYLINE_CLOUD.enabled is true.
   Mapping rules match security/UNIFIED-PROFILE-DESIGN.md. */
(function(){
'use strict';
const CFG=window.SKYLINE_CLOUD||{},Engine=window.SkylineCloudEngine;
const KINDS=['tok','fin','dice','surr','country','city','frame','char','roof'],ID=/^[a-z0-9_-]{1,40}$/i,KEY=/^[a-z0-9_.:-]{1,64}$/i;
const STAT_KEYS=['wins','games','deals','quiz','onlineGames','onlineWins','streakBest','auctions','cards'];
const n=v=>Number.isSafeInteger(v)&&v>=0?v:0,keys=o=>Object.keys(o||{}).filter(k=>KEY.test(k));
function bag(src,valid=KEY){const o={};for(const [k,v] of Object.entries(src||{}))if(valid.test(k)&&Number.isSafeInteger(v)&&v>=0)o[k]=v;return o}
// ---------- tokens
// Tokens are stored under their emoji, which the profile's own token fields refuse, so until 30 Dec 2026 they never
// reached the account and every sync removed the ones a player owned. They now travel by plain name in the profile's
// 'contract' values (highest wins; the deployed server accepts them and older apps ignore them):
//   t.<name>.u owned   .l level   .w wins   .x XP   .g matches   .k its own badge task
const TOK=typeof TOK_SLUG==='object'?TOK_SLUG:{},TOK_OF=Object.fromEntries(Object.entries(TOK).map(([t,s])=>[s,t]));
function packTokens(){const P=PREF,o={},put=(s,k,v)=>{if(n(v)>0)o['t.'+s+'.'+k]=n(v)};
 for(const [t,s] of Object.entries(TOK)){const m=P.tokenMastery?.tokens?.[t];put(s,'u',P.inv?.tok?.[t]?1:0);if(n(P.tokLv?.[t])>1)put(s,'l',Math.min(6,P.tokLv[t]));put(s,'w',P.tokWins?.[t]);put(s,'x',m?.xp);put(s,'g',m?.games);put(s,'k',P.tokBadge?.[t])}return o}
function unpackTokens(vals,now){const P=PREF;for(const [key,v0] of Object.entries(vals||{})){const [a,s,k,x]=key.split('.'),t=Object.hasOwn(TOK_OF,s||'')?TOK_OF[s]:null,v=n(v0);if(a!=='t'||!t||x!==undefined||!v)continue;const up=(o,f)=>{if(!(n(o[f])>=v))o[f]=v};
  if(k==='u')(P.inv.tok||={})[t]||=now;else if(k==='l'){if(v<=6)up(P.tokLv||={},t)}else if(k==='w')up(P.tokWins||={},t);else if(k==='k')up(P.tokBadge||={},t);
  else if(k==='x'||k==='g'){if(P.tokenMastery?.version!==1)P.tokenMastery={version:1,tokens:{},receipts:{}};up(((P.tokenMastery.tokens||={})[t]||={}),k==='x'?'xp':'games')}}}
// Gives back tokens an earlier sync removed: from the device backup made when this progress moved to the account, from the
// holiday reward receipt, and wherever the token still carries levels, wins or matches of its own.
function restoreTokens(){const P=PREF;if(P.tokBack===1)return;const have=(P.inv||={}).tok||={},now=Date.now(),give=t=>{if(TOK[t]&&!have[t]&&typeof TOKENS!=='undefined'&&!TOKENS.includes(t))have[t]=now};
 try{const list=backups();if(!list.some(b=>b.reason!=='moved-to-account'))for(const b of list){const old=JSON.parse(localStorage.getItem(b.key)).prefs||{};Object.keys(old.inv?.tok||{}).forEach(give)}}catch(e){}
 if(P.hol?.claimed?.includes?.(9))give('🎆');
 for(const t of Object.keys(TOK))if(n(P.tokLv?.[t])>1||n(P.tokWins?.[t])||n(P.tokenMastery?.tokens?.[t]?.games)||P.forge?.fused?.[t])give(t);
 P.tokBack=1}
// ---------- PREF <-> normalized cloud state
function extract(){
 const P=PREF,S=P.season||null,items={},max={},flags={},eq={};
 for(const k of KINDS)items[k]=Object.keys(P.inv?.[k]||{}).filter(id=>ID.test(id));
 max.tokLv=bag(P.tokLv,ID);max.tokWins=bag(P.tokWins,ID);
 const tm=P.tokenMastery?.tokens||{};max.tokXp={};max.tokGames={};for(const [t,r] of Object.entries(tm))if(ID.test(t)){if(n(r?.xp))max.tokXp[t]=n(r.xp);if(n(r?.games))max.tokGames[t]=n(r.games)}
 max.stat={};for(const k of STAT_KEYS)if(n(P.stats?.[k]))max.stat[k]=n(P.stats[k]);
 max.league={best:n(P.leagueBest)};
 if(S&&Number.isSafeInteger(S.n)){max.sxp={[String(S.n)]:n(S.sxp)};flags.sf=keys(S.cf).map(t=>S.n+'.'+t);flags.sp=keys(S.cp).map(t=>S.n+'.'+t);flags.pass=S.prem?[String(S.n)]:[]}
 try{const st=window.SkylineBuildingMastery?.pack();if(st&&Object.keys(st).length)max.contract=bag(st)}catch(e){} // streets: rarity, mastery and claimed rewards
 {const t=packTokens();if(Object.keys(t).length)max.contract={...max.contract,...bag(t)}}
 flags.ach=keys(P.ach);flags.champ=keys(P.champ);flags.cach=[];for(const [c,b] of Object.entries(P.cach||{}))if(ID.test(c))for(const id of keys(b))flags.cach.push(c+'.'+id);
 flags.camp=keys(P.spot?.flags); // City Spotlight receipts and claims: a union never double counts
 eq.tok=ID.test(P.tok||'')?P.tok:null;for(const s of ['fin','dice','surr','frame','char','roof'])eq[s]=ID.test(P.eq?.[s]||'')?P.eq[s]:null;
 return{coins:Math.max(0,Math.round(P.coins||0)),xp:Math.max(0,Math.round(P.xp||0)),items,max,flags,eq};
}
function apply(t,{debt=0}={}){
 const P=PREF,now=Date.now();
 P.coins=t.coins;P.xp=t.xp;P.cloudDebt=debt||0;
 for(const k of KINDS){const old=P.inv[k]||{};P.inv[k]={...(k==='tok'?old:{}),...Object.fromEntries((t.items[k]||[]).map(id=>[id,old[id]||now]))}}
 const raise=(obj,vals)=>{for(const [k,v] of Object.entries(vals||{}))if(!((obj[k]||0)>=v))obj[k]=v};
 P.tokLv=P.tokLv||{};raise(P.tokLv,t.max.tokLv);P.tokWins=P.tokWins||{};raise(P.tokWins,t.max.tokWins);
 if(t.max.tokXp||t.max.tokGames){P.tokenMastery=P.tokenMastery&&P.tokenMastery.version===1?P.tokenMastery:{version:1,tokens:{},receipts:{}};P.tokenMastery.tokens||={};
  for(const [tk,v] of Object.entries(t.max.tokXp||{})){const r=P.tokenMastery.tokens[tk]||={};if(!((r.xp||0)>=v))r.xp=v}
  for(const [tk,v] of Object.entries(t.max.tokGames||{})){const r=P.tokenMastery.tokens[tk]||={};if(!((r.games||0)>=v))r.games=v}}
 P.stats=P.stats||{};raise(P.stats,t.max.stat);if((t.max.league?.best||0)>(P.leagueBest||0))P.leagueBest=t.max.league.best;
 try{window.SkylineBuildingMastery?.unpack(t.max.contract)}catch(e){console.warn('Streets from the account',e)}
 unpackTokens(t.max.contract,now);
 const S=P.season;if(S&&Number.isSafeInteger(S.n)){const sn=String(S.n);if((t.max.sxp?.[sn]||0)>(S.sxp||0))S.sxp=t.max.sxp[sn];S.cf=S.cf||{};S.cp=S.cp||{};
  for(const f of t.flags.sf||[]){const [a,b]=f.split('.');if(a===sn&&!S.cf[b])S.cf[b]=now}for(const f of t.flags.sp||[]){const [a,b]=f.split('.');if(a===sn&&!S.cp[b])S.cp[b]=now}if((t.flags.pass||[]).includes(sn))S.prem=true}
 P.ach=P.ach||{};for(const id of t.flags.ach||[])P.ach[id]=P.ach[id]||now;P.champ=P.champ||{};for(const id of t.flags.champ||[])P.champ[id]=P.champ[id]||now;
 P.cach=P.cach||{};for(const f of t.flags.cach||[]){const i=f.indexOf('.'),c=f.slice(0,i),id=f.slice(i+1);(P.cach[c]=P.cach[c]||{})[id]=P.cach[c][id]||now}
 P.spot=P.spot&&typeof P.spot==='object'?P.spot:{};P.spot.flags=P.spot.flags||{};for(const id of t.flags.camp||[])P.spot.flags[id]=P.spot.flags[id]||now;
 if('tok' in t.eq&&t.eq.tok)P.tok=t.eq.tok;P.eq=P.eq||{};for(const s of ['fin','dice','surr','frame','char','roof'])if(s in t.eq)P.eq[s]=t.eq[s];
 try{pruneRetiredBoards()}catch(e){}rawSave();try{refreshCoins();railProfile();if(typeof applyDiceSkin==='function')applyDiceSkin()}catch(e){}
}
const BACKUP='skylinePrefs.backup.';
function backups(){const out=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(BACKUP))try{const v=JSON.parse(localStorage.getItem(k));out.push({key:k,at:v.at,reason:v.reason,coins:v.prefs?.coins||0,xp:v.prefs?.xp||0})}catch(e){}}return out.sort((a,b)=>b.at-a.at)}
function backup(reason){try{const at=Date.now();localStorage.setItem(BACKUP+at,JSON.stringify({at,reason,prefs:PREF}));for(const old of backups().slice(3))localStorage.removeItem(old.key)}catch(e){toast('Could not save a device backup. Check device storage.');throw Object.assign(Error('storage-unavailable'),{code:'storage-unavailable'})}}
let origSave=null;const rawSave=()=>(origSave||savePref)();
// Put the player's own device save back after a test account (newest backup with that reason).
// With no backup, synced values are cleared so test coins never stay on the device.
function restoreDevice(reason){
 const b=backups().find(x=>x.reason===reason);let prefs=null;
 if(b)try{prefs=JSON.parse(localStorage.getItem(b.key)).prefs}catch(e){}
 if(!prefs){prefs={...PREF,coins:0,xp:0,inv:{},tokLv:{},tokWins:{},tokenMastery:undefined,spot:{flags:{}}}}
 try{activateLocalPrefs(prefs)}catch(e){toast('Your device save could not be restored. No progress was replaced.');throw e}
 toast('Signed out of the test account. Your own progress is back.');setTimeout(()=>location.reload(),900);
}
// Keep memory and disk identical before a reload: the game's visibility handler
// saves PREF as iOS backgrounds the old page. Persist the sync pause in that same
// write, so account persistence cannot immediately replace the restored save.
function activateLocalPrefs(prefs){
 const next={...prefs,cloudOwner:'local-device-backup',cloudLocalOnly:true},wasPaused=engine.status().localOnly;
 engine.pause();
 try{localStorage.setItem(PKEY,JSON.stringify(next))}catch(e){if(!wasPaused)engine.resume();throw e}
 for(const k of Object.keys(PREF))if(!(k in next))delete PREF[k];
 Object.assign(PREF,next);try{pruneRetiredBoards()}catch(e){}
}
function exportSave(){
 const data=JSON.stringify({app:'skyline-estates',exportedAt:new Date().toISOString(),prefs:PREF},null,1),name='skyline-save-'+new Date().toISOString().slice(0,10)+'.json';
 const done=m=>toast(m);
 try{const f=new File([data],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f],title:'Skyline Estates save'}).then(()=>done('Save copy shared.')).catch(()=>{})}catch(e){}
 if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(data).then(()=>done('Save copied. Paste it into Notes or Files to keep it.')).catch(()=>done('Could not copy the save.'));
 done('Sharing isn\u2019t available here.');
}
// ---------- HTTPS client (errors carry {status, code}; no secrets)
function http(){const base=String(CFG.service||'').replace(/\/$/,'');return{async request(method,path,body,token){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);
 try{const r=await fetch(base+path,{method,signal:ctl.signal,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  const value=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error(value.error||'unavailable'),{status:r.status,code:value.error||'unavailable'});return value}
 finally{clearTimeout(timer)}}}}
// ---------- player prompts (game modal; the account dialog is closed first so it can't cover them)
const nf=v=>Math.round(v||0).toLocaleString('en-US');
async function ask(kind,profile){
 try{window.SkylineAccounts?.close?.()}catch(e){}
 const here=extract();
 if(kind==='first')return modal({html:`<div class="mh">Save your progress to your account?</div><div class="mtxt">Your coins (up to 1,000,000), XP and collection on this device move to your account, so they stay safe and follow you to your other devices. A full copy of this device's save is kept on this device.</div>`,btns:[{k:'import',label:'Move my progress',primary:true},{k:null,label:'Not now'}]});
 if(kind==='merge')return modal({html:`<div class="mh">Your account already has progress</div><div class="mtxt">Account: <b>${nf(profile.coins)}</b> coins, <b>${nf(profile.xp)}</b> XP.<br>This device: <b>${nf(here.coins)}</b> coins, <b>${nf(here.xp)}</b> XP.<br><br>You can add this device's collection to your account; the higher XP and token levels are kept. This device's coins are <b>not</b> added, because a balance can only live in one place. They stay in a saved backup on this device.</div>`,btns:[{k:'import',label:"Add this device's collection",primary:true},{k:'cloud-only',label:'Use my account progress only'},{k:null,label:'Not now'}]});
 if(kind==='tester')return modal({html:`<div class="mh">Test account</div><div class="mtxt">This is a test account for checking purchases and cloud saves. Your own progress on this device is <b>not</b> added to it. It's saved on this device and comes back automatically when you sign out of the test account.</div>`,btns:[{k:'cloud-only',label:'Use test account',primary:true},{k:null,label:'Cancel'}]});
 return modal({html:`<div class="mh">This device is linked to another account</div><div class="mtxt">This device's progress belongs to the account you used before, so it can't be added to this one. Use this account's progress here? The current save is kept as a backup on this device, and your other account is not changed.</div>`,btns:[{k:'cloud-only',label:'Use this account',primary:true},{k:null,label:'Not now'}]});
}
const NOTES={'daily-coin-limit':'Daily cloud earning limit reached. Extra coins earned today were not added to your account.','daily-xp-limit':'Daily cloud XP limit reached.','promo-used':'That promo code was already used on your account.','promo-expired':'That promo code has expired.','promo-invalid':'That promo code could not be confirmed by the server.','insufficient-coins':'Your account balance was lower than this device showed. Your balance has been corrected.','refund-deficit':'A refunded purchase left your account below zero. New coins pay that back first.','device-coins-kept-locally':"This device's coins stay in its backup.",'device-coins-above-limit-kept-locally':'Coins above 1,000,000 stay in this device’s backup.','item-limit':'Your collection is full.'};
function notify(kind,detail){
 if(kind==='note'&&NOTES[detail])toast(NOTES[detail]);
 else if(kind==='migrated')toast(detail.mode==='first'?'Your progress is now saved to your account.':'Your account progress is now on this device.');
 else if(kind==='account-removed')toast('This account was removed. Your progress stays on this device.');
 else if(kind==='dropped')toast('One change could not be saved to your account.');
 else if(kind==='error'&&detail==='persistent-account-required')toast('Verify your email address to use cloud saves.');
 else if((kind==='error'||kind==='dropped')&&detail==='test-account-retired')toast('This is a closed test account. Its test coins can’t be used. Sign in with your own account.');
 status.last=kind+(detail?':'+(typeof detail==='string'?detail:''):'');
}
const status={last:''};
// ---------- start
if(!CFG.enabled||!Engine||typeof PREF==='undefined')return;
if(['private-testing','ios-release'].includes(CFG.channel)&&!(window.Capacitor?.isNativePlatform?.()&&window.Capacitor.getPlatform?.()==='ios'))return;
const engine=Engine.createCloudProfile({storage:localStorage,http:http(),account:()=>window.SkylineAccounts?.player?.()||null,
 adapter:{extract,apply,backup,owner:()=>PREF.cloudOwner||null,localOnly:()=>PREF.cloudLocalOnly===true,setOwner:v=>{
  // A different account takes over this device (its full backup is already made): tokens and streets must not mix.
  if(v&&PREF.cloudOwner&&PREF.cloudOwner!==v&&PREF.cloudOwner!=='local-device-backup'){PREF.inv.tok={};PREF.tokLv={};PREF.tokWins={};delete PREF.tokenMastery;delete PREF.forge;delete PREF.tokBadge;window.SkylineBuildingMastery?.clear()}
  PREF.cloudOwner=v||undefined;rawSave()},restoreDevice},ask,notify});
try{restoreTokens()}catch(e){console.warn('Tokens',e)}
let tick=null;const later=()=>{clearTimeout(tick);tick=setTimeout(()=>engine.capture(),0)};
origSave=savePref;savePref=function(){origSave();later()};
const origAdd=addCoins;addCoins=function(n,why){if(n&&why)engine.reason(String(why));return origAdd(n,why)};
if(typeof redeemPromo==='function'){const orig=redeemPromo;redeemPromo=async function(raw){const r=await orig(raw);if(r?.ok)engine.promo(String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,''));return r}}
const run=o=>engine.sync(o).then(r=>{status.state=r.state;return r});
let recoverStore=async()=>{},storeRetryNeeded=false;
const syncAndRecover=async(force=false)=>{const r=await run({refresh:true});await recoverStore(force);return r};
addEventListener('online',()=>syncAndRecover(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncAndRecover(true)});
setInterval(()=>{if(!document.hidden){run();if(storeRetryNeeded)recoverStore()}},30000);
window.SkylineAccounts?.subscribe?.(()=>setTimeout(()=>syncAndRecover(),300)).catch?.(()=>{});
// First sync (and any migration question) waits for the loading screen to finish.
const firstRun=()=>setTimeout(()=>run({refresh:true}),600);if(document.getElementById('boot'))document.addEventListener('sk-booted',firstRun,{once:true});else firstRun();
// ---------- App Store coin packs (iOS only; needs purchases switch, sign-in and the deployed service)
const cap=window.Capacitor,bridge=cap?.isNativePlatform?.()&&cap.getPlatform?.()==='ios'&&cap.isPluginAvailable?.('SkylineStoreKit')?cap.Plugins.SkylineStoreKit:null;
let store=null,prices=new Map();
async function storeAccount(){
 const who=await window.SkylineAccounts.player();if(!who)return null;
 if(who.providers?.includes('password')&&who.verified!==true)throw Object.assign(Error('persistent-account-required'),{code:'persistent-account-required'});
 const s=engine.status();
 if(s.localOnly)throw Object.assign(Error('store/local-save-only'),{code:'store/local-save-only'});
 if(s.owner!==who.uid||!s.migrated)throw Object.assign(Error('store/cloud-setup-required'),{code:'store/cloud-setup-required'});
 if(CFG.channel==='private-testing'&&s.profile?.tester!==true)throw Object.assign(Error('store/test-account-required'),{code:'store/test-account-required'});
 return who;
}
if(CFG.purchases===true&&bridge&&window.createSkylineStoreKitClient){
 const api=http();
 store=window.createSkylineStoreKitClient({bridge,enabled:()=>CFG.enabled===true&&CFG.purchases===true,account:storeAccount,
  wallet:{purchase:(t,proof)=>api.request('POST','/v1/store/purchase',{proof},t),delivery:(t,k)=>api.request('GET','/v1/store/delivery/'+k,null,t),history:t=>api.request('GET','/v1/wallet/history',null,t),binding:t=>api.request('POST','/v1/store/binding',{},t)},
  onWallet:async()=>{const r=await run({refresh:true});if(r.state!=='synced'||r.pending)throw Object.assign(Error('store/wallet-refresh-unavailable'),{code:'store/wallet-refresh-unavailable'})},onError:e=>{storeRetryNeeded=true;showStoreError(e)}});
 const load=()=>store.products().then(r=>{prices=new Map(r.products.map(p=>[p.id,p.displayPrice]));return r}).catch(()=>null);
 let recovering=null,recoveredUid=null;
 recoverStore=(force=false)=>{
  if(recovering)return recovering;
  recovering=(async()=>{
   const who=await storeAccount().catch(()=>null);if(!who||!force&&!storeRetryNeeded&&recoveredUid===who.uid)return;
   await load();storeRetryNeeded=false;
   try{const results=await store.recover();recoveredUid=who.uid;
    const failed=results.filter(r=>r.status==='rejected');
    storeRetryNeeded=storeRetryNeeded||results.some(r=>r.status==='fulfilled'&&r.value?.state==='pending')||failed.some(r=>!r.reason?.status||r.reason.status===401||r.reason.status===429||r.reason.status>=500);
    if(failed.length)showStoreError({code:'store/delivery-unavailable'});
   }catch(e){storeRetryNeeded=true;showStoreError(e)}
  })().finally(()=>recovering=null);return recovering;
 };
 setTimeout(()=>recoverStore(),4000);
 window.SkylineStoreLoad=load;
}
const STORE_ERR={'store-paused':'Coin purchases are paused for a moment. Nothing was charged. Please try again later.','store/sign-in-required':'Sign in to your Skyline account before buying coins.','store/payments-restricted':'Purchases are turned off on this device (Screen Time or device restrictions).','store/products-unavailable':'The App Store is not reachable right now. Try again when connected.','store/product-unavailable':'This coin pack is not available right now.','store/busy':'A purchase is already in progress.','store/purchase-unavailable':'The App Store could not complete this request. Nothing was charged; try again.','unavailable':'The Skyline service could not be reached. Check your connection and try again. Nothing was charged.',default:'The purchase could not be completed yet. If you were charged, your coins are delivered automatically the next time the app connects.'};
Object.assign(STORE_ERR,{'store/local-save-only':'Your local backup is active. Pending purchases belong to your account wallet and will be checked when you choose account progress. Your local resources are unchanged.','store/cloud-setup-required':'Set up the signed-in account wallet to check its purchases. Your local save is unchanged.','store/test-account-required':'Free private purchase tests need a dedicated Skyline game test account. Your normal Apple account can stay on the iPhone.','store/account-changed':'The signed-in game account changed. Sign back in to the account that made the purchase to recover its coins.'});
(()=>{const st=document.createElement('style');st.textContent='.sky-busy{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(5,12,20,.55);pointer-events:auto}.sky-busy>div{display:flex;align-items:center;gap:12px;padding:14px 20px;border-radius:16px;background:#0f2433;border:1.5px solid #e1bc66;color:#fff;font:700 16px system-ui}.sky-busy i{width:20px;height:20px;border-radius:50%;border:3px solid #e1bc66;border-right-color:transparent;animation:skyspin .8s linear infinite}@keyframes skyspin{to{transform:rotate(360deg)}}';document.head.append(st)})();
function busy(text){const o=document.createElement('div');o.className='sky-busy';o.setAttribute('role','status');o.setAttribute('aria-live','polite');o.innerHTML='<div><i></i><span></span></div>';o.querySelector('span').textContent=text;document.body.append(o);let gone=false;return()=>{if(!gone){gone=true;o.remove()}}}
async function notice(title,text,ok='OK'){const h=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);return modal({html:`<div class="mh">${h(title)}</div><div class="mtxt">${h(text)}</div>`,btns:[{k:true,label:ok,primary:true}]})}
let storeNotice=null;
function showStoreError(e){if(storeNotice)return;try{window.SkylineAccounts?.close?.()}catch(_){}storeNotice=notice('Purchase status',e.code==='store/wallet-refresh-unavailable'?'Your purchase status is saved, but the account balance could not refresh. Try Sync now in Account & recovery when connected. Do not buy again just to retry delivery.':STORE_ERR[e.code]||STORE_ERR.default).finally(()=>storeNotice=null).catch(()=>{})}
async function verifyFirst(){const go=await modal({html:'<div class="mh">Verify your email first</div><div class="mtxt">Purchases and cloud save need a verified email. Open Account &amp; recovery, tap <b>Send verification email</b>, open the link, then tap <b>I have verified my email</b>.</div>',btns:[{k:true,label:'Open account',primary:true},{k:false,label:'Not now'}]});if(go)window.SkylineAccounts.open()}
window.SkylineCloud={
 status:()=>({...engine.status(),last:status.last,state:status.state}),sync:()=>run({refresh:true}),
 capture:()=>engine.capture(), // Persist a local wallet delta before navigating into a separate board page.
 // Do not fall back to a USD example when Apple's localized catalog is not loaded.
 purchasesReady:()=>!!store,price:id=>prices.get(id)||(store?'View price':null),
 async buyPack(productId){
  if(!store)return false;
  // Every outcome is shown on screen. Toasts live in the in-game layer, which is hidden on the
  // home screen and shop, so purchases use their own busy panel and message box.
  const done=busy('Opening the App Store…');
  let storeAttempted=false;
  try{
   const who=await window.SkylineAccounts.player(true).catch(()=>null);
   if(!who){done();await notice('Sign in to buy coins','Coins you buy are saved to your Skyline account. Sign in or create an account first.','Open account');window.SkylineAccounts.open();return true}
   if(who.providers?.includes('password')&&who.verified!==true){done();await verifyFirst();return true}
   await storeAccount();
   if(!prices.has(productId))await window.SkylineStoreLoad();
   if(!prices.has(productId)){done();await notice('Coin pack not available','The App Store did not return this coin pack. Check your connection and try again in a few minutes. Nothing was charged.');return true}
   storeAttempted=true;const r=await store.buy(productId);if(r.walletPending||r.state==='pending'&&r.finished===false)storeRetryNeeded=true;done();
   if(r?.state==='pending')await notice(r.finished===false?'Purchase delivery pending':'Purchase waiting for approval',r.finished===false?'The purchase is still being verified. The app will retry delivery automatically. Do not buy again to retry.':'Coins arrive automatically once the purchase is approved.');
   else if(r?.state==='delivered'&&r.walletPending)await notice('Purchase saved','Your purchase was verified, but the account balance could not refresh. Try Sync now in Account & recovery when connected. Do not buy again just to retry delivery.');
   else if(r?.state==='delivered')await notice('Coins added','Your coins were added to your Skyline account.');
   else if(r?.state==='refunded')await notice('Purchase refunded','This transaction was refunded. No coins were added for it.');
  }catch(e){if(storeAttempted)storeRetryNeeded=true;done();if(e?.paymentMayHaveCompleted)await notice('Checking purchase status','The App Store purchase started, but delivery could not be confirmed yet. The app will check unfinished purchases again. Stay with the same Skyline game account; do not buy again just to retry delivery.');
   else if(e?.code==='persistent-account-required')await verifyFirst();
   else if(['store/local-save-only','store/cloud-setup-required','store/test-account-required'].includes(e?.code)){
    const message=e.code==='store/local-save-only'?'Your restored local save is active. Purchased coins belong to an account wallet. Keep this local save as a backup and choose account progress before buying. Nothing was charged.':e.code==='store/test-account-required'?'This private build uses free Apple test purchases. Sign in to a dedicated Skyline game test account; your normal Apple account can stay on the iPhone. Nothing was charged.':'Set up cloud save for the signed-in Skyline account before buying coins. Nothing was charged.';
    await notice('Account wallet needed',message,'Open account');window.SkylineAccounts.open();
   }else await notice('Purchase not completed',STORE_ERR[e?.code]||STORE_ERR.default)}
  finally{done()}
  return true;
 },
 async deletePlayer(token){const api=http();
  // Online records first (friends, crews, Rivalries, ranked Duels, matches): once the account is gone nobody can ask for it.
  // Only a server that does not have this route yet (404) is skipped; any other failure stops here so nothing is half removed.
  const online=(window.SKYLINE_COMPETITION&&window.SKYLINE_COMPETITION.service)||'https://europe-west1-eko-estates.cloudfunctions.net/skylineCompetition';
  let er;try{er=await fetch(online+'/v3/account/erase',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:'{}'})}catch(e){throw Object.assign(Error('Online records could not be removed'),{code:'account/online-removal-failed'})}
  if(!er.ok&&er.status!==404)throw Object.assign(Error('Online records could not be removed'),{code:er.status===401?'auth/requires-recent-login':'account/online-removal-failed'});
  const r=await api.request('DELETE','/v1/account',null,token);const owner=PREF.cloudOwner;if(owner)engine.detach(owner);try{await store?.stop()}catch(e){}return r},
 deviceSection(body,{el,button}){const box=el('div',null,{className:'sky-cloud'});box.append(el('h3','This device’s save'),el('p','Keep your own copy of this device’s progress (coins, collection and settings) before testing.'));button(box,'Save a copy of my progress',exportSave);body.prepend(box)},
 accountSection(body,user,{el,button,act}){
  const s=engine.status(),box=el('div',null,{className:'sky-cloud'});
  box.append(el('h3','Cloud save'));
  if(s.localOnly){box.append(el('p','Local backup active. Your coins, XP and collection stay on this device. Automatic cloud sync is paused; your account progress is unchanged.'));button(box,'Use account progress',()=>act(async()=>{
    engine.resume({discardMigration:true});PREF.cloudLocalOnly=false;rawSave();engine.forgetDecline(user.uid);
    const r=await run({refresh:true}),after=engine.status();
    if(after.owner!==user.uid||!after.migrated){PREF.cloudLocalOnly=true;rawSave();engine.pause();if(r.state==='error')throw Object.assign(Error(r.code),{code:r.code})}
    else await recoverStore(true);
   },'Progress choice saved.'))}
  else if(s.owner===user.uid&&s.migrated){box.append(el('p',s.pending?`${s.pending} change${s.pending===1?'':'s'} waiting to sync. Your progress is safe on this device meanwhile.`:'Your coins, XP and collection are saved to this account.'));if(s.profile?.debt)box.append(el('p',`A refunded purchase left ${nf(s.profile.debt)} coins to pay back. New coins pay this first.`));button(box,'Sync now',()=>act(()=>syncAndRecover(true),'Synced.'))}
  else{box.append(el('p','This device is not saving to your account yet.'));button(box,'Set up cloud save',()=>act(async()=>{engine.forgetDecline(user.uid);await syncAndRecover(true)},'Cloud save updated.'))}
  const list=backups();if(list.length){box.append(el('p','Device backups (kept on this device only):'));for(const b of list){const row=el('div',null,{className:'sky-account-actions'});row.append(el('span',`${new Date(b.at).toLocaleString()} · ${nf(b.coins)} coins`));const active=s.localOnly&&PREF.cloudRestoredBackup===b.key;button(row,active?'Restored':'Restore',()=>restore(b.key),active);box.append(row)}}
  if(store&&bridge?.recentPurchases)box.append(purchaseHelp(el,button,act));
  body.append(box);
 }
};
// Apple's refund sheet for recent coin purchases on this device. Apple decides; coins change only
// when Apple's refund notice reaches the server (then any spent coins become a debt to repay).
function purchaseHelp(el,button,act){
 const wrap=el('div');wrap.append(el('h3','Purchases'));const list=el('div');wrap.append(list);
 const coins={coins_600:600,coins_1500:1500,coins_4000:4000,coins_10000:10000};
 bridge.recentPurchases().then(r=>{const rows=(r?.purchases||[]).filter(p=>/^[0-9]{1,30}$/.test(p.id)).slice(0,10);
  if(!rows.length){list.append(el('p','No App Store purchases on this device yet.'));return}
  list.append(el('p','Problem with a purchase? Apple reviews refund requests. If a refund is approved, those coins are removed from your account.'));
  for(const p of rows){const row=el('div',null,{className:'sky-account-actions'});const n=coins[String(p.productId).split('.').pop()];
   row.append(el('span',`${n?nf(n)+' coins':'Coins'} · ${new Date(Number(p.at)).toLocaleDateString()}`));
   button(row,'Request a refund',()=>act(async()=>{const r=await bridge.requestRefund({transactionId:p.id});if(r?.state!=='requested')throw Object.assign(Error('cancelled'),{code:'refund-cancelled'})},'Refund request sent to Apple. Coins change only if Apple approves it.'));list.append(row)}
 }).catch(()=>list.append(el('p','Purchase history is not available right now.')));
 return wrap;
}
async function restore(key){
 try{window.SkylineAccounts?.close?.()}catch(e){}
 const ok=await modal({html:`<div class="mh">Restore this backup?</div><div class="mtxt">This device goes back to the saved copy and stops saving to your account until you set up cloud save again. Your account itself is not changed.</div>`,btns:[{k:true,label:'Restore backup',primary:true,danger:true},{k:false,label:'Cancel'}]});
 if(!ok)return;try{
  if(typeof key!=='string'||!key.startsWith(BACKUP))throw Error('backup');
  const v=JSON.parse(localStorage.getItem(key)),p=v?.prefs;
  if(!p||typeof p!=='object'||Array.isArray(p)||!Number.isSafeInteger(p.coins)||p.coins<0||!Number.isSafeInteger(p.xp===undefined?0:p.xp)||(p.xp??0)<0)throw Error('backup');
  // Preserve both the selected backup and the current profile, without pruning.
  let at=Date.now();while(localStorage.getItem(BACKUP+at))at++;
  localStorage.setItem(BACKUP+at,JSON.stringify({at,reason:'before-restore',prefs:PREF}));
  activateLocalPrefs({...p,cloudRestoredBackup:key});location.reload();
 }catch(e){toast('That backup could not be restored. Your current progress and backup are unchanged.')}
}
})();

