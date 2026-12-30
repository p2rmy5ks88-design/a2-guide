/* Skyline Estates — Rankings (owner request, 27 Dec 2026): a Home button beside Career that shows other players by level
   and who played this week. Opt-in: nobody is listed until they tap "Show me". For fun only: no rewards, no trophies, and
   Leagues (verified competition) stays where it is. Every number comes from the server; none is invented or estimated. */
(()=>{
 'use strict';
 if(window.SkylineRankings||typeof homeTab!=='function'||typeof modal!=='function')return;
 const SVC=(window.SKYLINE_COMPETITION&&window.SKYLINE_COMPETITION.service)||'https://europe-west1-eko-estates.cloudfunctions.net/skylineCompetition';
 const KEY='skylineRankings',FRESH=6e5; // Home refreshes your place at most every 10 minutes
 const ERR={'account-required':'Sign in or create a free account first.','slow-down':'Please wait a moment before trying again.','player-unavailable':'That player is unavailable.','friends-full':'That friends list is full.','not-available':'Rankings are not available for this account.','rankings-off':'Rankings are switched off right now.','not-found':'Rankings are not available yet. Try again later.','sign-in':'Sign in or connect to the internet to play online.','social-disabled':'Friends and crews are switched off right now.'};
 const T=c=>ERR[c]||'Couldn’t reach the online service. Try again.';
 const fail=c=>Object.assign(Error(c),{code:c});
 const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{}}catch(e){return{}}};
 const write=v=>{try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}paintButton()};
 const account=async()=>{try{const A=window.SkylineAccounts;if(A&&(typeof A.enabled!=='function'||A.enabled()))return await A.player()||null}catch(e){return undefined}return null}; // undefined: could not tell (offline), which is not the same as signed out
 const card=()=>({name:cleanName(myName()||PREF.nick||'Player'),xp:Math.max(0,Math.floor(PREF.xp||0)),tok:setup.slots[0].tok,tl:Math.min(6,Math.max(1,tokLv(setup.slots[0].tok)|0)),ch:window.SkylineAvatars?SkylineAvatars.resolve(myChar()):'avatar_01'});
 // ---- what others see on your profile: friends after you tap Share, everyone only after a second, separate yes ----
 const TROPHY=['p','g','s','b'];
 // Newer parts of the card. NEW lists them, so a server that does not know them yet still gets the rest.
 const NEW=['on','ow','cw','est'],count=v=>Math.min(1e6,Math.max(0,v|0));
 function extra(){const st=PREF.stats||{},on=count(st.onlineGames),o={on,ow:Math.min(on,count(st.onlineWins))};
  try{if(window.SkylineCareer&&SkylineCareer.enabled)o.cw=SkylineCareer.state().filter(b=>b.mastery.wins>0).length}catch(e){}
  if(window.SkylineEstateCard)o.est=SkylineEstateCard.data();return o}
 // Trophy level: one level for every 100 trophy points, counted from the trophies on the card.
 const trophyLevel=c=>1+Math.floor(TROPHY.reduce((n,k)=>n+(c[k]|0)*TIER_INFO[k][2],0)/100);
 function profile(){const t=trophyCount(),n=l=>l.filter(Boolean).length,own=(k,list)=>n(list.map(x=>itemOwned(k,x.id))),tok=setup.slots[0].tok,fx=typeof fusedDonor==='function'?fusedDonor(tok):null;
  const lands=window.SkylineLandmarks?n(PLAY_CITIES.flatMap(c=>SkylineLandmarks.marks(c).map(m=>m.have))):0;
  return{...card(),...(fx?{fx}:{}),...(myFrame()?{fr:PREF.eq.frame}:{}),wins:(PREF.stats&&PREF.stats.wins)|0,games:(PREF.stats&&PREF.stats.games)|0,p:t.p,g:t.g,s:t.s,b:t.b,aw:ACH.length,dice:own('dice',DICE_SKINS),fin:own('fin',FINISHES),surr:own('surr',SURROUND_PREMIUM),lands,...extra(),
   toks:Object.keys(TOKEN_FAMILY).filter(tokenUnlocked).map(x=>[x,Math.min(6,tokLv(x))]).sort((a,b)=>b[1]-a[1]).slice(0,40),best:ACH.filter(achDone).sort((a,b)=>'bsgp'.indexOf(b.tier)-'bsgp'.indexOf(a.tier)).slice(0,4).map(a=>a.id)}}
 // What this device remembers (your place, and whether you share) belongs to one account. Another account starts empty.
 let confirmed=null; // the account the server has said is sharing, since the game was opened
 let active=null; // who is signed in right now, as far as the game knows
 const keep=uid=>{active=uid||null;const s=read();if((s.who||null)!==(uid||null)){confirmed=null;reqAt=0;window.SkylineInbox?.requests?.([]);if(Object.keys(s).length)write({});asked=false;return true}return false};
 let listening=false;
 const settle=async()=>{const a=await account();if(a!==undefined)keep(a&&a.uid);
  // From then on, clear at once when somebody else signs in or you sign out.
  if(!listening&&a!==undefined&&window.SkylineAccounts&&SkylineAccounts.subscribe){listening=true;try{SkylineAccounts.subscribe(({user,busy}={})=>{if(!busy&&keep(user&&!user.anonymous?user.uid:null))setTimeout(refresh,1500)}).catch(()=>{listening=false})}catch(e){listening=false}}
  return a||null};
 async function api(path,body={},guest=false,only=null){const a=await settle();if(only&&(!a||a.uid!==only))throw fail('account-required');let token=a&&a.token;if(!token&&guest&&typeof FIRE!=='undefined'&&FIRE)try{token=await FIRE.token()}catch(e){}
  if(!token)throw fail(guest?'sign-in':'account-required');let r,j=null;
  try{r=await fetch(SVC+'/v3/rankings/'+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)})}catch(e){throw fail('network')}
  try{j=await r.json()}catch(e){}if(!r.ok)throw fail(r.status===404&&(!j||j.error!=='player-unavailable')?'not-found':(j&&j.error)||'http');
  if((a&&a.uid||null)!==active)return j; // a late answer for an account that has since left: remember nothing
  const y=j&&(j.you||('joined' in j?j:null));if(y)write({joined:!!y.joined,rank:y.rank||null,total:y.total||0,blocked:y.blocked||0,sharing:typeof y.sharing==='boolean'?y.sharing:!!read().sharing,everyone:typeof y.everyone==='boolean'?y.everyone:!!read().everyone,shared:read().shared||0,who:a?a.uid||null:null,at:Date.now()});
  const says=j&&typeof j.sharing==='boolean'?j.sharing:y&&typeof y.sharing==='boolean'?y.sharing:null;
  if(says!==null&&a)confirmed=says?a.uid:null;
  if(j&&typeof j.sharing==='boolean')write({...read(),who:a?a.uid||null:null,sharing:j.sharing,everyone:!!j.everyone,shared:path==='share'?Date.now():read().shared||0});return j}
 // A server that does not know the newer parts yet refuses the whole card, so share it without that part.
 const send=async(more,only)=>{const p={...profile(),...more};for(const drop of[NEW,['opt'],null])try{return await api('share',p,false,only)}catch(e){if(e.code!=='invalid-fields'||!drop)throw e;drop.forEach(k=>delete p[k])}};
 // Saying yes: only from a tap on Share, for the account that is signed in at that moment.
 const share=async all=>{const a=await settle();if(!a)throw fail('account-required');return send({opt:true,...(all===true?{all:true}:{})},a.uid)};
 // Keeping an already shared card up to date: only when the server has confirmed that this very account shares.
 const reshare=async()=>{const a=await settle(),s=read();if(a&&confirmed===a.uid&&s.sharing&&Date.now()-(s.shared||0)>36e5)try{await send({},a.uid)}catch(e){}};

 // ---- Home button: your place once you have joined, otherwise an invitation to join ----
 const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 20V6h6v14M3 20v-8h6M15 20v-5h6v5M2 20h20"/></svg>';
 function paintButton(){const b=document.querySelector('#hdRanks');if(!b)return;const s=read(),t=s.joined&&s.rank?'#'+s.rank.toLocaleString('en-US'):'Join';const el=b.querySelector('small');if(el.textContent!==t){el.textContent=t;fit()}}
 function button(){const acts=document.querySelector('#title .hd-stage.v2 .hd-actions.has-career');if(!acts||acts.querySelector('#hdRanks'))return;
  const b=document.createElement('button');b.type='button';b.id='hdRanks';b.className='hd-gmbtn hd-career';b.innerHTML=ICON+'<span>Rankings</span><small></small>';b.onclick=()=>{try{sfx('tap')}catch(e){}open()};
  acts.querySelector('#hdCareer').after(b);acts.classList.add('has-ranks');paintButton();fit();if(watch){watch.disconnect();acts.querySelectorAll('#hdCareer span,#hdRanks span').forEach(x=>watch.observe(x));watch.observe(acts)}}
 // Longer languages: both buttons shrink their text together until it fits; the "Join" hint is dropped before anything is cut.
 function fit(){const bs=['#hdCareer','#hdRanks'].map(s=>document.querySelector(s)).filter(Boolean);if(bs.length<2||!bs[0].offsetWidth)return;const over=()=>bs.some(b=>{const r=b.getBoundingClientRect();return[...b.children].some(x=>{const c=x.getBoundingClientRect();return c.width&&(c.left<r.left+5||c.right>r.right-5)})});
  const hint=bs[1].querySelector('small');hint.hidden=false;bs.forEach(b=>b.style.fontSize='');let f=parseFloat(getComputedStyle(bs[0]).fontSize);const shrink=min=>{while(over()&&f>min){f-=.5;bs.forEach(b=>b.style.setProperty('font-size',f+'px','important'))}};shrink(13);if(over()&&!read().joined)hint.hidden=true;shrink(11)}
 const watch=typeof ResizeObserver==='function'?new ResizeObserver(()=>requestAnimationFrame(fit)):null;
 let asked=false,busyPing=false;
 async function refresh(){await settle();const s=read();if(busyPing||document.hidden||Date.now()-(s.at||0)<FRESH||!s.joined&&asked)return;busyPing=true;asked=true;
  try{const a=await account();if(a){await api('ping',card());await reshare()}}catch(e){}finally{busyPing=false}}
 // Accept, decline or remove: the same friend actions as everywhere else in the game.
 async function answer(action,code){const a=await account();let token=a&&a.token;if(!token&&typeof FIRE!=='undefined'&&FIRE)token=await FIRE.token();const r=await fetch(SVC+'/v3/social/act',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({action,code})}).catch(()=>{throw fail('network')});if(!r.ok){const j=await r.json().catch(()=>null);throw fail((j&&j.error)||'http')}setTimeout(()=>requests(true),300)}
 // Friend requests also arrive in the inbox on Home. Asked for at most every three minutes, and kept in memory only.
 let reqAt=0;
 async function requests(force){if(!window.SkylineInbox||!SkylineInbox.requests||document.hidden||!force&&Date.now()-reqAt<18e4)return;
  const a=await settle();let social=false;try{social=localStorage.getItem('skylineSocialRegistered')==='1'}catch(e){}if(!a&&!social)return;reqAt=Date.now();const who=active;
  try{const j=await api('friends',{},true);if(who===active)SkylineInbox.requests(j.requests,async(yes,code)=>{await answer(yes?'accept':'decline',code)},c=>T(c))}catch(e){}}
 const prior=homeTab;homeTab=function(k){const r=prior.apply(this,arguments);try{button();if(k==='play'){setTimeout(refresh,2500);setTimeout(requests,3000)}}catch(e){console.warn('Rankings button',e)}return r};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('#hdRanks')){setTimeout(refresh,1500);setTimeout(requests,2000)}});

 // ---- the screen ----
 const face=r=>`<span class="rk-av">${charSVG(r.ch,34)}</span>`;
 const tokenName=t=>(TOKEN_INFO[t]&&TOKEN_INFO[t][0])||'Token';
 let opening=false;
 async function open(tab='levels'){if(opening)return;opening=true;let v,signed;
  try{signed=!!await account();v=await api('view',{},true)}catch(e){toast(T(e.code));return}finally{opening=false}
  let sel=null,F=null;const S={tab},seen=new Map();
  await modal({cls:'wide rk-modal',html:`<div class="rk-head"><div><div class="mh">Rankings</div><small>Players who chose to appear. Just for fun, no rewards.</small></div><div class="rk-tabs" role="tablist"><button type="button" role="tab" data-rk="levels">Level Rankings</button><button type="button" role="tab" data-rk="active">Active this week</button><button type="button" role="tab" data-rk="friends">Friends</button></div></div><div class="rk-body"><div class="rk-list" tabindex="0"></div><aside class="rk-side"></aside></div><div class="rk-msg" role="status"></div>`,
   btns:[{k:'x',label:'Close'}],onMount:(pn,close)=>{
    const q=s=>pn.querySelector(s),say=t=>{q('.rk-msg').textContent=t||''};
    const row=r=>`<button type="button" class="rk-row${r.you?' you':''}${sel&&sel.id===r.id?' on':''}" data-id="${r.id}"><b class="rk-n">${r.rank}</b>${face(r)}<span class="rk-nm"><b>${esc(r.name)}</b>${r.you?'<i>You</i>':''}</span><span class="rk-lv">Level ${r.level}</span></button>`;
    // ---- Friends tab: requests to answer, your friends, and the profile each one shares ----
    const rarity=l=>TOKEN_LV[l]?TOKEN_LV[l].name:'',tokPic=(t,cls='')=>mdl({token:t,label:tokenName(t)},cls,120,96);
    async function friends(force){if(F&&!force)return drawFriends();q('.rk-body').className='rk-body fr';q('.rk-list').innerHTML='<p class="rk-empty">Loading…</p>';q('.rk-side').innerHTML='';
     try{F=await api('friends',{},true)}catch(e){F=null;q('.rk-list').innerHTML=`<p class="rk-empty">${T(e.code)}</p>`;return}if(S.tab==='friends'){drawFriends();if(F.sharing)reshare()}}
    function drawFriends(){q('.rk-body').className='rk-body fr';
     q('.rk-list').innerHTML=F.requests.map(r=>`<div class="rk-req"><span><b>${esc(r.name)}</b> <small>Friend request</small></span><button type="button" class="btn pri" data-yes="${r.code}">Accept</button><button type="button" class="btn" data-no="${r.code}">Decline</button></div>`).join('')+
      (F.friends.length?F.friends.slice().sort((a,b)=>+b.online-+a.online||a.name.localeCompare(b.name)).map(f=>`<button type="button" class="rk-row fr" data-f="${f.code}"><i class="rk-dot${f.online?' on':''}"></i>${f.card?face(f.card):'<span class="rk-av none"></span>'}<span class="rk-nm"><b>${esc(f.name)}</b><i>${f.online?'Online':'Offline'}</i></span><span class="rk-lv">${f.card?`Level ${f.card.level}`:''}</span></button>`).join(''):F.requests.length?'':'<p class="rk-empty">No friends yet. Tap a player in Level Rankings to add them.</p>');
     q('.rk-side').innerHTML=(F.sharing?`<div class="rk-card"><h3>Your profile</h3><p class="rk-hint">${F.everyone?'Everyone in Rankings can see your full card.':'Your friends can see your token, trophies, wins, Career progress, collection and estate.'}</p></div><button type="button" class="btn" data-s="mine">See my profile</button>${F.everyone?'<button type="button" class="btn" data-s="on">Friends only</button>':v.you.joined?'<button type="button" class="btn" data-s="all">Show to everyone</button>':''}<button type="button" class="btn" data-s="off">Stop sharing</button>`
      :signed?'<div class="rk-card"><h3>Share your profile?</h3><p class="rk-hint">Only your friends will see your token, trophies, wins, Career progress, collection and estate. You can stop at any time.</p></div><button type="button" class="btn pri" data-s="on">Share with friends</button>':'<div class="rk-card"><p class="rk-hint">You need a free account to share your profile.</p></div>')+'<button type="button" class="btn" data-s="more">Friend code &amp; crews</button>';
     const run=(b,f)=>b.onclick=async()=>{b.disabled=true;say('');try{await f()}catch(e){b.disabled=false;say(T(e.code))}};
     pn.querySelectorAll('[data-yes],[data-no]').forEach(b=>run(b,async()=>{await answer(b.dataset.yes?'accept':'decline',b.dataset.yes||b.dataset.no);await friends(true)}));
     pn.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const f=F.friends.find(x=>x.code===b.dataset.f);show(f.card,f)});
     pn.querySelectorAll('[data-s]').forEach(b=>{const k=b.dataset.s;if(k==='more')b.onclick=()=>{close('x');window.SkylineLivingCityOnline?.socialShow().catch(()=>{})};else if(k==='mine')b.onclick=mine;else if(k==='all')b.onclick=()=>askAll(()=>friends(true));else run(b,async()=>{await (k==='on'?share():api('unshare'));await friends(true)})})}
    // Opening your full card to everyone is asked separately, and says exactly what others will see.
    function askAll(back){const B=q('.rk-side');say('');B.innerHTML='<div class="rk-card"><h3>Show your full card to everyone?</h3><p class="rk-hint">Everyone in Rankings will see your token, trophies, wins, Career progress, collection and estate. You can change this at any time.</p></div><button type="button" class="btn pri" data-all>Show to everyone</button><button type="button" class="btn" data-c>Cancel</button>';
     B.querySelector('[data-c]').onclick=back;B.querySelector('[data-all]').onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{const j=await share(true);v.you={...v.you,sharing:true,everyone:!!j.everyone};await back()}catch(x){b.disabled=false;say(T(x.code))}}}
    // Tapping anybody opens their card: at once with what the list shows, then in full if they allow it.
    async function peek(r){const c={...r,basic:true};show(c,null,'card',r);const W=q('.plc');let full=null,why='Only friends can see this player’s trophies and collection.';
     // Seen cards are kept while this window is open, so going back and forth asks the server once.
     if(seen.has(r.id))full=seen.get(r.id);else try{full=(await api('card',{id:r.id},true)).card;seen.set(r.id,full)}catch(e){if(e.code==='player-unavailable'){if(W.isConnected)W.querySelector('.plc-x').click();say(T(e.code));return}why=T(e.code)}
     if(!W.isConnected)return;if(full)show({...full,level:r.level},null,'card',r);else W.querySelector('.plc-more').textContent=why}
    // The player card: a pop-up over the list with the token on a podium, then tabs for collection and trophies.
    const slugOf=c=>{const A=c.fx&&typeof ascArt==='function'?ascArt(c.tok,c.fx):null;return(A&&A.slug)||TOK_SLUG[c.tok]};
    const boardPic=c=>{const sl=slugOf(c);return sl?`<img class="plc-pic" src="items/board/tok-${sl}.webp" alt="${esc(tokenName(c.tok))}">`:tokPic(c.tok,'plc-pic')};
    function show(c,f,tab='card',r=null){const was=pn.querySelector('.plc');if(was)was.querySelector('.plc-x').onclick();const B=c&&c.basic,name=f?f.name:r?r.name:card().name,W=document.createElement('section');W.className='plc';W.setAttribute('role','dialog');W.setAttribute('aria-label',name);const tl=c&&(TOKEN_LV[c.tl]||TOKEN_LV[1]),tot=c&&!B?c.p+c.g+c.s+c.b:0,num=v=>(v|0).toLocaleString('en-US');
     const pw=c?(c.fx&&c.tl===6&&fuseOk(c.tok,c.fx)?fusedPower(c.tok,c.fx):tokenPower(c.tok,c.tl)).txt.split(' · '):[],E=c&&c.est&&window.SkylineEstateCard?SkylineEstateCard.districts(c.est):null;const fr=c&&c.fr?frameDef(c.fr):null,av=`<span class="pav">${charSVG(c?c.ch:'avatar_01',62)}</span>`;
     W.innerHTML=`<div class="plc-rib"><span>Player card</span></div><button type="button" class="plc-x" aria-label="Close">✕</button>
      <div class="plc-main"><div class="plc-info"><div class="plc-id">${c?framed(av,fr):av}<div><h3>${esc(name)}</h3><p>${c?`Level ${c.level}`:''}</p>${f?`<p class="${f.online?'rk-act':''}">${f.online?'Online':'Offline'}</p>`:''}</div></div>
       ${f&&f.crew?`<p class="plc-crew"><small>Crew</small><b>${esc(f.crew)}</b></p>`:''}${B?'<p class="plc-more"></p>':c?`<div class="plc-stat"><span><small>Wins</small><b>${num(c.wins)}</b></span><span><small>Games</small><b>${num(c.games)}</b></span>${c.cw!=null?`<span class="w"><small>Career boards won</small><b>${c.cw} / ${SkylineCareerCore.BOARDS.length}</b></span>`:''}${c.on!=null?`<span class="w"><small>Online</small><em><small>Wins</small> <b>${num(c.ow)}</b> <small>Losses</small> <b>${num(c.on-c.ow)}</b></em></span>`:''}<span class="w"><small>Trophy level</small><b>${trophyLevel(c)}</b></span></div>`:''}
       ${f?`<div class="plc-act"><button type="button" class="btn pri" data-duel>Rivalries</button><button type="button" class="btn" data-rm>Remove friend</button></div>`:r?'<div class="plc-act"><button type="button" class="btn pri" data-add>Add friend</button></div>':''}</div>
       <div class="plc-stage"></div></div>${c&&!B?`<div class="plc-tabs" role="tablist">${[['card','Card'],...(E?[['est','Estate']]:[]),['col','Collection'],['tro','Trophies']].map(([k,l])=>`<button type="button" role="tab" data-plc="${k}">${l}</button>`).join('')}</div>`:''}`;
     const stage=W.querySelector('.plc-stage');
     const views={card:()=>`<div class="plc-hero" style="--r:${tl.ui}"><span class="plc-rar"><span>${c.fx?'Ascendant':tl.name}</span> <small>${c.tl} / ${TL_MAX}</small></span><div class="plc-tok">${boardPic(c)}</div><div class="plc-pw"><b class="plc-tn">${esc(tokenName(c.tok))}</b><p>${pw.map((t,i)=>i?`<span>${esc(t)}</span>`:`<b>${esc(t)}</b>`).join('')}</p></div>${B?'':`<div class="plc-bad"><span><i aria-hidden="true">🏆</i><b>${num(tot)}</b><small>Trophies</small></span><span><i aria-hidden="true">🏛️</i><b>${num(c.lands)}</b><small>Landmarks</small></span></div>`}</div>`,
      est:()=>`<div class="plc-scroll">${E.title?`<p class="plc-ett">${esc(E.title)}</p>`:''}<div class="pf-nums plc-en">${[['Collected',E.have+'/'+E.total],['Mythic',E.myth+'/'+E.total],['Avg rent bonus','+'+E.avg+'%']].map(([l,v])=>`<span><b>${v}</b><small>${l}</small></span>`).join('')}</div><div class="plc-ds">${E.list.map(d=>`<div class="plc-d" style="--g:${d.col}"><b>${esc(d.name)}</b><span class="plc-ch" aria-hidden="true">${d.rows.map(x=>`<i class="${x.lv?'':'no'}" style="--r:${SkylineEstateCard.colours[(x.lv||1)-1]}">${x.lv===5?'♛':x.lv||''}</i>`).join('')}</span><small><span>${d.have?`Rent +${d.avg}%`:'Not collected yet'}</span>${d.set?'<em>Set bonus ✓</em>':d.have?`<span>${d.have}/${d.rows.length}</span>`:''}</small></div>`).join('')}</div></div>`,
      col:()=>`<div class="plc-scroll"><div class="pf-nums">${[['Tokens',c.toks.length],['Dice',c.dice],['Finishes',c.fin],['Surrounds',c.surr]].map(([l,v])=>`<span><b>${num(v)}</b><small>${l}</small></span>`).join('')}</div><div class="pf-toks">${c.toks.filter(t=>TOKEN_INFO[t[0]]).map(([t,l])=>`<figure style="--r:${(TOKEN_LV[l]||TOKEN_LV[1]).ui}">${tokPic(t)}<figcaption>${rarity(l)}</figcaption></figure>`).join('')}</div></div>`,
      tro:()=>`<div class="plc-scroll"><div class="pf-tr">${TROPHY.map(k=>`<span><i aria-hidden="true">${TIER_INFO[k][1]}</i><b>${c[k]|0}</b><small>${TIER_INFO[k][0]}</small></span>`).join('')}</div><p class="rk-count">${tot} / ${c.aw}</p>${c.best.length?`<h4>Best trophies</h4><div class="pf-best">${c.best.map(id=>ACH.find(a=>a.id===id)).filter(Boolean).map(a=>`<span><i aria-hidden="true">${TIER_INFO[a.tier][1]}</i> <b>${esc(a.name)}</b></span>`).join('')}</div>`:''}</div>`};
     const go=k=>{window.SkylineTokenLive?.stop();stage.className='plc-stage v-'+k;stage.innerHTML=c?views[k]():'<p class="rk-empty">This friend has not shared a profile yet.</p>';W.querySelectorAll('[data-plc]').forEach(b=>{const on=b.dataset.plc===k;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
      if(k==='card'&&window.SkylineTokenLive){const im=stage.querySelector('img.plc-pic');if(im){requestAnimationFrame(()=>{if(im.isConnected&&SkylineTokenLive.start(im,slugOf(c)))im.classList.add('live')});im.parentElement.onclick=()=>{if(SkylineTokenLive.poke())try{sfx('tap')}catch(e){}}}}};
     W.querySelectorAll('[data-plc]').forEach(b=>b.onclick=()=>{try{sfx('tap')}catch(e){}go(b.dataset.plc)});go(c?tab:'none');
     const host=q('.rk-body').parentElement,kids=[...host.children].filter(x=>x!==W),shut=()=>{window.SkylineTokenLive?.stop();W.remove();kids.forEach(x=>x.inert=false)};W.querySelector('.plc-x').onclick=shut;host.append(W);kids.forEach(x=>x.inert=true);W.querySelector('.plc-x').focus({preventScroll:true});
     const d=W.querySelector('[data-duel]');if(d)d.onclick=()=>{close('x');window.SkylineLivingCityOnline?.rivalsShow()};
     const ad=W.querySelector('[data-add]');if(ad)ad.onclick=()=>befriend(r,ad,t=>{ad.textContent=t});
     const m=W.querySelector('[data-rm]');if(m)m.onclick=async()=>{if(!m.dataset.sure){m.dataset.sure='1';m.textContent='Tap again to remove';return}m.disabled=true;try{await answer('remove',f.code);shut();await friends(true)}catch(e){shut();say(T(e.code))}}}
    // Your own card, exactly as a friend sees it.
    const mine=()=>show({...profile(),level:lvlOf(PREF.xp)},null);
    function list(){pn.querySelectorAll('[data-rk]').forEach(b=>{const on=b.dataset.rk===S.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});if(S.tab==='friends'){friends();return}q('.rk-body').className='rk-body';
     const rows=v[S.tab],count=S.tab==='levels'?v.you.total:v.week;
     q('.rk-list').innerHTML=(rows.length?`<p class="rk-count">${count===1?'1 player':`${count} players`}</p>`+rows.map(row).join('')+(S.tab==='levels'&&v.mine&&!rows.some(r=>r.you)?`<p class="rk-gap" aria-hidden="true">···</p>`+row(v.mine):''):`<p class="rk-empty">${S.tab==='levels'?'Nobody has joined yet. Be the first!':'Nobody has played this week yet.'}</p>`);
     q('.rk-list').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const id=b.dataset.id,r=[...v.levels,...v.active,v.mine].find(x=>x&&x.id===id);sel=r.you?null:r;say('');list();side();if(r.you)mine();else peek(r)})}
    function side(){if(S.tab==='friends')return;const B=q('.rk-side');
     if(sel){const r=sel;B.innerHTML=`<div class="rk-card pic"><span class="rk-av big">${charSVG(r.ch,60)}</span><h3>${esc(r.name)}</h3><p>Level ${r.level} · #${r.rank}</p><p class="rk-tok"><span aria-hidden="true">${esc(r.tok)}</span> ${esc(tokenName(r.tok))}</p>${r.week?'<p class="rk-act">Played this week</p>':''}</div><button type="button" class="btn pri" data-a="friend">Add friend</button><div class="rk-two"><button type="button" class="btn" data-a="report">Report</button><button type="button" class="btn" data-a="block">Block</button></div>`}
     else if(v.you.joined)B.innerHTML=`<div class="rk-card pic"><span class="rk-av big">${charSVG(myChar(),60)}</span><h3>${esc(v.mine.name)}</h3><p class="rk-place">#${v.you.rank}</p><p>Level ${v.you.level}</p></div><button type="button" class="btn pri" data-a="mine">See my profile</button>${v.you.everyone?'':'<button type="button" class="btn" data-a="all">Show my full card</button>'}<p class="rk-hint">Tap a player to see their card.</p>`;
     else B.innerHTML=`<div class="rk-card"><h3>Show me in Rankings?</h3><p class="rk-hint">Others will see your name, avatar, level and token, and whether you played this week. You can leave at any time in Settings.</p></div>${signed?'<button type="button" class="btn pri" data-a="join">Show me</button>':'<p class="rk-hint">You need a free account to join.</p><button type="button" class="btn pri" data-a="account">Open account</button>'}`;
     B.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a,b))}
    async function befriend(r,b,tell=say){b.disabled=true;try{const f=await api('friend',{id:r.id,name:card().name});b.textContent=f.state==='friends'?'Friends':'Request sent';b.setAttribute('aria-disabled','true');F=null;try{localStorage.setItem('skylineSocialRegistered','1')}catch(e){}}catch(e){b.disabled=false;tell(T(e.code))}}
    async function act(a,b){const r=sel;say('');if(a==='mine'){mine();return}if(a==='all'){askAll(side);return}
     if(a==='account'){close('x');window.SkylineAccounts.open();return}
     // Reporting and blocking ask first, in the same panel, so a mis-tap changes nothing.
     if(a==='report'||a==='block'){const B=q('.rk-side');B.innerHTML=a==='block'?`<div class="rk-card"><h3>${esc(r.name)}</h3><p class="rk-hint">You will not see each other in Rankings, and any friendship ends. You can undo this in Settings.</p></div><button type="button" class="btn pri" data-b="1">Block</button><button type="button" class="btn" data-c>Cancel</button>`
       :`<div class="rk-card"><h3>What’s wrong?</h3></div><div class="rk-two"><button type="button" class="btn" data-w="name">Offensive name</button><button type="button" class="btn" data-w="cheat">Cheating or griefing</button><button type="button" class="btn" data-w="other">Something else</button><button type="button" class="btn" data-c>Cancel</button></div>`;
      B.querySelector('[data-c]').onclick=side;const run=async(p,body,done)=>{B.querySelectorAll('button').forEach(x=>x.disabled=true);try{await api(p,body);await reload();say(done)}catch(e){say(T(e.code));side()}};
      if(a==='block')B.querySelector('[data-b]').onclick=()=>run('block',{id:r.id,name:card().name},'Player blocked.');else B.querySelectorAll('[data-w]').forEach(x=>x.onclick=()=>run('report',{id:r.id,why:x.dataset.w},'Thanks. The report was sent.'));return}
     if(a==='friend')return befriend(r,b);b.disabled=true;try{if(a==='join'){await api('join',card());await reload()}}
     catch(e){b.disabled=false;say(T(e.code))}}
    async function reload(){v=await api('view',{},true);sel=null;list();side()}
    pn.querySelectorAll('[data-rk]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.rk;say('');list();side();q('.rk-list').scrollTop=0});list();side()}})}

 // ---- Settings › Help & data: leave or join, and undo blocks ----
 if(typeof paneSettings==='function'){const ps=paneSettings;paneSettings=function(T0){const r=ps.apply(this,arguments);try{const body=T0.querySelector('.stbody');if(setup.stCat==='help'&&body&&!body.querySelector('#stRanks')){
   const s=read(),sec=document.createElement('section');sec.className='stp';sec.innerHTML='<h3>Rankings</h3>'+stRow('Show me in Rankings','Others will see your name, avatar, level and token, and whether you played this week.',stSw('stRanks',!!s.joined,'Show me in Rankings'))+stRow('Share my profile with friends','Only your friends will see your token, trophies, wins, Career progress, collection and estate.',stSw('stShare',!!s.sharing,'Share my profile with friends'))+stRow('Show my full card to everyone','Everyone in Rankings will see it, not only your friends.',stSw('stShareAll',!!s.everyone,'Show my full card to everyone'))+(s.blocked?stRow('Blocked players','You will not see each other in Rankings.','<button type="button" class="ibtn stbtn" id="stRkUn">Unblock everyone</button>'):'');
   const at=body.querySelector('.stcard')?.closest('.stp');at?at.before(sec):body.append(sec);
   const b=sec.querySelector('#stRanks');b.onclick=async()=>{const on=b.getAttribute('aria-checked')!=='true';b.disabled=true;try{if(on)await api('join',card());else await api('leave');toast(on?'You are now in Rankings.':'You are no longer in Rankings.')}catch(e){toast(T(e.code))}b.disabled=false;const j=!!read().joined;b.classList.toggle('on',j);b.setAttribute('aria-checked',j)};
   const h=sec.querySelector('#stShare');h.onclick=async()=>{const on=h.getAttribute('aria-checked')!=='true';h.disabled=true;try{await (on?share():api('unshare'))}catch(e){toast(T(e.code))}h.disabled=false;paint()};
   const g=sec.querySelector('#stShareAll'),paint=()=>{for(const[x,on]of[[h,!!read().sharing],[g,!!read().everyone]]){x.classList.toggle('on',on);x.setAttribute('aria-checked',on)}};
   g.onclick=async()=>{const on=g.getAttribute('aria-checked')!=='true';g.disabled=true;try{await share(on)}catch(e){toast(T(e.code))}g.disabled=false;paint()};
   // The switches show what this account chose: ask again when the device does not know yet or somebody else signed in.
   (async()=>{const a=await settle();if(a&&!read().at)try{await api('ping',card())}catch(e){}if(!b.isConnected||b.disabled||h.disabled||g.disabled)return;b.classList.toggle('on',!!read().joined);b.setAttribute('aria-checked',!!read().joined);paint()})();
   const u=sec.querySelector('#stRkUn');if(u)u.onclick=async()=>{u.disabled=true;try{await api('unblock');write({...read(),blocked:0});u.closest('.strow').remove();toast('Everyone is unblocked.')}catch(e){u.disabled=false;toast(T(e.code))}}}}catch(e){console.warn('Rankings setting',e)}return r}}

 const st=document.createElement('style');st.id='skyline-rankings';st.textContent=`
#title .hd-stage.v2 .hd-actions.has-ranks #hdCareer,#title .hd-stage.v2 .hd-actions.has-ranks #hdRanks{grid-column:auto;justify-self:stretch;width:100%!important;min-width:0;padding-inline:8px;gap:6px;font-size:clamp(13px,1.6vw,18px)}
#title #hdRanks small[hidden]{display:none}#title .has-ranks #hdRanks svg,#title .has-ranks #hdCareer svg{flex:none}html.light #title #hdRanks small{color:#7a5410!important;opacity:1!important}
.rk-modal{width:min(820px,96vw)!important;max-width:none!important}.rk-modal .mp,.rk-modal.mp{max-width:none}
.rk-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.rk-head small{font-size:12px;opacity:.85}
.rk-tabs{display:flex;gap:6px}.rk-tabs button{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #2f5166;background:transparent;color:inherit;font:700 13px var(--body,system-ui);cursor:pointer}.rk-tabs .on{background:#e2b13c;border-color:#f4d28b;color:#1b1303}
.rk-body{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(190px,1fr);gap:12px;height:min(56dvh,420px);min-height:0}
.rk-list{overflow-y:auto;-webkit-overflow-scrolling:touch;min-height:0;display:grid;align-content:start;gap:5px;padding:2px}
.rk-count,.rk-empty,.rk-gap,.rk-hint,.rk-card p{margin:0;font-size:12.5px;line-height:1.35}.rk-count{opacity:.8}.rk-gap{text-align:center;opacity:.7}.rk-empty{padding:18px 8px;text-align:center}
.rk-row{display:grid;grid-template-columns:minmax(26px,auto) 34px minmax(0,1fr) auto;align-items:center;gap:9px;min-height:46px;padding:4px 12px 4px 8px;border-radius:12px;border:1px solid #2f5166;background:linear-gradient(180deg,#0f2a3d,#0a1f2e);color:#f2f5f7;text-align:left;cursor:pointer;font:600 14px var(--body,system-ui)}
.rk-row.you{border-color:#e2b13c;background:#2a2413}.rk-row.on{box-shadow:0 0 0 2px #7fd0ff}.rk-n{text-align:center;font-variant-numeric:tabular-nums;color:#f4d28b}
.rk-av{display:block;width:34px;height:34px;border-radius:50%;overflow:hidden}.rk-av img,.rk-av svg{display:block;width:100%;height:100%}.rk-av.big{width:60px;height:60px;border:2px solid #e2b13c}
.rk-nm{display:flex;align-items:baseline;gap:7px;min-width:0}.rk-nm b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rk-nm i{font-style:normal;font-size:11px;color:#f4d28b}.rk-lv{font-size:12.5px;white-space:nowrap;opacity:.92}
.rk-side{overflow-y:auto;min-height:0;display:flex;flex-direction:column;gap:7px;padding:10px;border-radius:14px;border:1px solid #2f5166}.rk-modal .btn{min-height:44px}.rk-side .btn{margin:0;width:100%;flex:none;padding-inline:8px}.rk-two{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.rk-card{display:grid;justify-items:center;text-align:center;gap:3px;margin-bottom:auto}.rk-card h3{margin:0;font-size:17px;overflow-wrap:anywhere}.rk-place{font-size:22px!important;font-weight:800;color:#f4d28b}.rk-act{color:#8be0a8}.rk-msg{min-height:16px;font-size:12.5px;text-align:center}
@media (max-width:760px){.rk-tabs button{padding:0 10px;font-size:12.5px}}
.rk-row.fr{grid-template-columns:10px 34px minmax(0,1fr) auto}.rk-dot{width:9px;height:9px;border-radius:50%;background:#7b8b97}.rk-dot.on{background:#3ecf6f}.rk-av.none{background:#22384a}
.rk-req{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:7px;align-items:center;padding:5px 5px 5px 12px;border-radius:12px;border:1px solid #e2b13c}.rk-req span{min-width:0;overflow-wrap:anywhere}.rk-req small{opacity:.8}.rk-req .btn{margin:0;padding:0 12px}
.rk-side h4,.plc h4{margin:0;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#f4d28b}
.rk-modal .mp,.rk-modal.mp{position:relative}
.plc{position:absolute;inset:0;z-index:5;display:grid;grid-template-rows:auto minmax(0,1fr) auto;padding:8px 12px 0;border-radius:inherit;background:linear-gradient(180deg,#1b3a63,#0f2240);color:#f2f5f7;animation:plcIn .22s ease-out}@keyframes plcIn{from{opacity:0;transform:scale(.96)}}
.plc-rib{justify-self:center;min-width:230px;padding:5px 30px 7px;text-align:center;font:800 18px/1.2 var(--display,system-ui);color:#2a1c05;background:linear-gradient(180deg,#ffe9a8,#e2b13c);clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%)}
.plc-x{position:absolute;top:2px;right:4px;width:44px;height:44px;border:0;background:none;color:#fff;font:800 20px system-ui;cursor:pointer}
.plc-main{display:grid;grid-template-columns:minmax(178px,.8fr) minmax(0,2fr);gap:10px;min-height:0;margin-top:7px}
.plc-info{display:flex;flex-direction:column;gap:7px;min-height:0;overflow-y:auto;padding:10px;border-radius:16px;background:#fff8e6;color:#13284a}.plc-id{display:flex;gap:10px;align-items:center}.plc-id>div{min-width:0}.plc-id .pav{display:block;width:62px;height:62px;border-radius:50%;overflow:hidden;flex:none;border:2px solid #e2b13c}.plc-id .pav img{display:block;width:100%;height:100%}.plc-id h3{margin:0;font-size:17px;line-height:1.15;overflow-wrap:anywhere}.plc-id p{margin:0;font-size:12.5px}.plc-info .rk-act{color:#17663a;font-weight:700}
.plc-more{margin:0;font-size:12.5px;line-height:1.35}.plc-crew{margin:0;padding:4px 9px;border-radius:9px;background:#f0e2be;display:flex;justify-content:space-between;gap:8px;font-size:12.5px}.plc-stat{display:grid;grid-template-columns:1fr 1fr;gap:6px}.plc-stat span{display:flex;justify-content:space-between;align-items:center;gap:4px;padding:4px 9px;border-radius:9px;background:#13284a;color:#fff;font-size:12.5px;min-width:0}.plc-stat small{font-size:11px;overflow:hidden;text-overflow:ellipsis}
.plc-stat .w{grid-column:1/-1}.plc-stat .w>small{overflow:visible;white-space:normal;line-height:1.15}.plc-stat em{font-style:normal;white-space:nowrap}.plc-stat em small{opacity:.85}.plc-stat em b:first-of-type{margin-right:5px}.plc-stat b{white-space:nowrap}.plc-act{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:6px;margin-top:auto}.plc-act .btn{margin:0;padding:0 6px;min-height:44px;font-size:12.5px;line-height:1.1;white-space:normal}
.plc-stage{position:relative;min-height:0;border-radius:16px;overflow:hidden;background:#0c2036;display:grid}.plc-stage.v-none{place-items:center}.plc-stage.v-card{background:#5fb4e0 url(art/home-coral-bay.webp) center 42%/cover}
.plc-hero{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr) auto;justify-items:center;padding:7px 8px 6px;min-height:0;background:linear-gradient(180deg,#0a1f2e33,#0a1f2e00 40%,#0a1f2ebb)}
.plc-rar,.plc-tn{font-weight:800;color:#fff;text-shadow:0 1px 3px #000}.plc-rar{padding:3px 18px;border-radius:99px;background:var(--r);font-size:13px;border:1.5px solid #ffffffb0}.plc-tn{font-size:15px}
.plc-tok{position:relative;min-height:0;height:100%;aspect-ratio:1;display:grid;place-items:end center}.plc-tok::before{content:'';position:absolute;left:4%;right:4%;bottom:0;height:22%;border-radius:50%;background:radial-gradient(#ffe9a8cc,#ffe9a800 70%)}.plc-pic{position:relative;display:block;height:100%;width:100%;object-fit:contain;filter:drop-shadow(0 6px 10px #0009);animation:plcBob 3.4s ease-in-out infinite}@keyframes plcBob{50%{transform:translateY(-4px)}}
.plc-rar small{font-size:11px;opacity:.9}.plc-pw{display:grid;justify-items:center;gap:4px;max-width:100%}.plc-pw p{margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:4px}.plc-pw p>*{padding:2px 9px;border-radius:99px;font-size:11.5px;line-height:1.35;color:#fff;background:#0c2036e0;border:1px solid #ffffff55}.plc-pw p>b{background:var(--r);border-color:#ffffffb0}
.plc-ett{margin:0;text-align:center;font-weight:800;color:#ffe08a}.plc .pf-nums.plc-en{grid-template-columns:repeat(3,1fr)}.plc-ds{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:7px}.plc-d{display:grid;gap:4px;padding:7px 9px;border-radius:11px;background:#13284a;border-left:5px solid var(--g);color:#fff;min-width:0}.plc-d>b{font-size:13px;overflow-wrap:anywhere}.plc-ch{display:flex;gap:4px}.plc-ch i{width:20px;height:20px;border-radius:6px;display:grid;place-items:center;font:800 11px system-ui;color:#101c30;background:var(--r)}.plc-ch .no{background:none;border:1.5px dashed #7f93b0}.plc-d small{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 8px;font-size:11.5px;color:#cfdcec}.plc-d em{font-style:normal;font-weight:700;color:#7fe0a8}
.plc-pic.live{animation:none}.plc-rar,.plc-pw{position:relative;z-index:1}.plc-pw p>*{display:inline-block}.plc-pw p>*::first-letter{text-transform:uppercase}.plc-tok{cursor:pointer}
.plc-bad{position:absolute;right:8px;top:50%;transform:translateY(-50%);display:grid;gap:8px}.plc-bad span{width:68px;min-height:68px;border-radius:50%;background:#0c2036d9;border:1.5px solid #e2b13c;display:grid;place-content:center;justify-items:center;line-height:1.1}.plc-bad i{font-style:normal;font-size:15px}.plc-bad b{font-size:14px;color:#ffe08a}.plc-bad small{font-size:9.5px;max-width:62px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.plc-scroll{overflow-y:auto;padding:10px;display:grid;align-content:start;gap:9px;min-height:0}.plc .pf-nums{grid-template-columns:repeat(4,1fr)}
.plc-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;padding-top:7px}.plc-tabs button{min-height:44px;border:0;border-radius:14px 14px 0 0;background:#2f5f94;color:#eaf3fb;font:800 14px var(--display,system-ui);cursor:pointer}.plc-tabs .on{background:linear-gradient(180deg,#ffe9a8,#e2b13c);color:#2a1c05}
.pf-toks figure{margin:0;border-radius:11px;padding:2px;background:var(--r);text-align:center}.pf-toks figcaption{font-size:9.5px;font-weight:800;color:#fff;text-shadow:0 1px 2px #000;padding:1px 0 2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html.calm .plc,html.calm .plc-pic{animation:none}@media(prefers-reduced-motion:reduce){.plc,.plc-pic{animation:none}}
.pf-tr,.pf-nums{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.pf-tr span,.pf-nums span{display:grid;justify-items:center;padding:5px 2px;border-radius:10px;background:#ffffff12;min-width:0}.pf-tr i{font-style:normal;font-size:16px}.pf-tr b,.pf-nums b{font-size:15px}.pf-tr small,.pf-nums small{font-size:10.5px;opacity:.9;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-best{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.pf-best span{padding:7px 10px;border-radius:11px;background:#ffffff14;font-size:12.5px}.pf-best i{font-style:normal}.pf-toks{display:grid;grid-template-columns:repeat(auto-fill,minmax(68px,1fr));gap:7px}.pf-toks img,.pf-toks svg{display:block;width:100%;height:auto;border-radius:9px}
html.light .rk-side h4{color:#7a5410}
@media (max-height:500px){.rk-modal .mp,.rk-modal.mp{gap:6px}.rk-body{height:calc(100dvh - 152px)}.rk-card.pic{grid-template-columns:auto minmax(0,1fr);justify-items:start;text-align:left;column-gap:10px;gap:1px 10px}.rk-card.pic .rk-av{grid-row:1/span 4;align-self:center}.rk-side{padding:8px 10px}.rk-head small{display:none}.rk-av.big{width:46px;height:46px}.rk-msg:empty{display:none}}
@media (max-height:400px){.rk-side{gap:5px;padding:5px 9px}.rk-side p{line-height:1.25}}
@media (max-width:720px){.plc-stat span{padding:4px 7px;gap:3px}.plc-stat small{font-size:10.5px}.plc-pw p>*{padding:1px 7px;font-size:10.5px}}
@media (max-height:350px){.plc-info{gap:4px;padding:7px}.plc-stat{gap:4px}.plc-stat span{padding:2px 7px}.plc-id .pav{width:46px;height:46px}.plc-bad span{width:56px;min-height:56px}}
@media (max-width:600px) and (min-height:421px){.plc-main{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}}
@media (max-width:600px){.rk-body{grid-template-columns:1fr;height:min(64dvh,560px);grid-template-rows:minmax(0,1fr) auto}.rk-side{max-height:34dvh}}
html.light .rk-row{background:#fff;border-color:#d3dbe4;color:#13284a}html.light .rk-row.you{background:#fff6dd;border-color:#d9a23a}html.light .rk-n,html.light .rk-nm i,html.light .rk-place{color:#7a5410}html.light .rk-side,html.light .rk-tabs button{border-color:#d3dbe4}html.light .rk-act{color:#17663a}`;document.head.append(st);
 window.SkylineRankings=Object.freeze({open,refresh,state:read});
 try{if(setup.tab==='play'){button();setTimeout(refresh,4000)}}catch(e){}
})();
