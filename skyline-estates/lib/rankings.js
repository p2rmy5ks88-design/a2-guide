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
 const account=async()=>{try{const A=window.SkylineAccounts;if(A&&(typeof A.enabled!=='function'||A.enabled()))return await A.player()||null}catch(e){}return null};
 const card=()=>({name:cleanName(myName()||PREF.nick||'Player'),xp:Math.max(0,Math.floor(PREF.xp||0)),tok:setup.slots[0].tok,tl:Math.min(6,Math.max(1,tokLv(setup.slots[0].tok)|0)),ch:window.SkylineAvatars?SkylineAvatars.resolve(myChar()):'avatar_01'});
 async function api(path,body={},guest=false){const a=await account();let token=a&&a.token;if(!token&&guest&&typeof FIRE!=='undefined'&&FIRE)try{token=await FIRE.token()}catch(e){}
  if(!token)throw fail(guest?'sign-in':'account-required');let r,j=null;
  try{r=await fetch(SVC+'/v3/rankings/'+path,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body)})}catch(e){throw fail('network')}
  try{j=await r.json()}catch(e){}if(!r.ok)throw fail(r.status===404&&(!j||j.error!=='player-unavailable')?'not-found':(j&&j.error)||'http');
  const y=j&&(j.you||('joined' in j?j:null));if(y)write({joined:!!y.joined,rank:y.rank||null,total:y.total||0,blocked:y.blocked||0,who:a?a.uid||null:null,at:Date.now()});return j}

 // ---- Home button: your place once you have joined, otherwise an invitation to join ----
 const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 20V6h6v14M3 20v-8h6M15 20v-5h6v5M2 20h20"/></svg>';
 function paintButton(){const b=document.querySelector('#hdRanks');if(!b)return;const s=read(),t=s.joined&&s.rank?'#'+s.rank.toLocaleString('en-US'):'Join';const el=b.querySelector('small');if(el.textContent!==t){el.textContent=t;fit()}}
 function button(){const acts=document.querySelector('#title .hd-stage.v2 .hd-actions.has-career');if(!acts||acts.querySelector('#hdRanks'))return;
  const b=document.createElement('button');b.type='button';b.id='hdRanks';b.className='hd-gmbtn hd-career';b.innerHTML=ICON+'<span>Rankings</span><small></small>';b.onclick=()=>{try{sfx('tap')}catch(e){}open()};
  acts.querySelector('#hdCareer').after(b);acts.classList.add('has-ranks');paintButton();fit();if(watch){watch.disconnect();acts.querySelectorAll('#hdCareer span,#hdRanks span').forEach(x=>watch.observe(x));watch.observe(acts)}}
 // Longer languages: both buttons shrink their text together until it fits; the "Join" hint is dropped before anything is cut.
 function fit(){const bs=['#hdCareer','#hdRanks'].map(s=>document.querySelector(s)).filter(Boolean);if(bs.length<2||!bs[0].offsetWidth)return;const over=()=>bs.some(b=>{const r=b.getBoundingClientRect();return[...b.children].some(x=>{const c=x.getBoundingClientRect();return c.width&&(c.left<r.left+5||c.right>r.right-5)})});
  const hint=bs[1].querySelector('small');hint.hidden=false;bs.forEach(b=>b.style.fontSize='');let f=parseFloat(getComputedStyle(bs[0]).fontSize);while(over()&&f>13){f-=.5;bs.forEach(b=>b.style.setProperty('font-size',f+'px','important'))}if(over()&&!read().joined)hint.hidden=true}
 const watch=typeof ResizeObserver==='function'?new ResizeObserver(()=>requestAnimationFrame(fit)):null;
 let asked=false,busyPing=false;
 async function refresh(){const s=read();if(busyPing||document.hidden||Date.now()-(s.at||0)<FRESH||!s.joined&&asked)return;busyPing=true;asked=true;
  try{const a=await account();if(!a){if(s.joined)write({})}else await api('ping',card())}catch(e){}finally{busyPing=false}}
 const prior=homeTab;homeTab=function(k){const r=prior.apply(this,arguments);try{button();if(k==='play')setTimeout(refresh,2500)}catch(e){console.warn('Rankings button',e)}return r};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.querySelector('#hdRanks'))setTimeout(refresh,1500)});

 // ---- the screen ----
 const face=r=>`<span class="rk-av">${charSVG(r.ch,34)}</span>`;
 const tokenName=t=>(TOKEN_INFO[t]&&TOKEN_INFO[t][0])||'Token';
 let opening=false;
 async function open(tab='levels'){if(opening)return;opening=true;let v,signed;
  try{signed=!!await account();v=await api('view',{},true)}catch(e){toast(T(e.code));return}finally{opening=false}
  let sel=null;const S={tab};
  await modal({cls:'wide rk-modal',html:`<div class="rk-head"><div><div class="mh">Rankings</div><small>Players who chose to appear. Just for fun, no rewards.</small></div><div class="rk-tabs" role="tablist"><button type="button" role="tab" data-rk="levels">Level Rankings</button><button type="button" role="tab" data-rk="active">Active this week</button></div></div><div class="rk-body"><div class="rk-list" tabindex="0"></div><aside class="rk-side"></aside></div><div class="rk-msg" role="status"></div>`,
   btns:[{k:'x',label:'Close'}],onMount:(pn,close)=>{
    const q=s=>pn.querySelector(s),say=t=>{q('.rk-msg').textContent=t||''};
    const row=r=>`<button type="button" class="rk-row${r.you?' you':''}${sel&&sel.id===r.id?' on':''}" data-id="${r.id}"><b class="rk-n">${r.rank}</b>${face(r)}<span class="rk-nm"><b>${esc(r.name)}</b>${r.you?'<i>You</i>':''}</span><span class="rk-lv">Level ${r.level}</span></button>`;
    function list(){pn.querySelectorAll('[data-rk]').forEach(b=>{const on=b.dataset.rk===S.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
     const rows=v[S.tab],count=S.tab==='levels'?v.you.total:v.week;
     q('.rk-list').innerHTML=(rows.length?`<p class="rk-count">${count===1?'1 player':`${count} players`}</p>`+rows.map(row).join('')+(S.tab==='levels'&&v.mine&&!rows.some(r=>r.you)?`<p class="rk-gap" aria-hidden="true">···</p>`+row(v.mine):''):`<p class="rk-empty">${S.tab==='levels'?'Nobody has joined yet. Be the first!':'Nobody has played this week yet.'}</p>`);
     q('.rk-list').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{const id=b.dataset.id,r=[...v.levels,...v.active,v.mine].find(x=>x&&x.id===id);sel=r.you?null:r;say('');list();side()})}
    function side(){const B=q('.rk-side');
     if(sel){const r=sel;B.innerHTML=`<div class="rk-card pic"><span class="rk-av big">${charSVG(r.ch,60)}</span><h3>${esc(r.name)}</h3><p>Level ${r.level} · #${r.rank}</p><p class="rk-tok"><span aria-hidden="true">${esc(r.tok)}</span> ${esc(tokenName(r.tok))}</p>${r.week?'<p class="rk-act">Played this week</p>':''}</div><button type="button" class="btn pri" data-a="friend">Add friend</button><div class="rk-two"><button type="button" class="btn" data-a="report">Report</button><button type="button" class="btn" data-a="block">Block</button></div>`}
     else if(v.you.joined)B.innerHTML=`<div class="rk-card pic"><span class="rk-av big">${charSVG(myChar(),60)}</span><h3>${esc(v.mine.name)}</h3><p class="rk-place">#${v.you.rank}</p><p>Level ${v.you.level}</p></div><p class="rk-hint">Tap a player to see their card.</p>`;
     else B.innerHTML=`<div class="rk-card"><h3>Show me in Rankings?</h3><p class="rk-hint">Others will see your name, avatar, level and token, and whether you played this week. You can leave at any time in Settings.</p></div>${signed?'<button type="button" class="btn pri" data-a="join">Show me</button>':'<p class="rk-hint">You need a free account to join.</p><button type="button" class="btn pri" data-a="account">Open account</button>'}`;
     B.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a,b))}
    async function act(a,b){const r=sel;say('');
     if(a==='account'){close('x');window.SkylineAccounts.open();return}
     // Reporting and blocking ask first, in the same panel, so a mis-tap changes nothing.
     if(a==='report'||a==='block'){const B=q('.rk-side');B.innerHTML=a==='block'?`<div class="rk-card"><h3>${esc(r.name)}</h3><p class="rk-hint">You will not see each other in Rankings, and any friendship ends. You can undo this in Settings.</p></div><button type="button" class="btn pri" data-b="1">Block</button><button type="button" class="btn" data-c>Cancel</button>`
       :`<div class="rk-card"><h3>What’s wrong?</h3></div><div class="rk-two"><button type="button" class="btn" data-w="name">Offensive name</button><button type="button" class="btn" data-w="cheat">Cheating or griefing</button><button type="button" class="btn" data-w="other">Something else</button><button type="button" class="btn" data-c>Cancel</button></div>`;
      B.querySelector('[data-c]').onclick=side;const run=async(p,body,done)=>{B.querySelectorAll('button').forEach(x=>x.disabled=true);try{await api(p,body);await reload();say(done)}catch(e){say(T(e.code));side()}};
      if(a==='block')B.querySelector('[data-b]').onclick=()=>run('block',{id:r.id,name:card().name},'Player blocked.');else B.querySelectorAll('[data-w]').forEach(x=>x.onclick=()=>run('report',{id:r.id,why:x.dataset.w},'Thanks. The report was sent.'));return}
     b.disabled=true;try{if(a==='join'){await api('join',card());await reload()}
      else{const f=await api('friend',{id:r.id,name:card().name});b.textContent=f.state==='friends'?'Friends':'Request sent';b.setAttribute('aria-disabled','true');try{localStorage.setItem('skylineSocialRegistered','1')}catch(e){}return}}
     catch(e){b.disabled=false;say(T(e.code))}}
    async function reload(){v=await api('view',{},true);sel=null;list();side()}
    pn.querySelectorAll('[data-rk]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.rk;list();q('.rk-list').scrollTop=0});list();side()}})}

 // ---- Settings › Help & data: leave or join, and undo blocks ----
 if(typeof paneSettings==='function'){const ps=paneSettings;paneSettings=function(T0){const r=ps.apply(this,arguments);try{const body=T0.querySelector('.stbody');if(setup.stCat==='help'&&body&&!body.querySelector('#stRanks')){
   const s=read(),sec=document.createElement('section');sec.className='stp';sec.innerHTML='<h3>Rankings</h3>'+stRow('Show me in Rankings','Others will see your name, avatar, level and token, and whether you played this week.',stSw('stRanks',!!s.joined,'Show me in Rankings'))+(s.blocked?stRow('Blocked players','You will not see each other in Rankings.','<button type="button" class="ibtn stbtn" id="stRkUn">Unblock everyone</button>'):'');
   const at=body.querySelector('.stcard')?.closest('.stp');at?at.before(sec):body.append(sec);
   const b=sec.querySelector('#stRanks');b.onclick=async()=>{const on=!read().joined;b.disabled=true;try{if(on)await api('join',card());else await api('leave');toast(on?'You are now in Rankings.':'You are no longer in Rankings.')}catch(e){toast(T(e.code))}b.disabled=false;const j=!!read().joined;b.classList.toggle('on',j);b.setAttribute('aria-checked',j)};
   const u=sec.querySelector('#stRkUn');if(u)u.onclick=async()=>{u.disabled=true;try{await api('unblock');write({...read(),blocked:0});u.closest('.strow').remove();toast('Everyone is unblocked.')}catch(e){u.disabled=false;toast(T(e.code))}}}}catch(e){console.warn('Rankings setting',e)}return r}}

 const st=document.createElement('style');st.id='skyline-rankings';st.textContent=`
#title .hd-stage.v2 .hd-actions.has-ranks #hdCareer,#title .hd-stage.v2 .hd-actions.has-ranks #hdRanks{grid-column:auto;justify-self:stretch;width:100%!important;min-width:0;padding-inline:8px;gap:6px;font-size:clamp(13px,1.6vw,18px)}
#title #hdRanks small[hidden]{display:none}html.light #title #hdRanks small{color:#7a5410!important;opacity:1!important}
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
@media (max-height:500px){.rk-modal .mp,.rk-modal.mp{gap:6px}.rk-body{height:calc(100dvh - 152px)}.rk-card.pic{grid-template-columns:auto minmax(0,1fr);justify-items:start;text-align:left;column-gap:10px;gap:1px 10px}.rk-card.pic .rk-av{grid-row:1/span 4;align-self:center}.rk-side{padding:8px 10px}.rk-head small{display:none}.rk-av.big{width:46px;height:46px}.rk-msg:empty{display:none}}
@media (max-width:600px){.rk-body{grid-template-columns:1fr;height:min(64dvh,560px);grid-template-rows:minmax(0,1fr) auto}.rk-side{max-height:34dvh}}
html.light .rk-row{background:#fff;border-color:#d3dbe4;color:#13284a}html.light .rk-row.you{background:#fff6dd;border-color:#d9a23a}html.light .rk-n,html.light .rk-nm i,html.light .rk-place{color:#7a5410}html.light .rk-side,html.light .rk-tabs button{border-color:#d3dbe4}html.light .rk-act{color:#17663a}`;document.head.append(st);
 window.SkylineRankings=Object.freeze({open,refresh,state:read});
 try{if(setup.tab==='play'){button();setTimeout(refresh,4000)}}catch(e){}
})();
