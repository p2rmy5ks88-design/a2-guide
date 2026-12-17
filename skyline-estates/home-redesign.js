/* Skyline Estates home screen (owner-approved reference, 31 Oct 2026).
   Presentation only: every value comes from existing game state and every control calls an existing
   action (startFromSetup, openOnline, homeTab, startWith). No rules, saves, rewards or prices change.
   - City tab: cinematic stage laid out on a 16:9 frame (1 --hd-u = 1% of the frame width).
   - All main menu sections: the left rail becomes a bottom navigation dock; Settings moves to the header. */
(()=>{
'use strict';
// Coral Bay Promenade (owner-supplied daylight marina, 17 Dec 2026) is the Skyline Home backdrop in both themes;
// lib/home-alive.js animates it (palms, water, two boats). The Lagos evening photo stays as the fallback poster for older saves of this file.
const HD_BG_LAGOS='art/home-coral-bay.webp';
let hdLagosArt=null;{const i=new Image();i.onload=()=>{hdLagosArt=HD_BG_LAGOS;try{const t=document.getElementById('title');if(t&&!t.hidden&&setup.tab==='play'&&document.querySelector('#title .hd-stage'))homeTab('play')}catch(e){}};i.src=HD_BG_LAGOS}
const hdCityKey=()=>setup.city;
const DOCK=[['play','City','M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10'],['portfolio','Portfolio','M4 20V5M8 20V5M12 20V5M16 20V5M20 20V5M3 5h18M3 20h18'],
 ['collection','Collection','M12 3l8 9-8 9-8-9z'],['shop','Shop','M3 4h2l2.4 11h11l2-8H6.2M9 20a1 1 0 1 0 0-.1M17 20a1 1 0 1 0 0-.1'],
 ['ach','Awards','M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3M12 7l.8 1.7 1.8.2-1.3 1.2.4 1.8-1.7-.9-1.7.9.4-1.8-1.3-1.2 1.8-.2z'],
 ['progress','Progress','M4 20h16M6 20v-6M10 20V9M14 20v-8M18 20V5']];
const dockI=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p}"/></svg>`;
const activeDock=()=>{const t=setup.tab||'play',s=SEC_OF[t]||'play';if(t==='ach')return 'ach';if(s==='world'||s==='play')return 'play';return s};

/* ---------- styles ---------- */
const css=`
#title .home.hd-dock{--hd-u:min(1vw,1.7778vh);--hd-ox:calc((100vw - 100*var(--hd-u))/2);--hd-oy:calc((100vh - 56.25*var(--hd-u))/2);--hd-dockh:max(48px,calc(6.3*var(--hd-u)));
 --hd-gold:#f2c457;--hd-gold2:#b9832b;--hd-navy:#0b1633;flex-direction:column;padding-bottom:calc(var(--hd-dockh) + max(10px,env(safe-area-inset-bottom,0px)) + 8px)}
#title .home.hd-dock>.rail{position:absolute!important;z-index:6!important;left:50%!important;bottom:max(8px,env(safe-area-inset-bottom,0px))!important;transform:translateX(-50%)!important;width:min(calc(91*var(--hd-u)),calc(100vw - 24px))!important;min-width:min(560px,calc(100vw - 24px))!important;height:var(--hd-dockh)!important;flex-direction:row!important;align-items:center!important;padding:0 calc(.6*var(--hd-u))!important;gap:0!important;border-radius:calc(var(--hd-dockh)/2.2)!important;background:linear-gradient(180deg,rgba(22,36,74,.97),rgba(9,17,40,.98))!important;border:2px solid rgba(242,196,87,.75)!important;box-shadow:0 0 0 1px rgba(0,0,0,.5),0 calc(.6*var(--hd-u)) calc(1.8*var(--hd-u)) rgba(0,0,0,.55),inset 0 1px 0 rgba(255,231,160,.25)!important;overflow:visible!important;border-right:2px solid rgba(242,196,87,.75)!important}
#title .home.hd-dock>.rail>:not(.tabs){display:none!important}
#title .home.hd-dock>.rail .tabs{flex:1;display:flex!important;flex-direction:row!important;align-items:center;justify-content:space-between;gap:0;overflow:visible!important;height:100%!important;max-height:none!important;padding:0!important}
#title .home.hd-dock .hd-di{position:relative;flex:1 1 0;max-width:calc(100%/6);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:calc(100% - 6px);margin:0 calc(1.3*var(--hd-u));border:0;border-radius:calc(var(--hd-dockh)/2.6);background:none;color:#e9edf7;
 font:700 max(10.5px,calc(.98*var(--hd-u)))/1 var(--body,'Manrope',system-ui,sans-serif);letter-spacing:.09em;text-transform:uppercase;cursor:pointer;transition:background .2s,color .2s,transform .15s}
#title .home.hd-dock .hd-di svg{width:max(20px,calc(2.1*var(--hd-u)));height:max(20px,calc(2.1*var(--hd-u)))}
#title .home.hd-dock .hd-di+.hd-di:before{content:'';position:absolute;left:calc(-1.3*var(--hd-u) - 1px);top:28%;height:44%;width:1px;background:rgba(255,255,255,.18)}
#title .home.hd-dock .hd-di.on:before,#title .home.hd-dock .hd-di.on+.hd-di:before{display:none}
#title .home.hd-dock .hd-di:hover{color:#fff;background:rgba(255,255,255,.06)}
#title .home.hd-dock .hd-di:active{transform:scale(.97)}
#title .home.hd-dock .hd-di.on{color:#fff6dc;background:radial-gradient(120% 140% at 50% 0%,#e0a93a 0%,#a8721f 55%,#6a4612 100%);box-shadow:0 0 calc(1.4*var(--hd-u)) rgba(242,196,87,.55),inset 0 0 0 2px #f6d27a,inset 0 2px 0 rgba(255,255,255,.35)}
#title .home.hd-dock .hd-di .dot{position:absolute;top:18%;right:30%;width:8px;height:8px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 2px var(--hd-navy)}
#title .home.hd-dock .hd-di:focus-visible{outline:3px solid #ffe08a;outline-offset:2px}
#title .home.hd-dock .hmain{min-height:0}
#title .hd-gear{display:none}
#title .home.hd-on .hd-gear{flex:none;display:grid;place-items:center;width:max(44px,calc(3.1*var(--hd-u)));height:max(44px,calc(3.1*var(--hd-u)));border-radius:50%;border:2px solid rgba(242,196,87,.7);background:radial-gradient(circle at 50% 35%,#22325e,#0b1633);color:#f3f5fb;cursor:pointer}
#title .hd-gear svg{width:55%;height:55%}
#title .hd-gear:hover{color:#ffe08a}
/* ---------- City stage ---------- */
#title .home.hd-on{background:#070d22}
#title .home.hd-on>.rail{bottom:max(calc(1.25*var(--hd-u)),env(safe-area-inset-bottom,0px),6px)!important}
#title .home.hd-on .hd-bg{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;background:#0a1230}
#title .home.hd-on .hd-bg i{position:absolute;inset:0;background-size:cover;background-position:center 40%}
#title .home.hd-on .hd-bg .hd-photo{filter:brightness(.62) saturate(1.35) contrast(1.12) hue-rotate(-6deg)}
#title .home.hd-on .hd-bg .hd-grade{background:linear-gradient(180deg,rgba(40,30,140,.62) 0%,rgba(110,50,150,.42) 22%,rgba(255,140,70,.22) 38%,rgba(255,170,90,.08) 48%,rgba(20,24,70,.25) 62%,rgba(8,12,36,.72) 84%,rgba(5,9,26,.9) 100%);mix-blend-mode:hard-light}
#title .home.hd-on .hd-bg .hd-lights{background:radial-gradient(2px 2px at 20% 30%,#ffd98a,transparent),radial-gradient(2px 2px at 34% 26%,#ffe7b0,transparent),radial-gradient(2px 2px at 46% 34%,#ffd98a,transparent),radial-gradient(2px 2px at 58% 28%,#fff1c8,transparent);opacity:.7}
#title .home.hd-on .hd-bg .hd-glow{background:radial-gradient(60% 40% at 55% 45%,rgba(255,190,110,.18),transparent 70%),radial-gradient(120% 90% at 50% 40%,transparent 55%,rgba(3,6,20,.65) 100%)}
#title .home.hd-on .hd-bg.art .hd-grade{background:linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,0,0,0) 55%,rgba(5,9,26,.45) 85%,rgba(5,9,26,.75) 100%);mix-blend-mode:normal}
#title .home.hd-on .hd-bg.art .hd-photo{filter:brightness(1.14) saturate(1.22) contrast(1.045)}
#title .home.hd-on .hd-deco{position:absolute;pointer-events:none;mix-blend-mode:lighten;background-size:cover;-webkit-mask-image:radial-gradient(closest-side,#000 62%,transparent);mask-image:radial-gradient(closest-side,#000 62%,transparent)}
#title .home.hd-on .hd-bg.art .hd-deco{display:none}
#title .home.hd-on .hd-deco.d1{left:calc(var(--hd-ox) + 4*var(--hd-u));top:calc(var(--hd-oy) + 33*var(--hd-u));width:calc(11*var(--hd-u));height:calc(11*var(--hd-u));background-image:url(items/dice-classic.jpg)}
#title .home.hd-on .hd-deco.d2{right:calc(var(--hd-ox) + 1*var(--hd-u));top:calc(var(--hd-oy) + 30*var(--hd-u));width:calc(12*var(--hd-u));height:calc(12*var(--hd-u));background-image:url(items/bld-3.jpg)}
#title .home.hd-on .hmain{position:static}
#title .home.hd-on #rprof.topbar{position:absolute;z-index:5;left:calc(var(--hd-ox) + 4.8*var(--hd-u));right:calc(var(--hd-ox) + 1.2*var(--hd-u));top:calc(1.2*var(--hd-u) + env(safe-area-inset-top,0px));height:calc(7*var(--hd-u));min-height:44px;flex-wrap:nowrap;
 display:flex;align-items:flex-start;gap:calc(.8*var(--hd-u));background:none;border:0;box-shadow:none;padding:0;margin:0}
#title .home.hd-on #rprof.topbar{display:flex!important;grid-template-columns:none!important;gap:calc(.8*var(--hd-u))!important}
#title .home.hd-on #rprof>.grow{display:block!important;flex:1}
#title .home.hd-on #tbWho{display:flex;align-items:center;gap:calc(1*var(--hd-u));background:none;border:0;padding:0;color:#fff;text-align:left;cursor:pointer}
#title .home.hd-on #tbWho .rav{flex:none;width:calc(6.3*var(--hd-u));height:calc(6.3*var(--hd-u));min-width:42px;min-height:42px;border-radius:50%;overflow:hidden;display:grid;place-items:center;
 border:calc(.32*var(--hd-u)) solid #e8b84a;box-shadow:0 0 0 2px #6a4612,0 calc(.4*var(--hd-u)) calc(1.2*var(--hd-u)) rgba(0,0,0,.5);background:#1c2b52}
#title .home.hd-on #tbWho .rav>*{width:100%!important;height:100%!important;object-fit:cover}
#title .home.hd-on #rprof #tbWho .ri{display:flex!important;height:auto!important;flex-direction:column;gap:calc(.5*var(--hd-u));min-width:calc(14*var(--hd-u))}
#title .home.hd-on #rprof #tbWho .ri>b{display:flex!important;flex-direction:column;height:auto!important;max-height:none!important;overflow:visible!important;white-space:nowrap;font:800 max(15px,calc(1.75*var(--hd-u)))/1.1 var(--display,'Outfit',system-ui,sans-serif)!important;color:#fff!important;text-shadow:0 2px 6px rgba(0,0,0,.6)}
#title .home.hd-on #rprof #tbWho .ri>b small{display:block!important;font:600 max(11px,calc(1.12*var(--hd-u)))/1.25 var(--body,'Manrope',system-ui,sans-serif)!important;color:#e8ecf6!important;margin:calc(.3*var(--hd-u)) 0 0!important;opacity:1!important}
#title .home.hd-on #tbWho .ri>b small:before{content:none}
#title .home.hd-on #rprof #tbWho .xpbar{display:block;width:calc(14.3*var(--hd-u))!important;height:max(7px,calc(.85*var(--hd-u)))!important;border-radius:99px;background:rgba(8,14,36,.85);box-shadow:inset 0 0 0 1px rgba(242,196,87,.45);overflow:hidden}
#title .home.hd-on #tbWho .xpbar i{display:block;height:100%;background:linear-gradient(90deg,#c88a22,#ffd96b)}
#title .home.hd-on .hd-badge{flex:none;align-self:flex-start;margin:calc(1.1*var(--hd-u)) 0 0 calc(-.6*var(--hd-u));width:calc(2.6*var(--hd-u));height:calc(2.6*var(--hd-u));min-width:24px;min-height:24px}
#title .home.hd-on .hd-logo{position:absolute;left:50%;top:calc(-.6*var(--hd-u));transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;width:calc(26*var(--hd-u))}
#title .home.hd-on .hd-logo svg{width:calc(10*var(--hd-u));height:calc(3.6*var(--hd-u))}
#title .home.hd-on .hd-logo b{display:block;margin-top:calc(-.4*var(--hd-u));font:700 calc(3.25*var(--hd-u))/1 'Cinzel','Trajan Pro',Georgia,'Times New Roman',serif;letter-spacing:.04em;white-space:nowrap;
 background:linear-gradient(180deg,#fff3c4 0%,#f6cf63 38%,#c48a26 62%,#ffe08a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #5a3a0c) drop-shadow(0 4px 8px rgba(0,0,0,.6))}
#title .home.hd-on .hd-logo span{display:block;width:100%;margin-top:calc(.5*var(--hd-u));border-top:2px solid rgba(242,196,87,.75);padding-top:calc(.45*var(--hd-u));text-align:center;font:700 calc(1*var(--hd-u))/1 var(--body,'Manrope',system-ui,sans-serif);letter-spacing:.38em;color:#f3f5fb;text-shadow:0 1px 4px #000}
#title .home.hd-on .tpill{display:flex;align-items:center;gap:calc(.6*var(--hd-u));height:max(36px,calc(2.75*var(--hd-u)));padding:0 calc(.5*var(--hd-u)) 0 calc(.7*var(--hd-u));border-radius:99px;border:2px solid rgba(242,196,87,.55);
 background:linear-gradient(180deg,rgba(20,32,66,.92),rgba(9,16,38,.92));color:#fff;font:800 max(13px,calc(1.15*var(--hd-u)))/1 var(--body,'Manrope',system-ui,sans-serif);box-shadow:0 2px 10px rgba(0,0,0,.45);margin-top:calc(.6*var(--hd-u))}
#title .home.hd-on .tpill .coinpill{background:none;border:0;padding:0 calc(.6*var(--hd-u)) 0 0;font:inherit;color:inherit;box-shadow:none}
#title .home.hd-on .tpill .plus{display:grid;place-items:center;width:calc(2*var(--hd-u));height:calc(2*var(--hd-u));min-width:24px;min-height:24px;border-radius:50%;background:linear-gradient(180deg,#ffe08a,#c88a22);color:#3a2504}
#title .home.hd-on #tbLeague{padding-right:calc(1*var(--hd-u))}
#title .home.hd-on #tbLeague svg{color:#f2c457}
#title .home.hd-on #rprof .hd-gear{margin-top:calc(.45*var(--hd-u))}
#title .home.hd-on #pane{position:absolute;inset:0;z-index:2;overflow:visible;padding:0;margin:0;background:none;border:0;box-shadow:none}
#title .home.hd-on #pane>.subtabs{display:none}
#title .hd-stage{position:absolute;left:var(--hd-ox);top:var(--hd-oy);width:calc(100*var(--hd-u));height:calc(56.25*var(--hd-u));pointer-events:none;color:#fff}
#title .hd-stage>*{pointer-events:auto;position:absolute}
#title .hd-city{left:calc(9.3*var(--hd-u));top:calc(13.2*var(--hd-u));width:max-content;max-width:calc(21*var(--hd-u));pointer-events:none}
#title .hd-city small{display:block;font:700 calc(1.4*var(--hd-u))/1 var(--display,'Outfit',system-ui,sans-serif);color:#f6cf63;text-shadow:0 2px 6px rgba(0,0,0,.7);white-space:nowrap}
#title .hd-city h1{margin:calc(.55*var(--hd-u)) 0 0;font:700 calc(4.25*var(--hd-u))/1 'Cinzel','Trajan Pro',Georgia,'Times New Roman',serif;letter-spacing:.02em;text-transform:uppercase;color:#fff;
 text-shadow:0 2px 0 #9aa6bf,0 4px 14px rgba(0,0,0,.75);white-space:nowrap}
#title .hd-city p{margin:calc(.7*var(--hd-u)) 0 0 calc(2.1*var(--hd-u));font:700 calc(1.05*var(--hd-u))/1 var(--body,'Manrope',system-ui,sans-serif);letter-spacing:.32em;text-transform:uppercase;color:#f3f5fb;text-shadow:0 1px 4px #000;white-space:nowrap}
#title .hd-city i{display:block;width:calc(13.5*var(--hd-u));height:2px;margin:calc(.55*var(--hd-u)) 0 0 calc(1.8*var(--hd-u));background:linear-gradient(90deg,transparent,#f2c457 20%,#f2c457 80%,transparent)}
#title .hd-spot{right:calc(1.9*var(--hd-u));top:calc(8.1*var(--hd-u));width:calc(27.4*var(--hd-u));height:calc(8.9*var(--hd-u));min-height:62px;display:flex;align-items:stretch;gap:calc(1.1*var(--hd-u));padding:calc(.45*var(--hd-u));
 border-radius:calc(1.6*var(--hd-u));border:2px solid #e9b949;background:linear-gradient(180deg,rgba(16,27,60,.94),rgba(8,14,34,.96));box-shadow:0 0 0 1px rgba(0,0,0,.5),0 calc(.6*var(--hd-u)) calc(1.8*var(--hd-u)) rgba(0,0,0,.55),0 0 calc(1.5*var(--hd-u)) rgba(242,196,87,.25);color:#fff;text-align:left;cursor:pointer}
#title .hd-spot .th{flex:none;width:calc(9.3*var(--hd-u));border-radius:calc(1.2*var(--hd-u));background-size:cover;background-position:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}
#title .hd-spot .tx{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:calc(.35*var(--hd-u))}
#title .hd-spot .tag{align-self:flex-start;padding:calc(.25*var(--hd-u)) calc(.8*var(--hd-u));border-radius:99px;background:linear-gradient(180deg,#ffe08a,#d79b2c);color:#2b1b04;font:800 max(9px,calc(.95*var(--hd-u)))/1.1 var(--body,'Manrope',system-ui,sans-serif);letter-spacing:.06em}
#title .hd-spot b{font:800 max(14px,calc(1.85*var(--hd-u)))/1 var(--display,'Outfit',system-ui,sans-serif)}
#title .hd-spot small{font:600 max(10px,calc(1.05*var(--hd-u)))/1.2 var(--body,'Manrope',system-ui,sans-serif);color:#e5e9f4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#title .hd-spot .go{flex:none;align-self:center;display:grid;place-items:center;width:calc(2.3*var(--hd-u));height:calc(2.3*var(--hd-u));min-width:26px;min-height:26px;margin-right:calc(.6*var(--hd-u));border-radius:50%;background:linear-gradient(180deg,#ffe08a,#c88a22);color:#2b1b04;font:900 max(13px,calc(1.3*var(--hd-u)))/1 var(--body,'Manrope',system-ui,sans-serif)}
#title .home.hd-dock .hd-di{font-size:max(11px,calc(1.05*var(--hd-u)))!important;font-weight:700!important;padding:0!important;min-height:0!important;width:auto!important}
#title .home.hd-dock .hd-di span{font:inherit!important;letter-spacing:.09em;margin-top:calc(.35*var(--hd-u))}
#title .home.hd-dock .hd-di svg{width:max(22px,calc(2.35*var(--hd-u)))!important;height:max(22px,calc(2.35*var(--hd-u)))!important;stroke-width:1.6}
#title .home.hd-on #rprof .tpill{height:max(38px,calc(2.9*var(--hd-u)))!important;font-size:max(13px,calc(1.3*var(--hd-u)))!important;padding:0 calc(1.1*var(--hd-u))!important}
#title .home.hd-on #rprof .tpill .coinpill i{width:calc(1.9*var(--hd-u))!important;height:calc(1.9*var(--hd-u))!important}
#title .home.hd-on #rprof .tpill svg{width:calc(1.7*var(--hd-u))!important;height:calc(1.7*var(--hd-u))!important}
#title .hd-spot small{white-space:normal!important;overflow:visible!important}
#title .home.hd-on #rprof .tpill,#title .home.hd-on #rprof .hd-gear,#title .hd-spot .go{position:relative}
#title .home.hd-on #rprof .tpill:after,#title .home.hd-on #rprof .hd-gear:after{content:'';position:absolute;inset:-8px -4px}
/* ---- refinement 2: physical 3D tiles, Canva Lagos art{gap:calc(.6*var(--hd-u));perspective:calc(90*var(--hd-u))}
#title .home.hd-on .hd-logo b{-webkit-text-stroke:calc(.07*var(--hd-u)) #6b4510;font-size:calc(3.4*var(--hd-u))}
#title .home.hd-on .hd-logo svg{width:calc(11*var(--hd-u));height:calc(4*var(--hd-u))}
#title .home.hd-on .hd-logo span{border-top:0!important;padding-top:calc(.7*var(--hd-u));margin-top:calc(.35*var(--hd-u));font-size:calc(1.05*var(--hd-u))!important;letter-spacing:.42em;
 background:linear-gradient(90deg,transparent,rgba(242,196,87,.9) 20%,rgba(242,196,87,.9) 80%,transparent) top center/88% 2px no-repeat}
#title .hd-spot{gap:calc(.9*var(--hd-u))}
#title .hd-spot .th{width:calc(7.9*var(--hd-u))}
#title .hd-spot{padding-right:calc(.3*var(--hd-u))!important}
#title .hd-spot .go{margin-right:calc(.3*var(--hd-u))!important}
#title .hd-spot small{font-size:max(10px,calc(.98*var(--hd-u)))!important}
#title .hd-spot small.rw{color:#fff3c4}
#title .hd-spot .tx{overflow:hidden}
#title .hd-spot small{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis}
#title .hd-spot b{font-size:calc(1.9*var(--hd-u))}
#title .home.hd-on .hd-bg.art .hd-photo{background-position:center center}
#title .home.hd-on .hd-bg.art .hd-grade{background:linear-gradient(180deg,rgba(10,10,40,.12) 0%,rgba(255,156,100,.035) 23%,rgba(0,0,0,0) 58%,rgba(5,9,26,.25) 82%,rgba(5,9,26,.64) 100%)!important;mix-blend-mode:normal}
#title .home.hd-on .hd-bg.art .hd-lights{display:none}
#title .hd-spot .th.garden{background-position:center 64%!important;background-size:cover!important}
#title .hd-spot small.rw{white-space:normal!important;overflow:hidden!important;text-overflow:clip!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.15}
@media (max-height:540px){
 #title .home.hd-on #rprof .tpill{height:max(28px,calc(2.9*var(--hd-u)))!important;font-size:max(11px,calc(1.3*var(--hd-u)))!important}
 #title .home.hd-on #rprof .hd-gear{width:30px;height:30px}
 #title .home.hd-on #rprof .tpill{min-height:0!important;max-height:32px!important}
 
 #title .home.hd-on #rprof #tbWho .ri>b{font-size:max(12px,calc(1.75*var(--hd-u)))!important}
 #title .home.hd-on #rprof #tbWho .ri>b small{font-size:max(9.5px,calc(1.12*var(--hd-u)))!important}
 #title .hd-spot{min-height:0}
 #title .hd-spot small{font-size:max(8.5px,calc(1.05*var(--hd-u)))!important}
 #title .hd-spot small{white-space:nowrap!important;overflow:hidden!important}
 #title .hd-spot b{font-size:max(11px,calc(1.75*var(--hd-u)))}
 #title .hd-spot .tag{font-size:max(7.5px,calc(.95*var(--hd-u)))}
 
 
 
 
 
 #title .hd-spot .th{width:calc(6.2*var(--hd-u))}
 #title .hd-spot small.rw{white-space:normal!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.1;font-size:max(8.5px,calc(.98*var(--hd-u)))!important}
 #title .hd-spot b{font-size:max(11px,calc(1.6*var(--hd-u)))!important}
 #title .hd-spot .tx{gap:1px}
 #title .hd-spot{min-height:64px!important;height:auto!important}
 
 
 
 
 
 
 #title .home.hd-dock .hd-di{font-size:max(8.5px,calc(1.05*var(--hd-u)))!important}
 #title .home.hd-dock .hd-di svg{width:max(17px,calc(2.35*var(--hd-u)))!important;height:max(17px,calc(2.35*var(--hd-u)))!important}
 #title .home.hd-on #rprof.topbar{left:max(env(safe-area-inset-left,0px),12px);right:max(env(safe-area-inset-right,0px),12px)}
 #title .home.hd-on .hd-badge{display:none}
 #title .home.hd-on .hd-logo{width:calc(22*var(--hd-u))}
 #title .home.hd-on .hd-logo b{font-size:calc(2.8*var(--hd-u))}
 #title .home.hd-dock{--hd-dockh:max(48px,calc(6.3*var(--hd-u)))}
 #title .home.hd-dock .hd-di span{margin-top:1px}
 #title .home.hd-dock .hd-di{height:calc(var(--hd-dockh) - 4px)!important;max-height:none!important}
 
}
@media (prefers-reduced-motion:reduce){#title .home.hd-dock .hd-di{transition:none}}

/* ---------- Home v2: Cinematic Lagos ---------- */
#title .home.hd-on .hd-deco,#title .home.hd-on #tbLeague,#title .home.hd-on #rprof .xpbar,#title .home.hd-on #tbWho .xprow,#title .home.hd-on .hd-badge,#title .home.hd-on .hd-logo,#title .home.hd-on .rf-profile-chevron{display:none!important}
#title .skyline-sc-header-amount:before{content:'SC ';font-weight:700}
#title .home.hd-on #rprof .tpill b,#title .home.hd-on #rprof .tpill .skyline-coin-label{color:#fff!important;opacity:1!important}
#title .home.hd-on #rprof .tpill{border:1.5px solid rgba(242,196,87,.55)!important;background:linear-gradient(180deg,rgba(16,27,60,.9),rgba(8,14,34,.92))!important;color:#fff!important;box-shadow:0 4px 14px rgba(0,0,0,.35)!important}
#title .home.hd-on #rprof #tbWho .ri>b{max-width:calc(22*var(--hd-u));overflow:hidden!important;text-overflow:ellipsis}
#title .hd-stage.v2 .hd-city{left:calc(8*var(--hd-u));top:calc(10.5*var(--hd-u));max-width:calc(34*var(--hd-u));width:auto;pointer-events:auto;display:flex;flex-direction:column;align-items:flex-start}
#title .hd-stage.v2 .hd-city small{font:700 max(10px,calc(1.25*var(--hd-u)))/1 var(--body,'Manrope',system-ui,sans-serif);letter-spacing:.32em;text-transform:uppercase;color:#f3f5fb;text-shadow:0 1px 6px rgba(0,0,0,.8)}
#title .hd-stage.v2 .hd-city h1{margin:calc(.6*var(--hd-u)) 0 0;font:700 calc(min(6.6,36/var(--len))*var(--hd-u))/1 'Cinzel','Trajan Pro',Georgia,'Times New Roman',serif;letter-spacing:.01em;text-transform:uppercase;color:#fff;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.25),0 4px 18px rgba(0,0,0,.65)}
#title .hd-stage.v2 .hd-actions{left:calc(6.5*var(--hd-u));top:calc(26.5*var(--hd-u));width:calc(29*var(--hd-u));min-width:272px;display:flex;flex-direction:column;align-items:center;gap:calc(1.4*var(--hd-u))}
#title .hd-stage.v2 .hd-main{position:relative;width:100%;display:flex;align-items:center;gap:calc(.9*var(--hd-u));height:max(48px,calc(6*var(--hd-u)));padding:0 calc(1.5*var(--hd-u)) 0 calc(1*var(--hd-u));border-radius:99px;border:1.5px solid #fff1b8;cursor:pointer;color:#241703;
 background:linear-gradient(180deg,#fff2bf 0%,#f6d27a 30%,#e3ad3f 62%,#b98123 100%);box-shadow:inset 0 2px 0 rgba(255,255,255,.65),inset 0 -3px 0 rgba(120,70,10,.35),0 6px 20px rgba(0,0,0,.45),0 0 0 1px rgba(90,55,8,.45);transition:transform .15s,filter .15s}
#title .hd-stage.v2 .hd-main:hover{filter:brightness(1.05)}#title .hd-stage.v2 .hd-main:active{transform:scale(.985)}
#title .hd-stage.v2 .hd-main:focus-visible,#title .hd-stage.v2 .hd-gmbtn:focus-visible,#title .hd-stage.v2 .hd-card:focus-visible,#title .hd-stage.v2 .hd-gm button:focus-visible{outline:3px solid #fff3c4;outline-offset:2px}
#title .hd-stage.v2 .hd-main .dice{flex:none;width:max(36px,calc(4.6*var(--hd-u)));height:max(32px,calc(4*var(--hd-u)));background:url(art/hd-dice.png) center/contain no-repeat;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
#title .hd-stage.v2 .hd-main .lbl{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding-left:calc(.9*var(--hd-u));border-left:1.5px solid rgba(90,55,8,.35);text-align:left}
#title .hd-stage.v2 .hd-main b{font:800 max(17px,calc(2.2*var(--hd-u)))/1.05 var(--display,'Outfit',system-ui,sans-serif);white-space:nowrap}
#title .hd-stage.v2 .hd-main small{max-width:100%;font:700 max(10px,calc(.9*var(--hd-u)))/1.15 var(--body,'Manrope',system-ui,sans-serif);color:#4a3208;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#title .hd-stage.v2 .hd-main.saved b{font-size:max(15px,calc(1.85*var(--hd-u)))}
#title .hd-stage.v2 .hd-main>svg{flex:none;width:max(18px,calc(2.1*var(--hd-u)));height:max(18px,calc(2.1*var(--hd-u)))}
#title .hd-stage.v2 .hd-gmbtn{width:90%;display:flex;align-items:center;justify-content:center;gap:calc(1.2*var(--hd-u));height:max(44px,calc(4.8*var(--hd-u)));border-radius:99px;border:1.5px solid rgba(190,200,225,.55);cursor:pointer;color:#fff;
 background:linear-gradient(180deg,rgba(20,32,68,.92),rgba(8,14,34,.94));box-shadow:0 6px 18px rgba(0,0,0,.4);font:700 max(14px,calc(1.8*var(--hd-u)))/1 var(--display,'Outfit',system-ui,sans-serif)}
#title .hd-stage.v2 .hd-gmbtn svg{width:max(20px,calc(2.3*var(--hd-u)));height:max(20px,calc(2.3*var(--hd-u)))}
#title .hd-stage.v2 .hd-gmbtn[aria-expanded="true"]{border-color:#f2c457;color:#ffe7a6}
#title .hd-stage.v2 .hd-card{right:calc(4*var(--hd-u));top:calc(36.5*var(--hd-u));width:calc(31*var(--hd-u));min-width:250px;height:calc(9.4*var(--hd-u));min-height:62px;box-sizing:border-box;display:flex;align-items:center;gap:calc(1.3*var(--hd-u));padding:calc(.7*var(--hd-u));padding-right:calc(1.4*var(--hd-u));
 border-radius:calc(1.6*var(--hd-u));border:1.5px solid rgba(242,196,87,.8);background:linear-gradient(180deg,rgba(14,24,54,.93),rgba(7,12,30,.95));box-shadow:0 8px 24px rgba(0,0,0,.45);color:#fff;text-align:left;cursor:pointer}
#title .hd-stage.v2 .hd-card .th{flex:none;align-self:stretch;width:calc(10*var(--hd-u));min-width:64px;border-radius:calc(1*var(--hd-u));background-size:cover;background-position:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}
#title .hd-stage.v2 .hd-card .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:calc(.35*var(--hd-u))}
#title .hd-stage.v2 .hd-card small{font:800 max(9px,calc(.95*var(--hd-u)))/1 var(--body,'Manrope',system-ui,sans-serif);letter-spacing:.24em;text-transform:uppercase;color:#e8ecf6}
#title .hd-stage.v2 .hd-card b{font:800 max(16px,calc(2.5*var(--hd-u)))/1 var(--display,'Outfit',system-ui,sans-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#title .hd-stage.v2 .hd-card .tx>span{font:600 max(11px,calc(1.3*var(--hd-u)))/1.1 var(--body,'Manrope',system-ui,sans-serif);color:#e5e9f4;white-space:nowrap}
#title .hd-stage.v2 .hd-card .go{flex:none;display:grid;place-items:center;width:max(30px,calc(3.6*var(--hd-u)));height:max(30px,calc(3.6*var(--hd-u)));border-radius:50%;color:#2b1b04;background:linear-gradient(180deg,#fff0a8,#f2c457 50%,#c08524);box-shadow:0 2px 6px rgba(0,0,0,.4)}
#title .hd-stage.v2 .hd-card .go svg{width:55%;height:55%}
#title .hd-stage.v2 .hd-gm{--gl:calc(8.5*var(--hd-u) + max(272px,calc(29*var(--hd-u))));left:var(--gl);top:calc(12*var(--hd-u));width:min(calc(47*var(--hd-u)),calc(98*var(--hd-u) - var(--gl)));z-index:3;box-sizing:border-box;padding:calc(1*var(--hd-u)) calc(1.2*var(--hd-u)) calc(1.3*var(--hd-u));border-radius:calc(1.8*var(--hd-u));
 border:1.5px solid rgba(242,196,87,.7);background:linear-gradient(180deg,rgba(14,24,54,.97),rgba(6,11,28,.98));box-shadow:0 18px 50px rgba(0,0,0,.6);color:#fff;animation:hdgm .18s ease-out}
#title .hd-stage.v2 .hd-gm{max-height:calc(100vh - var(--hd-oy) - 12*var(--hd-u) - var(--hd-dockh) - max(8px,env(safe-area-inset-bottom,0px)) - 10px);overflow-y:auto;overscroll-behavior:contain}
#title .hd-stage.v2 .hd-gm[hidden]{display:none}
@keyframes hdgm{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
#title .hd-stage.v2 .hd-gm-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:calc(.6*var(--hd-u))}
#title .hd-stage.v2 .hd-gm-head b{padding-left:calc(.4*var(--hd-u));font:800 max(15px,calc(1.9*var(--hd-u)))/1 var(--display,'Outfit',system-ui,sans-serif)}
#title .hd-stage.v2 .hd-gm-x{flex:none;display:grid;place-items:center;width:45px;height:45px;margin:-6px -6px -6px 0;border:0;border-radius:50%;background:none;color:#dfe5f3;cursor:pointer}
#title .hd-stage.v2 .hd-gm-x svg{width:20px;height:20px}#title .hd-stage.v2 .hd-gm-x:hover{background:rgba(255,255,255,.08)}
#title .hd-stage.v2 .hd-gm-list{display:grid;grid-template-columns:1fr 1fr;gap:calc(.8*var(--hd-u))}
/* Game Modes (24 Nov 2026): the main ways to play first; Duel and Harbour Ring under "More ways to play".
   Career has its own button on the home screen, so it is not added to this list. */
#title .hd-stage.v2 .hd-gm-list>*{order:1}
#title .hd-stage.v2 .hd-gm-list>#qDuel,#title .hd-stage.v2 .hd-gm-list>#qRing{order:3;min-height:44px;opacity:.92}
#title .hd-stage.v2 .hd-gm-list:has(#qDuel,#qRing)::after{content:'More ways to play';order:2;grid-column:1/-1;font:700 11px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#c9b17a;margin-top:4px}
#title .hd-stage.v2 .hd-gm-item{display:flex;align-items:center;gap:calc(1*var(--hd-u));min-height:max(52px,calc(6.6*var(--hd-u)));min-width:0;padding:calc(.6*var(--hd-u)) calc(1*var(--hd-u));border-radius:calc(1.2*var(--hd-u));border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#fff;text-align:left;cursor:pointer;transition:background .15s,border-color .15s}
#title .hd-stage.v2 .hd-gm-item:hover{background:rgba(255,255,255,.1);border-color:rgba(242,196,87,.6)}
#title .hd-stage.v2 .hd-gm-item .ic{flex:none;display:grid;place-items:center;width:max(34px,calc(4.2*var(--hd-u)));height:max(34px,calc(4.2*var(--hd-u)));border-radius:calc(1*var(--hd-u));background:rgba(242,196,87,.14);color:#f2c457}
#title .hd-stage.v2 .hd-gm-item .ic svg{width:60%;height:60%}
#title .hd-stage.v2 .hd-gm-item .tx{min-width:0;display:flex;flex-direction:column;gap:2px}
#title .hd-stage.v2 .hd-gm-item b{font:700 max(13.5px,calc(1.65*var(--hd-u)))/1.1 var(--display,'Outfit',system-ui,sans-serif);white-space:nowrap}
#title .hd-stage.v2 .hd-gm-item small{font:600 max(10.5px,calc(1.1*var(--hd-u)))/1.2 var(--body,'Manrope',system-ui,sans-serif);color:#c9d3e6}
#title .hd-stage.v2 .hd-gm-item.duel{border-color:rgba(242,196,87,.55);background:linear-gradient(180deg,rgba(122,31,43,.85),rgba(74,15,25,.9))}
#title .hd-stage.v2 .hd-gm-item.duel .ic{background:rgba(242,196,87,.2)}
#title .hd-stage.v2 .hd-gm-item.duel small{color:#f6d9a0}
#title .hd-stage.v2.gm-open .hd-card{visibility:hidden}
#title .home.hd-dock>.rail .tabs .hd-di{height:calc(var(--hd-dockh) - 4px)!important;min-height:44px!important;max-height:none!important}
@media (prefers-reduced-motion:reduce){#title .hd-stage.v2 .hd-gm{animation:none}#title .hd-stage.v2 .hd-main{transition:none}}

/* ---------- Daylight home: bright background, light glass cards, dark text (26 Nov 2026) ---------- */
html.light #title .hd-bg.day .hd-grade,html.light #title .hd-bg.day .hd-glow,html.light #title .hd-bg.day .hd-lights,html.light #title .hd-bg.day .hd-deco{display:none}
html.light #title .home.hd-on .hd-bg.day{background:#dff0fb}
html.light #title .home.hd-on .hd-bg.day .hd-photo{filter:none!important;transform:none!important;animation:none!important;background-size:cover!important;background-position:center 62%!important}
html.light #title .home.hd-on #tbWho{color:#13284a!important;text-shadow:none!important}
html.light #title .home.hd-on #tbWho *{text-shadow:none!important}
html.light #title .home.hd-on #tbWho .ri>b small{color:#4a5874!important}
html.light #title .hd-spot small,html.light #title .hd-spot small.rw{color:#4a5874!important}
html.light #title .home.hd-on #rprof #tbWho .ri>b,html.light #title .home.hd-on #rprof #tbWho .ri>b *{color:#13284a!important;-webkit-text-fill-color:#13284a!important;text-shadow:none!important}
html.light #title .home.hd-on #rprof #tbWho .ri>b small{color:#4a5874!important;-webkit-text-fill-color:#4a5874!important}
html.light #title #hdSpot .tx span,html.light #title #hdSpot .tx span *{color:#4a5874!important;text-shadow:none!important}
html.light #title #hdSpot .tx b{color:#13284a!important}
html.light #title .hd-stage .hd-city h1{color:#13284a!important;-webkit-text-fill-color:#13284a;background:none!important;text-shadow:0 1px 0 #ffffffaa!important}
html.light #title .hd-stage .hd-city i{background:linear-gradient(90deg,#c9a24a,transparent)!important}
html.light #title .hd-goal,html.light #title .hd-card{background:rgba(255,255,255,.86)!important;border-color:rgba(19,40,74,.14)!important;color:#13284a!important;box-shadow:0 6px 18px rgba(19,40,74,.12)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
html.light #title .hd-goal *,html.light #title .hd-card *{color:inherit;text-shadow:none!important}
html.light #title .hd-goal small,html.light #title .hd-card small,html.light #title .hd-goal .th,html.light #title .hd-card .th{color:#9a7424!important}
html.light #title .hd-gmbtn{background:rgba(255,255,255,.9)!important;color:#13284a!important;border-color:rgba(19,40,74,.18)!important;box-shadow:0 4px 14px rgba(19,40,74,.12)!important;text-shadow:none!important}
html.light #title .hd-gmbtn *{color:inherit}html.light #title .hd-gmbtn svg{color:#13284a;fill:currentColor}

/* ---------- UI review fixes (30 Nov 2026) ---------- */
/* Home city title: the app's display font instead of a missing serif */
#title .hd-stage .hd-city h1{font-family:var(--display,'Outfit'),system-ui,sans-serif!important;font-weight:800!important;letter-spacing:.06em!important}
/* Selected segmented buttons in Settings stay readable in both themes */
#title .seg button.on{color:#fff!important}
/* Season track: SC bonus readable in Daylight */
html.light #title .sc-reward{color:#1f7a42!important}
/* Daily: LEVEL label inside the level ring in Daylight; drop the duplicate streak line */
html.light #title .plv small{color:#7a5410!important}
#title .tab-daily .phead>.small{display:none}
/* Shop: Preview chip readable on light and dark cards */
#title .ipv{color:#fff!important;background:rgba(10,23,36,.78)!important;border-color:rgba(255,255,255,.35)!important}
/* Home: Career progress readable in Daylight */
html.light #title #hdCareer small{color:#7a5410!important;opacity:1!important}
/* Spotlight title may use two lines instead of being cut */
@media(min-height:420px){#title .hd-spot b{white-space:normal!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.1}}
html.light #title .rf-fast-head b{color:#fff2d1!important}
/* Portfolio: My Estate first; an empty Showcases list becomes one short line at the end */
#title .sec-portfolio .em-hero{order:-2}#title .sec-portfolio .showcase-history{order:9}
#title .sec-portfolio .showcase-history:not(:has(img,canvas,figure,article,li)) p,#title .sec-portfolio .showcase-history:not(:has(img,canvas,figure,article,li)) small{display:none}
/* Pages never hide content under the bottom bar */
#title .home.hd-dock #pane{padding-bottom:calc(var(--hd-dockh,64px) + 22px)!important;scroll-padding-bottom:calc(var(--hd-dockh,64px) + 22px)}
/* Bottom bar: the selected pill fully contains its label */
#title .home.hd-dock .hd-di{padding-bottom:5px!important;justify-content:center!important}
#title .home.hd-dock .hd-di span{margin-top:1px!important;line-height:1.05!important}
/* Coral Bay daylight marina (17 Dec 2026): keep it bright; only the edges ease into the header and dock, and white text gets a soft shadow.
   Older Lagos evening grade kept for the fallback photo. */
#title .home.hd-on .hd-bg.coral{background:#82b5c8}
#title .home.hd-on .hd-bg.coral .hd-photo{filter:none!important;background-position:center center!important}
#title .home.hd-on .hd-bg.coral .hd-glow,#title .home.hd-on .hd-bg.coral .hd-lights,#title .home.hd-on .hd-bg.coral .hd-deco{display:none!important}
#title .home.hd-on .hd-bg.coral .hd-grade{background:linear-gradient(180deg,rgba(8,28,46,.28) 0%,rgba(8,28,46,0) 16%,rgba(8,28,46,0) 80%,rgba(5,12,30,.35) 100%)!important;mix-blend-mode:normal}
#title .home.hd-coral #tbWho,#title .home.hd-coral .hd-city,#title .home.hd-coral .hd-city h1,#title .home.hd-coral .hd-city small{text-shadow:0 1px 5px #081c2e,0 0 12px rgba(8,28,46,.55)}
#title .home.hd-on .hd-bg.art:not(.day) .hd-photo{filter:brightness(1.34) saturate(1.16) contrast(.97)!important}
#title .home.hd-on .hd-bg.art:not(.day) .hd-glow{background:radial-gradient(55% 45% at 78% 38%,rgba(255,170,90,.26),transparent 70%),radial-gradient(40% 30% at 30% 30%,rgba(255,150,190,.12),transparent 70%),radial-gradient(130% 100% at 50% 40%,transparent 62%,rgba(3,6,20,.35) 100%)!important;mix-blend-mode:screen}
#title .home.hd-on .hd-bg.art:not(.day) .hd-grade{background:linear-gradient(180deg,rgba(255,170,120,.06) 0%,rgba(255,156,100,.05) 30%,rgba(0,0,0,0) 58%,rgba(5,9,26,.18) 82%,rgba(5,9,26,.52) 100%)!important}
`;
const st=document.createElement('style');st.id='hd-style';st.textContent=css;document.head.append(st);

/* ---------- background ---------- */
// Daylight has its own bright daytime skyline (26 Nov 2026); the night photo stays for the dark theme.
const HD_BG_DAY='art/home-day.svg';
function hdPaintBg(B){const day=document.documentElement.classList.contains('light'),key=hdCityKey(),coral=key==='skyline'&&!!hdLagosArt,art=coral?hdLagosArt:day?HD_BG_DAY:null,photo=art||cityPhoto(setup.city)||cityPhoto(key);B.classList.toggle('art',!!art);B.classList.toggle('coral',coral);B.classList.toggle('day',day&&!coral);try{B.parentNode&&B.parentNode.classList.toggle('hd-coral',coral)}catch(e){}
 B.innerHTML=`<i class="hd-photo" style="${photo?`background-image:url(${photo})`:`background:${CITY_DATA[setup.city]?.sky||'#0a1230'}`}"></i><i class="hd-grade"></i><i class="hd-glow"></i><i class="hd-lights"></i><span class="hd-deco d1"></span><span class="hd-deco d2"></span>`}
if(typeof applyUI==='function'){const _au=applyUI;applyUI=function(){const r=_au.apply(this,arguments);try{const B=document.querySelector('#title .home>.hd-bg');if(B)hdPaintBg(B)}catch(e){}return r}}
function hdBackground(on){const home=document.querySelector('#title .home');if(!home)return;let B=home.querySelector(':scope>.hd-bg');
 if(!on){if(B)B.remove();return}if(!B){B=document.createElement('div');B.className='hd-bg';B.setAttribute('aria-hidden','true');home.prepend(B)}hdPaintBg(B)}

/* ---------- dock ---------- */
function hdDock(){const home=document.querySelector('#title .home'),nav=home&&home.querySelector('.rail .tabs');if(!nav)return;home.classList.add('hd-dock');
 const D=daily(),dot=wheelReady()||!dailyEventView().done||D.list.some(id=>!D.done[id])||seasonClaimable()>0,on=activeDock();nav.innerHTML='';nav.setAttribute('aria-label','Main sections');
 DOCK.forEach(([id,label,p])=>{const b=document.createElement('button');b.type='button';b.className='hd-di'+(id===on?' on':'');b.setAttribute('role','tab');b.setAttribute('aria-selected',id===on?'true':'false');b.dataset.dock=id;
  const shortLabel={portfolio:'PORTF.',collection:'COLLECT.'}[id]||label;
  b.innerHTML=`${dockI(p)}<span data-short="${shortLabel}">${label}</span>${id==='progress'&&dot?'<em class="dot" aria-hidden="true"></em>':''}`;
  b.setAttribute('aria-label',id==='progress'&&dot?'Progress, new items':label);
  b.onclick=()=>{sfx('tap');homeTab(id)};nav.append(b)})}

/* ---------- header additions (all sections): settings gear; City: logo and level badge ---------- */
const BADGE=`<svg class="hd-badge" viewBox="0 0 40 40" aria-hidden="true"><defs><radialGradient id="hdbg" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#3a4f86"/><stop offset="1" stop-color="#0d1838"/></radialGradient><linearGradient id="hdgd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#f2c457"/><stop offset="1" stop-color="#a8721f"/></linearGradient></defs>
 <circle cx="20" cy="20" r="18" fill="url(#hdbg)" stroke="url(#hdgd)" stroke-width="3"/><path d="M20 9l3.3 6.8 7.4 1-5.4 5.2 1.3 7.4L20 25.9l-6.6 3.5 1.3-7.4-5.4-5.2 7.4-1z" fill="url(#hdgd)"/></svg>`;
const LOGO=`<div class="hd-logo" aria-hidden="true"><svg viewBox="0 0 100 36"><defs><linearGradient id="hdlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".55" stop-color="#e9b949"/><stop offset="1" stop-color="#9c6a1c"/></linearGradient></defs>
 <path fill="url(#hdlg)" d="M20 36V22h6v14zM28 36V14h7v22zM37 36V6l4-6 4 6v30zM47 36V10h7v26zM56 36V18h6v18zM64 36V24h5v12zM31 16h1v2h-1zM49 13h1v2h-1zM40 9h2v2h-2z"/><path d="M6 33c14-5 26-7 44-7s30 2 44 7" fill="none" stroke="url(#hdlg)" stroke-width="2"/></svg><b>SKYLINE ESTATES</b><span>BUILD · INVEST · GROW</span></div>`;
function hdHeader(city){const R=document.querySelector('#rprof');if(!R)return;
 if(!R.querySelector('.hd-gear')){const g=document.createElement('button');g.type='button';g.className='hd-gear';g.id='hdGear';g.setAttribute('aria-label','Settings');g.innerHTML=svgI('gear',20);g.onclick=()=>{sfx('tap');homeTab('settings')};R.append(g)}
 R.querySelector('.hd-gear').classList.toggle('on',(SEC_OF[setup.tab]||'')==='settings');
 if(city){if(!R.querySelector('.hd-badge')){const w=R.querySelector('#tbWho');if(w)w.insertAdjacentHTML('afterend',BADGE)}if(!R.querySelector('.hd-logo'))R.insertAdjacentHTML('beforeend',LOGO);
  const sm=R.querySelector('#tbWho .ri>b small');if(sm){const lv=lvlOf(PREF.xp);sm.textContent=`Level ${lv}`}
  const tb=R.querySelector('#tbWho .ri>b');if(tb&&tb.querySelector('.rar'))tb.querySelector('.rar').remove()}}

/* ---------- City pane ---------- */
/* Home v2 (owner-approved 11 Nov 2026, "Cinematic Lagos"): one gold main action (Play Solo, or Continue Match when a
   match is saved), a Game Modes panel for every other way to play, and one Spotlight card. City awards live in Awards,
   the season and league in Progress. */
const ICO=(p,w=1.8)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I_ARROW=ICO('<path d="M5 12h14M13 6l6 6-6 6"/>',2.2),I_LAYERS=ICO('<path d="M12 3 2 8l10 5 10-5z"/><path d="m2 13 10 5 10-5"/><path d="m2 17.5 10 5 10-5" opacity=".55"/>'),
 I_PIN=ICO('<path d="M12 21s7-6.6 7-12a7 7 0 0 0-14 0c0 5.4 7 12 7 12z"/><circle cx="12" cy="9" r="2.4"/>',2),I_X=ICO('<path d="M6 6l12 12M18 6 6 18"/>',2.2),
 I_PASS=ICO('<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><circle cx="10.4" cy="9" r="1.6"/><circle cx="13.6" cy="13" r="1.6"/><path d="M10.5 18.5h3"/>'),
 I_ONLINE=ICO('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>'),
 I_CUSTOM=ICO('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'),
 I_DUEL=ICO('<circle cx="7.5" cy="7" r="2.3"/><path d="M5.2 20h4.6l-.8-6.5c1-.6 1.5-1.6 1.5-2.6h-6c0 1 .5 2 1.5 2.6z"/><circle cx="16.5" cy="7" r="2.3"/><path d="M14.2 20h4.6l-.8-6.5c1-.6 1.5-1.6 1.5-2.6h-6c0 1 .5 2 1.5 2.6z"/><path d="M3 21h18"/>');
window.SkylineHomeIcons=Object.freeze({duel:I_DUEL});
const gmItem=(id,ico,name,desc,cls='')=>`<button class="hd-gm-item${cls}" id="${id}" type="button"><span class="ic">${ico}</span><span class="tx"><b>${name}</b><small>${desc}</small></span></button>`;
function savedLine(g){try{const s=g.set||{},city=(CITY_DATA[s.city]||CITY_DATA.skyline).name,mode=s.duel?'Skyline Duel':s.championship?'Championship':s.mode==='timed'?'Timed':'Classic',of=s.rounds||s.maxRounds;
 return `${mode} · Round ${g.round}${s.mode==='timed'&&of?'/'+of:''}${s.championship||s.duel?'':' · '+city}`}catch(e){return ''}}
function hdCityPane(T){const saved=loadSave(),c=CITY_DATA[setup.city],C=countryOf(setup.city),sp=spotNow(),S=season(),t=seasonTierNow(),cl=seasonClaimable();
 const showOnline=!(IS_APP&&!FIRE),name=c.name,len=Math.max(5,[...name].length);
 // Reuse the existing weekly contract state; no second tracker or reward path.
 let weekLine='';
 try{
  const api=window.SkylineWeeklySummary;
  if(api){const w=api.summary(weekly(),WEEKLY,loc);if(w.total)weekLine='Weekly '+w.completed+'/'+w.total;}
 }catch(e){console.warn('Weekly home summary unavailable',e)}

 const main=saved?`<button class="hd-main saved" id="tCont" type="button"><span class="dice" aria-hidden="true"></span><span class="lbl"><b>Continue Match</b><small>${esc(savedLine(saved))}</small></span>${I_ARROW}</button>`
  :`<button class="hd-main" id="qAI" type="button"><span class="dice" aria-hidden="true"></span><span class="lbl"><b>Play Solo</b></span>${I_ARROW}</button>`;
 let card='';
 if(sp){const k=Math.min(SPOT_GOAL,spotCount(sp.id)),R=roofDef(sp.reward),lag=sp.city==='skyline'&&hdLagosArt,ph=lag?hdLagosArt:cityPhoto(sp.city),ready=spotClaimable();
  card=`<button class="hd-card" id="hdSpot" type="button" aria-label="Spotlight: ${esc(R?R.name:sp.cityName)}, ${ready?'reward ready to claim':`${k} of ${SPOT_GOAL} matches`}${R?', reward '+esc(R.name):''}"><span class="th" style="${ph?`background-image:url(${ph})${lag?';background-size:430% auto;background-position:3% 86%':''}`:'background:#22325e'}"></span><span class="tx"><small>Spotlight</small><b>${esc(R?R.name:sp.cityName)}</b><span>${ready?'Reward ready':`${k} / ${SPOT_GOAL} matches`}</span>${weekLine?`<span class="hd-weekly-inline">${esc(weekLine)}</span>`:''}</span><span class="go" aria-hidden="true">${I_ARROW}</span></button>`}
 else{const sn=typeof seasonDisplay==='function'?seasonDisplay(S.n):S.n;
  card=`<button class="hd-card" id="qSeason" type="button" aria-label="Season ${sn}, ${esc(seasonName(S.n))}, tier ${t} of ${TIERS}${cl?', '+cl+' rewards ready':''}"><span class="th" style="background-image:url(${S.n===2?'art/skyline-gala.svg':'art/shop.jpg'})"></span><span class="tx"><small>Season ${sn}</small><b>${esc(seasonName(S.n))}</b><span>${cl?`${cl} reward${cl>1?'s':''} ready`:`Tier ${t} of ${TIERS}`}</span></span><span class="go" aria-hidden="true">${I_ARROW}</span></button>`}
 /* Next goal (Career) and today's Daily missions, so there is always a clear next step (phase 3, 24 Nov 2026). */
 let goal='';try{const v=window.SkylineCareer&&SkylineCareer.enabled&&SkylineCareer.state();const b=v&&v.find(x=>x.status!=='playable');
  const r=b&&b.requirements.find(q=>q.have<q.need);if(r)goal=`${r.label.replace(/qualifying /i,'')} (${Math.min(r.have,r.need)}/${r.need}) → unlocks ${b.name}`;else if(v)goal='Every Career board is unlocked. Go for mastery!'}catch(e){}
 let dTxt='',dOn=false;try{const D=daily(),dn=D.list.filter(id=>D.done[id]).length,stk=typeof streakNow==='function'?streakNow():0;dOn=dn<D.list.length;
  dTxt=`${dn}/${D.list.length} daily missions${stk?` · ${stk}-day streak`:''}`}catch(e){}
 const goals=(goal?`<button class="hd-goal" id="hdGoal" type="button"><i aria-hidden="true">🎯</i><span><small>Next goal</small>${esc(goal)}</span></button>`:'')+
  (dTxt?`<button class="hd-goal${dOn?' on':''}" id="hdDaily" type="button"><i aria-hidden="true">📅</i><span><small>Daily</small>${esc(dTxt)}</span></button>`:'');
 T.innerHTML=`<div class="hd-stage v2">
  <div class="hd-city" style="--len:${len}">${COUNTRIES.length>1?`<small>${esc(C.name)}</small>`:''}<h1>${esc(name)}</h1>
</div>
  ${goals?`<div class="hd-goals">${goals}</div>`:''}
  <div class="hd-actions">${main}<button class="hd-gmbtn" id="hdModes" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="hdGM">${I_LAYERS}<span>Game Modes</span></button><button class="hd-gmbtn" id="hdCityForge" type="button"><span>City Forge</span></button></div>
  ${card}
  <div class="hd-gm" id="hdGM" role="dialog" aria-modal="false" aria-labelledby="hdGMh" hidden>
   <div class="hd-gm-head"><b id="hdGMh">Game Modes</b><button class="hd-gm-x" id="hdGMx" type="button" aria-label="Close game modes">${I_X}</button></div>
   <div class="hd-gm-list">${saved?gmItem('qAI',ICO('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),'New Solo Game','You against the computer'):''}
    ${gmItem('qPP',I_PASS,'Pass &amp; Play','2–6 players on this device')}
    ${showOnline?gmItem('tOnline',I_ONLINE,'Play Online','Friends on their own devices'):''}
    ${gmItem('qCustom',I_CUSTOM,'Custom Game','Players, rules and length')}
    ${gmItem('qCityForge','▥','City Forge','Build a shared waterfront city')}</div>
  </div>
 </div>`;
 const q=s=>T.querySelector(s),gm=q('#hdGM'),gb=q('#hdModes');
 q('#hdCityForge').onclick=q('#qCityForge').onclick=async()=>{sfx('tap');try{if(!window.SkylineForgeHome){if(!window.skylineForgeLoading)window.skylineForgeLoading=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='./lib/city-forge-home.js';script.onload=resolve;script.onerror=()=>{window.skylineForgeLoading=null;reject(Error('City Forge could not load. Your coins are unchanged.'))};document.head.append(script)});await window.skylineForgeLoading}if((new URLSearchParams(location.search).get('forgeReturn')==='1'||new URLSearchParams(location.search).get('forgeAbandon')==='1')){const url=new URL(location.href);const abandon=url.searchParams.get('forgeAbandon')==='1';url.searchParams.delete('forgeReturn');url.searchParams.delete('forgeAbandon');history.replaceState(null,'',url);return SkylineForgeHome.settle(abandon)}return SkylineForgeHome.start()}catch(e){toast(e.message)}};if((new URLSearchParams(location.search).get('forgeReturn')==='1'||new URLSearchParams(location.search).get('forgeAbandon')==='1'))setTimeout(()=>q('#hdCityForge')?.click(),300);
 if(q('#hdGoal'))q('#hdGoal').onclick=()=>{sfx('tap');const c=document.getElementById('hdCareer')||document.getElementById('crOpen');if(c)c.click()};
 if(q('#hdDaily'))q('#hdDaily').onclick=()=>{sfx('tap');homeTab('daily')};
 const setGM=open=>{gm.hidden=!open;gb.setAttribute('aria-expanded',String(open));T.querySelector('.hd-stage').classList.toggle('gm-open',open);if(open){const f=gm.querySelector('.hd-gm-item');if(f)f.focus({preventScroll:true})}else gb.focus({preventScroll:true})};
 gb.onclick=()=>{sfx('tap');setGM(gm.hidden)};q('#hdGMx').onclick=()=>{sfx('tap');setGM(false)};
 gm.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();setGM(false)}});
 const outside=e=>{if(!gm.isConnected){document.removeEventListener('pointerdown',outside,true);return}if(!gm.hidden&&!gm.contains(e.target)&&!gb.contains(e.target))setGM(false)};document.addEventListener('pointerdown',outside,true);
 if(saved)q('#tCont').onclick=()=>{initAudio();startWith(saved)};
 if(q('#tOnline'))q('#tOnline').onclick=()=>{initAudio();openOnline()};
 // Play Solo is the 30-round Championship (as approved with the Championship work); Custom Game keeps its own settings.
 q('#qAI').onclick=()=>{const me=setup.slots[0];startFromSetup(T,setup.slots.map((s,i)=>({...s,type:i===0?'human':i<4?'ai':'off',tok:i===0?me.tok:s.tok})),{mode:'timed',rounds:30,championship:1})};
 q('#qPP').onclick=()=>{setup.slots.forEach((s,i)=>s.type=i<2?'human':s.type==='human'?'off':s.type);homeTab('custom');toast('Set each friend to Human, then tap Start game')};
 q('#qCustom').onclick=()=>homeTab('custom');
 if(q('#qSeason'))q('#qSeason').onclick=()=>homeTab('season');if(q('#hdSpot'))q('#hdSpot').onclick=()=>homeTab('spotlight')}

