'use strict';
const run=require('./online-feature-harness.cjs');
run(async({app,db,assert,capture})=>{
 const a=await app('alice'),b=await app('bob');
 a.evaluate(()=>SkylineLivingCityOnline.socialShow()).catch(()=>{});b.evaluate(()=>SkylineLivingCityOnline.socialShow()).catch(()=>{});
 await a.locator('#friendCode').waitFor();await b.locator('#friendCode').waitFor();
 const code=db.data.skylineV2.social.profiles.bob.code;await a.locator('#modals .ov:not(.bye)').getByRole('textbox',{name:'Friend code',exact:true}).fill(code);await a.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Add friend',exact:true}).click();
 await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Refresh',exact:true}).click();await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Accept friend',exact:true}).click();await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Invite to room',exact:true}).waitFor();
 await a.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Refresh',exact:true}).click();await a.locator('#modals .ov:not(.bye)').getByText('· Online',{exact:true}).waitFor();
 db.data.skylineV2.lc={ABCDE:{v:1,rules:2,code:'ABCDE',host:'alice',status:'lobby',seats:[{uid:'alice',name:'Ada'}],revision:1}};
 await a.locator('#modals .ov:not(.bye)').getByRole('textbox',{name:'Room to invite',exact:true}).fill('ABCDE');await a.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Invite to room',exact:true}).click();
 await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Refresh',exact:true}).click();await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Join room',exact:true}).waitFor();
 await a.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Create a crew',exact:true}).click();await a.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Leave crew',exact:true}).waitFor();const crew=db.data.skylineV2.social.profiles.alice.crew;
 await b.locator('#modals .ov:not(.bye)').getByRole('textbox',{name:'Crew invite code',exact:true}).fill(crew);await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Join crew',exact:true}).click();await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Leave crew',exact:true}).waitFor();
 assert.equal(Object.keys(db.data.skylineV2.social.crews[crew].members).length,2);
 for(const theme of ['dark','light']){await b.evaluate(t=>{PREF.ui=t;applyUI()},theme);const box=await b.locator('#modals .ov:not(.bye) .mp').last().boundingBox();assert.ok(box.width<=844);await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Close',exact:true}).last().scrollIntoViewIfNeeded();assert.ok(await b.locator('#modals .ov:not(.bye)').getByRole('button',{name:'Close',exact:true}).last().isVisible());await capture(b,'friends-crews-'+theme)}
 assert.equal(await a.evaluate(()=>localStorage.getItem('skylineSave')),'LOCAL-SAVE-MARKER');
 assert.equal(await a.evaluate(()=>PREF.coins),1234);console.log('PASS friends browser: request/accept, presence, private room invitation, crew create/join, themes/scrolling, unchanged coins and saves');
}).catch(e=>{console.error(e);process.exitCode=1});
