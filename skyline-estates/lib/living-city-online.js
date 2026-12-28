/* Living City online rooms (casual, rule version 2) — client for the authoritative server (competition /v3/lc/*).
   The app never runs the rules for these rooms: it renders the server's game state and answers only the decision the
   server is waiting for (dice, cash and outcomes come from the server). Capability negotiation: the app declares
   {rules:[1,2],lc:1}; the room option appears only while the server flag says livingCity.online. Classic online is
   unchanged. Local saves are never touched by an online room. UI-only: loads after living-city.js. */
(()=>{
const SVC=(window.SKYLINE_COMPETITION&&window.SKYLINE_COMPETITION.service)||'https://europe-west1-eko-estates.cloudfunctions.net/skylineCompetition';
const CLIENT={rules:[1,2],lc:1},POLL_MS=1500;
const S={cur:0,test:false,code:null,view:null,shownKey:null,pending:false,poll:0,queue:Promise.resolve(),cap:null,capAt:-1e12,epoch:0};
const T=k=>({'living-city-online-disabled':'Living City rooms are switched off right now. Try classic online.','client-upgrade-required':'Update Skyline Estates to join Living City rooms.',
  'social-disabled':'Friends and crews are switched off right now.','invalid-code':'Check the code and try again.','invite-expired':'That invitation has expired. Ask your friend to send another.','crew-full':'This crew already has 20 members.','player-unavailable':'That player is unavailable.','lobby-required':'Create a Living City room first, then invite a friend.','goal-not-ready':'Complete 20 crew matches and contribute one yourself first.','friends-only':'Accept each other as friends before inviting.','invalid-fields':'That action is not supported.','slow-down':'Please wait a moment before trying again.','room-not-found':'No Living City room with that code.','already-started':'That room has already started.','room-full':'That room is full.','not-a-member':'You are not in that room.',
  'host-only':'Only the host can start the game.','invalid-seat-count':'A room needs 2 to 4 players.','stale-revision':'The game moved on. Updating…','not-your-decision':'It is not your move.',
  'illegal-asset-action':'That building or mortgage move is not allowed right now.','invalid-answer':'That move is not allowed.','sign-in':'Sign in or connect to the internet to play online.'}[k]||'Couldn’t reach the online service. Try again.');
async function idToken(){
  try{const A=window.SkylineAccounts;if(A&&(typeof A.enabled!=='function'||A.enabled())){const pl=await A.player();if(pl&&pl.token)return pl.token}}catch(e){}
  if(typeof FIRE!=='undefined'&&FIRE){try{const t=await FIRE.token();if(t)return t}catch(e){}}
  const e=Error('sign-in');e.code='sign-in';throw e}
// Your equipped token, its rarity and (Token Forge) its fused donor. Casual rooms play these perks; ranked Duels show the look.
function myLook(){try{const tok=(setup.slots[0]&&setup.slots[0].tok)||PREF.tok||TOKENS[0];const fx=typeof fusedDonor==='function'?fusedDonor(tok):null;return fx?{tok,tl:tokLv(tok),fx}:{tok,tl:tokLv(tok)}}catch(e){return null}}
async function api(path,body){const tok=await idToken();let r;
  try{r=await fetch(SVC+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify(body)})}catch(x){const e=Error('network');e.code='network';throw e}
  let j=null;try{j=await r.json()}catch(x){}if(!r.ok){const e=Error((j&&j.error)||'http-'+r.status);e.code=(j&&j.error)||'http';e.status=r.status;throw e}return j}
async function available(){if(Date.now()-S.capAt<60000)return S.cap;
  try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),3500);const r=await fetch(SVC+'/v1/competition/capabilities',{signal:ac.signal});clearTimeout(to);const j=await r.json();const L=j&&j.rulesets&&j.rulesets.livingCity;S.ranked=!!(L&&(L.rankedOnline||L.ranked));const fit=L&&(L.minClient||1)<=CLIENT.lc;S.cap=fit&&L.online===true?'on':fit&&L.test===true?'test':false}catch(e){S.cap=false}
  if(S.cap==='test'){try{const me=await api('/v3/lc/me',{});if(!me.tester)S.cap=false}catch(e){S.cap=false}}
  S.capAt=Date.now();return S.cap}
const live=()=>typeof G!=='undefined'&&G&&G.lcNet;
{const previous=trackable;trackable=function(){return !live()&&previous.apply(this,arguments)}}
/* ---------- local-state protection: an online room never touches saves, and only your seat is "local" ---------- */
{const _s=save;save=function(){if(live())return false;return _s.apply(this,arguments)}}
{const _c=clearSave;clearSave=function(){if(live())return false;return _c.apply(this,arguments)}}
{const _h=isLocalHuman;isLocalHuman=function(p){if(live())return !!p&&!p.ai&&p.id===G.lcMe;return _h.apply(this,arguments)}}
{const _t=openTrade;openTrade=async function(p){if(live()){toast('Trades aren’t available in Living City online rooms yet.');return}return _t.apply(this,arguments)}}
/* Building, selling and mortgages are shown at once, then sent to the server, which re-checks and replays them. */
const myActions=()=>S.view&&S.view.decision&&S.view.decision.type==='actions';
for(const [fn,kind] of [['build','build'],['sell','sell'],['mortgage','mortgage'],['unmortgage','redeem']]){const orig=window[fn];
  window[fn]=function(pid,i){if(!live())return orig.apply(this,arguments);
    if(!myActions()||pid!==G.lcMe){toast('You can manage properties on your turn.');return}
    const r=orig.apply(this,arguments);send({assets:[{kind,square:i}]},true);return r}}