/* ---------- wiring ---------- */
// Inline within the existing Spotlight card: no second floating home panel.
{const st=document.createElement('style');st.textContent='#title .hd-stage.v2 .hd-card .hd-weekly-inline{font:700 max(10px,calc(1.05*var(--hd-u)))/1.1 var(--body,system-ui,sans-serif);color:#f2cf78;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(max-height:500px) and (orientation:landscape){#title .hd-stage.v2 .hd-card .tx{gap:1px}#title .hd-stage.v2 .hd-card .tx>small{font-size:8px;letter-spacing:.06em;white-space:nowrap}#title .hd-stage.v2 .hd-card .tx>b{font-size:14px}#title .hd-stage.v2 .hd-card .tx>span{font-size:10px}#title .hd-stage.v2 .hd-card .hd-weekly-inline{font-size:10px}}@media(max-height:340px) and (orientation:landscape){#title .hd-stage.v2 .hd-card{transform:translateY(-12px)}}';document.head.append(st)}
// Load the display-only helper without modifying the protected game.html source.
if(!window.SkylineWeeklySummary){
 const helper=document.createElement('script');
 helper.src='./lib/weekly-contracts-summary.js';
 helper.onload=()=>{try{if(!document.querySelector('#title .hd-weekly-inline')&&setup.tab==='play'&&document.querySelector('#title .hd-stage'))homeTab('play')}catch(e){console.warn('Weekly home refresh',e)}};
 helper.onerror=()=>console.warn('Weekly contracts summary helper unavailable');
 document.head.append(helper);
}
const priorHomeTab=homeTab;
homeTab=function(k){const r=priorHomeTab.apply(this,arguments);try{const home=document.querySelector('#title .home');if(home){const city=setup.tab==='play';home.classList.toggle('hd-on',city);hdBackground(city);hdDock();hdHeader(city)}}catch(e){console.error(e)}return r};
const priorPaneP=paneP;
paneP=function(T){try{hdCityPane(T)}catch(e){console.error(e);return priorPaneP.apply(this,arguments)}};
const priorRail=railProfile;
railProfile=function(){const r=priorRail.apply(this,arguments);try{hdHeader(setup.tab==='play')}catch(e){}return r};
window.SkylineHome={dock:DOCK.map(d=>d[0])};
// The game shows its first screen before this file loads; redraw it once with the new layout.
try{const t=document.getElementById('title');if(t&&!t.hidden&&t.querySelector('.home'))homeTab(setup.tab||'play')}catch(e){console.error(e)}
})();





