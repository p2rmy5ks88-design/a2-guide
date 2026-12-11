'use strict';
const run=require('./online-feature-harness.cjs'),W=require('../competition/weekend-tournament.cjs');
run(async({app,db,clock,assert,capture})=>{
 const now=Date.UTC(2026,11,11,18),r={code:'ABCDE',created:now,weekend:true,ranked:true,seats:[{uid:'alice',name:'Ada'},{uid:'bob',name:'Bob'}]},out={alice:{won:true},bob:{won:false}};
 for(let i=0;i<3;i++)W.contribute(db.data.skylineV2,{...r,code:'fixture'+i},out,now+1000,true);
 const p=await app('alice');const before=await p.evaluate(()=>PREF.coins);
 p.evaluate(()=>SkylineLivingCityOnline.weekendShow()).catch(()=>{});await p.getByRole('heading',{name:'Skyline Weekend Cup'}).count();await p.locator('#modals .mh').filter({hasText:'Skyline Weekend Cup'}).waitFor();
 assert.match(await p.locator('#modals').innerText(),/30 points/);assert.match(await p.locator('#modals').innerText(),/Cosmetic badges only/);
 await p.getByRole('button',{name:'Close',exact:true}).last().click();clock(Date.UTC(2026,11,14));
 p.evaluate(()=>SkylineLivingCityOnline.weekendShow()).catch(()=>{});await p.getByRole('button',{name:'Collect cosmetic badge'}).click();await p.getByText('Badge collected',{exact:true}).waitFor();
 assert.equal(db.data.skylineV2.weekendBadges.alice['w2026-12-11'],'weekend-champion');
 for(const theme of ['light','dark']){await p.evaluate(t=>{PREF.ui=t;applyUI()},theme);const box=await p.locator('#modals .ov:not(.bye) .mp').first().boundingBox();assert.ok(box&&box.width<=844);await capture(p,'weekend-'+theme)}
 assert.equal(await p.evaluate(()=>PREF.coins),before);assert.equal(await p.evaluate(()=>localStorage.getItem('skylineSave')),'LOCAL-SAVE-MARKER');
 console.log('PASS weekend browser: live points, finalized hall, cosmetic claim, themes, unchanged coins and saved game');
}).catch(e=>{console.error(e);process.exitCode=1});
