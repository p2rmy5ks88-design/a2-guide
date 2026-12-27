/* A calmer match screen on phones held sideways. Presentation only.
   - Only the player whose turn it is gets the full card; the others show token, name and cash (tap any card as before).
   - The tool buttons never slide under Roll; the round chip breaks between groups, not inside them.
   - The log line steps aside after a few seconds and leaves a small button; a new message brings it back.
   - Trophy pop-ups wait for open windows to close and appear at the bottom, clear of the board's rules and prices. */
(function(){'use strict';
if(typeof renderRoster!=='function'||!document.getElementById('ui'))return;
const $id=i=>document.getElementById(i),style=document.createElement('style');
window.achHold=()=>{const m=$id('modals');return !!(m&&m.querySelector('.ov'))};
style.textContent=`
#round .rst{white-space:nowrap}
@media (orientation:landscape) and (max-height:500px){
 #ui #roster{max-width:206px}
 #ui #roster .pcard:not(.cur){max-width:138px;padding-right:9px}
 #ui #roster .pcard:not(.cur) .pg,#ui #roster .pcard:not(.cur) .tag:not(.jail):not(.you){display:none}
 #ui #roster .pcard:not(.cur) .pn{max-width:88px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #ui #roster .pcard.cur .pn{max-width:150px;flex-wrap:nowrap}#ui #roster .pcard.cur .pg{max-width:150px}
 #ui #roster .tag{flex:none;white-space:nowrap}
 #ui #tools{gap:4px;flex-wrap:wrap-reverse;align-content:flex-start;max-height:calc(100% - 158px - env(safe-area-inset-bottom,0px))}
 #ui #round{font-size:12px;padding:5px 12px}#ui #round .rst{display:block}#ui #round .rsep{display:none}
 #ui #roster .pcard.cur{margin-top:5px;padding-top:7px}#ui #roster .nowtag{top:-8px}
 #ui #log{transition:opacity .3s}
 #ui #log.calm-log{left:auto;right:auto;width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;color:transparent!important;overflow:hidden;font-size:0;transform:none;left:var(--logx,50%)}
 #ui #log.calm-log::before{content:'';position:absolute;inset:12px;background:linear-gradient(#f4d28b,#f4d28b) 0 1px/100% 2.5px no-repeat,linear-gradient(#f4d28b,#f4d28b) 0 50%/100% 2.5px no-repeat,linear-gradient(#f4d28b,#f4d28b) 0 calc(100% - 1px)/65% 2.5px no-repeat}
 body:has(#ui:not([hidden])) .achpop{top:auto;bottom:max(10px,env(safe-area-inset-bottom,0px));padding:6px 14px 6px 8px;gap:9px;border-radius:14px;animation-name:achup;max-width:min(320px,calc(100% - 420px))}
 body:has(#ui:not([hidden])) .achpop.bye{animation-name:achdown}
 body:has(#ui:not([hidden])) .achpop .trophy{font-size:25px}body:has(#ui:not([hidden])) .achpop b{font-size:15px}body:has(#ui:not([hidden])) .achpop small{font-size:9.5px}body:has(#ui:not([hidden])) .achpop em{font-size:11px}
 body:has(.achpop) #ui #log{visibility:hidden}
}
@keyframes achup{from{transform:translate(-50%,130%)}}@keyframes achdown{to{transform:translate(-50%,140%);opacity:0}}`;
document.head.append(style);
const round=()=>{const R=$id('round');if(!R||R.querySelector('.rst'))return;const n=R.firstChild;if(!n||n.nodeType!==3)return;const parts=n.data.split(' · ');if(parts.length<3)return;const lead=parts[1].startsWith('🔔')?2:1;if(parts.length<=lead)return; // the countdown stays beside the round
 
 const s=document.createElement('span');s.className='rst';s.textContent=parts.slice(lead).join(' · ');n.data=parts.slice(0,lead).join(' · ');const d=document.createElement('span');d.className='rsep';d.textContent=' · ';n.after(d,s)};
{const _r=renderRoster;renderRoster=function(){const x=_r.apply(this,arguments);try{if(!FAST)round()}catch(e){}return x}}
const L=$id('log');let t=0,last='';
const place=()=>{const R=$id('round'),r=R&&R.getBoundingClientRect(),u=$id('ui').getBoundingClientRect();if(r&&r.width&&!document.documentElement.classList.contains('rot'))L.style.setProperty('--logx',Math.round(r.right-u.left+8)+'px')};
const speak=()=>{if(L.textContent===last)return;last=L.textContent;L.classList.remove('calm-log');L.removeAttribute('title');clearTimeout(t);t=setTimeout(()=>{if(!L.textContent)return;place();L.title=L.textContent;L.classList.add('calm-log')},4200)};
if(L)new MutationObserver(speak).observe(L,{childList:true,characterData:true,subtree:true});
})();