/* Estate Album: integrates with existing Property Upgrade Center, never replaces it. */
(()=>{
'use strict';
const style=document.createElement('style');style.id='skyline-estate-album';
style.textContent=[
'#title .home.hd-dock #pane.sec-portfolio{background:linear-gradient(180deg,#0b2838,#081b2e)!important}',
'#title .em-hero{position:relative;isolation:isolate;display:flex;align-items:flex-end;justify-content:space-between;gap:16px;overflow:hidden;min-height:112px;padding:20px 24px;margin:0 0 12px;border:1px solid #dcb971;border-radius:20px;box-shadow:0 13px 32px #0006;color:#ffefd4;background:#123246}',
'#title .em-hero:before{content:"";position:absolute;inset:0;z-index:-2;background:var(--em-bg) center 54%/cover no-repeat;filter:saturate(1.1)}',
'#title .em-hero:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#071b2ded 0%,#0c2439d9 44%,#0c243953 75%),linear-gradient(0deg,#07152280,transparent 65%)}',
'#title .em-eyebrow{color:#efd095;font-weight:800;letter-spacing:.19em;font-size:11px;text-transform:uppercase}',
'#title .em-hero h2{font-size:clamp(24px,2.5vw,37px);margin:5px 0;color:#fff9ea;line-height:1.1}',
'#title .em-hero p{margin:4px 0;color:#c9e1dd;font-size:13px;max-width:510px;line-height:1.35}',
'#title .em-totals{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;align-items:center}',
'#title .em-total{background:#071927e6;min-width:100px;padding:10px 13px;border:1px solid #bb965c;border-radius:13px;text-align:center}',
'#title .em-total strong{display:block;color:#f6d38c;font-size:23px;line-height:1}',
'#title .em-total span{display:block;color:#bed5d5;font-size:11px;margin-top:5px}',
'#title .em-album{background:linear-gradient(155deg,#112f40,#092335);border:1px solid #36586b;border-radius:19px;margin-bottom:12px;padding:14px;box-shadow:0 10px 24px #0005}',
'#title .em-album-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}',
'#title .em-match-open{min-height:44px;padding:8px 14px;border:1px solid #bfa36f;border-radius:12px;background:#18354a;color:#f7d28d;font-size:12px;font-weight:800;white-space:nowrap;cursor:pointer}#title .em-match-open:hover{background:#295167}#title .em-match-open:focus-visible{outline:3px solid #ffe2ab;outline-offset:2px}',
'#title .em-album-head h3{font-size:18px;color:#f7e0aa;margin:0 0 3px}',
'#title .em-album-head p{font-size:12px;color:#a9c8cf;margin:0}',
'#title .em-album-head small{font-size:11px;color:#eac27c;text-align:right}',
'#title .em-album-row{display:flex;gap:11px;overflow-x:auto;scroll-snap-type:x proximity;padding:3px 3px 11px;scrollbar-color:#c7a25f #183244;scrollbar-width:thin}',
'#title .em-district{min-width:185px;flex:0 0 185px;display:flex;gap:9px;align-items:center;border:1px solid #43697b;border-radius:14px;padding:10px;text-align:left;background:linear-gradient(145deg,#1b4353,#0b2536);color:#e7f3f2;cursor:pointer;scroll-snap-align:start}',
'#title .em-district:hover{border-color:#ffe1a0;box-shadow:0 0 12px #f3cf7750}',
'#title .em-district:focus-visible{outline:3px solid #ffdf91;outline-offset:2px}',
'#title .em-district.is-current{border-color:#ebc678;box-shadow:inset 0 0 0 1px #e5c17880,0 0 13px #e2bb6245;background:linear-gradient(145deg,#285258,#142c39)}',
'#title .em-district img{width:66px;height:76px;object-fit:contain;flex:none;filter:drop-shadow(0 4px 7px #000b)}',
'#title .em-district .em-info{min-width:0;display:block;flex:1}',
'#title .em-district b{font-size:12px;display:block;margin-bottom:5px;line-height:1.25;overflow-wrap:anywhere}',
'#title .em-district .em-count{font-size:12px;color:#f2d28e;font-weight:800;white-space:nowrap}',
'#title .em-district .em-count em{font-style:normal;color:#b2cad1;font-weight:500;font-size:10px}',
'#title .em-pips{display:flex;gap:4px;margin:6px 0 2px}',
'#title .em-pips i{display:block;flex:1;max-width:16px;height:6px;border-radius:6px;background:#354b59;border:1px solid #638293}',
'#title .em-pips i.owned{background:linear-gradient(90deg,#c89b46,#ffe6a0);border-color:#e7bd68;box-shadow:0 0 5px #dfb06180}',
'#title .em-district .em-state{font-size:10px;color:#a9c8cd;display:block;margin-top:4px}',
'#title .em-district .em-state.ready{color:#f3d58e}',
'@media(max-width:850px){#title .em-hero{min-height:67px;padding:9px 12px;border-radius:13px;gap:8px;margin-bottom:8px}#title .em-hero h2{font-size:17px;margin:3px 0}#title .em-hero p{font-size:10px}#title .em-eyebrow{font-size:9px}#title .em-total{min-width:60px;padding:7px 8px;border-radius:9px}#title .em-total strong{font-size:15px}#title .em-total span{font-size:9px}#title .em-album{padding:8px;border-radius:12px}#title .em-album-head{margin-bottom:6px}#title .em-album-head h3{font-size:13px}#title .em-album-head p{font-size:10px}#title .em-album-row{gap:7px;padding-bottom:6px}#title .em-district{min-width:137px;flex-basis:137px;padding:5px;gap:5px;border-radius:9px}#title .em-district img{width:42px;height:48px}#title .em-district b{font-size:10px}#title .em-district .em-state{font-size:9px}}',
'@media(max-width:580px){#title .em-hero p{display:none}#title .em-album-head p{display:none}#title .em-hero .em-totals{gap:4px}#title .em-total{min-width:48px;padding:6px}#title .em-total span{font-size:8px}}',
'#title .em-match-open{min-height:44px;padding:8px 12px;border:1px solid #f1d08c;border-radius:12px;background:linear-gradient(#21495b,#133146);color:#ffe2a3;font:800 12px system-ui;white-space:normal;cursor:pointer;max-width:240px}',
'#title .em-match-open:hover{background:#2a596a}#title .em-match-open:focus-visible{outline:3px solid #fff3bf;outline-offset:2px}',
'@media(max-width:850px){#title .em-match-open{min-height:40px;font-size:10px;padding:6px 9px;max-width:unset}}'
].join('\n');
document.head.appendChild(style);
const previous=panePortfolio;
panePortfolio=function(T){
 const result=previous.apply(this,arguments);
 try{
  const snap=window.SkylineEstateSnapshot();
  const fastbar=T.querySelector('.rf-fastbar'),upgradeHub=!!T.querySelector('.rf-fast-hub');
  if(fastbar){
   if(snap.hasSavedMatch){
    const link=document.createElement('button');
    link.type='button';link.className='em-match-open';
    link.setAttribute('aria-label','Resume saved match and open property building manager');
    link.textContent='Manage match buildings ↗';
    link.onclick=()=>window.SkylinePortfolioManageMatchBuildings();
    (fastbar.querySelector('.rf-fast-controls')||fastbar).append(link);
   }
   T.prepend(fastbar);
  }
  /* The Gallery is an overview, not a competing Upgrade Center screen.
     Keep the latter one click away at the top of every Portfolio view. */
  if(snap.tab!=='portfolio'||(snap.mobile&&snap.mobilePage!=='districts')||upgradeHub)return result;
  const districts=snap.groups,complete=snap.complete;
  const hero=document.createElement('section');hero.className='em-hero';
  hero.style.setProperty('--em-bg',"url('"+snap.photo+"')");
  hero.setAttribute('aria-label','Estate overview');
  hero.innerHTML='<div><span class="em-eyebrow">Your Property Empire · '+esc(snap.cityName)+'</span><h2>My Estate</h2><p>Explore your districts, inspect every property and grow your collection.</p></div>'+
   '<div class="em-totals"><div class="em-total"><strong>'+snap.ownedCount+'</strong><span>Owned this game</span></div><div class="em-total"><strong>'+complete+' / '+districts.length+'</strong><span>Complete sets</span></div></div>';
  const album=document.createElement('section');album.className='em-album';
  album.setAttribute('aria-label','District property album');
  const cards=districts.map(d=>{
   const have=d.rows.filter(r=>r.owned),show=have[0]||d.rows[0],
    level=Math.min(5,Math.max(0,show?.h||0)),completeSet=have.length===d.rows.length;
   return '<button class="em-district'+(snap.current===d.id?' is-current':'')+'" type="button" data-em-district="'+esc(d.id)+'" aria-label="'+esc(d.name)+', '+have.length+' of '+d.rows.length+' properties owned">'+
    '<img src="'+bldPic(level)+'" alt="" loading="eager" decoding="async"><span class="em-info"><b>'+esc(d.name)+'</b><span class="em-count">'+have.length+' / '+d.rows.length+' <em>owned</em></span>'+
    '<span class="em-pips">'+d.rows.map(r=>'<i class="'+(r.owned?'owned':'missing')+'" aria-hidden="true"></i>').join('')+'</span><span class="em-state'+(completeSet?' ready':'')+'">'+(completeSet?'Set complete ✓':have.length?'Keep building':'Properties to discover')+'</span></span></button>';
  }).join('');
  album.innerHTML='<header class="em-album-head"><div><h3>District Property Album</h3><p>Gold slots are owned properties; dark slots are still missing.</p></div><small>'+complete+' of '+districts.length+' sets complete</small></header><div class="em-album-row">'+cards+'</div>';
  T.prepend(album);
  if(fastbar)T.prepend(fastbar);
  T.prepend(hero);
  album.querySelectorAll('[data-em-district]').forEach(btn=>btn.onclick=()=>{
   window.SkylinePortfolioNavigateDistrict(btn.dataset.emDistrict);
  });
 }catch(e){console.error('Estate Album integration:',e)}
 return result;
};
/* Keep all six dock destinations readable and touch-accessible on narrow portrait phones. */
const portraitDock=document.createElement('style');
portraitDock.id='skyline-portrait-dock';
portraitDock.textContent='@media(max-width:480px) and (orientation:portrait){'+
'#title .home.hd-dock>.rail{width:calc(100vw - 8px)!important;min-width:0!important;max-width:none!important;height:58px!important;min-height:58px!important;padding:2px 4px!important;gap:0!important;border-radius:29px!important}'+
'#title .home.hd-dock .hd-di{flex:1 1 0!important;max-width:none!important;min-width:0!important;width:auto!important;margin:0!important;padding:3px 0!important;height:calc(100% - 4px)!important;min-height:44px!important;font-size:8px!important;letter-spacing:0!important;line-height:1.05!important;gap:3px!important;white-space:nowrap!important;border-radius:22px!important}'+
'#title .home.hd-dock .hd-di svg{width:18px!important;height:18px!important;flex:none!important}'+
'#title .home.hd-dock .hd-di span{font-size:0!important;display:block;line-height:1!important}'+
'#title .home.hd-dock .hd-di span::after{content:attr(data-short);display:block;font-size:10px!important;letter-spacing:0!important;font-weight:800!important;white-space:nowrap!important}'+
'#title .home.hd-dock .hd-di+.hd-di:before{left:-1px!important}'+
'#title .home.hd-dock .hd-di .dot{right:7px!important;top:5px!important}'+
'#title .home.hd-dock #pane{padding-bottom:72px!important}'+
'}';
document.head.appendChild(portraitDock);
window.SkylineEstateAlbum={version:2,integrated:true};
})();

