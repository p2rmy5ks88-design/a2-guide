'use strict';
// The app removes online records before the account, and never deletes the account if that failed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../lib/cloud-glue.js'),'utf8'),a=src.indexOf(' async deletePlayer(token){'),b=src.indexOf('\n deviceSection(',a);assert.ok(a>0&&b>a);
const make=status=>{const calls=[],o=new Function('window','fetch','http','PREF','engine','store','return{'+src.slice(a,b).trim().replace(/,$/,'')+'}')({},async(u,q)=>{calls.push('online '+new URL(u).pathname+' '+q.headers.authorization);if(status===0)throw Error('offline');return{ok:status===200,status}},()=>({request:async(m,p,_b,t)=>{calls.push(m+' '+p+' '+t);return{removed:true}}}),{cloudOwner:'me'},{detach:x=>calls.push('detach '+x)},{stop:async()=>{}});return{calls,o}};
(async()=>{const on='online /skylineCompetition/v3/account/erase Bearer T',del=['DELETE /v1/account T','detach me'];
 for(const s of [200,404]){const {calls,o}=make(s);await o.deletePlayer('T');assert.deepEqual(calls,[on,...del],String(s))}
 for(const [s,code] of [[0,'account/online-removal-failed'],[503,'account/online-removal-failed'],[429,'account/online-removal-failed'],[401,'auth/requires-recent-login']]){const {calls,o}=make(s);await assert.rejects(()=>o.deletePlayer('T'),e=>e.code===code);assert.deepEqual(calls,[on],String(s))}
 console.log('ACCOUNT ERASE CLIENT 6 checks')})().catch(e=>{console.error(e);process.exitCode=1});
