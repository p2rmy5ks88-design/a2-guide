'use strict';
// Game inbox: system messages the owner publishes in the Firebase console at skylineV2/inbox/<id>. Text only (no links,
// no markup, no rewards), checked here and again in the app, and sent with the public capabilities so it reaches every
// player without an app update. A message shows from `at` (default: now) until `until` (optional).
const KINDS=['news','update','event','maintenance'],ID=/^[A-Za-z0-9_-]{1,40}$/,MAX=20;
const text=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[<>]/.test(v)?v.trim():null;
const time=v=>Number.isSafeInteger(v)&&v>0?v:null;
function sanitize(id,raw){if(!ID.test(id)||!raw||typeof raw!=='object'||Array.isArray(raw)||raw.enabled===false)return null;
  const title=text(raw.title,60),body=text(raw.body,600);if(!title||!body)return null;
  const out={id,title,body,kind:KINDS.includes(raw.kind)?raw.kind:'news',at:time(raw.at)||0};const until=time(raw.until);if(until)out.until=until;
  if(raw.pinned===true)out.pinned=true;return out}
function messages(all,now){if(!all||typeof all!=='object')return{version:1,messages:[]};
  const list=Object.entries(all).map(([id,v])=>sanitize(id,v)).filter(m=>m&&m.at<=now&&(!m.until||m.until>now))
    .sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||b.at-a.at||a.id.localeCompare(b.id)).slice(0,MAX);
  return{version:1,messages:list}}
module.exports={KINDS,MAX,sanitize,messages};