/* Collection browser: shared inventory shell. No ownership, reward or purchase rules live here. */
(()=>{
'use strict';
const state={cast:{filter:'all',sort:'name'},frames:{filter:'all',sort:'progression'},buildings:{filter:'all',sort:'level'}};
const originalTab=homeTab;
let navigationOpen=false;
function collectionNavigation(){
 const home=document.querySelector('#title .home');if(!home)return;
 const active=['cast','tokens','frames','buildings'].includes(setup.tab);
 // Collection keeps the normal bottom dock like every other tab (24 Nov 2026): the old floating "Menu" handle covered cards.
 navigationOpen=true;home.classList.toggle('collection-mode',active);home.classList.toggle('collection-nav-open',active&&navigationOpen);
 const rail=home.querySelector(':scope>.rail');if(!rail)return;rail.id='collection-main-navigation';rail.hidden=active&&!navigationOpen;rail.inert=active&&!navigationOpen;
 let handle=home.querySelector('.collection-nav-handle');
 if(!active){handle?.remove();navigationOpen=false;return}
 home.classList.remove('peek-r','peek-t');
 if(!handle){handle=document.createElement('button');handle.type='button';handle.className='collection-nav-handle';handle.setAttribute('aria-controls',rail.id);home.append(handle);handle.onclick=()=>{navigationOpen=!navigationOpen;collectionNavigation();handle.focus()}}
 handle.hidden=true;handle.textContent=navigationOpen?'⌄ Hide navigation':'⌃ Menu';handle.setAttribute('aria-expanded',String(navigationOpen));
 const nav=home.querySelector('#pane>.subtabs');if(nav){nav.setAttribute('aria-label','Collection categories');nav.querySelectorAll('[data-s]').forEach(b=>{if(b.dataset.s==='cast'){b.remove();return}const labels={cast:['people','Characters'],tokens:['collection','Tokens'],frames:['collectionFrame','Frames'],buildings:['city','Buildings']},x=labels[b.dataset.s];if(x)b.innerHTML=svgI(x[0],20)+'<span>'+x[1]+'</span>'})}
}
homeTab=function(k){const prev=setup.tab;const r=originalTab.call(this,k==='collection'?'tokens':k);if(!['cast','tokens','frames','buildings'].includes(prev))navigationOpen=false;collectionNavigation();return r};
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.collection-mode.collection-nav-open')){navigationOpen=false;collectionNavigation();document.querySelector('.collection-nav-handle')?.focus()}});
function filterRows(rows,s){return rows.filter(r=>s.filter==='all'||(s.filter==='own')===r.owned).sort((a,b)=>s.sort==='ownership'?Number(b.owned)-Number(a.owned):s.sort==='progression'?b.progress-a.progress:s.sort==='level'?b.level-a.level:a.name.localeCompare(b.name))}
function catalog(T,kind,rows,detail){
 const s=state[kind],list=filterRows(rows,s);if(!list.some(r=>r.id===s.selected))s.selected=list[0]?.id;
 const row=list.find(r=>r.id===s.selected);
 const draw=()=>catalog(T,kind,rows,detail);
 T.innerHTML='<div class="refdash rf-token rf-collection-grid"><section class="rf-token-list"><div class="rf-filters">'+(kind==='buildings'?[['all','Stages ('+rows.length+')']]:[['all','All ('+rows.length+')'],['own','Owned ('+rows.filter(r=>r.owned).length+')'],['lock','Locked ('+rows.filter(r=>!r.owned).length+')']]).map(([id,label])=>'<button data-catalog-filter="'+id+'" class="'+(s.filter===id?'active':'')+'">'+label+'</button>').join('')+'<label class="rf-sort">Sort <select aria-label="Sort collection">'+[['name','Name'],['ownership','Ownership'],...(kind==='frames'?[['progression','Progress']]:kind==='buildings'?[['level','Stage']]:[])].map(([id,name])=>'<option value="'+id+'"'+(s.sort===id?' selected':'')+'>'+name+'</option>').join('')+'</select></label></div><div class="rf-token-grid">'+(list.length?list.map(r=>'<button class="rf-token-card'+(r.id===s.selected?' selected':'')+(r.owned?'':' locked')+'" data-catalog-item="'+esc(r.id)+'" aria-pressed="'+(r.id===s.selected)+'">'+(kind==='buildings'?'':'<span class="rf-owned" aria-label="'+(r.owned?'Owned':'Locked')+'">'+(r.owned?'✓':PF_IC.lock)+'</span>')+'<div class="rf-catalog-art">'+r.art+'</div><strong>'+esc(r.name)+'</strong><small>'+esc(r.subtitle)+'</small>'+(r.goal?'<span class="rf-bar"><i style="width:'+Math.min(100,100*r.progress)+'%"></i></span><small>'+r.count+' / '+r.goal+'</small>':'')+'</button>').join(''):'<p class="rf-empty" role="status">No items match this filter.</p>')+'</div></section><section class="rf-token-detail rf-catalog-detail">'+(row?detail(row):'<section class="rf-panel rf-empty">Choose another filter to browse your collection.</section>')+'</section></div>';
 T.querySelectorAll('[data-catalog-filter]').forEach(b=>b.onclick=()=>{s.filter=b.dataset.catalogFilter;draw()});T.querySelector('select').onchange=e=>{s.sort=e.target.value;draw()};
 T.querySelectorAll('[data-catalog-item]').forEach(b=>b.onclick=()=>{const y=T.querySelector('.rf-token-grid').scrollTop;s.selected=b.dataset.catalogItem;draw();T.querySelector('.rf-token-grid').scrollTop=y;[...T.querySelectorAll('[data-catalog-item]')].find(b=>b.dataset.catalogItem===s.selected)?.focus({preventScroll:true})});

 if(row&&kind==='frames')T.querySelector('[data-frame-equip]')?.addEventListener('click',()=>{if(row.id&&!frameDef(row.id).own)return;PREF.eq.frame=row.id;savePref();railProfile();paneFrames(T)});
 if(kind==='buildings')T.querySelector('[data-property-upgrades]')?.addEventListener('click',()=>homeTab('portfolio'));
}
/* Characters pane removed: profile avatars are chosen in Profile › Avatar & name (lib/avatars.js). */
paneFrames=function(T){clearPreview();peekOver(null);const defs=[{id:'',name:'No frame',own:true,prog:[1,1],how:'Plain avatar'},...frameIds().map(frameDef).filter(Boolean)],rows=defs.map(f=>({id:f.id,name:f.name,owned:!!f.own,art:framed('<span class="pav">'+charSVG(myChar(),80)+'</span>',f.id?f:null),subtitle:f.own?'Owned':f.how,goal:f.prog[1],count:f.prog[0],progress:f.prog[0]/f.prog[1],data:f}));catalog(T,'frames',rows,r=>'<section class="rf-panel rf-catalog-hero"><header><h2>'+esc(r.name)+'</h2><button class="rf-gold" data-frame-equip'+(!r.owned||(PREF.eq.frame||'')===r.id?' disabled':'')+'>'+((PREF.eq.frame||'')===r.id?'✓ Equipped':'Equip frame')+'</button></header><div class="rf-catalog-preview">'+r.art+'</div><p>'+esc(r.data.how)+'</p></section><section class="rf-panel rf-token-progress"><header><b>Award progress</b><b>'+r.count+' / '+r.goal+'</b></header><span class="rf-bar gold"><i style="width:'+Math.min(100,r.progress*100)+'%"></i></span><p>'+ (r.owned?'Unlocked':esc(r.data.how))+'</p><small>Frames are earned cosmetics. They have no paid levels or match perks.</small></section>')};
const roofPane=paneBuildings;
/* Keep the existing Rooftops section (equip/preview/buy, Spotlight rewards) below the new stage browser. */
paneBuildings=function(T){let roofs=null;try{roofPane(T);roofs=T.querySelector('.roofs');roofs?.remove()}catch(e){console.error(e)}clearPreview();peekOver(null);const rows=BLD.map(([name,desc,requirement],i)=>({id:String(i),name,owned:true,art:mdl({kind:'building',level:i,owner:PCOL[0],label:name},'rf-building-preview',240,200),subtitle:requirement,level:i,data:{desc,requirement}}));catalog(T,'buildings',rows,r=>'<section class="rf-panel rf-catalog-hero"><header><h2>'+esc(r.name)+'</h2><span class="rf-rarity">Stage '+(r.level+1)+' / '+BLD.length+'</span></header><div class="rf-catalog-preview">'+r.art+'</div><p>'+esc(r.data.desc)+'</p><p class="rf-status">'+esc(r.data.requirement)+'</p></section><section class="rf-panel rf-catalog-info"><h3>Building development</h3><p>These are the existing in-match building appearances. Build houses and towers using match SC and the property rules.</p><p>Permanent property rarity is separate: upgrade collected properties with saved SC and career wins in your Portfolio.</p><button class="rf-gold" data-property-upgrades>View property upgrades →</button></section>');if(roofs){roofs.classList.add('rf-roofs-panel');(T.querySelector('.rf-token-detail')||T).append(roofs)}};
const style=document.createElement('style');style.id='collection-reference-layout';style.textContent=`
/* Retain the waiting room's existing dock exclusion outside Collection. */
#title .home.hd-dock:has(.trusted-lobby)>.rail,#title .home.hd-dock:has(.trusted-room-entry)>.rail{display:none!important}
#title .home.hd-dock:has(.trusted-lobby),#title .home.hd-dock:has(.trusted-room-entry){padding-bottom:0!important}

html.rot:has(#title:not([hidden]) .collection-mode) body{transform:none!important;width:100vw!important;height:100dvh!important;padding:0!important}
#title .home.collection-mode{padding-top:env(safe-area-inset-top,0px)!important;display:flex!important;flex-direction:column!important}

#title .home.collection-mode{padding-bottom:calc(44px + env(safe-area-inset-bottom,0px))!important;background:radial-gradient(ellipse at 65% 15%,#0b3045,#001321 75%)!important;grid-template-columns:minmax(0,1fr)!important}
#title .home.collection-mode.collection-nav-open{padding-bottom:calc(var(--hd-dockh) + 54px + env(safe-area-inset-bottom,0px))!important}
#title .home.collection-mode>.rail[hidden]{display:none!important}
#title .home.collection-mode>.rail{bottom:8px!important}
.collection-nav-handle{position:absolute;z-index:7;bottom:env(safe-area-inset-bottom,0px);left:50%;transform:translateX(-50%);min-height:44px;min-width:112px;padding:8px 20px;border:1px solid #a58b50;border-radius:20px 20px 0 0;background:#0b2639;color:#f4d88a;font:700 12px system-ui;cursor:pointer}
.collection-nav-handle:focus-visible{outline:3px solid #ffe39a;outline-offset:-4px}
#title .collection-mode #rprof{position:relative!important;inset:auto!important;display:flex!important;align-items:center!important;height:64px!important;min-height:64px!important;max-height:64px!important;padding:6px max(12px,env(safe-area-inset-right,0px)) 6px max(12px,env(safe-area-inset-left,0px))!important;gap:8px!important;overflow:visible!important;background:transparent!important}
#title .collection-mode #rprof .tpill{display:inline-flex!important;align-items:center;gap:5px;flex:none!important;min-height:40px!important;max-height:44px!important;width:auto!important;max-width:150px;padding:6px 10px!important;white-space:nowrap}
#title .collection-mode #rprof .tpill svg,#title .collection-mode #rprof .tpill img,#title .collection-mode #rprof .skyline-sc-diamond{display:inline-block!important;width:20px!important;height:20px!important;min-width:20px!important;flex:none!important}
#title .collection-mode #rprof #tbWho{display:flex!important;flex-direction:row!important;align-items:center!important;gap:8px!important;flex-wrap:nowrap!important;min-width:0!important;width:auto!important;height:52px!important;padding:0!important;overflow:visible!important}
#title .collection-mode #rprof #tbWho .rav{width:44px!important;height:44px!important;flex:none!important}
#title .collection-mode #rprof #tbWho .ri{flex:0 1 auto!important;width:auto!important;display:flex!important;flex-direction:column!important;min-width:0!important}
#title .collection-mode #rprof #tbWho .ri>b{font-size:14px!important;line-height:1.3!important;height:auto!important;max-height:none!important;overflow:visible!important}
#title .collection-mode #rprof #tbWho .xpbar{display:none!important}
#title .collection-mode .hmain{padding:0!important;width:100%!important;min-width:0;min-height:0;overflow:hidden}
#title .collection-mode #pane{position:relative;flex:1;min-height:0;display:block!important;overflow:hidden!important;padding:8px max(12px,env(safe-area-inset-right,0px)) 6px max(12px,env(safe-area-inset-left,0px))!important;background:transparent!important}
#title .collection-mode #pane>.subtabs{position:absolute;top:8px;left:max(12px,env(safe-area-inset-left,0px));width:calc((100% - max(12px,env(safe-area-inset-left,0px)) - max(12px,env(safe-area-inset-right,0px)) - 12px)*.46)!important;height:48px;min-height:48px;margin:0!important;padding:4px!important;display:flex!important;gap:2px;background:#041e2e;border:1px solid #2d596d;border-radius:12px;z-index:2}
#title .collection-mode .subtabs .stab{display:flex;align-items:center;justify-content:center;gap:6px;flex:1;min-width:0;min-height:40px;padding:4px!important;font-size:12px;color:#dae5ef!important}
#title .collection-mode .subtabs .stab.on{border:1px solid #f3cf78;background:linear-gradient(120deg,#475736,#063043);box-shadow:0 0 10px #f1cc5b66}
#title .collection-mode #pane>.subpane{width:100%!important;height:100%!important;min-height:0!important;margin:0!important;padding:0!important;overflow:hidden!important}
#title .collection-mode .rf-collection-grid{display:grid!important;grid-template-columns:minmax(0,46fr) minmax(0,54fr)!important;gap:12px;height:100%!important;min-height:0!important;margin:0!important;font-size:13px;color:#eff4fa}
#title .collection-mode .rf-token-list{display:flex!important;flex-direction:column;padding-top:58px!important;min-height:0;gap:0}
#title .collection-mode .rf-filters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(68px,1fr);gap:5px;margin-bottom:10px;flex:none}
#title .collection-mode .rf-filters>button{min-height:44px;padding:4px 5px;font-size:11px}
#title .collection-mode .rf-sort{min-height:44px;padding:4px;min-width:0;margin:0;font-size:0}
#title .collection-mode .rf-sort select{width:100%;max-width:100%;min-width:0;min-height:34px;font-size:11px}
#title .collection-mode .rf-token-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;overflow-y:auto;overflow-x:hidden;align-content:start;padding:3px 3px 12px;min-height:0;overscroll-behavior:contain}
#title .collection-mode .rf-token-card{min-height:0;padding:10px 8px;gap:6px;border-radius:15px;color:#f1f5fa;overflow:hidden}
#title .collection-mode .rf-token-card.selected{padding:9px 7px}
#title .collection-mode .rf-token-thumb{width:100%!important;height:clamp(80px,12.5vw,180px)!important;max-width:none;object-fit:contain}
#title .collection-mode .rf-token-card>strong{font-size:14px}
#title .collection-mode .rf-token-card>small{font-size:11px}
#title .collection-mode .rf-token-detail{display:flex!important;flex-direction:column;gap:8px;overflow-y:auto!important;overflow-x:hidden;padding:0 3px 16px;min-height:0;overscroll-behavior:contain}
#title .collection-mode .rf-token-hero{flex:none;min-height:0!important;padding:14px 14px 0}
#title .collection-mode .rf-token-hero header p{font-size:12px;max-width:340px}
#title .collection-mode .rf-token-large{width:57%!important;height:clamp(155px,13vw,190px)!important;object-fit:contain}
#title .collection-mode .rf-hero-stage{min-height:0!important;padding:0 6px 0 18px}
#title .collection-mode .rf-finishes{width:42%;padding:10px;margin-top:10px}
#title .collection-mode .rf-finishes>div{gap:6px;grid-template-columns:repeat(4,minmax(0,1fr))}
#title .collection-mode .rf-finishes button{min-width:36px;min-height:36px;max-width:48px}
#title .collection-mode .rf-arrow{width:44px;height:44px;line-height:36px}
#title .collection-mode .rf-token-progress{padding:8px 12px;min-height:0!important;position:relative}
#title .collection-mode .rf-token-progress header{font-size:16px;margin:0 0 7px}
#title .collection-mode .rf-token-progress p{font-size:12px;margin-top:5px}
#title .collection-mode .rf-token-progress .rf-xp-total{text-align:right;color:#e9d59e}
#title .collection-mode .rf-evolution{flex:none;padding:10px 12px;overflow:visible}
#title .collection-mode .rf-stage-track{display:grid;grid-auto-flow:row;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;overflow:visible;padding:3px 1px 10px}
#title .collection-mode .rf-stage{min-width:0!important;min-height:0!important;padding:8px 3px;gap:4px}
#title .collection-mode .rf-evolution>h3{font-size:16px;color:#eff4fa;margin-bottom:8px}#title .collection-mode .rf-stage.current{border:2px solid #f1ce70;box-shadow:0 0 9px #f4cd6640}#title .collection-mode .rf-stage em svg,#title .collection-mode .rf-owned svg{width:14px;height:14px}#title .collection-mode .rf-sc-benefits p{font-size:11px;margin:2px 0 6px}#title .collection-mode .rf-sc-benefits ul{margin:3px 0;padding-left:14px}#title .collection-mode .rf-stage>b{font-size:11px}
#title .collection-mode .rf-stage>small{font-size:9px}
#title .collection-mode .rf-stage .rf-stage-illustration{display:block;width:100%!important;height:clamp(48px,5vw,74px)!important;max-height:none!important;object-fit:contain}
#title .collection-mode .rf-stage>em{top:26px;right:2px}
#title .collection-mode .rf-upgrade-footer{flex-wrap:wrap;align-items:stretch;gap:10px}
#title .collection-mode .rf-sc-upgrade{padding:8px;width:100%;min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;text-align:left}
#title .collection-mode .rf-sc-levels{grid-column:1}.collection-mode .rf-sc-benefits{grid-column:1;grid-row:2}
#title .collection-mode .rf-sc-costs{grid-column:2;grid-row:1/3;grid-template-columns:1fr 1fr}
#title .collection-mode .rf-sc-upgrade button,#title .collection-mode .rf-sc-reason{grid-column:1/-1}
#title .collection-mode .rf-sc-upgrade button{opacity:1;min-height:48px}
#title .collection-mode .rf-sc-upgrade button:disabled{background:linear-gradient(#50606a,#283e4a);color:#d2dce2!important;border-color:#7b929c;box-shadow:none;cursor:not-allowed}
#title .collection-mode .rf-sc-upgrade dd{font-size:13px;margin:3px 0 0}
#title .collection-mode .rf-empty{padding:20px;color:#b7cddd}
#title .collection-mode .rf-catalog-art{height:130px;width:100%;display:grid;place-items:center}
#title .collection-mode .rf-catalog-art img{object-fit:contain;max-width:100%;max-height:120px}
#title .collection-mode .rf-catalog-art .csvg{border-radius:12px}
#title .collection-mode .rf-catalog-hero,#title .collection-mode .rf-catalog-info{flex:none;padding:18px}
#title .collection-mode .rf-catalog-hero header{justify-content:space-between}
#title .collection-mode .rf-catalog-preview{height:240px;display:grid;place-items:center;margin:12px 0}
#title .collection-mode .rf-catalog-preview img{max-width:100%;height:100%;object-fit:contain;max-height:240px;border-radius:14px}
#title .collection-mode .rf-catalog-preview .pav img{height:150px;width:150px}
#title .collection-mode .rf-catalog-info p{margin:10px 0;line-height:1.6}
#title .collection-mode .rf-catalog-info input{max-width:100%;margin:8px;border:1px solid #688295;border-radius:8px;min-height:44px;padding:8px;background:#062235;color:white}
#title .collection-mode .rf-gestures{display:flex;gap:5px;flex-wrap:wrap;margin-top:12px}
#title .collection-mode .rf-gestures button{min-height:44px;border:1px solid #476d7f;border-radius:8px;background:#092b40;color:#e6eff7;padding:8px}
@media(orientation:landscape) and (max-height:500px){#title .collection-mode .hmain{gap:2px!important}#title .collection-mode #rprof{height:50px!important;min-height:50px!important;max-height:50px!important;padding-top:2px!important;padding-bottom:2px!important}#title .collection-mode #rprof #tbWho{height:44px!important}#title .collection-mode #pane>.subtabs{height:44px;min-height:44px}#title .collection-mode .rf-token-list{padding-top:50px!important}#title .collection-mode .rf-filters{margin-bottom:5px}#title .collection-mode .rf-token-card{gap:3px}#title .collection-mode .rf-token-thumb{height:95px!important}}
@media(max-width:1050px){#title .collection-mode .rf-token-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#title .collection-mode .rf-stage-track{grid-template-columns:repeat(3,minmax(0,1fr))}#title .collection-mode .subtabs .stab{font-size:10px;gap:3px}#title .collection-mode .subtabs .stab svg{width:16px}#title .collection-mode .rf-token-large{height:170px!important}#title .collection-mode .rf-token-hero h2{font-size:18px}#title .collection-mode .rf-equip{min-width:94px;padding:8px;font-size:11px}#title .collection-mode .rf-finishes{padding:7px}#title .collection-mode .rf-token-hero header p{font-size:11px}#title .collection-mode .rf-finishes button{min-width:30px;min-height:30px}#title .collection-mode .rf-finishes>div{gap:7px}}
@media(max-width:720px) and (orientation:landscape){#title .collection-mode .rf-collection-grid{grid-template-columns:minmax(0,42fr) minmax(0,58fr)!important;gap:8px}#title .collection-mode #pane>.subtabs{width:calc((100% - 32px)*.42)!important}#title .collection-mode .subtabs .stab svg{display:none}#title .collection-mode .rf-filters{gap:4px}#title .collection-mode .rf-filters>button{padding:4px 6px;font-size:10px}#title .collection-mode .rf-sort{width:auto;margin:0}#title .collection-mode .rf-token-thumb{height:92px!important}#title .collection-mode .rf-token-card .rf-rarity{min-width:0;font-size:10px}#title .collection-mode .rf-sc-upgrade{grid-template-columns:1fr}#title .collection-mode .rf-sc-costs{grid-column:1;grid-row:auto}#title .collection-mode .rf-sc-benefits{grid-row:auto}#title .collection-mode .rf-token-hero header p{display:none}}
@media(max-width:600px) and (orientation:portrait){#title .collection-mode #tbLeague{display:none!important}#title .collection-mode #rprof #tbWho{flex:1!important;max-width:165px!important}#title .collection-mode #rprof #tbWho .rav{width:36px!important;height:36px!important}#title .collection-mode #rprof #tbWho .ri>b{white-space:nowrap;overflow:hidden!important;text-overflow:ellipsis}#title .collection-mode #rprof #tbWho .rf-profile-chevron{display:none}#title .collection-mode #rprof #tbWho .ri>b{font-size:11px!important}#title .collection-mode #rprof #tbWho .ri>b small{display:none!important}#title .collection-mode #rprof .tpill{padding:6px!important;font-size:10px!important}#title .collection-mode #pane{overflow:auto!important}#title .collection-mode #pane>.subtabs{position:sticky;top:0;left:auto;width:100%!important;margin-bottom:8px!important}#title .collection-mode #pane>.subpane{height:auto!important;overflow:visible!important}#title .collection-mode .rf-collection-grid{display:flex!important;flex-direction:column;height:auto!important}#title .collection-mode .rf-token-list{padding-top:0!important}#title .collection-mode .rf-token-grid{max-height:330px}#title .collection-mode .rf-token-detail{overflow:visible!important}#title .collection-mode .rf-token-thumb{height:110px!important}#title .collection-mode .rf-sc-upgrade{grid-template-columns:1fr}#title .collection-mode .rf-sc-costs{grid-column:1;grid-row:auto}#title .collection-mode .rf-sc-benefits{grid-row:auto}}
`;document.head.append(style);
try{if(document.querySelector('#title .home'))homeTab(setup.tab||'play')}catch(e){console.error('Collection browser',e)}
})();
/* Owner request: drop the large showcase preview (the grid card already shows the collectible)
   so progress, evolution and the SC upgrade get the space. Finishes stay as one compact row. */
