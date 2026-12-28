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
 // Built from the reward itself, not from the text on the card, so it reads the same in every language.
 function cell(c){
  const sm=c.querySelector('small');if(!sm)return;
  const tier=+c.dataset.tier||0,prem=c.classList.contains('prem');if(!tier)return;
  if(c.dataset.sdSc==null)c.dataset.sdSc=sm.querySelector('.sc-reward')?.textContent||'';
  const r=tierReward(tier,prem),sc=c.dataset.sdSc,raw=rewardLabel(r)+(sc?' '+sc:'');
  const st=c.classList.contains('done')?'claimed':c.classList.contains('can')?'claimable':'locked',key=raw+'|'+st;
  if(c.dataset.sd===key)return;c.dataset.sd=key;
  const only=!(r.cores||r.surr||r.fin||r.dice||r.frame)&&r.coins; // a plain coin tier: the number is enough next to the coin picture
  const parts=rewardLabel(r).split(' + ').map(t=>t.replace(/^\d{4,}/,v=>n(v))),big=only?n(r.coins):parts[0],more=parts.slice(1);
  sm.innerHTML=`<b class="${only?'sd-amt':'sd-name'}">${esc(big)}</b>${more.map(t=>`<i class="sd-x">+ ${esc(t)}</i>`).join('')}${sc?`<small class="sc-reward">${esc(sc)}</small>`:''}`;
  c.classList.toggle('sd-rich',more.length+(sc?1:0)>1);
  c.setAttribute('aria-label',`${raw}. ${st==='claimed'?'Claimed':st==='claimable'?'Ready to claim':'Locked'}`);
  // The column says the tier and the row says Free or Premium, so a waiting card needs no third label.
  const em=c.querySelector('em');if(em)em.textContent=st==='claimed'?'✓ Claimed':st==='claimable'?'Claim':'';
  c.dataset.sdState=st}
 function banner(pane){
  const ban=pane.querySelector('.sban');if(!ban)return;
  const tot=ban.querySelector('.web-season-total'),tier=seasonTierNow(),max=TIERS;
  const cells=[...pane.querySelectorAll('#track .scell')],claimable=cells.filter(c=>c.classList.contains('can')).length;
  const done=tier>=max&&claimable===0;
  ban.classList.toggle('sd-done',done);
  if(tot&&!done){const need=Math.max(0,(tier+1)*TIER_XP-(season().sxp||0)),next=tier<max?rewardLabel(tierReward(tier+1,false)).replace(/\d{4,}/g,v=>n(v)):'';
   tot.title=tot.dataset.sdRaw=tot.dataset.sdRaw||tot.textContent;
   const h=claimable?`<span>${claimable} reward${claimable>1?'s':''} ready to claim</span>`:tier<max?`<span>${n(need)} XP to Tier ${tier+1}</span>${next?` · ${next.split(' + ').map(t=>`<span>${esc(t)}</span>`).join(' + ')}`:''}`:'';
   if(tot.dataset.sdH!==h){tot.dataset.sdH=h;tot.innerHTML=h}tot.classList.toggle('sd-ready',!!claimable)}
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
 #title[data-hub=progress] #track{grid-auto-columns:max-content!important}
 #title[data-hub=progress] #track .scell{grid-template-columns:32px max-content auto!important;grid-template-rows:auto!important;align-content:center;min-width:118px;padding-right:12px!important}
 #title[data-hub=progress] #track .scell>small{align-items:flex-start;align-self:center!important}
 #title[data-hub=progress] #track .scell>*{grid-row:1!important}#title[data-hub=progress] #track .scell>em{grid-column:3!important;justify-self:end!important;align-self:center;margin-left:4px;white-space:nowrap}
 #title[data-hub=progress] #track .scell small{min-width:0;overflow:visible;max-height:none;white-space:nowrap;text-align:left}
 #title[data-hub=progress] #track .scell .sd-x{font:600 10.5px/1.2 system-ui;color:#c9d3e2}
 #title[data-hub=progress] #track .scell small .sc-reward{display:block!important;font:700 10.5px/1.2 system-ui!important;margin:0!important;padding:0!important;align-self:flex-start!important}
 #title[data-hub=progress] #track .scell.sd-rich .sd-amt{font-size:15px}
 #title[data-hub=progress] #track .scell .iart.gala{display:grid!important;place-items:center;overflow:visible!important}#title[data-hub=progress] #track .scell .iart.gala>*{zoom:.42;margin:0!important;flex:none}
 @media(min-height:521px),(orientation:portrait){#title[data-hub=progress] #track .scell .iart.gala{zoom:1!important;width:42px!important;height:42px!important;flex:none;display:grid!important;place-items:center;overflow:visible}#title[data-hub=progress] #track .scell .iart.gala>*{zoom:.62;margin:0!important;flex:none}#title[data-hub=progress] #track{grid-template-rows:22px 124px 124px!important}#title[data-hub=progress] #track .scell>small{align-items:center!important}#title[data-hub=progress] #track .scell small .sc-reward{align-self:center!important}}
 @media(min-height:521px) and (max-height:699px){#title[data-hub=progress] #track{grid-template-rows:20px 106px 106px!important}#title[data-hub=progress] #track .scell{gap:2px!important;padding-top:4px!important;padding-bottom:4px!important}#title[data-hub=progress] #track .scell.sd-rich .iart{zoom:.8}#title[data-hub=progress] #track .scell .iart.gala{width:32px!important;height:32px!important}#title[data-hub=progress] #track .scell .iart.gala>*{zoom:.48}}
 @media(max-height:350px){#title[data-hub=progress] #track .scell.sd-rich small{flex-flow:row wrap;column-gap:6px;align-items:baseline}#title[data-hub=progress] #track .scell.sd-rich small>b{flex:1 0 100%}}
 #title[data-hub=progress] #track .scell em:empty{display:none!important}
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
 html.light #title[data-hub=progress] #track .scell .sd-amt,html.light #title[data-hub=progress] #track .scell .sd-name{color:#13284a}html.light #title[data-hub=progress] #track .scell .sd-x{color:#4c5d78}html.light #title[data-hub=progress] #track .snum:not(.now){color:#4c5d78}html.light #title[data-hub=progress] #track .scell[data-sd-state=claimed] em{color:#12653a!important}html.light #title[data-hub=progress] .web-season-total.sd-ready{color:#7a5410!important}
 html.light #title[data-hub=progress] .sd-complete{background:#e9fbfa;color:#0d3b40}html.light #title[data-hub=progress] .sd-complete p,html.light #title[data-hub=progress] .sd-complete .sd-r small{color:#2b5b60}`;
 document.head.appendChild(css);
 window.SkylineSeasonDesign={run};
})();