/* ---------- rendering server state ---------- */
function adopt(view){const g=view.G;g.lcNet={code:S.code};g.lcMe=view.me;g.online=false;return g}
async function show(view,first){
  const old=G,g=adopt(view);
  if(first||!old||!old.lcNet||old.players.length!==g.players.length||!tok3.length){
    GEN++;netStop();G=g;applyTheme(G.set.city||G.set.theme||'skyline');try{applyDiceSkin()}catch(e){}$('#title').hidden=true;$('#ui').hidden=false;$('#modals').innerHTML='';
    buildBoard();renderRoster();$('#log').textContent=(G.log&&G.log[0])||'';camOverview(P(G.turn).pos,0);checkRotate();try{window.SkylineLivingCity3D.all()}catch(e){}updateTools();return}
  G=g;renderRoster();
  try{if(g.lastDice&&(!old.lastDice||g.lastDice.n!==old.lastDice.n)){const dd=[g.lastDice.a,g.lastDice.b];if(g.lastDice.sv){dd.sv=g.lastDice.sv;dd.s=SPEED_FACE(dd.sv)}await throwDice(dd)}
    for(const p of G.players){const op=old.players[p.id];if(!op||(op.pos===p.pos&&op.inJail===p.inJail))continue;const steps=(p.pos-op.pos+40)%40;
      if((p.inJail&&!op.inJail)||steps>12||steps===0)await placeToken(p,true);
      else{const fin=p.pos;for(let k=1;k<=steps;k++){p.pos=(op.pos+k)%40;await hopTo(p)}p.pos=fin;await settleToken(p);highlight(fin)}
      if(G!==g)return}}catch(e){}
  SQ.forEach((_,i)=>{const a=old.own[i],b=G.own[i];if(a.o!==b.o||a.h!==b.h||a.m!==b.m)updateCell(i,true)});
  G.players.forEach(p=>{const op=old.players[p.id];if(op&&op.cash!==p.cash)float(p.id,p.cash-op.cash)});
  if((g.logN||0)!==(old.logN||0)&&g.log&&g.log[0]){$('#log').textContent=g.log[0];toast(g.log[0])}
  if(old.turn!==g.turn&&!g.over){camOverview(P(G.turn).pos,700);banner(P(G.turn)).catch(()=>{})}
  try{window.SkylineLivingCity3D.all()}catch(e){}renderRoster();updateTools()}
/* ---------- decisions ---------- */
const keyOf=d=>d?d.type+':'+d.pid+':'+JSON.stringify(d.options):null;
function cancelPrompt(){if(!S.pending)return;S.pending=false;S.cur++;GEN++;$('#acts').innerHTML='';$('#modals').innerHTML=''}
async function present(d){const o=d.options||{},p=P(d.pid),ui=o.ui||{};
  if(d.type==='actions')return actions(ui.text||'Your move.',(ui.btns||o.keys.map(k=>({k,label:k}))).filter(b=>!b.disabled||o.keys.includes(b.k)));
  if(d.type==='modal')return modal({cls:ui.cls||o.cls||'',html:ui.html||'<div class="mh">Your move</div>',btns:ui.btns||o.keys.map(k=>({k,label:k}))});
  if(d.type==='bid'){const btns=[{k:0,label:'Drop out',danger:true},...[10,50,100].filter(x=>o.bid+x<=o.max).map((x,j)=>({k:o.bid+x,label:'Bid '+fmt(o.bid+x),primary:j===0}))];
    const v=await modal({cls:'wide',html:`<div class="mh">Auction: your bid</div><div class="row2">${deedHTML(o.square)}<div class="slotbar sidecol"><div class="mtxt">Highest bid: <b>${o.bid?fmt(o.bid):'none yet'}</b>.<br>Your cash: <b>${fmt(o.max)}</b>.</div></div></div>`,btns});return +v||0}
  if(d.type==='trade'){const t=o.trade;const v=await modal({cls:'wide',html:`<div class="mh">${esc(P(t.from).name)} offers you a deal</div>${tradeSummary(t)}`,btns:[{k:'no',label:'Decline'},{k:'yes',label:'Accept deal',primary:true}]});return v==='yes'}
  if(d.type.startsWith('lc:'))return LCUI.decide(d.type.slice(3),p,o.spec||{});
  throw Error('unknown decision '+d.type)}
async function pump(){const v=S.view;if(!v||!live())return;
  if(v.over){stopLoop();cancelPrompt();await duelClaim({code:S.code,game:v});forget();G.over=true;setPrompt('Game over.');$('#acts').innerHTML='';try{await finish()}catch(e){}return}
  const d=v.decision,k=keyOf(d);
  if(!d){S.shownKey=null;cancelPrompt();const w=v.waitingFor!=null&&P(v.waitingFor);setPrompt(w?`Waiting for <b>${esc(w.name)}</b>…`:'Waiting…');$('#acts').innerHTML='';startLoop();return}
  stopLoop();if(k===S.shownKey&&S.pending)return;cancelPrompt();S.shownKey=k;S.pending=true;const id=++S.cur;
  let ans;try{ans=await present(d)}catch(e){if(S.cur===id){S.pending=false;S.shownKey=null;setTimeout(pump,50)}return}
  if(S.cur!==id||!S.pending)return;S.pending=false;S.shownKey=null;send({value:ans})}
