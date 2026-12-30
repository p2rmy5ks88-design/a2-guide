/* What is new and where (owner request 30 Dec 2026: "too hidden"). A red dot on the menu until that screen has been opened,
   and a NEW tag on the feature until it has been opened once. Only for people who already played, never for a new player. */
(()=>{'use strict';
if(window.SkylineNews)return;
const NAV={portfolio:'evo',collection:'badge'},old=()=>(PREF.stats?.games|0)>0,seen=k=>PREF.newSeen?.[k]===1;
const done=k=>{if(!seen(k)){(PREF.newSeen??={})[k]=1;savePref()}},fresh=k=>old()&&!seen(k);
const tag=k=>fresh(k)?'<span class="sn-tag">NEW</span>':'';
function dots(){document.querySelectorAll('#title .hd-di[data-dock]').forEach(b=>{const k=NAV[b.dataset.dock];if(!k)return;const on=fresh('nav-'+k),d=b.querySelector('.dot.sn');if(on&&!d&&!b.querySelector('.dot')){const e=document.createElement('em');e.className='dot sn';e.setAttribute('aria-hidden','true');b.append(e)}else if(!on&&d)d.remove()})}
if(typeof homeTab==='function'){const _h=homeTab;homeTab=function(k){const r=_h.apply(this,arguments);try{if(NAV[k])done('nav-'+NAV[k]);dots();requestAnimationFrame(dots)}catch(e){}return r}}
let wait=0;const T=document.getElementById('title');if(T)new MutationObserver(()=>{if(!wait)wait=requestAnimationFrame(()=>{wait=0;try{dots()}catch(e){}})}).observe(T,{childList:true,subtree:true});
const st=document.createElement('style');st.textContent='.sn-tag{display:inline-block;padding:2px 7px;border-radius:99px;background:#ff4d5e;color:#fff;font:800 10px/1.3 system-ui;letter-spacing:.04em;white-space:nowrap}html.light #title .cl-ladder header p b,html.light #title .rf-sort{color:#13284a}html.light #title #rprof .ri *{text-shadow:none}';document.head.append(st);
window.SkylineNews=Object.freeze({tag,done,fresh});
})();
