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
html.mt #ui #roster{max-width:206px}
html.mt #ui #roster .pcard:not(.cur){max-width:138px;padding-right:9px}
html.mt #ui #roster .pcard:not(.cur) .pg,html.mt #ui #roster .pcard:not(.cur) .tag:not(.jail):not(.you){display:none}
html.mt #ui #roster .pcard:not(.cur) .pn{max-width:88px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html.mt #ui #roster .pcard.cur .pn{max-width:150px;flex-wrap:nowrap}html.mt #ui #roster .pcard.cur .pg{max-width:150px}
html.mt #ui #roster .tag{flex:none;white-space:nowrap}
html.mt #ui #tools{gap:4px;flex-wrap:wrap-reverse;align-content:flex-start;max-height:calc(100% - 158px - env(safe-area-inset-bottom,0px))}
html.mt #ui #round{font-size:12px;padding:5px 12px}html.mt #ui #round .rst{display:block}html.mt #ui #round .rsep{display:none}
html.mt #ui #roster .pcard.cur{margin-top:5px;padding-top:7px}html.mt #ui #roster .nowtag{top:-8px;left:auto;right:5px;max-width:calc(100% - 8px);overflow:hidden;text-overflow:ellipsis}
/* the dice result keeps to the corner: the moving token is in the middle of the screen (owner report 31 Dec 2026) */
#ui #diceHud{left:auto;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(max(12px,env(safe-area-inset-bottom,0px)) + 76px);transform:scale(.6);transform-origin:100% 100%}#ui #diceHud.on{transform:none}html.mt #ui #diceHud{box-sizing:border-box;gap:8px;padding:6px 10px 6px 6px}html.mt #ui #diceHud .dface{width:40px;height:40px}html.mt #ui #diceHud b{min-width:32px;font-size:26px}@media(max-width:740px){html.mt #ui #diceHud{gap:5px;padding:4px 8px 4px 4px;border-radius:14px}html.mt #ui #diceHud .dface{width:32px;height:32px;padding:4px}html.mt #ui #diceHud b{min-width:26px;font-size:21px}html.mt #ui #diceHud em{font-size:9.5px;padding:2px 6px;letter-spacing:0}}
html.mt #ui #log{transition:opacity .3s}
html.mt #ui #log.calm-log{width:44px;height:44px;min-height:44px;padding:0;border-radius:50%;color:transparent!important;overflow:hidden;font-size:0;transform:none}
html.mt #ui #log.calm-log::before{content:'';position:absolute;inset:12px;background:linear-gradient(#f4d28b,#f4d28b) 0 1px/100% 2.5px no-repeat,linear-gradient(#f4d28b,#f4d28b) 0 50%/100% 2.5px no-repeat,linear-gradient(#f4d28b,#f4d28b) 0 calc(100% - 1px)/65% 2.5px no-repeat}
html.mt body:has(#ui:not([hidden])) .achpop{top:auto;bottom:max(10px,env(safe-area-inset-bottom,0px));padding:8px 14px 8px 8px;gap:9px;border-radius:14px;animation-name:achup;max-width:min(320px,calc(100% - 420px))}
html.mt body:has(#ui:not([hidden])) .achpop.bye{animation-name:achdown}
html.mt body:has(#ui:not([hidden])) .achpop .trophy{font-size:25px}html.mt body:has(#ui:not([hidden])) .achpop b{font-size:15px}html.mt body:has(#ui:not([hidden])) .achpop small{font-size:9.5px}html.mt body:has(#ui:not([hidden])) .achpop em{font-size:11px}
html.mt body:has(.achpop) #ui #log{visibility:hidden}
html.mt #ui #roster{gap:3px;padding-top:10px;z-index:1}html.mt #ui #roster .pcard{min-height:44px;flex:none}
html.mt #ui #prompt .ptx{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}html.mt #ui #prompt .sub{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html.mt #ui #radio{width:44px;height:44px;padding:0;justify-content:center;border-radius:50%;box-sizing:border-box}html.mt #ui #radio .rl{display:none}
#songLine{display:none}html.mt #ui #songLine.on{position:absolute;z-index:1;display:flex;align-items:center;gap:7px;height:28px;box-sizing:border-box;padding:0 11px 0 8px;border-radius:99px;background:#0b1424e0;border:1px solid #e2b13c88;color:#f2f5f7;font:600 12px var(--body);pointer-events:none}#songLine span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#songLine i{flex:none;font-style:normal;color:#ffc61a}
html.mt #ui #radio.song{width:auto;justify-content:flex-start;gap:9px;padding:0 14px 0 12px;border-radius:22px;border-color:#e2b13c}html.mt #ui #radio.song .rl{display:flex;min-width:0;max-width:none;font-size:12.5px}html.mt #ui #radio.song .rl .rt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}html.mt #ui #radio.song .eq{flex:none}
html.mt #ui #log:not(.calm-log){box-sizing:border-box}html.mt #skyAssist .sa-hint{box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html.mt #boardKitChip,html.mt #auroraChip,html.mt .achpop{box-sizing:border-box;min-width:0!important}html.mt .achpop>*{min-width:0}
@keyframes achup{from{opacity:0}}@keyframes achdown{to{opacity:0}}`;
document.head.append(style);
const round=()=>{const R=$id('round');if(!R||R.querySelector('.rst'))return;const n=R.firstChild;if(!n||n.nodeType!==3)return;const parts=n.data.split(' · ');if(parts.length<3)return;const lead=parts[1].startsWith('🔔')?2:1;if(parts.length<=lead)return; // the countdown stays beside the round
 
 const s=document.createElement('span');s.className='rst';s.textContent=parts.slice(lead).join(' · ');n.data=parts.slice(0,lead).join(' · ');const d=document.createElement('span');d.className='rsep';d.textContent=' · ';n.after(d,s)};
{const _r=renderRoster;renderRoster=function(){const x=_r.apply(this,arguments);try{if(!FAST)round()}catch(e){}return x}}
const L=$id('log');let t=0,last='';
const speak=()=>{if(L.textContent===last)return;last=L.textContent;L.classList.remove('calm-log');L.removeAttribute('title');clearTimeout(t);t=setTimeout(()=>{if(!L.textContent)return;L.title=L.textContent;L.classList.add('calm-log');soon()},4200)};
if(L)new MutationObserver(speak).observe(L,{childList:true,characterData:true,subtree:true});

/* ---------- every item gets its own space ----------
   Measures the match screen's items and shares out the room, so nothing covers anything else on a small phone, in any
   language and with any buttons showing. Works in the page's own frame, also when the page is turned (html.rot). */
const root=document.documentElement,U=$id('ui'),GAP=6;let queued=0;
const rot=()=>root.classList.contains('rot');
const set=(e,o)=>{for(const k in o)if(o[k]===''){if(e.style.getPropertyValue(k))e.style.removeProperty(k)}else{const v=typeof o[k]==='number'?Math.round(o[k])+'px':o[k];if(e.style.getPropertyValue(k)!==v||e.style.getPropertyPriority(k)!=='important')e.style.setProperty(k,v,'important')}};
const box=e=>{const r=e.getBoundingClientRect(),u=U.getBoundingClientRect();return rot()?{l:r.top-u.top,t:u.right-r.right,r:r.bottom-u.top,b:u.right-r.left,w:r.height,h:r.width}:{l:r.left-u.left,t:r.top-u.top,r:r.right-u.left,b:r.bottom-u.top,w:r.width,h:r.height}};
const on=e=>{if(!e||e.hidden)return false;const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'&&e.getClientRects().length>0};
const zoom=e=>+getComputedStyle(e).zoom||1;
const PLACED={prompt:['max-width'],roster:['top','max-height'],tools:['top','max-height','gap'],round:['max-width'],radio:['left','bottom','max-width'],log:['left','max-width','transform'],toast:['top','left','max-width'],boardKitChip:['right','max-width','font-size'],auroraChip:['right','max-width','font-size'],ev2chip:['right','max-width','font-size'],timer:['right','top'],duelTimer:['right','top'],diceHud:['right','bottom']};
const clear=()=>{for(const id in PLACED){const e=$id(id);if(e)set(e,Object.fromEntries(PLACED[id].map(k=>[k,''])))}const h=document.querySelector('#skyAssist .sa-hint');if(h)set(h,{left:'',top:'',transform:'','max-width':''});};
function tidy(){
 const iw=innerWidth,ih=innerHeight,W0=rot()?ih:iw,H0=rot()?iw:ih,phone=W0>H0&&H0<=500;
 if(root.classList.contains('mt')!==phone){root.classList.toggle('mt',phone);if(!phone)clear()}
 if(!phone||U.hidden||typeof G==='undefined'||!G||!U.offsetWidth)return;
 const ub=box(U),W=ub.w,H=ub.h,P=$id('prompt'),R=$id('roster'),T=$id('tools'),A=$id('acts'),N=$id('round'),as=$id('skyAssist'),chip=[$id('boardKitChip'),$id('auroraChip'),$id('ev2chip')].find(on);
 const acts=on(A)&&A.children.length?box(A):null;set(T,{top:'','max-height':'none'});let tb=box(T);const sr=W-tb.r,sl=box(N).l;
 // right column: tools stop above the action buttons (and leave their usual room free between turns)
 // they start a little higher when that keeps them in one column
 {const end=Math.min(acts?acts.t:H,H-88)-GAP,fit=[...T.children].filter(on).length;set(T,{gap:''});let need=tb.h,up=end-need;if(up<6&&up>=6-2*(fit-1)){set(T,{gap:2});need=box(T).h;up=end-need}if(up<tb.t&&up>=6)set(T,{top:up});tb=box(T);set(T,{'max-height':Math.max(44,Math.ceil(end-tb.t)+1)});tb=box(T)}
 const tools=[...T.children].filter(on).map(box),toolTop=Math.min(...tools.map(b=>b.t)),leftOf=(y0,y1)=>Math.min(W-sr,...tools.filter(b=>b.t<y1+GAP&&b.b>y0-GAP).map(b=>b.l));
 // top row: turn line · the board's rules
 const pl=box(P).l;let cb=null;
 const row=()=>{let end=leftOf(0,pl?box(P).b:50)-(toolTop<box(P).b+GAP?GAP:0);if(chip){const z=zoom(chip),room=Math.max(150,Math.min(300,(W-sr-pl)*.4));set(chip,{'font-size':'',right:sr/z,'max-width':room/z});cb=box(chip);
   if(cb.b>toolTop-GAP){set(chip,{right:(W-leftOf(cb.t,cb.b)+GAP)/z});cb=box(chip)}if(cb.b>74){set(chip,{'font-size':'10.5px'});cb=box(chip)}end=cb.l-GAP-2}return end};
 const end=row();
 set(P,{'max-width':Math.max(90,Math.min(320,end-pl-GAP))/zoom(P)});
 // left column: the player list between the turn line and the round box; it scrolls to the active player if it is long
 set(N,{'max-width':Math.max(96,(acts?acts.l:W-sr)-sl-44-(on($id('radio'))?50:0)-3*GAP)/zoom(N)});
 const pb=on(P)?box(P):null,rb=on(N)?box(N):null,radio=$id('radio'),top=(pb?pb.b:8)+4,floor=(rb?rb.t:H)-GAP;
 set(R,{top,'max-height':Math.max(48,floor-top)});
 const cur=R.querySelector('.pcard.cur');if(cur&&R.scrollHeight>R.clientHeight+1){const y=cur.offsetTop-10,m=y+cur.offsetHeight+12-R.clientHeight;if(R.scrollTop>y)R.scrollTop=Math.max(0,y);else if(R.scrollTop<m)R.scrollTop=m}
 const cards=[...R.children].map(box),listR=cards.length?Math.max(...cards.map(b=>b.r)):sl;
 // the song that is playing: under the player list, while there is room for it
 const S=$id('songLine');if(S){const name=typeof AUD!=='undefined'&&AUD.radioOn&&typeof fmTrack==='function'?fmTrack():'',y0=cards.length?Math.max(...cards.map(b=>b.b))+GAP:0,room=!!name&&cards.length>0&&R.scrollHeight<=R.clientHeight+1&&floor-y0>=28;S.classList.toggle('on',room);if(room){const t=S.lastChild;if(t.textContent!==name)t.textContent=name;set(S,{left:sl,top:y0,'max-width':206})}}
 // timers sit left of the tools, under the rules box
 let clockL=W;for(const id of['timer','duelTimer']){const c=$id(id);if(!on(c))continue;const ct=Math.max(tb.t,cb?cb.b+GAP:0),h=box(c).h;set(c,{top:ct,right:W-Math.min(clockL,leftOf(ct,ct+h))+GAP});clockL=box(c).l}
 // the hint and short notices, under the top row
 const hint=as&&as.querySelector('.sa-hint'),x0=listR+GAP+2;let y=(pb?pb.b:8)+GAP;
 const band=h=>{let x1=Math.min(clockL,leftOf(y,y+h))-GAP;if(cb&&cb.b>y-2){if(cb.l-GAP-x0>=190)x1=Math.min(x1,cb.l-GAP);else y=cb.b+GAP}return x1-x0};
 if(on(hint)){const w=band(32);set(hint,{'max-width':w,transform:'none',top:y});const hw=Math.min(w,box(hint).w);set(hint,{left:x0+Math.max(0,Math.min(w-hw,(W-hw)/2-x0))});y=box(hint).b+GAP}
 const note=$id('toast');if(note){const w=band(40);set(note,{top:y,left:x0+w/2,'max-width':w})}
 // bottom row: round box · radio · log or trophy · action buttons
 const D=$id('diceHud'),low=H-(rb?rb.b:H-12);let edge=acts?acts.l-GAP-2:W-sr;
 // the dice result sits in the bottom right corner, or beside the action buttons
 if(on(D)&&D.classList.contains('on')){set(D,{right:W-edge,bottom:low});edge-=D.offsetWidth+GAP+2}
 // the song name takes what is left beside the message button
 if(on(radio)){const l=rb?rb.r+GAP+2:sl;set(radio,{left:l,bottom:H-(rb?rb.b:H-12),'max-width':radio.classList.contains('song')?Math.max(44,edge-l-(on(L)?44+GAP+2:0)):''})}
 const b0=(on(radio)?box(radio).r:rb?rb.r:sl)+GAP+2;
 const b1=acts||edge<W-sr?edge:W-sr-GAP-2,bw=b1-b0;
 if(on(L)){if(L.classList.contains('calm-log'))set(L,{left:b0,transform:'none','max-width':''});else{set(L,{'max-width':Math.max(44,bw),transform:'none'});const lw=Math.min(bw,box(L).w);set(L,{left:b0+Math.max(0,Math.min(bw-lw,(W-lw)/2-b0))})}}
 for(const a of document.querySelectorAll('.achpop')){if(bw>=210)set(a,{left:b0+bw/2,'max-width':bw,bottom:''});else{const lift=H-Math.min(rb?rb.t:H,acts?acts.t:H)+GAP,l=listR+GAP+2,m=leftOf(H-lift-60,H-lift)-GAP;set(a,{left:(l+m)/2,'max-width':m-l,bottom:lift})}}
}
function soon(){if(queued)return;queued=1;requestAnimationFrame(()=>{queued=0;try{if(typeof FAST==='undefined'||!FAST)tidy()}catch(e){console.warn('Match layout',e)}})}
{const D=$id('diceHud');if(D)new MutationObserver(soon).observe(D,{attributes:true,attributeFilter:['class']})}
const watch=new MutationObserver(soon),seen=new WeakSet(),opts={childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']};
const follow=()=>{for(const id of['ui','skyAssist','boardKitChip','auroraChip','duelTimer']){const e=$id(id);if(e&&!seen.has(e)){seen.add(e);watch.observe(e,opts)}}};
new MutationObserver(()=>{follow();soon()}).observe(document.body,{childList:true});follow();
for(const e of['resize','eko-rot','orientationchange'])addEventListener(e,()=>{soon();setTimeout(soon,350)});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(soon);
/* the song's name (owner request 1 Jan 2027): under the players all the time. With no room there, the bars open for a few
   seconds when a new song starts or when they are tapped. */
{const line=document.createElement('div');line.id='songLine';line.setAttribute('aria-hidden','true');line.innerHTML='<i>♪</i><span></span>';if(U)U.append(line);
 const p=$id('radio');let song=null,timer=0;
 const fold=()=>{if(p.classList.contains('song')){p.classList.remove('song');soon()}},show=()=>{if(!root.classList.contains('mt')||p.hidden)return;try{tidy()}catch(e){}if(line.classList.contains('on'))return;p.classList.add('song');soon();clearTimeout(timer);timer=setTimeout(fold,7000)};
 if(p&&typeof renderRadioPill==='function'){const _p=renderRadioPill;renderRadioPill=function(){const r=_p.apply(this,arguments);try{const now=AUD.radioOn?(fmTrack()||''):'off';p.setAttribute('aria-label',p.querySelector('.rl')?.textContent||'Skyline FM');if(now!==song&&!p.hidden&&!U.hidden){const first=song===null&&now==='off';song=now;if(now&&!first)show();soon()}}catch(e){}return r};
  // folded: a tap shows the name. Open: a tap switches the music, as the button always did.
  const _c=p.onclick;p.onclick=function(e){if(root.classList.contains('mt')&&AUD.radioOn&&!p.classList.contains('song')&&!line.classList.contains('on')){try{sfx('tap')}catch(x){}show();return}return _c.apply(this,arguments)};
  // the match opens while a song is already playing
  new MutationObserver(()=>{if(!U.hidden){song=null;try{renderRadioPill()}catch(e){}}}).observe(U,{attributes:true,attributeFilter:['hidden']})}}
window.SkylineMatchTidy={tidy};soon();
})();