function send(answer,keepPrompt){const ep=S.epoch;
  S.queue=S.queue.then(async()=>{if(ep!==S.epoch||!S.view)return;
    try{const r=await api('/v3/lc/act',{code:S.code,revision:S.view.revision,answer});if(ep!==S.epoch)return;S.view=r.game;await show(r.game,false)}
    catch(e){toast(T(e.code));await refresh(ep);return}
    if(!keepPrompt)S.shownKey=null;pump()}).catch(()=>{})}
async function refresh(ep=S.epoch){try{const r=await api('/v3/lc/state',{code:S.code});if(ep!==S.epoch||!r.game)return;duelClock(r);duelClaim(r);const changed=!S.view||r.game.revision!==S.view.revision;S.view=r.game;if(changed){await show(r.game,false);pump()}}catch(e){}}
function startLoop(){if(S.poll)return;const ep=S.epoch;S.poll=setInterval(()=>{if(!live()||ep!==S.epoch){stopLoop();return}if(!document.hidden)S.queue=S.queue.then(()=>refresh(ep))},POLL_MS)}
function stopLoop(){if(S.poll){clearInterval(S.poll);S.poll=0}}
addEventListener('visibilitychange',()=>{if(!document.hidden&&live())S.queue=S.queue.then(()=>refresh())});
const remember=code=>{PREF.lcRoom={code,at:Date.now()};savePref()},forget=()=>{if(PREF.lcRoom){delete PREF.lcRoom;savePref()}};
/* ---------- test rooms only: in-app safety checks and a server test report ---------- */
async function safetyChecks(){const v=S.view;if(!v)return;const mine=v.decision&&v.decision.type,res=[];
  const tryAct=async(label,body,expect)=>{try{await api('/v3/lc/act',{code:S.code,...body});res.push(`✗ ${label}: accepted`)}catch(e){res.push(`${expect.includes(e.code)?'✓':'✗'} ${label}: refused (${e.code})`)}};
  await tryAct('Old move sent again',{revision:v.revision-1,answer:{value:'roll'}},['stale-revision']);
  if(mine){await tryAct('Made-up answer',{revision:v.revision,answer:{value:'cash+999999'}},['invalid-answer']);
    const i=G.own.findIndex((o,i)=>SQ[i].t==='prop'&&o.o!==G.lcMe);await tryAct('Building on a street you do not own',{revision:v.revision,answer:{assets:[{kind:'build',square:i}]}},['illegal-asset-action','invalid','missing-answer'])}
  else{await tryAct('Moving out of turn',{revision:v.revision,answer:{value:'roll'}},['not-your-decision']);await tryAct('Building out of turn',{revision:v.revision,answer:{assets:[{kind:'build',square:1}]}},['not-your-decision'])}
  await modal({html:`<div class="mh">Safety checks</div><div class="mtxt">${res.map(esc).join('<br>')}</div><div class="mtxt muted">Nothing in the game changed. The server counted each refusal in the test report.</div>`,btns:[{k:'x',label:'OK',primary:true}]}).catch(()=>{});
  S.queue=S.queue.then(()=>refresh())}
async function report(){try{const a=await api('/v3/lc/audit',{code:S.code}),m=a.match||{};const L=o=>Object.entries(o||{}).map(([k,v])=>esc(k)+' '+v).join(', ')||'none';
  await modal({cls:'wide',html:`<div class="mh">Test report · ${esc(a.code)}</div><div class="mtxt">Status <b>${esc(a.status)}</b> · round ${m.round||'-'} · revision ${a.revision}${m.over?' · <b>finished</b>':''}<br>Answers: ${L(a.audit.answered)}<br>Refused: ${L(a.audit.rejected)}<br>Landmarks ${m.landmarks||0} · built streets ${m.built||0} · event ${m.event?esc(m.event.id):'none yet'}<br>Living City: ${L(m.lcStats)}</div>`,btns:[{k:'x',label:'OK',primary:true}]})}catch(e){toast(T(e.code))}}
function testTools(){let b=document.getElementById('lcTestBar');if(!S.test||!live()){if(b)b.remove();return}if(b)return;
  b=document.createElement('div');b.id='lcTestBar';b.style.cssText='position:fixed;left:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:40;display:flex;gap:6px';
  b.innerHTML='<button class="pill" id="lcChk">Safety checks</button><button class="pill" id="lcRep">Test report</button>';document.body.append(b);
  b.querySelector('#lcChk').onclick=()=>safetyChecks();b.querySelector('#lcRep').onclick=()=>report()}
