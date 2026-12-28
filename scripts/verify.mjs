import{readFileSync}from'node:fs'
import{createHash,webcrypto}from'node:crypto'
import assert from'node:assert/strict'
import{createClient,abi}from'genlayer-js'
import{studionet}from'genlayer-js/chains'
import{caseId,validate}from'../src/core.js'
globalThis.crypto??=webcrypto
const d=JSON.parse(readFileSync('demo.json','utf8')),fixture=JSON.parse(readFileSync('public/fixture.json','utf8'))
const c=createClient({chain:studionet}),{address,reporter,reviewer,token,transactions}=d
const read=(functionName,...args)=>c.readContract({address,functionName,args,transactionHashVariant:'latest-final'})
const norm=s=>s.replaceAll('\r\n','\n').trimEnd()
const source=norm(readFileSync('contracts/rpc_cause.py','utf8'))
assert.ok(norm(await c.getContractCode(address))===source,'Deployed source does not match repository')
assert.equal(await read('version'),'rpccause.2')
console.log('Matched source (LF and terminal whitespace normalized):',createHash('sha256').update(source).digest('hex'))
const id=await caseId(reporter,token)
assert.notEqual(reporter,reviewer)
assert.equal(transactions.length,4,'Four finalized transactions required')
for(const [i,hash]of transactions.entries()){
 const t=await c.waitForTransactionReceipt({hash,waitUntil:'finalized',fullTransaction:true,retries:5,interval:8000})
 assert.equal(t.statusName,'FINALIZED')
 assert.equal(t.lifecycle.state,'finalized')
 assert.equal(t.lifecycle.outcome,'accepted')
 assert.equal(t.txExecutionResultName,'FINISHED_WITH_RETURN')
 assert.equal(BigInt(t.fees.userValue),0n)
 assert.equal(t.from_address.toLowerCase(),i===2?reviewer:reporter)
 if(i){
  assert.equal(t.to_address.toLowerCase(),address.toLowerCase())
  const call=abi.calldata.decode(Uint8Array.from(t.data.calldata.raw))
  assert.equal(call.get(''),['','file_case','assess','acknowledge'][i])
  if(i===1){
   assert.deepEqual(JSON.parse(call.get('args')[0]),fixture)
   assert.deepEqual(call.get('args').slice(1),[token,'-'])
  }else assert.deepEqual(call.get('args'),[id])
 }
 console.log(['deploy','file_case','assess','acknowledge'][i],hash,'FINALIZED / accepted / returned')
}
const r=await validate(JSON.parse(await read('get_case',id)))
assert.equal(r.id,id);assert.equal(r.root,id)
assert.equal(r.config.reporter,reporter)
for(const k of ['service','endpoint','start','end','http_status','observation','reviewer','documents'])assert.deepEqual(r.config[k],fixture[k])
assert.equal(r.config.deadline-r.config.created_at,fixture.review_seconds)
assert.equal(r.state,'acknowledged')
assert.ok(r.acknowledged_at>r.assessment.time&&r.acknowledged_at<r.config.deadline)
assert.equal(r.assessment.result.classification,'quota_supported')
assert.equal(r.assessment.result.reason,'compared')
assert.equal(r.assessment.result.claims.scope_matches,true)
assert.equal(r.assessment.result.claims.quota_supported,true)
assert.equal(r.assessment.result.claims.incident_supported,false)
assert.ok(r.config.documents[0].text.includes(r.assessment.result.claims.quota_anchor))
assert.equal(r.assessment.result.claims.incident_anchor,'')
for(const [i,s]of r.assessment.result.snapshots.entries()){
 const doc=r.config.documents[i]
 assert.equal(s.url,doc.url);assert.equal(s.status,200);assert.equal(s.state,'verified');assert.equal(s.observed,s.expected)
 const response=await fetch(doc.url);assert.equal(response.status,200)
 const body=Buffer.from(await response.arrayBuffer())
 assert.equal(body.toString('utf8'),doc.text)
 assert.equal(createHash('sha256').update(body).digest('hex'),s.observed)
}
assert.equal(await read('current',id),id)
assert.equal(await read('effective',id),true)
assert.ok(JSON.parse(await read('recent',0n,20n)).includes(id))
console.log('Acknowledged scope-bound case',id)
console.log('Controlled internal fixture; not a verified real provider incident or organic usage.')
