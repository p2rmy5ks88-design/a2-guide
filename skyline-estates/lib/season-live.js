/* Server-controlled Seasons. The app asks the competition server (public capabilities, no sign-in) for the owner's
   Season content: name, tagline, accent colour and reward track. Only data: every reward is checked against the
   app's own item catalogue, anything unknown is dropped, and with no network or no content the built-in Season is
   used. The last good copy is kept on the device so a new Season shows correctly offline. The Season clock itself
   (45-day Seasons) is built into the app and the server, so the rollover never needs an update. */
(function(){
  'use strict';
  const SVC=(window.SKYLINE_COMPETITION&&window.SKYLINE_COMPETITION.service)||'https://europe-west1-eko-estates.cloudfunctions.net/skylineCompetition';
  const KEY='skyline-season-live-v1',BASE=1000,TIERS=40,ID=/^[a-z][a-z0-9-]{0,23}$/,HEX=/^#[0-9a-f]{6}$/;
  let data=null,at=0,busy=false;
  try{const c=JSON.parse(localStorage.getItem(KEY)||'null');if(c&&c.version===1&&Array.isArray(c.seasons))data=c}catch(e){}
  const shown=n=>n>BASE?n-BASE:n;
  const entry=n=>data&&data.seasons.find(s=>s&&s.n===shown(n))||null;
  const known=(k,id)=>{try{return typeof itemOf==='function'&&!!itemOf(k,id)}catch(e){return false}};
  function clean(r){if(!r||typeof r!=='object')return null;const o={};
    if(Number.isSafeInteger(r.coins)&&r.coins>0&&r.coins<=100000)o.coins=r.coins;
    if(Number.isSafeInteger(r.boost)&&r.boost>0&&r.boost<=10)o.boost=r.boost;
    if(Number.isSafeInteger(r.cores)&&r.cores>0&&r.cores<=5)o.cores=r.cores;
    ['dice','fin','surr'].forEach(k=>{if(typeof r[k]==='string'&&ID.test(r[k])&&known(k,r[k]))o[k]=r[k]});
    return Object.keys(o).length?o:null}
  function name(n){const e=entry(n);return e&&typeof e.name==='string'&&e.name.length<=24?e.name:null}
  function tagline(n){const e=entry(n);return e&&typeof e.tagline==='string'?e.tagline:null}
  function accent(n){const e=entry(n);return e&&typeof e.accent==='string'&&HEX.test(e.accent)?e.accent:null}
  // A tier the owner set replaces that tier only; every other tier keeps the built-in reward. Coins are exact.
  function reward(n,i,prem){const e=entry(n);if(!e||!Number.isInteger(i)||i<1||i>TIERS)return null;const t=prem?e.prem:e.free;return t?clean(t[i]):null}
  function paint(){try{const S=typeof season==='function'&&season();const a=S&&accent(S.n);document.documentElement.style[a?'setProperty':'removeProperty']('--season-live-accent',a||'')}catch(e){}}
  async function refresh(force){if(busy||!force&&Date.now()-at<10*60000)return data;busy=true;
    try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),4000);const r=await fetch(SVC+'/v1/competition/capabilities',{signal:ac.signal,cache:'no-store'});clearTimeout(to);
      const j=await r.json(),sc=j&&j.seasonContent;
      if(sc&&sc.version===1&&Array.isArray(sc.seasons)){data={version:1,seasons:sc.seasons.filter(s=>s&&Number.isInteger(s.n)&&typeof s.name==='string').slice(0,2)};try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}
      try{window.dispatchEvent(new CustomEvent('skyline-capabilities',{detail:j}))}catch(e){}
      at=Date.now();paint()}catch(e){}finally{busy=false}return data}
  // Show the tagline under the Season name on the Season tab.
  if(typeof paneSeason==='function'){const _ps=paneSeason;paneSeason=function(T){const out=_ps.apply(this,arguments);try{const S=season(),tag=tagline(S.n),h=T&&T.querySelector('.sban h2');
      if(tag&&h&&!T.querySelector('.sl-tag')){const p=document.createElement('p');p.className='sl-tag';p.textContent=tag;h.after(p)}}catch(e){}return out}}
  const css=document.createElement('style');css.textContent='.sl-tag{margin:2px 0 6px;font-size:13px;opacity:.85}.sban{border-color:var(--season-live-accent,inherit)}';document.head.append(css);
  paint();setTimeout(()=>refresh(true),1500);addEventListener('online',()=>refresh(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(false)});
  window.SkylineSeasonLive=Object.freeze({version:1,name,tagline,accent,reward,refresh,_data:()=>data});
})();