async function enter(code,view){S.epoch++;stopLoop();S.code=code;S.view=view;S.shownKey=null;S.pending=false;S.queue=Promise.resolve();remember(code);await show(view,true);testTools();pump()}
{const _st=showTitle;showTitle=function(){S.epoch++;stopLoop();S.view=null;S.pending=false;try{duelRing(false)}catch(e){}const tb=document.getElementById('lcTestBar');if(tb)tb.remove();return _st.apply(this,arguments)}}
/* ---------- rooms: menu and lobby ---------- */
async function lobby(code,first,mode){let room=first,timer=0;S.test=!!first.test;
  const k=await modal({cls:'wide',html:`<div class="mh">Living City room <b>${esc(code)}</b>${first.test?' · test':''}</div><div class="mtxt muted">New rules: Strategic Events, Civic Review, building stages and Landmarks. Casual play — no ranked results.</div><div class="ollist" id="lcSeats"></div><div class="mtxt" id="lcHost"></div><div class="mtxt muted" id="lcErr"></div>`,
    btns:[{k:'x',label:'Leave'}],onMount:(pn,close)=>{
      const draw=()=>{pn.querySelector('#lcSeats').innerHTML=room.seats.map(s=>`<div class="olitem"><b>${esc(s.name)}</b><span>${s.you?'You':s.ai?'Computer':'Player'}</span></div>`).join('');
        const H=pn.querySelector('#lcHost');if(!room.host){H.textContent=`Share code ${code}. Waiting for the host to start…`;return}if(H.dataset.on)return;H.dataset.on=1;
        H.innerHTML=`<div class="olrow"><label>Computer players <select id="lcAi"><option>0</option><option selected>1</option><option>2</option></select></label><label>Mode <select id="lcMode"><option value="timed20">20 rounds</option><option value="timed10">10 rounds</option><option value="classic">Last landlord standing</option><option value="duel">Skyline Duel · 1 v 1, 15 rounds</option></select></label>${room.test?'<label><input type="checkbox" id="lcScn" checked> Test scenario (host starts with a district, second player under Civic Review)</label>':''}</div><button class="btn pri" id="lcStart">Start game</button>`;
        if(mode==='duel'){H.querySelector('#lcMode').value='duel';H.querySelector('#lcAi').value='0'}
        H.querySelector('#lcStart').onclick=async()=>{const ai=+H.querySelector('#lcAi').value,m=H.querySelector('#lcMode').value;
          try{const sc=H.querySelector('#lcScn');const r=await api('/v3/lc/start',{code,ai:m==='duel'?0:ai,mode:m==='duel'?'duel':m==='classic'?'classic':'timed',rounds:m==='timed10'?10:20,...(sc&&sc.checked?{scenario:'lc-test'}:{})});clearInterval(timer);close('go');enter(code,r.game)}catch(e){pn.querySelector('#lcErr').textContent=T(e.code)}}};
      draw();timer=setInterval(async()=>{if(!pn.isConnected){clearInterval(timer);return}try{const r=await api('/v3/lc/state',{code});room=r;draw();if(r.status!=='lobby'&&r.game){clearInterval(timer);close('go');enter(code,r.game)}}catch(e){}},2000)}}).catch(()=>'go');
  clearInterval(timer);return k}
async function join(code){try{const r=await api('/v3/lc/state',{code}).catch(()=>null);
    if(r)S.test=!!r.test;if(r&&r.status!=='lobby'&&r.game){if(r.game.over){forget();toast('That game has finished.');return}return enter(code,r.game)}
    const j=r&&r.status==='lobby'?r:await api('/v3/lc/join',{code,name:cleanName(myName()||PREF.nick||'Player'),client:CLIENT,look:myLook()});return lobby(code,j)}
  catch(e){if(e.code==='not-a-member'||e.code==='room-not-found')forget();toast(T(e.code))}}
async function menu(){const last=PREF.lcRoom&&Date.now()-PREF.lcRoom.at<2*864e5?PREF.lcRoom.code:null;
  const k=await modal({cls:'wide',html:`<div class="mh">Living City online</div><div class="mtxt muted">Play the new rules with friends. The server runs the game, so every move is checked. Friend rooms are casual; matchmade Duels have a separate ranked ladder when enabled.</div>
    <div class="olgrid"><div class="olcard"><h4>Host a room</h4><div class="mtxt muted">You choose computer players and mode before starting.</div><button class="btn pri" id="lcNew">Create room</button></div>
    <div class="olcard"><h4>Skyline Duel</h4><div class="mtxt muted">1 v 1 · 15 rounds · about 12 minutes. 25 seconds per move.</div><div class="olrow"><button class="btn pri" id="lcDuelQ">Find a match</button><button class="btn" id="lcDuelP">Practice</button><button class="btn" id="lcDuelB">Leaderboard</button><button class="btn" id="lcWeekend">Weekend Cup</button><button class="btn" id="lcSocial">Friends &amp; crews</button></div><div class="mtxt muted">Challenge a friend: create a room and choose Skyline Duel.</div></div><div class="olcard"><h4>Join a room</h4><div class="olrow"><input id="lcCode" maxlength="5" placeholder="Code" aria-label="Room code" autocapitalize="characters"><button class="btn" id="lcJoin">Join</button></div>${last?`<h4>Your last room</h4><div class="olrow"><b>${esc(last)}</b><button class="btn" id="lcRe">Rejoin</button></div>`:''}<div class="mtxt muted" id="lcErr"></div></div></div>`,
    btns:[{k:'x',label:'Close'}],onMount:(pn,close)=>{const err=pn.querySelector('#lcErr');
      const need=()=>{if((myName()||'').trim())return true;err.textContent='Set your player name in Play online first.';return false};
      pn.querySelector('#lcNew').onclick=async()=>{if(!need())return;try{const r=await api('/v3/lc/create',{name:cleanName(myName()),city:setup.city,client:CLIENT,test:S.cap==='test',look:myLook()});close('x');remember(r.code);lobby(r.code,r)}catch(e){err.textContent=T(e.code)}};
      pn.querySelector('#lcJoin').onclick=()=>{const c=(pn.querySelector('#lcCode').value||'').trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(c)){err.textContent='Enter the 5-character room code.';return}if(!need())return;close('x');join(c)};
      const re=pn.querySelector('#lcRe');if(re)re.onclick=()=>{close('x');join(last)};
      pn.querySelector('#lcSocial').onclick=()=>{close('x');socialShow()};
      pn.querySelector('#lcWeekend').onclick=()=>{close('x');weekendShow()};
      pn.querySelector('#lcDuelQ').onclick=()=>{if(!need())return;close('x');duelQueue()};pn.querySelector('#lcDuelP').onclick=()=>{close('x');duelPractice()};pn.querySelector('#lcDuelB').onclick=()=>{close('x');duelBoardShow()}}});
  return k}
{const _oo=openOnline;openOnline=async function(pre){const mode=pre?false:await available();if(mode){
    const k=await modal({html:`<div class="mh">Play online</div><div class="mtxt">Choose the rules for your online room.</div><ul class="lc-ch"><li><b>Classic</b><span>The online rooms you know.</span></li><li><b>Living City</b><span>New rules, checked by the server. Casual only.</span></li></ul>`,
      btns:[{k:'classic',label:'Classic rooms'},{k:'lc',label:mode==='test'?'Living City rooms (test)':'Living City rooms',primary:true},{k:'x',label:'Close'}]});
    if(k==='lc')return menu().catch(()=>{});if(k!=='classic')return}
  return _oo.apply(this,arguments)}}
