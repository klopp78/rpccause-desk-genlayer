export const utf8=s=>new TextEncoder().encode(s)
export function canonical(v){
 const esc=s=>JSON.stringify(s).replace(/[\u007f-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'))
 if(typeof v==='string')return esc(v)
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']'
 if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>esc(k)+':'+canonical(v[k])).join(',')+'}'
 return JSON.stringify(v)
}
export async function sha(s){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8(s))),x=>x.toString(16).padStart(2,'0')).join('')
}
export const digest=v=>sha(canonical(v))
export const inputTime=t=>new Date(t*1000).toISOString().slice(0,19)
export const caseId=(reporter,token)=>digest(['rpccause.2',reporter.toLowerCase(),token])
export function finalized(tx,p){
 if(tx?.statusName!=='FINALIZED'||tx.lifecycle?.state!=='finalized'||tx.lifecycle?.outcome!=='accepted'||
 tx.txExecutionResultName!=='FINISHED_WITH_RETURN'||tx.from_address?.toLowerCase()!==p.actor||
 tx.to_address?.toLowerCase()!==p.address.toLowerCase()||BigInt(tx.fees?.userValue??-1)!==0n)throw Error('Successful finalized transaction not verified.')
}
export async function validate(r){
 if(!r?.config||r.config_hash!==await digest(r.config))throw Error('Case commitment mismatch.')
 const a=r.assessment?.result
 if(a){
  if(a.config_hash!==r.config_hash||a.snapshots.length!==2)throw Error('Assessment binding mismatch.')
  for(const [i,s]of a.snapshots.entries())if(s.url!==r.config.documents[i].url||s.expected!==await sha(r.config.documents[i].text))throw Error('Snapshot binding mismatch.')
  for(const k of ['scope_matches','quota_supported','incident_supported'])if(typeof a.claims[k]!=='boolean')throw Error('Invalid classification flags.')
  const q=a.claims.quota_supported,p=a.claims.incident_supported
  if((q||p)&&!a.claims.scope_matches)throw Error('Unsupported scope.')
  if(a.classification!==(q&&p?'mixed_support':q?'quota_supported':p?'incident_supported':'inconclusive'))throw Error('Inconsistent classification.')
 }
 return r
}
export async function checkRecord(p,r){
 await validate(r)
 if(r.id!==p.id)throw Error('Wrong case returned.')
 if(p.method==='file_case'){
  const m=JSON.parse(p.args[0])
  if(r.state!=='filed'||r.config.reporter!==p.actor||await caseId(p.actor,p.args[1])!==r.id||r.config.parent!==p.args[2])throw Error('Wrong proposal identity.')
  for(const k of ['service','endpoint','start','end','http_status','observation','reviewer','documents'])
   if(canonical(r.config[k])!==canonical(m[k]))throw Error('Case readback mismatch: '+k)
  if(r.config.deadline-r.config.created_at!==m.review_seconds)throw Error('Wrong review deadline.')
 }else{
  if(p.args[0]!==r.id)throw Error('Wrong call arguments.')
  if(p.method==='assess'&&(r.state!=='assessed'||r.config.reviewer!==p.actor||!r.assessment.result))throw Error('Assessment not verified.')
  if(p.method==='acknowledge'&&(r.state!=='acknowledged'||r.config.reporter!==p.actor||!r.acknowledged_at))throw Error('Acknowledgment not verified.')
  if(p.method==='withdraw'&&(r.state!=='withdrawn'||r.config.reporter!==p.actor||!r.withdrawn_at))throw Error('Withdrawal not verified.')
  if(p.method==='expire'&&(r.state!=='expired'||r.config.reporter!==p.actor||!r.expired_at))throw Error('Expiration not verified.')
 }
}
export function summary(records){
 const counts={quota_supported:0,incident_supported:0,mixed_support:0,inconclusive:0,pending:0}
 for(const r of records)counts[r.assessment?.result?.classification||'pending']++
 return counts
}
