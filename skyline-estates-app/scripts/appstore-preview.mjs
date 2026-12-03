// Uploads skyline-estates-app/appstore/preview/skyline-preview.mp4 (1920x886 landscape, 25 s, 30 fps)
// as the iPhone app preview of the en-US localization of the iOS version being prepared for
// submission. Only adds the preview to that version: it does not submit anything for review.
// Uses the App Store Connect API key from GitHub secrets (ASC_KEY_B64 / ASC_KEY_ID / ASC_ISSUER);
// prints no secrets. Replaces the previews in that set so reruns are safe.
import crypto from 'node:crypto';import fs from 'node:fs';import path from 'node:path';
const APP='6828220714',file=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../appstore/preview/skyline-preview.mp4');
const POSTER='00:00:09:00';
const key=Buffer.from(process.env.ASC_KEY_B64||'','base64').toString('utf8'),kid=process.env.ASC_KEY_ID,iss=process.env.ASC_ISSUER;
if(!key.includes('PRIVATE KEY')||!kid||!iss)throw Error('App Store Connect API key secrets are missing');
const b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
function token(){const now=Math.floor(Date.now()/1000),head=b64({alg:'ES256',kid,typ:'JWT'}),body=b64({iss,iat:now,exp:now+900,aud:'appstoreconnect-v1'});
 const sig=crypto.sign('sha256',Buffer.from(head+'.'+body),{key,dsaEncoding:'ieee-p1363'});return head+'.'+body+'.'+sig.toString('base64url')}
async function api(method,p,body){const r=await fetch('https://api.appstoreconnect.apple.com'+p,{method,headers:{Authorization:'Bearer '+token(),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const t=await r.text();if(!r.ok){const e=Error(method+' '+p.split('?')[0]+' -> '+r.status+' '+t.slice(0,400));e.status=r.status;throw e}return t?JSON.parse(t):{}}
const versions=await api('GET',`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=10`);
console.log('versions',versions.data.map(v=>v.attributes.versionString+':'+(v.attributes.appStoreState||v.attributes.appVersionState)).join(', '));
const EDITABLE=['PREPARE_FOR_SUBMISSION','DEVELOPER_REJECTED','REJECTED','METADATA_REJECTED','READY_FOR_REVIEW','READY_FOR_SUBMISSION','INVALID_BINARY'];
const version=versions.data.find(v=>EDITABLE.includes(v.attributes.appStoreState||v.attributes.appVersionState));
if(!version)throw Error('no editable iOS version: app previews can only be changed on a version that has not been submitted yet');
console.log('version',version.attributes.versionString,version.attributes.appStoreState||version.attributes.appVersionState);
const locs=await api('GET',`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations`);const loc=locs.data.find(l=>l.attributes.locale==='en-US')||locs.data[0];console.log('locale',loc.attributes.locale);
const sets=await api('GET',`/v1/appStoreVersionLocalizations/${loc.id}/appPreviewSets?limit=50`);
let set=null;for(const type of ['IPHONE_69','IPHONE_67','IPHONE_65']){set=sets.data.find(s=>s.attributes.previewType===type);if(set)break;
 try{set=(await api('POST','/v1/appPreviewSets',{data:{type:'appPreviewSets',attributes:{previewType:type},relationships:{appStoreVersionLocalization:{data:{type:'appStoreVersionLocalizations',id:loc.id}}}}})).data;break}catch(e){console.log('set type',type,'not accepted:',e.status)}}
if(!set)throw Error('could not find or create an iPhone app preview set');console.log('set',set.attributes.previewType);
const old=await api('GET',`/v1/appPreviewSets/${set.id}/appPreviews`);for(const s of old.data){await api('DELETE','/v1/appPreviews/'+s.id);console.log('removed old',s.attributes.fileName)}
const buf=fs.readFileSync(file),name=path.basename(file);
const prev=(await api('POST','/v1/appPreviews',{data:{type:'appPreviews',attributes:{fileName:name,fileSize:buf.length,mimeType:'video/mp4',previewFrameTimeCode:POSTER},relationships:{appPreviewSet:{data:{type:'appPreviewSets',id:set.id}}}}})).data;
for(const op of prev.attributes.uploadOperations){const r=await fetch(op.url,{method:op.method,headers:Object.fromEntries(op.requestHeaders.map(h=>[h.name,h.value])),body:buf.subarray(op.offset,op.offset+op.length)});if(!r.ok)throw Error('upload part failed '+r.status)}
await api('PATCH','/v1/appPreviews/'+prev.id,{data:{type:'appPreviews',id:prev.id,attributes:{uploaded:true,sourceFileChecksum:crypto.createHash('md5').update(buf).digest('hex')}}});console.log('uploaded',name,buf.length,'bytes');
for(let i=0;i<60;i++){const s=(await api('GET','/v1/appPreviews/'+prev.id)).data.attributes;const st=s.assetDeliveryState?.state;console.log('state',st,s.videoDeliveryState?.state||'');
 if(st==='FAILED'||s.videoDeliveryState?.state==='FAILED')throw Error('Apple rejected the preview: '+JSON.stringify(s.assetDeliveryState?.errors||s.videoDeliveryState?.errors||[]));
 if(st==='COMPLETE'&&(!s.videoDeliveryState||s.videoDeliveryState.state==='COMPLETE'))break;await new Promise(r=>setTimeout(r,10000))}
