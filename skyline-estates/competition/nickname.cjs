'use strict';
// Reuse the exact shipped, source-pinned nickname filter. No client code or caller-supplied script is evaluated.
const vm=require('node:vm');
const {line}=require('../security/service/audited-rules.cjs');
const {ServiceError}=require('../security/service/admission.cjs');
const clean=vm.runInNewContext(line('const BAD_WORDS=')+'\n'+line('function cleanName(')+'\ncleanName',{}, {timeout:100});
function nickname(value){if(typeof value!=='string'||!value.trim()||value.trim().length>12||/[<>\x00-\x1f\x7f]/.test(value))throw new ServiceError(400,'invalid-name');return clean(value)}
module.exports={nickname};
