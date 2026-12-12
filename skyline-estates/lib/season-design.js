/* Skyline Estates — Progress · Season polish (owner request 12 Dec 2026, mockup D).
   - Reward cells: the amount large with a thousands separator, no repeated "coins"; extras on a second line;
     clear states: ✓ Claimed (green), Claim (gold, glowing), Locked (dim).
   - Banner: "N XP to Tier T · next: …" in place of the total-XP line (total moves to a tooltip).
   - Season complete (tier 40, nothing left to claim): a summary card with the next season's start date.
   Presentation only: claiming and XP stay with the game. */
(()=>{
 'use strict';
 if(window.SkylineSeasonDesign)return;
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const n=v=>Number(v).toLocaleString('en-US');
 function cell(c){
  const sm=c.querySelector('small');if(!sm)return;
  if(!sm.dataset.sdRaw){const keep=sm.querySelector('.sc-reward');sm.dataset.sdKeep=keep?keep.outerHTML:'';sm.dataset.sdRest=keep?sm.textContent.replace(keep.textContent,'').trim():''}
  const raw=sm.dataset.sdRaw||sm.textContent.trim();sm.dataset.sdRaw=raw;
  const st=c.classList.contains('done')?'claimed':c.classList.contains('can')?'claimable':'locked',key=raw+'|'+st;
  if(c.dataset.sd===key)return;c.dataset.sd=key;
  const m=(sm.dataset.sdKeep?sm.dataset.sdRest:raw).match(/^(\d[\d,]*)\s*coins?\s*(.*)$/i);
  if(sm.dataset.sdKeep&&m){sm.innerHTML=`<b class="sd-amt">${n(m[1].replace(/,/g,''))}</b><span class="sd-x">${esc(m[2].replace(/^\+\s*/,'+ '))} ${sm.dataset.sdKeep}</span>`}else sm.innerHTML=m?`<b class="sd-amt">${n(m[1].replace(/,/g,''))}</b>${m[2]?`<span class="sd-x">${esc(m[2].replace(/^\+\s*/,'+ ').replace(/\s*\+\s*SC/,' + SC'))}</span>`:''}`:`<b class="sd-name">${esc(sm.dataset.sdKeep?sm.dataset.sdRest:raw)}</b>${sm.dataset.sdKeep||''}`;
  c.setAttribute('aria-label',`${raw}. ${st==='claimed'?'Claimed':st==='claimable'?'Ready to claim':'Locked'}`);
  const em=c.querySelector('em');if(em){em.dataset.sdRaw=em.dataset.sdRaw||em.textContent;em.textContent=st==='claimed'?'✓ Claimed':st==='claimable'?'Claim':(/Locked/i.test(em.dataset.sdRaw)?'Locked':em.dataset.sdRaw)}
  c.dataset.sdState=st}
 function banner(pane){
  const ban=pane.querySelector('.sban');if(!ban)return;
  const lbl=ban.querySelector('.sbl'),tot=ban.querySelector('.web-season-total');
  const m=lbl&&lbl.textContent.match(/Tier\s*(\d+)\s*of\s*(\d+)/),x=lbl&&lbl.textContent.match(/(\d[\d,]*)\s*\/\s*(\d[\d,]*)\s*XP/);
  const tier=m?+m[1]:0,max=m?+m[2]:40;
  const cells=[...pane.querySelectorAll('#track .scell')],claimable=cells.filter(c=>c.classList.contains('can')).length;
  const done=tier>=max&&claimable===0;
  ban.classList.toggle('sd-done',done);
  if(tot&&!done&&x){const need=Math.max(0,+x[2].replace(/,/g,'')-+x[1].replace(/,/g,''));const nxt=cells.find(c=>+c.dataset.tier===tier+1);
   const what=nxt?(nxt.querySelector('small')?.dataset.sdRaw||''):'';tot.title=tot.dataset.sdRaw=tot.dataset.sdRaw||tot.textContent;
   const txt=claimable?`${claimable} reward${claimable>1?'s':''} ready to claim`:`${n(need)} XP to Tier ${tier+1}${what?' · next: '+what:''}`;if(tot.textContent!==txt)tot.textContent=txt;tot.classList.toggle('sd-ready',!!claimable)}
  let card=pane.querySelector('.sd-complete');
  if(!done){card?.remove();return}
  if(!card){card=document.createElement('section');card.className='sd-complete';ban.after(card)}
  let ends='';try{ends=new Date(seasonEnds()).toLocaleDateString(undefined,{day:'numeric',month:'short'})}catch(e){}
  let sxp='';try{sxp=n(season().sxp)}catch(e){}
  const name=(ban.querySelector('h2')||{}).textContent||'This season',num=((ban.querySelector('.sbt small')||{}).textContent||'').match(/\d+/);
  const html=`<div class="sd-l"><span class="sd-k">SEASON COMPLETE</span><h3>${esc(name)}: all ${max} tiers</h3><p>Every reward is claimed${sxp?` · ${sxp} season XP`:''}. Your weekly goals still pay XP, coins and SC.</p></div>
   <div class="sd-r"><span class="sd-k">NEXT${num?' · SEASON '+(+num[0]+1):''}</span><b>Starts ${esc(ends||'soon')}</b><small>New tiers, new rewards</small></div>`;
  if(card.dataset.h!==html){card.innerHTML=html;card.dataset.h=html}}
 let raf=0;
 function run(){raf=0;try{const T=document.getElementById('title');if(!T||T.dataset.hub!=='progress')return;const pane=T.querySelector('#pane');if(!pane||!pane.querySelector('#track'))return;
  pane.querySelectorAll('#track .scell').forEach(cell);banner(pane)}catch(e){}}
 const mo=new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(run)});
 (function start(){const T=document.getElementById('title');if(!T){setTimeout(start,300);return}mo.observe(T,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-hub']});run()})();
 const G='#f2c457',css=document.createElement('style');css.id='season-design-css';css.textContent=`
 #title[data-hub=progress] #track .scell small{display:flex!important;flex-direction:column;align-items:flex-start;gap:1px;line-height:1.1}
 #title[data-hub=progress] #track .scell .sd-amt{font:800 17px/1 system-ui;color:#fff;letter-spacing:.01em}
 #title[data-hub=progress] #track .scell .sd-name{font:800 13px/1.15 system-ui;color:#fff}
 #title[data-hub=progress] #track .scell .sd-x{font:600 9.5px/1.15 system-ui;color:#c9d3e2;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
 #title[data-hub=progress] #track .scell small:has(.sd-x) .sd-amt{font-size:14px}
 #title[data-hub=progress] #track .scell em{font:800 10.5px system-ui!important;font-style:normal!important;letter-spacing:.02em}
 #title[data-hub=progress] #track .scell[data-sd-state=claimed]{opacity:.78}
 #title[data-hub=progress] #track .scell[data-sd-state=claimed] em{color:#6ee7a0!important}
 #title[data-hub=progress] #track .scell[data-sd-state=claimable]{border-color:${G}!important;box-shadow:0 0 0 1px ${G},0 0 14px rgba(242,196,87,.45)!important}
 #title[data-hub=progress] #track .scell[data-sd-state=claimable] em{display:inline-block;padding:2px 10px;border-radius:999px;background:${G};color:#1a1406!important}
 #title[data-hub=progress] #track .scell[data-sd-state=locked] em{color:#8fa0b8!important}
 #title[data-hub=progress] .web-season-total.sd-ready{color:${G}!important;font-weight:800}
 #title[data-hub=progress] .sd-complete{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 16px;border-radius:18px;background:linear-gradient(135deg,#0f4d5a,#13284a);border:1.5px solid #2fd4c8;color:#f4f6fb}
 #title[data-hub=progress] .sd-complete .sd-l{flex:1 1 320px;min-width:0}#title[data-hub=progress] .sd-complete h3{margin:2px 0;font:800 17px/1.15 system-ui!important;letter-spacing:0!important;text-transform:none!important;color:#fff}
 #title[data-hub=progress] .sd-complete p{margin:0;font:500 12.5px/1.35 system-ui;color:#c9e7ea}
 #title[data-hub=progress] .sd-complete .sd-k{font:800 10px system-ui;letter-spacing:.12em;color:#7ff0e6}
 #title[data-hub=progress] .sd-complete .sd-r{display:flex;flex-direction:column;gap:2px;padding:8px 14px;border-radius:14px;background:rgba(255,255,255,.08)}
 #title[data-hub=progress] .sd-complete .sd-r b{font:800 16px system-ui}#title[data-hub=progress] .sd-complete .sd-r small{font:600 11px system-ui;color:#c9e7ea}
 html.light #title[data-hub=progress] #track .scell .sd-amt,html.light #title[data-hub=progress] #track .scell .sd-name{color:#13284a}html.light #title[data-hub=progress] #track .scell .sd-x{color:#4c5d78}
 html.light #title[data-hub=progress] .sd-complete{background:#e9fbfa;color:#0d3b40}html.light #title[data-hub=progress] .sd-complete p,html.light #title[data-hub=progress] .sd-complete .sd-r small{color:#2b5b60}`;
 document.head.appendChild(css);
 window.SkylineSeasonDesign={run};
})();