/* ---------- Skyline Duel: matchmaking, practice and the turn timer ---------- */
// Ranked Duel rewards are granted by the server and claimed once per match (friend rooms return nothing).
const claimed=new Set();
async function duelClaim(r){const g=r&&r.game;if(!g||!g.over||!g.G||!g.G.set||g.G.set.duel!==1||claimed.has(r.code))return;
  try{const c=await api('/v3/duel/claim',{code:r.code});claimed.add(r.code);const rw=c.reward||{};if(rw.coins)addCoins(rw.coins,'Skyline Duel');if(rw.xp)addXP(rw.xp,'Skyline Duel');const core=c.won&&!c.alreadyClaimed&&window.SkylineTokenForge?SkylineTokenForge.earnCore('duel',1):0;
    const me=await api('/v3/duel/me',{}).catch(()=>null);const d=c.rated?` · rating ${c.before} → ${c.after}`:' · unrated rematch';
    toast(`${c.draw?'Duel drawn':c.won?'Duel won':'Duel lost'}${rw.coins?` · +${rw.coins} coins · +${rw.xp} XP`:rw.capped?' · daily reward limit reached':''}${core?' · +1 Forge Core':''}${d}${me&&me.rec?` · ${me.rec.tier}`:''}`)}catch(e){}}
// Verified ranking data for other screens (Leagues): the server's ladder and your own record.
async function duelRanking(){const [board,me]=await Promise.all([api('/v3/duel/leaderboard',{}),api('/v3/duel/me',{})]);return{board,me}}
async function duelBoardShow(){let b=null,me=null;try{[b,me]=await Promise.all([api('/v3/duel/leaderboard',{}),api('/v3/duel/me',{})])}catch(e){toast(T(e.code));return}
  const row=x=>`<div class="olitem${x.you?' on':''}"><b>${x.rank}. ${esc(x.name)}</b><span>${esc(x.tier)} · ${x.rating} · ${x.wins} wins</span></div>`;
  const days=Math.max(0,Math.ceil((b.endsAt-Date.now())/864e5)),r=me&&me.rec;
  await modal({cls:'wide',html:`<div class="mh">Skyline Duel · Season ${b.season>1000?b.season-1000:b.season}</div><div class="mtxt muted">Ends in ${days} day${days===1?'':'s'} · ${b.players} ranked player${b.players===1?'':'s'}</div>
    <div class="mtxt">${r&&r.games?`You: <b>${esc(r.tier)}</b>${r.placementLeft?` · ${r.placementLeft} placement game${r.placementLeft===1?'':'s'} left`:` · ${r.wins}–${r.losses}`}`:'Play 5 ranked Duels to get your tier.'}</div>
    <div class="ollist">${b.top.length?b.top.map(row).join(''):'<div class="mtxt muted">No ranked players yet this season.</div>'}${b.you&&!b.top.some(x=>x.you)?row(b.you):''}</div>`,btns:[{k:'x',label:'Close',primary:true}]})}

