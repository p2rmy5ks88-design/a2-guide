/* Task 13: background / foreground hardening (web and native WKWebView).
   - Skyline FM: the stream <audio> elements are paused while hidden and the playing one resumes on
     return if the radio is still on (suspending the AudioContext alone left an unrouted stream
     playing and downloading in the background).
   - Web: an in-progress local match is saved when the page is hidden (Safari may discard background
     tabs). Native already saves on appStateChange; online matches are server-authoritative.
   - Lock screen (owner report 28 Dec 2026): iOS kept a "localhost" music player on the lock screen, because one of the
     game's sound engines and the paused music files stayed open. Every sound engine now stops and every sound file is
     let go while the app is hidden, and all of it comes back on return. If iOS ever shows the player, it has a name.
   No change to game rules, saves format or audio settings. */
(()=>{'use strict';
 if(window.SkylineLifecycle)return;
 // Remember every sound engine and sound file the game opens. They are all created on a first tap, after this runs.
 const engines=new Set(),files=new Set();
 for(const k of ['AudioContext','webkitAudioContext']){const C=window[k];if(typeof C==='function')try{window[k]=new Proxy(C,{construct(T,a,N){const c=Reflect.construct(T,a,N);engines.add(c);return c}})}catch{}}
 try{window.Audio=new Proxy(window.Audio,{construct(T,a,N){const x=Reflect.construct(T,a,N);files.add(x);return x}})}catch{}
 let hidden=false,parked=[],slept=[];
 const quiet=p=>{if(p&&p.catch)p.catch(()=>{})};
 function session(type){try{if(navigator.audioSession)navigator.audioSession.type=type}catch{}}
 function name(on){try{const m=navigator.mediaSession;if(!m)return;m.metadata=on&&window.MediaMetadata?new MediaMetadata({title:'Skyline Estates',artist:'Skyline FM',artwork:[{src:new URL('icon-512.png',location.href).href,sizes:'512x512',type:'image/png'}]}):null;if(!on)m.playbackState='none'}catch{}}
 function hide(){
  try{if(G&&!G.over&&!G.sim&&!G.online&&typeof save==='function')save()}catch{}
  if(hidden)return;hidden=true;parked=[];slept=[];
  for(const a of files)try{const src=a.getAttribute('src');if(!src)continue;parked.push({a,src,at:a.ended?0:a.currentTime||0,on:!a.paused&&!a.ended});a.pause();a.removeAttribute('src');a.load()}catch{}
  try{for(const s of FMS.slots){const a=s&&s.a;if(a&&!files.has(a)&&!a.paused){a.pause();parked.push({a,on:true})}}}catch{}
  for(const c of engines)try{if(c.state==='running'){slept.push(c);quiet(c.suspend())}}catch{}
  session('ambient');name(false);
 }
 function show(){
  if(!hidden)return;hidden=false;const back=parked,wake=slept;parked=[];slept=[];
  if(engines.size||files.size){session('playback');name(true)}
  for(const c of wake)try{quiet(c.resume())}catch{}
  let radio=[];try{radio=FMS.slots.map(s=>s&&s.a)}catch{}
  const fm=back.filter(p=>radio.includes(p.a)&&p.on).pop();
  for(const p of back)try{if(p.src){if(p.a.getAttribute('src'))continue;p.a.src=p.src}
   if(p.at>0){const go=()=>{try{p.a.currentTime=p.at}catch{}};p.a.addEventListener('loadedmetadata',go,{once:true})}
   if(p===fm&&AUD.radioOn&&PREF.audio?.radio!==false)quiet(p.a.play())}catch{}
 }
 addEventListener('pointerdown',()=>{if(!hidden)name(true)},{once:true,passive:true});
 document.addEventListener('visibilitychange',()=>document.hidden?hide():show());
 addEventListener('pagehide',hide);
 try{const App=window.Capacitor?.Plugins?.App;App&&App.addListener('appStateChange',s=>s.isActive?show():hide())}catch{}
 window.SkylineLifecycle=Object.freeze({hide,show});
})();
