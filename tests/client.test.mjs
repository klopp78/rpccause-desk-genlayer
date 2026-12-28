import{webcrypto}from'node:crypto'
import{test}from'node:test'
import assert from'node:assert/strict'
import{canonical,digest,sha,caseId,finalized,validate,checkRecord,summary,inputTime}from'../src/core.js'
globalThis.crypto??=webcrypto
test('revision interval preserves exact UTC seconds',()=>{
 const t=1798243237
 assert.equal(Date.parse(inputTime(t)+'Z')/1000,t)
})
test('canonical encoding preserves Unicode and sorted fields',()=>{
 assert.equal(canonical({z:'中文',a:'é'}),'{"a":"\\u00e9","z":"\\u4e2d\\u6587"}')
})
test('accepted is not successful finality; zero transfer and actor enforced',()=>{
 const p={actor:'0xabc',address:'0xdef'}
 const t={statusName:'FINALIZED',lifecycle:{state:'finalized',outcome:'accepted'},txExecutionResultName:'FINISHED_WITH_RETURN',from_address:'0xAbC',to_address:'0xdEf',fees:{userValue:'0'}}
 finalized(t,p)
 for(const x of [{statusName:'ACCEPTED'},{from_address:'0x123'},{fees:{userValue:'1'}},{txExecutionResultName:'ERROR'},{lifecycle:{state:'finalized',outcome:'rejected'}}])assert.throws(()=>finalized({...t,...x},p))
})
async function record(){
 const config={reporter:'0x'+'1'.repeat(40),reviewer:'0x'+'2'.repeat(40),service:'RPC',endpoint:'https://rpc.example.org/',start:1,end:2,http_status:401,observation:'An unverified report',documents:[{kind:'quota',url:'https://quota',text:'complete quota'},{kind:'status',url:'https://status',text:'complete status'}],created_at:3,deadline:303,parent:'-'}
 return{id:await caseId(config.reporter,'one'),root:'root',config,config_hash:await digest(config),state:'filed',assessment:{}}
}
test('specific case binds nonce, parties and complete inputs',async()=>{
 const r=await record(),m={...r.config,review_seconds:300}
 const p={actor:r.config.reporter,id:r.id,method:'file_case',args:[JSON.stringify(m),'one','-']}
 await checkRecord(p,r)
 await assert.rejects(()=>checkRecord({...p,id:'other'},r))
 await assert.rejects(()=>checkRecord({...p,args:[JSON.stringify({...m,http_status:500}),'one','-']},r))
 await assert.rejects(()=>validate({...r,config:{...r.config,observation:'forged'}}))
})
test('raw flags must be boolean and classification must agree',async()=>{
 const r=await record()
 r.assessment={result:{config_hash:r.config_hash,snapshots:await Promise.all(r.config.documents.map(async d=>({url:d.url,expected:await sha(d.text)}))),claims:{scope_matches:true,quota_supported:true,incident_supported:false},classification:'quota_supported'}}
 await validate(r)
 r.assessment.result.classification='incident_supported'
 await assert.rejects(()=>validate(r))
 r.assessment.result.classification='quota_supported'
 r.assessment.result.claims.quota_supported='true'
 await assert.rejects(()=>validate(r))
})
test('page metrics never count pending as supported',()=>{
 assert.deepEqual(summary([{assessment:{}},{assessment:{result:{classification:'inconclusive'}}},{assessment:{result:{classification:'quota_supported'}}}]),{quota_supported:1,incident_supported:0,mixed_support:0,inconclusive:1,pending:1})
})
