/* Game inbox: system messages from Skyline Estates (owner-published on the server at skylineV2/inbox). They arrive with
   the public capabilities that the app already reads (see season-live.js), are checked again here, kept on the device
   for offline reading, and shown behind an inbox icon on Home with an unread dot. Text only: no links, markup or rewards. */
(function(){
  'use strict';
  if(window.SkylineInbox)return;
  const KEY='skyline-inbox-v1',KINDS={news:['📰','News'],update:['⬆️','Update'],event:['🎉','Event'],maintenance:['🛠️','Maintenance']};
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  let box={messages:[],read:{}};
  try{const c=JSON.parse(localStorage.getItem(KEY)||'null');if(c&&Array.isArray(c.messages)&&c.read&&typeof c.read==='object')box=c}catch(e){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(box))}catch(e){}};
  const ok=m=>m&&typeof m.id==='string'&&/^[A-Za-z0-9_-]{1,40}$/.test(m.id)&&typeof m.title==='string'&&m.title.length<=60&&typeof m.body==='string'&&m.body.length<=600;
  const live=()=>box.messages.filter(m=>!m.until||m.until>Date.now());
  const unread=()=>live().filter(m=>!box.read[m.id]).length;
  function take(j){const ib=j&&j.inbox;if(!ib||ib.version!==1||!Array.isArray(ib.messages))return;
    box.messages=ib.messages.filter(ok).slice(0,20).map(m=>({id:m.id,title:m.title,body:m.body,kind:KINDS[m.kind]?m.kind:'news',at:Number.isSafeInteger(m.at)?m.at:0,...(Number.isSafeInteger(m.until)?{until:m.until}:{}),...(m.pinned===true?{pinned:true}:{})}));
    const ids=new Set(box.messages.map(m=>m.id));Object.keys(box.read).forEach(k=>{if(!ids.has(k))delete box.read[k]});save();bell()}
  function when(at){if(!at)return'';try{return new Date(at).toLocaleDateString(undefined,{day:'numeric',month:'short'})}catch(e){return''}}
  async function open(){const L=live();const html=L.length?L.map(m=>{const k=KINDS[m.kind]||KINDS.news,n=!box.read[m.id];
      return`<details class="ib-m${n?' new':''}"${n?' open':''}><summary><span class="ib-k" aria-hidden="true">${k[0]}</span><span class="ib-t"><b>${esc(m.title)}</b><small>${esc(k[1])}${m.at?' · '+esc(when(m.at)):''}${m.pinned?' · Pinned':''}</small></span>${n?'<i class="ib-dot" aria-label="New"></i>':''}</summary><p>${esc(m.body).replace(/\n/g,'<br>')}</p></details>`}).join('')
      :'<p class="ib-empty">No messages right now. News, updates and events from Skyline Estates show up here.</p>';
    L.forEach(m=>box.read[m.id]=1);save();bell();
    if(typeof modal==='function')await modal({cls:'wide ib-modal',html:`<div class="mh">Inbox</div><div class="ib-list">${html}</div>`,btns:[{k:'x',label:'Close',primary:true}]})}
  // Sits just before the visible settings gear on Home (the redesigned header's gear, or the rail gear on older layouts).
  function bell(){const gear=document.querySelector('#title .home.hd-on .hd-gear')||document.getElementById('hGear');if(!gear)return;let b=document.getElementById('hInbox');
    if(b&&b.parentNode!==gear.parentNode){b.remove();b=null}
    if(!b){b=document.createElement('button');b.id='hInbox';b.type='button';b.className=gear.className+' ib-bell';b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v9"/><path d="m8 8 4 4 4-4"/><path d="M3 14h5l1.5 3h5L16 14h5"/><path d="M3 14v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/></svg><i class="ib-n" hidden></i>';b.onclick=open;gear.before(b)}
    const n=unread(),i=b.querySelector('.ib-n');i.hidden=!n;i.textContent=n>9?'9+':String(n);b.setAttribute('aria-label',n?`Inbox, ${n} new`:'Inbox')}
  const css=document.createElement('style');css.textContent=`
  .ib-bell{position:relative}.ib-n{position:absolute;top:-3px;right:-3px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#ff4d5e;color:#fff;font:700 10px/17px system-ui;font-style:normal;text-align:center;box-shadow:0 0 0 2px #0e1626}
  .ib-list{display:grid;gap:8px;max-height:62vh;overflow:auto;margin-top:6px}.ib-m{border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}
  .ib-m.new{border-color:rgba(246,196,0,.55)}.ib-m summary{display:flex;gap:10px;align-items:center;padding:10px 12px;cursor:pointer;list-style:none}.ib-m summary::-webkit-details-marker{display:none}
  .ib-k{font-size:20px}.ib-t{display:grid;flex:1;min-width:0}.ib-t small{opacity:.7}.ib-dot{width:9px;height:9px;border-radius:50%;background:#ff4d5e}
  .ib-m p{margin:0;padding:0 12px 12px 42px;line-height:1.5;opacity:.9}.ib-empty{opacity:.8;line-height:1.5}`;document.head.append(css);
  addEventListener('skyline-capabilities',e=>take(e.detail));
  const T=document.getElementById('title');let pend=0;if(T)new MutationObserver(()=>{if(pend)return;pend=requestAnimationFrame(()=>{pend=0;const g=document.querySelector('#title .home.hd-on .hd-gear')||document.getElementById('hGear'),b=document.getElementById('hInbox');if(g&&(!b||b.parentNode!==g.parentNode))bell()})}).observe(T,{childList:true,subtree:true});bell();
  window.SkylineInbox=Object.freeze({version:1,open,unread,messages:()=>live().map(m=>({...m})),_take:take});
})();