let socialHeartbeat=0;
function startSocialHeartbeat(){if(socialHeartbeat)return;const ping=()=>{if(!document.hidden)api('/v3/social/view',{}).then(r=>document.querySelectorAll('[data-presence]').forEach(el=>{const f=r.friends.find(f=>f.code===el.dataset.presence);el.textContent=f&&f.online?' · Online':' · Offline'})).catch(()=>{})};socialHeartbeat=setInterval(ping,45000);addEventListener('visibilitychange',ping);ping()}
try{if(localStorage.getItem('skylineSocialRegistered')==='1')startSocialHeartbeat()}catch(e){}
/* Rivalries: head-to-head record of private friend Duels, counted by the server. No rewards; only the two friends see it. */
async function rivalsShow(){let v;try{v=await api('/v3/social/view',{name:cleanName(myName()||PREF.nick||'Player')})}catch(e){toast(T(e.code));return}
 const day=t=>{try{return new Date(t).toLocaleDateString(window.SkylineI18n?.active()||undefined,{day:'numeric',month:'short',year:'numeric'})}catch(e){return''}},W={w:['✓','Victory'],l:['✕','Loss'],d:['–','Draw']};
 const list=v.friends.filter(f=>'rival' in f).sort((a,b)=>(b.rival?.last[0]?.at||0)-(a.rival?.last[0]?.at||0)||a.name.localeCompare(b.name));
 const card=f=>{const r=f.rival,lead=r?r.wins-r.losses:0;return `<article class="rv-card"><div class="rv-who"><b>${esc(f.name)}</b><small>${f.online?'Online':'Offline'}</small></div>
  ${r?`<div class="rv-score ${lead>0?'up':lead<0?'down':''}" aria-label="${r.wins} wins, ${r.losses} losses, ${r.draws} draws"><strong>${r.wins}</strong><i>:</i><strong>${r.losses}</strong></div><div class="rv-info"><span>${lead>0?'You lead':lead<0?'Your rival leads':'All square'}</span><small>${r.total} Duel${r.total===1?'':'s'}${r.draws?` · ${r.draws} draw${r.draws===1?'':'s'}`:''}</small><small><span class="rv-l">Last Duel</span>: ${day(r.last[0]?.at||r.since)}</small></div><ol class="rv-last" aria-label="Last results, newest first">${r.last.map(x=>`<li class="${x.r}" title="${W[x.r][1]}"><span aria-hidden="true">${W[x.r][0]}</span><span class="rv-sr">${W[x.r][1]}</span></li>`).join('')}</ol>`:'<div class="rv-info none"><small>Play a Duel with this friend to start your rivalry.</small></div>'}
  <button class="btn${r?' pri':''}" data-rematch="${esc(f.code)}">${r?'Rematch':'Challenge'}</button></article>`};
 const old=v.friends.length&&!list.length; // server not updated yet: say so instead of showing empty records
 await modal({cls:'wide rv-modal',html:`<div class="rv-head"><img src="items/vault/rivalries.webp" alt=""><div><div class="mh">Rivalries</div><small>Your private Skyline Duels against friends. Only you two can see the score.</small></div></div>
  ${old?'<div class="mtxt">Rivalries are not available yet. Try again later.</div>':list.length?`<div class="rv-list">${list.map(card).join('')}</div><div class="mtxt muted">Counted since tracking began. Ranked matches and other modes are not included.</div>`:'<div class="mtxt">Play a Duel with a friend to start your rivalry.</div>'}<div class="mtxt" role="status" id="rvErr"></div>`,
  btns:[{k:'x',label:'Close',primary:list.length===0},...(list.length?[]:[{k:'friends',label:'Friends & crews'}])],onMount:(pn,close)=>{
   // The normal friend flow: open a room, invite this friend, wait in the lobby with Skyline Duel selected. Nothing is sent before the tap.
   pn.querySelectorAll('[data-rematch]').forEach(b=>b.onclick=async()=>{b.disabled=true;const err=pn.querySelector('#rvErr');err.textContent='';let r;
    try{r=await api('/v3/lc/create',{name:cleanName(myName()||PREF.nick||'Player'),city:setup.city,client:CLIENT,test:S.cap==='test',look:myLook()});remember(r.code);await api('/v3/social/act',{action:'invite',code:b.dataset.rematch,room:r.code})}
    catch(e){b.disabled=false;err.textContent=T(e.code);return}close('go');toast('Invitation sent. It is open for 10 minutes.');lobby(r.code,r,'duel')})}}).then(k=>{if(k==='friends')socialShow()}).catch(()=>{})}
{const st=document.createElement('style');st.textContent=`
 .rv-head{display:flex;gap:12px;align-items:center}.rv-head img{width:58px;height:58px;flex:none}.rv-head small{display:block;font-size:12.5px;line-height:1.35;opacity:.85}
 .rv-list{display:grid;gap:8px;margin:10px 0 6px}
 .rv-card{display:grid;grid-template-columns:minmax(90px,1.1fr) auto minmax(110px,1fr) auto auto;gap:6px 14px;align-items:center;padding:8px 12px;border-radius:14px;border:1px solid #2f5166;background:linear-gradient(180deg,#0f2a3d,#0a1f2e);color:#f2f5f7}
 .rv-who{min-width:0}.rv-who b{display:block;font-size:15px;overflow-wrap:anywhere}.rv-who small,.rv-info small{font-size:11.5px;color:#b5cad5}
 .rv-score{display:flex;align-items:baseline;gap:5px;font-variant-numeric:tabular-nums}.rv-score strong{font-size:26px;line-height:1;color:#dfe9ef}.rv-score i{font-style:normal;color:#8fa6b3}.rv-score.up strong:first-child{color:#f4d28b}.rv-score.down strong:last-child{color:#f4d28b}
 .rv-info{display:grid;min-width:0}.rv-info>span{font-size:13px;font-weight:700}.rv-info.none{grid-column:2/5}
 .rv-last{list-style:none;display:flex;gap:4px;margin:0;padding:0}.rv-last li{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;font-size:11.5px;font-weight:800;color:#fff;background:#4a5d6b}.rv-last .w{background:#1f8048}.rv-last .l{background:#a63a3a}
 .rv-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.rv-modal .btn{min-height:44px}.rv-card .btn{margin:0}
 @media (max-width:640px){.rv-card{grid-template-columns:minmax(0,1fr) auto}.rv-info,.rv-info.none{grid-column:1/-1}.rv-card .btn{grid-column:auto}.rv-last{align-self:center}}
 html.light .rv-card{background:#fff;border-color:#d3dbe4;color:#13284a}html.light .rv-who small,html.light .rv-info small{color:#4a5d73}html.light .rv-score strong{color:#3a4d63}html.light .rv-score.up strong:first-child,html.light .rv-score.down strong:last-child{color:#8a5a00}`;document.head.append(st)}
