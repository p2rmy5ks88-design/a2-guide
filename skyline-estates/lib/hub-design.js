/* Skyline Estates — Collection and Progress hub design (owner request 11 Dec 2026: "rough and rushed").
   One shared layout for both hubs, presentation only (every button keeps its existing handler):
   • One compact segmented tab row; content scrolls in its own area and never runs under the bottom menu.
   • Collection: a progress summary ("7 / 16 tokens owned") on the tab row, slim filter pills that stay at the top
     while scrolling, tighter cards.
   • Progress: the Season track gets sticky lane labels, larger reward art and a highlighted current tier; Daily,
     Objectives and Leagues get consistent card styling.
   • Header: name, level and a slim XP bar on one line in both hubs (the loose "94%" is gone).
   The hub is marked on #title as data-hub="collection" | "progress" so the styles never touch other screens. */
(()=>{
 'use strict';
 if(window.SkylineHubDesign)return;
 const HUBS={'sec-collection':'collection','sec-progress':'progress'};
 function hubOf(){const p=document.querySelector('#title #pane');if(!p)return'';for(const [c,h] of Object.entries(HUBS))if(p.classList.contains(c))return h;return''}
 function summary(){try{const p=document.querySelector('#title #pane');if(!p)return;const row=p.querySelector(':scope>.subtabs');if(!row)return;
   let el=row.querySelector('.hub-sum');const txt=[...p.querySelectorAll('.rf-filters button,.lmk-filters button')].map(b=>b.textContent.trim());
   const num=re=>{for(const t of txt){const m=t.match(re);if(m)return +m[1]}return null};
   let have=null,total=null,label='';
   if(p.querySelector('.rf-token-grid')){have=num(/^Owned \((\d+)\)/);total=num(/^All \((\d+)\)/);label='tokens'}
   else if(p.querySelector('.lmk2')){have=num(/^Earned \((\d+)\)/);const locked=num(/^Locked \((\d+)\)/);if(have!=null&&locked!=null)total=have+locked;label='landmarks'}
   if(have==null||!total){if(el)el.remove();return}
   if(!el){el=document.createElement('div');el.className='hub-sum';el.setAttribute('aria-live','polite');row.append(el)}
   const pct=Math.round(have/total*100);el.innerHTML=`<b>${have}</b><span>/ ${total} ${label}</span><i><em style="width:${pct}%"></em></i>`;el.setAttribute('aria-label',`${have} of ${total} ${label} collected`)}catch(e){}}
 function mark(){const t=document.querySelector('#title');if(!t)return;const h=hubOf();if(h)t.dataset.hub=h;else delete t.dataset.hub;if(h==='collection')summary();
  try{if(h==='progress'){const cur=document.querySelector('#track .web-current-tier');if(cur&&!cur.dataset.hubScrolled){cur.dataset.hubScrolled='1';const tr=document.querySelector('#track');tr.scrollLeft=Math.max(0,cur.offsetLeft-tr.clientWidth*.35)}}}catch(e){}}
 let pending=false;new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;mark()})}).observe(document.documentElement,{childList:true,subtree:true});

 const G='#f2c457',G2='#d9a648';
 const css=document.createElement('style');css.id='hub-design-css';css.textContent=`
 /* ---------- header: name · level · XP on one line ---------- */
 #title[data-hub] #rprof .ri{display:flex!important;flex-direction:column;justify-content:center;gap:4px;min-width:0;height:auto!important;overflow:visible!important}
 #title[data-hub] #rprof .ri b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.1;height:auto}
 #title[data-hub] #rprof .ri b small{display:inline;white-space:nowrap;font-weight:600;opacity:.8}
 #title[data-hub] #rprof .xprow{position:static!important;display:flex!important;align-items:center!important;gap:6px;margin:0!important;width:150px!important;height:auto!important}
 #title[data-hub] #rprof .xprow .xpbar{flex:1;height:5px}
 #title[data-hub] #rprof .hub-xpbar{flex:0 0 92px;display:block;height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}#title[data-hub] #rprof .hub-xpbar i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#ffe39a,${G2})}
 html.light #title[data-hub] #rprof .hub-xpbar{background:#e3e7ef}
 #title[data-hub] #rprof .xpnext{font:700 10px/1 system-ui;opacity:.85}

 /* ---------- hub frame ---------- */
 #title[data-hub][data-hub] .home #pane{display:flex!important;flex-direction:column;gap:8px;min-height:0;overflow:hidden!important;padding-bottom:4px!important}
 #title[data-hub] #pane>.subtabs{position:static!important;top:auto!important;left:auto!important;flex:none;display:flex!important;align-items:center;gap:4px;width:100%!important;height:auto!important;padding:3px!important;margin:0!important;border-radius:13px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.1);box-sizing:border-box}
 #title[data-hub] #pane>.subtabs .stab{flex:none;height:34px!important;min-height:34px!important;width:auto!important;padding:0 14px!important;border-radius:10px!important;border:0!important;background:transparent!important;color:#c9d3e2!important;font:800 13px/1 system-ui,sans-serif!important;box-shadow:none!important;display:inline-flex;align-items:center;gap:6px}
 #title[data-hub] #pane>.subtabs .stab svg{width:15px;height:15px}
 #title[data-hub] #pane>.subtabs .stab:hover{background:rgba(255,255,255,.07)!important;color:#fff!important}
 #title[data-hub] #pane>.subtabs .stab.on{background:linear-gradient(180deg,#ffe39a,${G2})!important;color:#1a1406!important}
 #title[data-hub] #pane>.subtabs>.ibtn{margin-left:auto;height:34px!important;min-height:34px!important;padding:0 14px!important;border-radius:10px!important;font-size:13px!important}
 #title[data-hub] #pane>.subpane{flex:1 1 auto;min-height:0;overflow-y:auto!important;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;margin:0!important;padding:0 2px 10px!important;scrollbar-width:thin}
 #title[data-hub] #pane>.subpane::-webkit-scrollbar{width:4px}#title[data-hub] #pane>.subpane::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2);border-radius:2px}

 /* collection summary on the tab row */
 .hub-sum{margin-left:auto;display:flex;align-items:center;gap:6px;padding:0 12px 0 10px;height:34px;color:#e8eef7;font:700 12px system-ui;white-space:nowrap}
 .hub-sum b{font:900 16px system-ui;color:${G}}.hub-sum span{opacity:.85}
 .hub-sum i{display:block;width:70px;height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;margin-left:4px}.hub-sum i em{display:block;height:100%;background:linear-gradient(90deg,#ffe39a,${G2})}

 /* ---------- Collection: tokens ---------- */
 #title[data-hub=collection] .rf-collection-grid,#title[data-hub=collection] .rf-token-list{margin:0!important;padding:0!important}
 #title[data-hub=collection] .rf-filters{position:sticky;top:0;z-index:3;display:flex!important;align-items:center;gap:6px;height:auto!important;padding:2px 0 8px!important;margin:0!important;background:linear-gradient(180deg,var(--hub-bg,#0d1e36) 75%,transparent)}
 #title[data-hub=collection] .rf-filters>button{flex:none!important;width:auto!important;height:32px!important;min-height:32px!important;padding:0 14px!important;border-radius:999px!important;font:800 12px system-ui!important;border:1px solid rgba(255,255,255,.16)!important;background:rgba(255,255,255,.05)!important;color:#dfe7f2!important;box-shadow:none!important}
 #title[data-hub=collection] .rf-filters>button.active{background:${G}!important;border-color:${G}!important;color:#1a1406!important}
 #title[data-hub=collection] .rf-filters .rf-sort{margin-left:auto;flex:none!important;width:auto!important;height:32px!important;display:flex;align-items:center;gap:6px;font:700 12px system-ui}
 #title[data-hub=collection] .rf-filters .rf-sort select{height:32px!important;border-radius:999px!important;padding:0 28px 0 12px!important;font:700 12px system-ui!important;width:auto!important}
 #title[data-hub=collection] .rf-token-grid{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(186px,1fr))!important;gap:8px!important;margin:0!important}
 #title[data-hub=collection] .rf-token-card{min-height:0!important;padding:8px 10px!important;border-radius:14px!important;gap:10px}
 #title[data-hub=collection] .rf-token-card .rf-token-thumb{width:52px!important;height:52px!important}
 #title[data-hub=collection] .rf-token-card.selected{box-shadow:0 0 0 2px ${G},0 6px 18px rgba(0,0,0,.35)!important}
 #title[data-hub=collection] .rf-token-detail{margin-top:10px!important}

 /* ---------- Collection: landmarks ---------- */
 #title[data-hub=collection] .lmk2{padding:0!important;margin:0!important}
 #title[data-hub=collection] .lmk-filters{position:sticky;top:0;z-index:3;display:flex!important;align-items:center;gap:6px;padding:2px 0 8px!important;margin:0!important;background:linear-gradient(180deg,var(--hub-bg,#0d1e36) 75%,transparent)}
 #title[data-hub=collection] .lmk-filters>button{flex:none!important;width:auto!important;height:32px!important;min-height:32px!important;padding:0 14px!important;border-radius:999px!important;font:800 12px system-ui!important;border:1px solid rgba(255,255,255,.16)!important;background:rgba(255,255,255,.05)!important;color:#dfe7f2!important;box-shadow:none!important}
 #title[data-hub=collection] .lmk-filters>button.active{background:${G}!important;border-color:${G}!important;color:#1a1406!important}
 #title[data-hub=collection] .lmk-grid{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(186px,1fr))!important;gap:8px!important}
 #title[data-hub=collection] .lmk-card{border-radius:14px!important;padding:8px 10px!important}
 html.light #title[data-hub=collection] .lmk-filters{--hub-bg:#f4f6fa}
 html.light #title[data-hub=collection] .lmk-pill{background:color-mix(in srgb,var(--t) 22%,#fff)!important;color:#13284a!important}
 html.light #title[data-hub=collection] .lmk-filters>button{background:#fff!important;border-color:#dfe4ec!important;color:#2a3546!important}

 /* ---------- Progress: season ---------- */
 #title[data-hub=progress] .sban{border-radius:14px!important;margin:0 0 8px!important}
 #title[data-hub=progress] #track{position:relative;overflow-x:auto!important;overflow-y:hidden;scroll-snap-type:x proximity;padding-bottom:6px;scrollbar-width:thin}
 #title[data-hub=progress] #track .slab,#title[data-hub=progress] #track .snum.lab{position:sticky;left:0;z-index:4;background:linear-gradient(90deg,var(--hub-bg,#0d1e36) 88%,transparent)!important;border-radius:12px}
 #title[data-hub=progress] #track .scell{border-radius:12px!important;scroll-snap-align:start}
 #title[data-hub=progress] #track .scell .iart{width:36px!important;height:36px!important}
 #title[data-hub=progress] #track .snum:not(.lab){font:900 12px system-ui;color:#c9d3e2}
 #title[data-hub=progress] #track .web-current-tier{box-shadow:0 0 0 2px ${G},0 0 18px rgba(242,196,87,.45)!important}

 /* ---------- Progress: cards everywhere ---------- */
 #title[data-hub=progress] .subpane>*{max-width:100%}
 #title[data-hub=progress] .subpane .card,#title[data-hub=progress] .subpane [class*=card]:not(button):not(.scell){border-radius:14px}

 /* ---------- Daylight ---------- */
 html.light #title[data-hub] #pane>.subtabs{background:#fff;border-color:#e3e7ef}
 html.light #title[data-hub] #pane>.subtabs .stab{color:#3a4659!important}
 html.light .hub-sum{color:#1d2a3c}
 html.light .hub-sum i{background:#e3e7ef}
 html.light #title[data-hub=collection] .rf-filters{--hub-bg:#f4f6fa}
 html.light #title[data-hub=collection] .rf-filters>button{background:#fff!important;border-color:#dfe4ec!important;color:#2a3546!important}
 html.light #title[data-hub=progress] #track{--hub-bg:#f4f6fa}
 /* Progress fills always start at the left edge. An ancestor sets justify-items:center, and newer WebKit/Chromium honour
    justify-self in block layout, which centred the fill inside its track (owner screenshot, Dec 2026). */
 .xpbar,.hub-xpbar,.bar,[role=progressbar],.rf-xp-track{justify-items:start!important;text-align:left}
 .xpbar>*,.hub-xpbar>*,.bar>*,[role=progressbar]>*,.rf-xp-track>*{justify-self:start!important;margin-left:0!important;margin-right:auto!important}
 /* Trophy count on Home (owner request, 13 Dec 2026): compact "🏆 1,037"; the league name shows on the other tabs. */
 #title .home.hd-on #rprof #tbLeague{display:inline-flex!important;align-items:center;gap:6px}
 #title .home.hd-on #tbLeague .lg-n{display:none}
 #tbLeague svg{color:#f2c457}
 @media (max-height:420px){#title[data-hub] #pane{gap:6px}}
 @media (max-height:430px){#title[data-hub] #pane{gap:4px}#title[data-hub=progress] #track .scell .iart{width:28px!important;height:28px!important}#title[data-hub][data-hub] .home #pane>.subtabs,#title[data-hub][data-hub] #pane>.subtabs{margin:0!important;padding-top:2px!important;padding-bottom:2px!important;min-height:0!important;height:auto!important}#title[data-hub][data-hub] #pane>.subtabs>*{height:30px!important;min-height:30px!important}}`;
 document.head.append(css);
 // XP percentage for the header bar where the hub header has no bar of its own.
 function xp(){try{const s=document.querySelector('#title[data-hub] #rprof .xpnext');if(!s)return;const row=s.parentElement;const own=row.querySelector('.xpbar:not(.hub-xpbar)');if(own&&own.offsetParent){row.querySelector('.hub-xpbar')?.remove();return}const m=s.textContent.match(/(\d+)%/);if(!m)return;
  let bar=row.querySelector('.hub-xpbar');if(!bar){bar=document.createElement('span');bar.className='hub-xpbar';bar.setAttribute('aria-hidden','true');bar.innerHTML='<i></i>';row.prepend(bar)}bar.firstChild.style.width=m[1]+'%'}catch(e){}}
 setInterval(xp,800);
function trophyPill(){try{const b=document.querySelector('#tbLeague b');if(!b||b.querySelector('.lg-n'))return;const m=b.textContent.match(/^(.*?)\s*·\s*(\d+)$/);if(m)b.innerHTML=`<span class="lg-n">${m[1]} · </span>${(+m[2]).toLocaleString('en-US')}`}catch(e){}}
setInterval(trophyPill,700);
 window.SkylineHubDesign=Object.freeze({hubOf,mark,summary});
})();
