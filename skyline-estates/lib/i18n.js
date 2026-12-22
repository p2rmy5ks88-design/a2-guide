/* Skyline Estates — languages (Wave 1). The game's screens are written in English; this layer swaps finished English
   text on screen for the chosen language as it appears (text, placeholders, labels and titles). Numbers and proper
   names (players, streets, cities, tokens, items, characters) stay as they are and are carried into the translated
   sentence. Anything without a translation stays in English. Dictionaries live in lib/i18n/<code>.js and are
   loaded only when that language is chosen. Settings › Language, or the device language with "System". */
(function(){
  'use strict';
  if(window.SkylineI18n)return;
  const LANGS=[['system','System','System'],['en','English','English'],['es','Español','Spanish'],['pt-BR','Português (Brasil)','Portuguese (Brazil)'],['fr','Français','French'],['de','Deutsch','German'],['it','Italiano','Italian'],['tr','Türkçe','Turkish'],['id','Bahasa Indonesia','Indonesian'],['ja','日本語','Japanese'],['ko','한국어','Korean'],['zh-Hans','中文(简体)','Chinese (Simplified)'],['sv','Svenska','Swedish']];
  const CODES=LANGS.map(l=>l[0]).filter(c=>c!=='system');
  const pref=()=>{try{const p=JSON.parse(localStorage.getItem('skylinePrefs')||'{}');return typeof p.lang==='string'&&(p.langSet||p.lang!=='en')?p.lang:'system'}catch(e){return'system'}};
  function device(){const L=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'en']).map(x=>String(x));
    for(const l of L){const low=l.toLowerCase();if(low.startsWith('pt'))return'pt-BR';if(low.startsWith('zh'))return /tw|hk|mo|hant/.test(low)?'en':'zh-Hans';const b=low.split('-')[0];if(b==='nb'||b==='no')continue;const hit=CODES.find(c=>c.toLowerCase()===b);if(hit)return hit}return'en'}
  const active=()=>{const p=pref();return p==='system'?device():CODES.includes(p)?p:'en'};
  // Placeholders: {#0} numbers, {@0} proper names. Keys are built the same way when strings are collected.
  const NUM=/(?<![@#\w])(?:[−\-+]\s?)?(?:SC\s)?\d[\d,.  ]*(?:\s?[KMB]\b)?%?/g;
  let names=null,nameRe=null,namesAt=0;
  function nameList(){const out=new Set();const add=v=>{if(typeof v==='string'&&v.trim().length>1)out.add(v.trim())};
    try{(typeof SQ!=='undefined'?SQ:[]).forEach(q=>{add(q&&q.n);add(q&&q.c)})}catch(e){}
    try{if(typeof G!=='undefined'&&G&&G.players)G.players.forEach(p=>add(p.name))}catch(e){}
    try{(typeof NAMES!=='undefined'?NAMES:[]).forEach(add)}catch(e){}
    try{Object.values(typeof TOKEN_INFO!=='undefined'?TOKEN_INFO:{}).forEach(v=>add(v&&v[0]))}catch(e){}
    try{(typeof CHARS!=='undefined'?CHARS:[]).forEach(c=>add(c&&c.name))}catch(e){}
    try{for(const k of ['fin','dice','surr','frame','roof'])(typeof itemList==='function'?itemList(k)||[]:[]).forEach(x=>add(x&&x.name))}catch(e){}
    try{(typeof COUNTRIES!=='undefined'?COUNTRIES:[]).forEach(c=>add(c&&c.name))}catch(e){}
    try{if(typeof CITY_DATA!=='undefined')Object.values(CITY_DATA).forEach(c=>add(c&&c.name))}catch(e){}
    try{if(typeof myName==='function')add(myName())}catch(e){}
    try{if(typeof ASCENDANT_ART!=='undefined')Object.values(ASCENDANT_ART).forEach(a=>add(a.name))}catch(e){}
    return[...out].filter(n=>!/^\d/.test(n)).sort((a,b)=>b.length-a.length)}
  function refreshNames(){if(names&&Date.now()-namesAt<4000)return;names=nameList();namesAt=Date.now();const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');nameRe=names.length?new RegExp('(?<![\\p{L}])(?:'+names.map(esc).join('|')+')(?![\\p{L}])','gu'):null}
  function mask(s){const vals={n:[],a:[]};let k=s;if(nameRe)k=k.replace(nameRe,m=>{vals.a.push(m);return'{@'+(vals.a.length-1)+'}'});
    k=k.replace(NUM,m=>{if(!/\d/.test(m))return m;const t=m.trim(),lead=m.slice(0,m.indexOf(t)),tail=m.slice(m.indexOf(t)+t.length);vals.n.push(t);return lead+'{#'+(vals.n.length-1)+'}'+tail});return{key:k,vals}}
  // A number can carry the sentence's own full stop or comma ("floor 68."); don't double it when the translation has one too.
  const unmask=(t,v)=>t.replace(/\{#(\d+)\}([.,]?)/g,(_,i,p,at,all)=>{const x=v.n[+i]??'',next=all.slice(at+_.length);
    // Mid-sentence in the translation ("round 4." -> "Runde 4 in"): leave the English full stop out. It stays before a new sentence.
    return p?(x.endsWith(p)?x:x+p):next&&!/^\s+\p{Lu}/u.test(next)?x.replace(/[.,]$/,''):x}).replace(/\{@(\d+)\}/g,(_,i)=>v.a[+i]??'');
  const keyOf=s=>{refreshNames();return mask(String(s).replace(/\s+/g,' ').trim()).key};
  let dict=null,lang='en';const cache=new Map();
  function tr(raw,deep){if(!dict||typeof raw!=='string')return raw;const s=raw.replace(/\s+/g,' ').trim();if(!s||!/[A-Za-z]/.test(s))return raw;
    if(cache.has(s))return pad(raw,cache.get(s));let out=dict[s];
    if(out==null){refreshNames();const m=mask(s);const t=dict[m.key];out=t!=null?unmask(t,m.vals):byCanon(m)||(deep?null:byShape(s))||s}
    if(cache.size>5000)cache.clear();cache.set(s,out);return pad(raw,out)}
  // Some keys mark a word (a token, a district, "forward") as a number or the other way round. First look the sentence up
  // ignoring the placeholder type, then by its fixed words alone; the inserted part is translated on its own when it can be.
  const PH=/\{[#@]\d+\}/g;let shapes=null,shapesFor=null;
  function index(){if(shapesFor===dict)return;shapesFor=dict;shapes={canon:new Map(),list:[]};
    for(const k in dict){const ph=k.match(PH);if(!ph)continue;const c=k.replace(PH,'\u0001');if(!shapes.canon.has(c))shapes.canon.set(c,{ph,t:dict[k]});
      const lit=c.split('\u0001'),n=(lit.join('').match(/[A-Za-z]/g)||[]).length;if(n>=7)shapes.list.push({ph,t:dict[k],lit,n,re:null})}
    shapes.list.sort((a,b)=>b.n-a.n)}
  const fill=(h,vals)=>h.t.replace(/(\{[#@]\d+\})([.,]?)/g,(_,p,e)=>{const x=vals[h.ph.indexOf(p)]??'';return e&&x.endsWith(e)?x:x+e}).replace(/\s+/g,' ').trim();
  function byCanon(m){index();const ph=m.key.match(PH);if(!ph)return null;const h=shapes.canon.get(m.key.replace(PH,'\u0001'));
    return h?fill(h,ph.map(p=>(p[1]==='#'?m.vals.n:m.vals.a)[+p.slice(2,-1)]??'')):null}
  function byShape(s){index();if(s.length>600)return null;for(const h of shapes.list){const L=h.lit;if(h.n>s.length||!s.startsWith(L[0])||!s.endsWith(L[L.length-1]))continue;
      h.re=h.re||new RegExp('^'+L.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('(.{0,44}?)')+'$');const m=h.re.exec(s);if(!m)continue;
      const v=m.slice(1);if(v.some(x=>/[.!?:]\s/.test(x)||/\w\w.*\s·\s/.test(x)||x.trim().split(' ').length>6))continue;return fill(h,v.map(x=>tr(x,true)))}
    return null}
  const pad=(raw,t)=>{const a=raw.match(/^\s*/)[0],b=raw.match(/\s*$/)[0];return a+t+b};
  const ATTR=['placeholder','aria-label','title','alt'];const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','INPUT','CODE','PRE']);
  const seen=new WeakMap();
  function node(n){if(n.nodeType===3){const p=n.parentNode;if(!p||SKIP.has(p.nodeName)||p.closest&&p.closest('[data-no-i18n]'))return;const v=n.nodeValue;if(seen.get(n)===v)return;const t=tr(v);if(t!==v)n.nodeValue=t;seen.set(n,n.nodeValue);return}
    if(n.nodeType!==1||SKIP.has(n.nodeName)||n.hasAttribute&&n.hasAttribute('data-no-i18n'))return;
    for(const a of ATTR)if(n.hasAttribute(a)){const v=n.getAttribute(a),t=tr(v);if(t!==v)n.setAttribute(a,t)}
    if(n.nodeName==='INPUT'&&/^(button|submit)$/i.test(n.type)&&n.value){const t=tr(n.value);if(t!==n.value)n.value=t}
    for(const c of n.childNodes)node(c)}
  let mo=null;
  function start(){if(mo)return;node(document.body);mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')node(m.target);else if(m.type==='attributes'){const n=m.target,v=n.getAttribute(m.attributeName),t=tr(v);if(t!==v)n.setAttribute(m.attributeName,t)}else m.addedNodes.forEach(node)}});
    mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR})}
  function load(code,done){if(code==='en'){dict=null;lang='en';document.documentElement.lang='en';return done&&done()}
    const s=document.createElement('script');s.src='./lib/i18n/'+code+'.js';s.onload=()=>{const d=window.SKYLINE_I18N&&window.SKYLINE_I18N[code];if(d){dict=d;lang=code;document.documentElement.lang=code;cache.clear();start()}done&&done()};s.onerror=()=>done&&done();document.head.append(s)}
  // Language choice in Settings: a row that opens the list; changing it reloads so every screen is rebuilt cleanly.
  function picker(){const cur=pref();if(typeof modal!=='function')return;
    const btns=LANGS.map(([c,n])=>({k:c,label:(c===cur?'✓ ':'')+n,primary:c===cur}));
    Promise.resolve(modal({cls:'wide i18n-pick',html:'<div class="mh" data-no-i18n>Language</div><p class="small">'+(cur==='system'?'Following your device language.':'')+'</p>',btns:[...btns,{k:'x',label:'Close'}]})).then(k=>{if(!k||k==='x'||k===cur)return;
      try{PREF.lang=k;PREF.langSet=1;savePref()}catch(e){try{const p=JSON.parse(localStorage.getItem('skylinePrefs')||'{}');p.lang=k;p.langSet=1;localStorage.setItem('skylinePrefs',JSON.stringify(p))}catch(_){}}location.reload()})}
  function settingsRow(){const T=document.getElementById('title');if(!T||T.querySelector('#sLang'))return;const ui=T.querySelector('#stUi, #sUi');if(!ui)return;
    const cur=LANGS.find(l=>l[0]===pref())||LANGS[0],label=cur[1]+(cur[0]==='system'?' · '+((LANGS.find(l=>l[0]===device())||[0,'English'])[1]):'');
    const strow=ui.closest('.strow');let row;
    if(strow){row=document.createElement('div');row.className='strow';row.id='sLang';row.innerHTML='<div><b>Language</b><small>Menus, rules and game text. Street and city names stay as they are.</small></div><div class="stctl"><button type="button" class="seg-btn sm" id="sLangB" data-no-i18n>🌐 '+label+' ›</button></div>';strow.before(row)}
    else{const card=ui.closest('.card');if(!card)return;row=document.createElement('div');row.className='card';row.id='sLang';row.innerHTML='<div class="ch">🌐 Language</div><button type="button" class="sm" id="sLangB" data-no-i18n>'+label+' ›</button>';card.before(row)}
    row.querySelector('#sLangB').onclick=picker}
  const css=document.createElement('style');css.textContent='#sLangB{border-radius:999px;padding:8px 14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:inherit;font-weight:700;white-space:nowrap}';document.head.append(css);
  const T=document.getElementById('title');if(T)new MutationObserver(()=>{if(T.querySelector('#stUi, #sUi')&&!T.querySelector('#sLang'))settingsRow()}).observe(T,{childList:true,subtree:true});
  window.SkylineI18n=Object.freeze({version:1,LANGS,active,pref,device,keyOf,tr:s=>tr(s),picker,_load:load});
  const want=active();if(want!=='en'){if(document.body)load(want);else document.addEventListener('DOMContentLoaded',()=>load(want))}
})();
