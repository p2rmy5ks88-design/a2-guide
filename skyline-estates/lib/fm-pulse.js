/* Skyline FM beat pulse (Dec 2026): when the radio plays, the board's building windows glow gently on each beat
   (stronger in loud passages) and the radio chip's equaliser follows the real beat. Beat grids come from
   lib/fm-beats.js (librosa analysis of each track). Settings › Lights pulse to the radio; off with reduced motion. */
(function(){'use strict';
if(window.SkylineFMPulse)return;
const DATA=window.SKYLINE_FM_BEATS||{},GRID={};
function grid(id){if(GRID[id])return GRID[id];const d=DATA[id];if(!d)return null;let t=0;const b=d.b.split(',').map(v=>(t+=+v)/100);return GRID[id]={b,e:d.e,bpm:d.bpm}}
function beatAt(g,t){let lo=0,hi=g.b.length-1;if(hi<0||t<g.b[0])return-1;while(lo<hi){const m=(lo+hi+1)>>1;if(g.b[m]<=t)lo=m;else hi=m-1}return lo}
const enabled=()=>PREF.fmPulse!==false&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
let lastSig=-1,state={pulse:0,energy:0,on:false};
function mats(){if(typeof S3==='undefined'||!S3)return[];const L=Object.values(S3.groupMat||{});if(S3.hotelMat)L.push(S3.hotelMat);return L}
function setGlow(k){for(const m of mats()){if(m.__fmSet===undefined||m.em!==m.__fmSet)m.__fmBase=m.em;const v=m.__fmBase+k;m.em=v;m.__fmSet=v}}
function restore(){for(const m of mats())if(m.__fmSet!==undefined&&m.em===m.__fmSet){m.em=m.__fmBase;m.__fmSet=undefined}}
function eq(p,e){const bars=document.querySelectorAll('#radio .eq i');if(!bars.length)return;const r=document.getElementById('radio');r.classList.add('fm-beat');
  bars.forEach((b,i)=>{const h=3+Math.round(9*Math.min(1,(i===1?p:p*.75+e*.25)*(.5+.5*e)+(i===2?e*.3:0)));b.style.height=h+'px'})}
function loop(){requestAnimationFrame(loop);
  try{const radioOn=typeof AUD!=='undefined'&&AUD.radioOn&&typeof FMS!=='undefined'&&FMS.track,slot=radioOn&&FMS.slots[FMS.cur];
    if(!radioOn||!slot||slot.a.paused||!enabled()){if(state.on){state.on=false;restore();document.getElementById('radio')?.classList.remove('fm-beat');document.querySelectorAll('#radio .eq i').forEach(b=>b.style.height='')}return}
    const g=grid(FMS.track[0]);if(!g)return;const t=slot.a.currentTime+.04;     // a hair early so the glow lands on the beat
    const i=beatAt(g,t),since=i<0?9:t-g.b[i],p=Math.exp(-since/.16),ei=Math.min(g.e.length-1,Math.floor(t/.25)),e=(+g.e[ei]||0)/9;
    state={pulse:p,energy:e,on:true};
    const night=(typeof S3!=='undefined'&&S3&&S3.groupMat&&Object.values(S3.groupMat)[0]&&(Object.values(S3.groupMat)[0].__fmBase||0)>.2);
    setGlow(p*(.06+.16*e)*(night?1.4:.7));eq(p,e);
  }catch(e){}}
requestAnimationFrame(loop);
const css=document.createElement('style');css.textContent='#radio.on.fm-beat .eq i{animation:none!important;transition:height .06s linear}';document.head.append(css);
window.SkylineFMPulse=Object.freeze({grid,beatAt,state:()=>({...state}),tracks:()=>Object.keys(DATA)});
})();
