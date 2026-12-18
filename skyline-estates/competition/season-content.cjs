'use strict';
// Server-controlled Season content (owner-edited in the Firebase console at skylineV2/seasons/s<N>, N = season number
// players see: 2, 3, ...). Only data, never code: a name, a tagline, an accent colour and the reward track. The app
// checks every item id against its own catalogue and falls back to its built-in Season for anything it doesn't know.
// The Season clock itself (45-day seasons from 3 Nov 2026) is fixed in the app and the server so they always agree.
const EPOCH=Date.UTC(2026,10,3),SEASON_MS=45*864e5,TIERS=40;
const seasonNumber=at=>Math.max(1,Math.floor((at-EPOCH)/SEASON_MS)+1);
const ID=/^[a-z][a-z0-9-]{0,23}$/,HEX=/^#[0-9a-fA-F]{6}$/;
const text=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[<>]/.test(v)?v.trim():null;
const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi?v:null;
function reward(r){if(!r||typeof r!=='object'||Array.isArray(r))return null;const out={};
  const coins=int(r.coins,1,100000),boost=int(r.boost,1,10),cores=int(r.cores,1,5);if(coins)out.coins=coins;if(boost)out.boost=boost;if(cores)out.cores=cores;
  for(const k of ['dice','fin','surr'])if(typeof r[k]==='string'&&ID.test(r[k]))out[k]=r[k];
  return Object.keys(out).length?out:null}
function track(t){const out={};if(!t||typeof t!=='object')return out;
  for(const [k,v] of Object.entries(t)){const i=Number(k);if(!Number.isInteger(i)||i<1||i>TIERS)continue;const r=reward(v);if(r)out[i]=r}
  return out}
// Returns a clean copy, or null when the entry has no usable name (the app then keeps its built-in Season).
function sanitize(n,raw){if(!raw||typeof raw!=='object'||raw.enabled===false)return null;const name=text(raw.name,24);if(!name)return null;
  const out={n,name};const tag=text(raw.tagline,80);if(tag)out.tagline=tag;if(typeof raw.accent==='string'&&HEX.test(raw.accent))out.accent=raw.accent.toLowerCase();
  const free=track(raw.free),prem=track(raw.prem);if(Object.keys(free).length)out.free=free;if(Object.keys(prem).length)out.prem=prem;return out}
// Seasons kept in the repository (seasons/seasons.json) ship with the service. An entry in the database for the same
// Season replaces the bundled one, so the Firebase console still wins.
const BUNDLED=(()=>{try{return require('../seasons/seasons.json')}catch{return {}}})();
// The current and next Season, so the app can show the next one the moment the clock rolls over, even offline.
function content(all,now){const cur=seasonNumber(now),src=Object.assign({},BUNDLED,all&&typeof all==='object'?all:{}),pick=n=>sanitize(n,src['s'+n]);
  return{version:1,current:cur,endsAt:EPOCH+cur*SEASON_MS,seasons:[pick(cur),pick(cur+1)].filter(Boolean)}}
module.exports={EPOCH,SEASON_MS,TIERS,seasonNumber,sanitize,content,BUNDLED};