(()=>{const st=document.createElement('style');st.textContent=`
#title .rf-collection-grid .rf-hero-stage{display:block!important;min-height:0!important;height:auto!important;padding:0!important;margin:6px 0 0!important;background:none!important;border:0!important}
#title .rf-collection-grid .rf-hero-stage>:not(.rf-finishes){display:none!important}
/* Owner: also drop the finish row here; finishes are still chosen and equipped in Shop → Finishes. */
#title .rf-collection-grid .rf-hero-stage{display:none!important}
#title .rf-collection-grid .rf-finishes{position:static!important;display:flex!important;align-items:center;gap:10px;width:auto!important;max-width:none!important;padding:6px 10px!important;margin:0!important;transform:none!important}
#title .rf-collection-grid .rf-finishes>b{white-space:nowrap;font-size:13px}
#title .rf-collection-grid .rf-finishes>div{display:flex!important;flex-wrap:wrap;gap:6px}
#title .rf-collection-grid .rf-finishes button{width:40px!important;height:40px!important;min-width:40px}
`;document.head.append(st)})();

/* Owner: Characters have no gameplay role, so their Collection tab is hidden (the avatar stays in the
   profile frame). Rooftops live in the Buildings detail column instead of overlapping the stage grid. */
(()=>{const st=document.createElement('style');st.textContent=`
#pane>.subtabs [data-s="cast"]{display:none!important}#pane.sec-collection .rf-token-grid,#pane.sec-collection .rf-token-detail{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))!important;scroll-padding-bottom:64px}#pane.sec-collection>.subtabs{height:auto!important;max-height:none!important;overflow:visible!important}@media(max-width:600px){.rf-roofs-panel .rooflist{display:flex!important;flex-direction:column!important;grid-template-columns:none!important}}.rf-roofs-panel .roofrow .ilock{white-space:normal;text-align:right;max-width:120px}html.light .rf-roofs-panel .roofrow{background:#fff;border-color:#d3dbe4}html.light .rf-roofs-panel .roofrow b{color:#13284a}html.light .rf-roofs-panel .roofrow small{color:#526781}html.light .rf-roofs-panel .roofrow .ilock{color:#8a6414}html.light #rprof #tbWho{background:#fff;border-radius:24px;padding-right:12px;box-shadow:0 1px 3px #0003}#pane.sec-collection>.subtabs .stab{min-height:44px}.achpop{background:#0e2638;border:1px solid #c9a85a;min-width:min(260px,86vw);max-width:min(440px,92vw);white-space:normal}.achpop b{white-space:nowrap}body:has(#modals .ov:not(.bye)) .achpop{top:auto;bottom:max(12px,env(safe-area-inset-bottom,0px));left:max(12px,env(safe-area-inset-left,0px));transform:none}#pane:not(.sec-collection)>.subtabs .stab,#pane>.subtabs .srw-tab{position:relative}#pane:not(.sec-collection)>.subtabs .stab::after,#pane>.subtabs .srw-tab::after{content:"";position:absolute;left:0;right:0;top:-5px;bottom:-5px}.rf-sort{min-height:44px;padding-top:0!important;padding-bottom:0!important;box-sizing:border-box}.rf-sort select{min-height:42px!important;height:42px}html.light .rf-perks,html.light .rf-perks span{background:#f4f7fa!important;color:#13284a!important;border-color:#d3dbe4!important}
#title .rf-token-detail .rf-roofs-panel{position:static!important;display:block;margin-top:10px;padding:12px;border:1px solid #2f5166;border-radius:14px;background:#0b2131;grid-column:auto!important}
#title .rf-roofs-panel .roofsplit{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}
#title .rf-roofs-panel .roofstage{max-height:220px;overflow:hidden}
#title .rf-roofs-panel .rooflist{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
#title .rf-roofs-panel .roofh h2{font-size:18px;margin:0}
html.light #title .rf-token-detail .rf-roofs-panel{background:#fff;border-color:#d3dbe4}
`;document.head.append(st)})();

