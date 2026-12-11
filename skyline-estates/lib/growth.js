/* Skyline Estates — growth helpers (Dec 2026).
   1. Rating prompt: after a match the player WON on the iOS app, ask iOS for its standard rating prompt.
      Only from the 2nd win on, never more than once every 60 days, never in tutorials, simulations or fast tests.
      iOS itself decides whether the prompt shows (max 3 times a year) and never reports the choice.
   2. Shared links: one place for the App Store and browser links used by Share my win and online invites. */
(()=>{
 'use strict';
 if(window.SkylineGrowth)return;
 const APP_ID='6828220714';
 const APPSTORE_URL='https://apps.apple.com/app/id'+APP_ID;
 const RATE_URL=APPSTORE_URL+'?action=write-review';
 const MIN_WINS=2,GAP_DAYS=60,DELAY_MS=3500,DAY=864e5,seen=new WeakSet();

 const native=()=>{const c=window.Capacitor;return!!(c&&c.isNativePlatform&&c.isNativePlatform()&&c.getPlatform&&c.getPlatform()==='ios'&&c.isPluginAvailable&&c.isPluginAvailable('SkylineReview'))};
 const state=()=>{const p=typeof PREF!=='undefined'?PREF:null;if(!p)return null;const r=p.reviewAsk&&typeof p.reviewAsk==='object'?p.reviewAsk:{};
  p.reviewAsk={wins:Number.isSafeInteger(r.wins)&&r.wins>=0?r.wins:0,last:Number.isFinite(r.last)&&r.last>0?r.last:0,asks:Number.isSafeInteger(r.asks)&&r.asks>=0?r.asks:0};return p.reviewAsk};
 const persist=()=>{try{typeof savePref==='function'&&savePref()}catch(e){}};

 // The local player (or this device's online seat) finished first and was not bankrupt.
 function humanWon(g){try{
  if(!g||!g.over||g.sim||g.set&&g.set.tutorial||(typeof FAST!=='undefined'&&FAST))return false;
  const w=typeof standings==='function'?standings()[0]:null;if(!w||w.bankrupt)return false;
  if(g.online)return!!(w.uid&&typeof NET!=='undefined'&&w.uid===NET.me);
  const humans=g.players.filter(p=>!p.ai);return humans.length===1&&humans[0]===w;
 }catch(e){return false}}

 // Pure decision, exported for tests.
 function shouldAsk(s,now){return!!s&&s.wins>=MIN_WINS&&(!s.last||now-s.last>=GAP_DAYS*DAY)}

 async function ask(){const s=state();if(!s)return false;s.last=Date.now();s.asks+=1;persist();
  try{const r=await window.Capacitor.Plugins.SkylineReview.request();return!!(r&&r.requested)}catch(e){return false}}

 function onMatchEnd(g){try{if(!humanWon(g))return;const s=state();if(!s)return;s.wins+=1;persist();
  if(!native()||!shouldAsk(s,Date.now()))return;
  setTimeout(()=>{if(typeof G!=='undefined'&&G===g&&g.over)ask()},DELAY_MS);
 }catch(e){}}

 if(typeof finish==='function'){const prev=finish;
  finish=function(){const g=typeof G!=='undefined'?G:null;try{if(g&&!seen.has(g)){seen.add(g);Promise.resolve().then(()=>onMatchEnd(g))}}catch(e){}return prev.apply(this,arguments)};
 }

 window.SkylineGrowth=Object.freeze({APP_ID,APPSTORE_URL,RATE_URL,MIN_WINS,GAP_DAYS,shouldAsk,humanWon,native});
})();
