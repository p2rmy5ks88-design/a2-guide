'use strict';
// Server-controlled Season content and the Duel ladder on the main Season clock.
const assert=require('node:assert/strict');
const SC=require('../competition/season-content.cjs');
const DR=require('../competition/duel-rating.cjs');
let n=0;const ok=m=>{n++;console.log('ok '+n+' - '+m)};

const dec14=Date.UTC(2026,11,14,12),dec18=Date.UTC(2026,11,18),jan1=Date.UTC(2027,0,1);
assert.equal(SC.seasonNumber(dec14),1);assert.equal(SC.seasonNumber(dec18),2);assert.equal(SC.seasonNumber(dec18-1),1);
ok('Season 1 ends 18 Dec 2026 00:00 UTC and Season 2 starts on its own');

assert.equal(DR.seasonOf(dec14),1001);assert.equal(DR.seasonOf(dec18),1002);assert.equal(DR.seasonEnds(1001),dec18);
assert.equal(DR.seasonOf(jan1),1002);assert.equal(DR.seasonEnds(1002),dec18+45*864e5);
ok('Duel ladder seasons use the same clock and ids as the app (1001 = Season 1)');

const raw={s2:{name:'Winter Lights',tagline:'Snow on the skyline',accent:'#7FD3FF',free:{1:{coins:1000},3:{dice:'gold'},41:{coins:5},5:{coins:-1},6:{fin:'<script>'}},prem:{40:{surr:'skydeck',coins:50000,frame:'gala'}}},
  s3:{name:'',free:{1:{coins:1}}},s1:{name:'x'.repeat(25)}};
let c=SC.content(raw,dec18+1000);
assert.equal(c.current,2);assert.equal(c.endsAt,dec18+45*864e5);assert.equal(c.seasons.length,1);
const s2=c.seasons[0];assert.deepEqual(s2,{n:2,name:'Winter Lights',tagline:'Snow on the skyline',accent:'#7fd3ff',free:{1:{coins:1000},3:{dice:'gold'}},prem:{40:{coins:50000,surr:'skydeck'}}});
ok('Owner content is cleaned: bad tiers, negative coins, markup and unknown fields are dropped');

c=SC.content(raw,dec14);assert.equal(c.current,1);assert.deepEqual(c.seasons.map(s=>s.n),[2]);
ok('The next Season is sent ahead so the app can switch the moment the clock rolls over');

assert.equal(SC.sanitize(2,{name:'Hidden',enabled:false}),null);assert.equal(SC.sanitize(2,{name:'<b>x</b>'}),null);assert.equal(SC.sanitize(2,null),null);
assert.deepEqual(SC.content(null,dec14).seasons.map(s=>s.name),[SC.sanitize(2,SC.BUNDLED.s2).name]);
assert.deepEqual(SC.content({s2:{name:'Hidden',enabled:false}},dec18+1000).seasons.map(s=>s.n),[3]);
ok('Disabled, missing or unsafe content falls back to the built-in Season');
{const b=SC.content({},dec18+1000);assert.deepEqual(b.seasons.map(s=>s.n),[2,3]);
 for(const s of b.seasons){let cores=0;for(const t of ['free','prem'])for(const r of Object.values(s[t]||{}))cores+=r.cores||0;assert.equal(cores,6,s.name+' has six Forge Cores')}
 assert.equal(SC.content({s2:{name:'From console'}},dec18+1000).seasons[0].name,'From console');}
ok('Seasons in seasons/seasons.json ship with the service, and a console entry for the same Season wins');
const IB=require('../competition/inbox.cjs');
const box={b:{title:'Older',body:'Hi',at:dec14-1000},a:{title:'Newest',body:'Line one\nLine two',kind:'event',at:dec14},p:{title:'Pinned',body:'Read me',pinned:true,at:dec14-5000},
  late:{title:'Future',body:'Not yet',at:dec14+1e6},old:{title:'Gone',body:'Expired',until:dec14-1},bad:{title:'<b>x</b>',body:'x'},off:{title:'Off',body:'x',enabled:false},'bad id!':{title:'x',body:'y'}};
const ib=IB.messages(box,dec14);assert.deepEqual(ib.messages.map(m=>m.id),['p','a','b']);assert.equal(ib.messages[1].kind,'event');assert.equal(ib.messages[2].kind,'news');
ok('inbox: pinned first, newest next; future, expired, disabled and unsafe messages are left out');
console.log('season-content: '+n+' checks passed');
