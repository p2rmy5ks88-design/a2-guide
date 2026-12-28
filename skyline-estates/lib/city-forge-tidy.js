/* City Forge on phones: every item gets its own space, so nothing covers anything else. Presentation only.
   Same idea as match-tidy.js in the main game: measure what is on screen, then share out the room. */
(function(){'use strict';
const $=i=>document.getElementById(i),q=s=>document.querySelector(s),root=document.documentElement,GAP=6;let queued=0;
const css=document.createElement('style');css.textContent=`
html.cft #roster{gap:4px!important;overflow-y:auto;scrollbar-width:none;padding:9px 8px 2px 2px;box-sizing:border-box}html.cft #roster::-webkit-scrollbar{display:none}
html.cft #roster .seat{min-height:44px;box-sizing:border-box}html.cft #roster .seat:not(.active){width:132px}html.cft #roster .seat.active{margin-top:0;transform:none;padding-top:7px!important}
html.cft .dock .playerbar{width:172px!important;box-sizing:border-box;padding:6px 8px!important}html.cft .dock .resources{grid-template-columns:repeat(4,1fr)!important;gap:2px!important}html.cft .dock .resource{gap:3px}html.cft .dock .resource i{font-size:15px}html.cft .dock .actionsLeft{margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html.cft .dock{max-width:none!important;margin:0!important;box-sizing:border-box;padding:0!important}html.cft .commandbar button{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}html.cft .commandbar #goals{overflow:visible}
html.cft.cfs .commandbar{gap:5px!important}html.cft.cfs .commandbar button{padding:0 7px!important;font-size:12px!important;flex:1 1 auto}html.cft.cfs #mainAction{padding:0 10px!important;font-size:13px!important;flex:2 1 auto}
html.cft.cfx .commandbar{gap:3px!important}html.cft.cfx .commandbar button{padding:0 4px!important;font-size:10.5px!important;letter-spacing:-.01em}html.cft.cfx #mainAction{padding:0 6px!important;font-size:11.5px!important}html.cft.cfx .dock .playerbar{width:150px!important;padding:6px!important}
html.cft #forgeTools{gap:5px;flex-wrap:wrap-reverse;align-content:flex-start}html.cft #forgeTools .tb{width:44px;height:44px}
html.cft #turnNote{box-sizing:border-box;padding:5px 12px}`;document.head.append(css);
const on=e=>{if(!e||e.hidden)return false;const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'&&e.getClientRects().length>0},box=e=>e.getBoundingClientRect();
const set=(e,o)=>{if(e)for(const k in o){const v=typeof o[k]==='number'?Math.round(o[k])+'px':o[k];if(!v)e.style.removeProperty(k);else if(e.style.getPropertyValue(k)!==v)e.style.setProperty(k,v,'important')}};
function tidy(){const W=innerWidth,H=innerHeight,phone=W>H&&H<=470,R=$('roster'),D=$('dock'),B=q('.dock .playerbar'),C=q('.commandbar'),T=$('forgeTools'),N=$('turnNote'),coin=q('.coinpill');
 if(root.classList.contains('cft')!==phone){root.classList.toggle('cft',phone);if(!phone){set(R,{top:'','max-height':'',width:''});set(D,{left:'',right:''});set(T,{top:'','max-height':''});set(N,{top:'',left:'',transform:'','max-width':''});set(coin,{top:''})}}
 if(!phone||!on(D)||!R)return;
 const tops=[...document.querySelectorAll('.top>*')].filter(on).map(box),topB=Math.max(...tops.map(b=>b.bottom)),left=box(R).left;
 // bottom row: resources, then the commands up to the right edge
 root.classList.remove('cfs','cfx');let bar;const start=()=>{bar=on(B)?box(B):null;set(D,{left:(bar?bar.right:left)+GAP+2,right:''})};start();const cut=()=>C&&(C.scrollWidth>C.clientWidth+1||[...C.children].some(b=>on(b)&&b.scrollWidth>b.clientWidth+1&&b.id!=='goals'));if(cut())root.classList.add('cfs');if(cut()){root.classList.add('cfx');start()}
 const cmdTop=on(C)?Math.min(...[...C.children].filter(on).map(b=>box(b).top)):H;
 // tools above the commands, in one column when it fits
 let toolsL=W;if(on(T)){set(T,{top:'','max-height':'none'});let t=box(T);const need=t.height,end=cmdTop-GAP,first=[...document.querySelectorAll('.topbuttons>*,.top .rad,#boardRadio')].filter(on).map(box).filter(b=>b.right>t.left);const min=Math.max(8,...first.map(b=>b.bottom+GAP));
  set(T,{top:Math.max(min,Math.min(t.top,end-need))});t=box(T);set(T,{'max-height':Math.max(44,end-t.top)});toolsL=Math.min(...[...T.children].filter(on).map(b=>box(b).left))}
 // left column
 let y=topB+GAP;if(on(coin)){set(coin,{top:y});y=box(coin).bottom+2}
 set(R,{top:y-2,width:'168px','max-height':Math.max(56,(bar?bar.top:H)-GAP-y+2)});
 const a=R.querySelector('.seat.active');if(a&&R.scrollHeight>R.clientHeight+1){const s=a.offsetTop-10,m=s+a.offsetHeight+14-R.clientHeight;if(R.scrollTop>s)R.scrollTop=Math.max(0,s);else if(R.scrollTop<m)R.scrollTop=m}
 if(on(N)){const l=Math.max(left+168,on(coin)?box(coin).right:0)+GAP,w=toolsL-GAP-l;set(N,{top:topB+GAP,left:l+w/2,transform:'translateX(-50%)','max-width':w,width:'max-content'})}
}
const soon=()=>{if(!queued){queued=1;requestAnimationFrame(()=>{queued=0;try{tidy()}catch(e){console.warn('City Forge layout',e)}})}};
new MutationObserver(soon).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});
addEventListener('resize',()=>{soon();setTimeout(soon,350)});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(soon);soon();
})();
