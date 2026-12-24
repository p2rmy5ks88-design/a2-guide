'use strict';
const run=require('./online-feature-harness.cjs');
run(async({app,db,assert,capture})=>{const a=await app('alice'),b=await app('bob');let n=0;const ok=m=>{n++;console.log('PASS',m)};
 const M=p=>p.locator('#modals .ov:not(.bye)'),show=p=>p.evaluate(()=>{SkylineLivingCityOnline.rivalsShow().catch(()=>{})}),shut=async p=>{await M(p).getByRole('button',{name:'Close',exact:true}).last().click();await p.waitForTimeout(400)};
 await show(a);await M(a).getByText('Play a Duel with a friend to start your rivalry.').waitFor();ok('honest empty state with no friends');await shut(a);
 await show(b);await M(b).locator('.rv-modal,.rv-head').first().waitFor();await shut(b);
 const S=db.data.skylineV2.social;S.profiles.alice.friends={bob:true};S.profiles.bob.friends={alice:true};S.profiles.bob.name='Bob';
 await show(a);await M(a).getByText('Play a Duel with this friend to start your rivalry.').waitFor();ok('a friend without Duels shows no invented score');await shut(a);
 db.data.skylineV2.social.rivals={'alice~bob':{since:Date.UTC(2026,11,1),wins:{alice:3,bob:1},draws:1,last:[{at:Date.UTC(2026,11,10),by:'alice'},{at:Date.UTC(2026,11,9),by:'draw'},{at:Date.UTC(2026,11,8),by:'bob'},{at:Date.UTC(2026,11,7),by:'alice'},{at:Date.UTC(2026,11,6),by:'alice'}]}};
 await show(a);await show(b);const text=async p=>(await M(p).locator('.rv-card').innerText()).replace(/\s+/g,' ');await M(a).locator('.rv-score').waitFor();await M(b).locator('.rv-score').waitFor();
 assert.match(await text(a),/3 : 1 You lead 5 Duels · 1 draw/);assert.match(await text(b),/1 : 3 Your rival leads 5 Duels · 1 draw/);ok('both friends see the same record, mirrored');await capture(a,'rivalries-dark');
 await a.waitForTimeout(600);const fit=await a.evaluate(()=>{const m=document.querySelector('.rv-modal .mp')||document.querySelector('.rv-modal');return{wide:m.scrollWidth>m.clientWidth+1,small:[...document.querySelectorAll('.rv-card .btn')].some(b=>b.getBoundingClientRect().height<43.5)}});assert.deepEqual(fit,{wide:false,small:false});ok('fits an iPhone in landscape with 44px buttons');
 await b.evaluate(()=>{PREF.ui='light';applyUI()});await capture(b,'rivalries-light');await shut(b);
 // Long and non-Latin languages at small phone, large phone and tablet sizes: nothing English left, nothing cut off.
 for(const lang of['de','ja']){const c=await app('alice',{lang,langSet:1});for(const[w,h]of[[667,375],[932,430],[1194,834]]){await c.setViewportSize({width:w,height:h});await show(c);await c.locator('.rv-score').waitFor();await c.waitForTimeout(500);
  await capture(c,`rivalries-${lang}-${w}`);const r=await c.evaluate(()=>{const m=document.querySelector('.rv-modal'),b=[...m.querySelectorAll('.btn')].map(x=>x.getBoundingClientRect());return{text:m.innerText.replace(/\s+/g,' '),wide:m.scrollWidth>m.clientWidth+1,off:b.filter(x=>x.left<0||x.right>innerWidth+1||x.height<43.5).map(x=>[x.left,x.right,x.height].map(Math.round)),cut:[...m.querySelectorAll('.rv-card *:not(.rv-sr)')].some(e=>e.scrollWidth>e.clientWidth+2&&e.clientWidth>0)}});
  assert.doesNotMatch(r.text,/You lead|Last Duel|Rematch|Counted since|Only you two|\bdraw\b/,lang+w);assert.deepEqual([r.wide,r.off,r.cut],[false,[],false],lang+w);await c.evaluate(()=>document.querySelectorAll('#modals .ov').forEach(x=>x.remove()))}await c.context().close()}
 ok('German and Japanese are fully translated and fit three screen sizes');
 assert.equal(Object.keys(db.data.skylineV2.lc||{}).length,0,'opening the screen sends nothing');await M(a).getByRole('button',{name:'Rematch',exact:true}).click();await M(a).locator('#lcMode').waitFor();
 assert.equal(await M(a).locator('#lcMode').inputValue(),'duel');const inv=db.data.skylineV2.social.profiles.bob.invites.alice;assert.ok(db.data.skylineV2.lc[inv.room]);ok('Rematch sends the normal room invitation and preselects Skyline Duel');
 await b.evaluate(()=>{SkylineLivingCityOnline.socialShow().catch(()=>{})});await M(b).getByRole('button',{name:'Join room',exact:true}).click();await M(b).getByText('Waiting for the host to start').waitFor();await M(a).locator('#lcSeats').getByText('Bob').or(M(a).locator('#lcSeats').getByText('Ada').nth(1)).first().waitFor();await M(a).locator('#lcStart').click();
 await a.waitForFunction(()=>SkylineLivingCityOnline._state.view);assert.equal(db.data.skylineV2.lc[inv.room].friendDuel,true);assert.equal(await a.evaluate(()=>PREF.coins),1234);ok('the Duel starts as a friend Duel; coins are untouched');console.log('RIVALRIES BROWSER',n,'checks');
}).catch(e=>{console.error(e);process.exitCode=1});