/* Daylight pass (owner request 24 Nov 2026): screens that stayed navy or had faint text in the light theme. */
(()=>{const st=document.createElement('style');st.id='skyline-daylight-pass';st.textContent=`
html.light #title .home,html.light #title{background:linear-gradient(180deg,#f6f8fb,#e9eef4)!important}
html.light #title .home.hd-dock #pane.sec-portfolio{background:transparent!important}
html.light .showcase-history{background:#fff!important;color:#13284a!important;border-color:#d3dbe4!important}
html.light .showcase-history *{color:inherit}html.light .showcase-history small,html.light .showcase-history p{color:#526781!important}
html.light #pane>.subtabs{background:#fff!important;border:1px solid #d3dbe4!important}
html.light #pane>.subtabs .stab:not(.on){color:#13284a!important}
html.light .rf-filters button:not(.on):not([aria-pressed="true"]),html.light .rf-filters select,html.light .rf-filters input{background:#fff!important;color:#13284a!important;border:1px solid #d3dbe4!important}
html.light .rf-collection-grid{color:#13284a!important}
html.light .sc-awards-note{color:#526781!important}
`;document.head.append(st)})();

(()=>{const st=document.createElement('style');st.id='skyline-home-goals';st.textContent=`
#title .hd-stage.v2 .hd-goals{position:absolute;right:calc(4*var(--hd-u));bottom:calc(100% - 36.5*var(--hd-u) - 4px);width:calc(31*var(--hd-u));min-width:250px;display:flex;flex-direction:column;gap:6px;pointer-events:auto;z-index:2}
#title .hd-stage.v2.gm-open .hd-goals{visibility:hidden}
#title .hd-stage.v2 .hd-goal{display:flex;align-items:center;gap:8px;min-height:44px;padding:5px 10px;border-radius:12px;border:1px solid #f2c45766;background:rgba(8,18,34,.72);color:#fff;text-align:left;font:600 12px/1.25 system-ui,-apple-system,sans-serif;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);cursor:pointer}
#title .hd-stage.v2 .hd-goal i{font-style:normal;font-size:16px}
#title .hd-stage.v2 .hd-goal small{display:block;font-size:9.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#f2c457}
#title .hd-stage.v2 .hd-goal.on{border-color:#f2c457}
#title .hd-stage.v2 .hd-actions.has-career{width:calc(36*var(--hd-u));min-width:320px}
#title .hd-stage.v2:has(.hd-actions.has-career) .hd-gm{--gl:calc(8.5*var(--hd-u) + max(320px,calc(36*var(--hd-u))))}
#title .hd-stage.v2 .hd-actions.has-career #hdCareer{grid-column:1/-1;justify-self:center;width:64%!important}
@media(max-height:400px){#title .hd-stage.v2 .hd-actions.has-career{top:calc(22*var(--hd-u))}}
#title .hd-stage.v2 #hdCityForge,#title .hd-stage.v2 #hdModes{padding-inline:8px;gap:6px;font-size:clamp(14px,1.6vw,18px)}
#title .hd-stage.v2 .hd-gmbtn,#title .hd-stage.v2 .hd-gmbtn span,#title .hd-stage.v2 .hd-career small{white-space:nowrap}
#title .hd-stage.v2 .hd-goal span{white-space:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
`;document.head.append(st)})();