async function socialShow(){let v;try{v=await api('/v3/social/view',{name:cleanName(myName()||PREF.nick||'Player')})}catch(e){toast(T(e.code));return}
 const button=(action,label,code)=>'<button class="btn" data-social="'+action+'"'+(code?' data-code="'+esc(code)+'"':'')+'>'+label+'</button>';
 const friend=f=>'<div class="olcard"><b>'+esc(f.name)+'</b><span data-presence="'+f.code+'">'+(f.online?' · Online':' · Offline')+'</span><div class="olrow">'+button('invite','Invite to room',f.code)+button('remove','Remove',f.code)+button('block','Block',f.code)+'</div></div>';
 const c=v.crew,leader=v.leaderboard.map(r=>'<div class="olitem"><b>'+r.rank+'. '+esc(r.name)+(r.you?' · Your crew':'')+'</b><span>'+r.points+' points</span></div>').join('');
 const crew=c?'<b>'+esc(c.name)+'</b><div class="mtxt">Crew invite code: <code>'+c.code+'</code> '+button('copyCrew','Copy crew code')+' · '+c.members.length+' / 20 members</div><div class="mtxt">Weekly goal: '+c.progress.games+' / '+c.progress.goal+' completed ranked player matches · '+c.progress.points+' points</div>'+c.members.map(m=>'<div>'+esc(m.name)+(m.owner?' · Captain':'')+'</div>').join('')+'<div class="olrow">'+(c.badge?'<b>City Builders badge collected</b>':button('claimCrew','Collect crew badge'))+button('leaveCrew','Leave crew')+'</div>':'<div class="olrow">'+button('createCrew','Create a crew')+'<input id="crewCode" maxlength="16" aria-label="Crew invite code" placeholder="Crew invite code">'+button('joinCrew','Join crew')+'</div>';
 const room=PREF.lcRoom?.code||'';
 let timer=0;
 await modal({cls:'wide',html:'<div class="mh">Friends &amp; crews</div><div class="mtxt">Your friend code: <code>'+v.code+'</code> '+button('copyFriend','Copy code')+'</div><div class="mtxt muted">Share codes privately. No chat or custom messages. Online status is visible to friends and crew members.</div><div class="olrow"><input id="friendCode" aria-label="Friend code" maxlength="16" placeholder="Friend code">'+button('request','Add friend')+button('refresh','Refresh')+'</div><div class="olrow"><button class="btn pri" id="rvOpen"><img src="items/vault/rivalries.webp" alt="" width="24" height="24" style="vertical-align:middle;margin-right:6px">Rivalries</button></div><h3>Requests</h3>'+v.requests.map(f=>'<div class="olcard"><b>'+esc(f.name)+'</b><div class="olrow">'+button('accept','Accept friend',f.code)+button('decline','Decline',f.code)+'</div></div>').join('')+'<h3>Room invitations</h3>'+v.invites.map(f=>'<div class="olcard"><b>'+esc(f.name)+' · '+f.room+'</b><div class="olrow">'+button('acceptInvite','Join room',f.code)+button('declineInvite','Decline invitation',f.code)+'</div></div>').join('')+'<h3>Friends</h3><div class="mtxt"><label>Room to invite <input id="socialRoom" aria-label="Room to invite" maxlength="5" value="'+esc(room)+'"></label></div>'+v.friends.map(friend).join('')+'<h3>Your crew</h3>'+crew+'<h3>Weekly crew leaderboard</h3><div class="mtxt muted">Week of '+v.week+' UTC · Verified ranked matches only · Cosmetic goal badge</div>'+leader+'<div class="mtxt" role="status" id="socialErr"></div>',btns:[{k:'x',label:'Close',primary:true}],onMount:(pn,close)=>{
 pn.querySelector('#rvOpen').onclick=()=>{close('x');rivalsShow()};
 pn.querySelectorAll('[data-social]').forEach(b=>b.onclick=async()=>{b.disabled=true;const action=b.dataset.social;if(action==='copyFriend'||action==='copyCrew'){try{await navigator.clipboard.writeText(action==='copyFriend'?v.code:c.code);pn.querySelector('#socialErr').textContent='Code copied.'}catch(e){pn.querySelector('#socialErr').textContent='Share the code shown above.'}b.disabled=false;return}if(action==='refresh'){close('x');socialShow();return}let code=b.dataset.code;if(action==='request')code=pn.querySelector('#friendCode').value.trim().toUpperCase();if(action==='joinCrew')code=pn.querySelector('#crewCode').value.trim().toUpperCase();const body={action,...(code?{code}:{})};if(action==='invite')body.room=pn.querySelector('#socialRoom').value.trim().toUpperCase();
  try{const r=await api('/v3/social/act',body);close('x');if(r.room)join(r.room);else socialShow()}catch(e){b.disabled=false;pn.querySelector('#socialErr').textContent=T(e.code)}});
 try{localStorage.setItem('skylineSocialRegistered','1')}catch(e){}startSocialHeartbeat();
 }})}

