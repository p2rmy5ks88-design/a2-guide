// Prepares and submits an iOS App Store version for review with the App Store Connect API key from GitHub secrets
// (ASC_KEY_B64 / ASC_KEY_ID / ASC_ISSUER). Prints no secrets.
//  1. Finds the iOS version VERSION (or renames the single editable version, or creates it).
//  2. Waits for a VALID build of that version uploaded after AFTER (ISO time) and attaches it.
//  3. Writes "What's New" from skyline-estates-app/appstore/whats-new.json into every localization (en-US fallback).
//  4. When SUBMIT=true, adds the version to a review submission and submits it.
import crypto from 'node:crypto';import fs from 'node:fs';import path from 'node:path';
const APP='6828220714',VERSION=process.env.VERSION||'1.0.3',AFTER=Date.parse(process.env.AFTER||'1970-01-01T00:00:00Z'),SUBMIT=process.env.SUBMIT==='true';
const WN=JSON.parse(fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname),'../appstore/whats-new.json'),'utf8'));
const key=Buffer.from(process.env.ASC_KEY_B64||'','base64').toString('utf8'),kid=process.env.ASC_KEY_ID,iss=process.env.ASC_ISSUER;
if(!key.includes('PRIVATE KEY')||!kid||!iss)throw Error('App Store Connect API key secrets are missing');
const b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
function token(){const now=Math.floor(Date.now()/1000),head=b64({alg:'ES256',kid,typ:'JWT'}),body=b64({iss,iat:now,exp:now+900,aud:'appstoreconnect-v1'});
 const sig=crypto.sign('sha256',Buffer.from(head+'.'+body),{key,dsaEncoding:'ieee-p1363'});return head+'.'+body+'.'+sig.toString('base64url')}
async function api(method,p,body){const r=await fetch('https://api.appstoreconnect.apple.com'+p,{method,headers:{Authorization:'Bearer '+token(),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const t=await r.text();if(!r.ok){const e=Error(method+' '+p.split('?')[0]+' -> '+r.status+' '+t.slice(0,800));e.status=r.status;throw e}return t?JSON.parse(t):{}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const EDITABLE=['PREPARE_FOR_SUBMISSION','DEVELOPER_REJECTED','REJECTED','METADATA_REJECTED','READY_FOR_REVIEW','READY_FOR_SUBMISSION','INVALID_BINARY'];
const stateOf=v=>v.attributes.appStoreState||v.attributes.appVersionState;

// 1. version
const versions=(await api('GET',`/v1/apps/${APP}/appStoreVersions?filter[platform]=IOS&limit=20`)).data;
console.log('versions:',versions.map(v=>v.attributes.versionString+':'+stateOf(v)).join(', '));
let version=versions.find(v=>v.attributes.versionString===VERSION);
if(version&&!EDITABLE.includes(stateOf(version))){console.log('version',VERSION,'is',stateOf(version),'- nothing to do');process.exit(0)}
if(!version){const ed=versions.find(v=>EDITABLE.includes(stateOf(v)));
 if(ed){version=(await api('PATCH','/v1/appStoreVersions/'+ed.id,{data:{type:'appStoreVersions',id:ed.id,attributes:{versionString:VERSION}}})).data;console.log('renamed editable version to',VERSION)}
 else{version=(await api('POST','/v1/appStoreVersions',{data:{type:'appStoreVersions',attributes:{platform:'IOS',versionString:VERSION,releaseType:'AFTER_APPROVAL'},relationships:{app:{data:{type:'apps',id:APP}}}}})).data;console.log('created version',VERSION)}}
console.log('version',VERSION,stateOf(version));

// 2. build
let build=null;
for(let i=0;i<120&&!build;i++){
 const bs=(await api('GET',`/v1/builds?filter[app]=${APP}&filter[preReleaseVersion.version]=${encodeURIComponent(VERSION)}&sort=-uploadedDate&limit=10`)).data;
 const fresh=bs.filter(b=>Date.parse(b.attributes.uploadedDate)>AFTER);
 console.log('builds:',bs.slice(0,4).map(b=>b.attributes.version+':'+b.attributes.processingState+'@'+b.attributes.uploadedDate).join(', '));
 build=fresh.find(b=>b.attributes.processingState==='VALID')||null;
 if(!build){if(fresh.some(b=>['FAILED','INVALID'].includes(b.attributes.processingState)))throw Error('newest build failed processing');await sleep(60000)}}
if(!build)throw Error('no processed build of '+VERSION+' after '+new Date(AFTER).toISOString());
console.log('build',build.attributes.version,'uploaded',build.attributes.uploadedDate);
if(build.attributes.usesNonExemptEncryption==null){await api('PATCH','/v1/builds/'+build.id,{data:{type:'builds',id:build.id,attributes:{usesNonExemptEncryption:false}}});console.log('export compliance: standard HTTPS only')}
await api('PATCH',`/v1/appStoreVersions/${version.id}/relationships/build`,{data:{type:'builds',id:build.id}});console.log('build attached');

// 3. What's New
const locs=(await api('GET',`/v1/appStoreVersions/${version.id}/appStoreVersionLocalizations?limit=50`)).data;
for(const l of locs){const loc=l.attributes.locale,base=loc.split('-')[0],text=WN[loc]||WN[base]||WN['en-US'];
 try{await api('PATCH','/v1/appStoreVersionLocalizations/'+l.id,{data:{type:'appStoreVersionLocalizations',id:l.id,attributes:{whatsNew:text}}});console.log("what's new set:",loc)}
 catch(e){if(e.status===409&&/whatsNew/i.test(e.message)){console.log("what's new not allowed for",loc,'(first release of this locale?)')}else throw e}}

// 4. submit
if(!SUBMIT){console.log('SUBMIT is off: version is ready in App Store Connect');process.exit(0)}
const open=(await api('GET',`/v1/reviewSubmissions?filter[app]=${APP}&filter[platform]=IOS&filter[state]=READY_FOR_REVIEW,WAITING_FOR_REVIEW,IN_REVIEW,UNRESOLVED_ISSUES&limit=5`)).data;
if(open.some(s=>['WAITING_FOR_REVIEW','IN_REVIEW'].includes(s.attributes.state))){console.log('a submission is already waiting or in review:',open.map(s=>s.attributes.state).join(','));process.exit(0)}
let sub=open.find(s=>s.attributes.state==='READY_FOR_REVIEW')||(await api('POST','/v1/reviewSubmissions',{data:{type:'reviewSubmissions',attributes:{platform:'IOS'},relationships:{app:{data:{type:'apps',id:APP}}}}})).data;
try{await api('POST','/v1/reviewSubmissionItems',{data:{type:'reviewSubmissionItems',relationships:{reviewSubmission:{data:{type:'reviewSubmissions',id:sub.id}},appStoreVersion:{data:{type:'appStoreVersions',id:version.id}}}}});console.log('version added to submission')}
catch(e){if(e.status===409)console.log('item already in submission or not addable:',e.message.slice(0,300));else throw e}
sub=(await api('PATCH','/v1/reviewSubmissions/'+sub.id,{data:{type:'reviewSubmissions',id:sub.id,attributes:{submitted:true}}})).data;
console.log('submitted for review:',sub.attributes.state);