async function weekendShow(){let v;try{v=await api('/v3/weekend/view',{})}catch(e){toast(T(e.code));return}
 const row=r=>'<div class="olitem"><b>'+r.rank+'. '+esc(r.name)+(r.you?' · You':'')+'</b><span>'+r.points+' points · '+r.wins+' wins</span></div>';
 const date=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
 await modal({cls:'wide',html:'<div class="mh">Skyline Weekend Cup</div><div class="mtxt">'+(!v.enabled?'Event is switched off.':v.active?'Live until '+date(v.end):'Next event '+date(v.next))+'</div><div class="mtxt muted">Friday–Sunday UTC · Ranked Duels · 10 points for a win, 4 for a draw, 2 for a loss. First 10 eligible matches daily; third same-rival match does not score. Cosmetic badges only.</div><div class="ollist">'+(v.top.length?v.top.map(row).join(''):'No event results yet.')+(v.you&&!v.top.some(r=>r.you)?row(v.you):'')+'</div><h3>Hall of fame</h3>'+v.hall.map(h=>'<div class="olcard"><b>'+esc(h.key.slice(1))+'</b><div>'+h.podium.map(r=>r.rank+'. '+esc(r.name)+' · '+r.points).join('<br>')+'</div>'+(h.badge?'<div>'+esc(h.badge.replaceAll('-',' '))+'</div>'+(h.claimed?'<b>Badge collected</b>':'<button class="btn pri" data-cup="'+h.key+'">Collect cosmetic badge</button>'):'')+'</div>').join('')+'<div class="mtxt" id="cupErr"></div>',btns:[{k:'x',label:'Close',primary:true}],onMount:(pn,close)=>{pn.querySelectorAll('[data-cup]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await api('/v3/weekend/claim',{key:b.dataset.cup});close('x');weekendShow()}catch(e){b.disabled=false;pn.querySelector('#cupErr').textContent=T(e.code)}})}})}

function duelPractice(){try{if(window.SkylineDuel){homeTab('play');setTimeout(()=>{const T=document.querySelector('#tabBody')||document.body;SkylineDuel.start(T)},50)}}catch(e){toast('Practice is not available right now.')}}
async function duelQueue(){let t0=Date.now(),timer=0,stop=false;
  const k=await modal({html:`<div class="mh">Skyline Duel</div><div class="mtxt">Finding a rival… <b id="dqS">0 s</b></div><div class="mtxt muted" id="dqMsg">Searching near your skill rating. The range widens as you wait.</div><div class="mtxt muted" id="lcErr"></div>`,
    btns:[{k:'practice',label:'Practice instead'},{k:'x',label:'Cancel'}],onMount:(pn,close)=>{let busy=false;const tick=async()=>{if(stop||busy||!pn.isConnected)return;busy=true;const s=Math.round((Date.now()-t0)/1000);pn.querySelector('#dqS').textContent=s+' s';
        if(s>=45)pn.querySelector('#dqMsg').textContent='Nobody else is searching right now. Keep waiting, or practise against the computer.';
        try{const r=await api('/v3/lc/queue',{name:cleanName(myName()||PREF.nick||'Player'),client:CLIENT,look:myLook()});if(r.matched){stop=true;clearInterval(timer);close('go');const st=await api('/v3/lc/state',{code:r.code});remember(r.code);enter(r.code,st.game);duelClock(st)}}
        catch(e){pn.querySelector('#lcErr').textContent=T(e.code)}finally{busy=false}};tick();timer=setInterval(tick,3000)}}).catch(()=>'x');
  stop=true;clearInterval(timer);if(k!=='go')api('/v3/lc/queue-cancel',{}).catch(()=>{});if(k==='practice')duelPractice()}
// A small ring shows the seconds left for the current move. When it runs out, the server lets the AI play that turn.
const DT={at:0,el:null,timer:0,asked:0};
function duelClock(r){if(!r||!r.duel||r.status!=='playing'||!r.game||r.game.over){duelRing(false);return}DT.at=Date.now()+r.turnMsLeft;DT.rev=r.game.revision;DT.mine=r.game.decision!=null;duelRing(true)}
function duelRing(on){if(!on){if(DT.el){DT.el.remove();DT.el=null}clearInterval(DT.timer);DT.timer=0;return}
  if(!DT.el){DT.el=document.createElement('div');DT.el.id='duelTimer';DT.el.setAttribute('aria-live','off');DT.el.style.cssText='position:fixed;right:calc(24px + env(safe-area-inset-right,0px));bottom:calc(118px + env(safe-area-inset-bottom,0px));z-index:30;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:800 15px/1 var(--display,system-ui);color:#fff;background:conic-gradient(#e2b13c var(--p,100%),#0008 0);box-shadow:0 2px 8px #0006;pointer-events:none';document.body.append(DT.el)}
  if(!DT.timer)DT.timer=setInterval(()=>{if(!S.view||!live()){duelRing(false);return}const left=Math.max(0,DT.at-Date.now()),sec=Math.ceil(left/1000);
    if(Date.now()-(DT.sync||0)>4000){DT.sync=Date.now();S.queue=S.queue.then(()=>refresh())}DT.el.textContent=sec;DT.el.style.setProperty('--p',Math.round(left/250)+'%');DT.el.style.opacity=DT.mine?1:.7;
    if(left<=0&&DT.asked!==DT.rev){DT.asked=DT.rev;api('/v3/lc/timeout',{code:S.code,revision:DT.rev}).then(r=>{if(r.forfeit!=null)toast('A player ran out of time three times: the Duel is over.');S.queue=S.queue.then(()=>refresh())}).catch(()=>{})}},250)}
// Power-ups (Skyline Duel): sent like building or selling; the server re-checks and applies them (shared puCanUse/puApply).
function sendAsset(kind,i){if(!live())return false;if(!myActions()){toast('You can use it on your turn.');return false}send({assets:[{kind,square:i}]},true);return true}
window.SkylineLivingCityOnline={version:1,client:CLIENT,available,join,menu,duelQueue,duelPractice,duelBoardShow,duelRanking,weekendShow,socialShow,rivalsShow,sendAsset,_state:S};
})();
