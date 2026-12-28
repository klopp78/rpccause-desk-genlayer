import './style.css'
import {createIcons,Wallet,ArrowUpRight,RefreshCw,Plus,ChevronLeft,ChevronRight,X} from 'lucide'
import {createClient} from 'genlayer-js'
import {studionet} from 'genlayer-js/chains'
import {formatEther} from 'viem'
import {utf8,caseId,validate,finalized,checkRecord,summary} from './core.js'
const $=id=>document.getElementById(id)
createIcons({icons:{Wallet,ArrowUpRight,RefreshCw,Plus,ChevronLeft,ChevronRight,X}})
const reader=createClient({chain:studionet})
const deployment=await(await fetch('./deployment.json',{cache:'no-store'})).json()
const {address}=deployment,pending='rpccause:'+address
let actor,wallet,client,busy=false,offset=0,selected='',revision=null
const labels={quota_supported:'Quota supported',incident_supported:'Incident supported',mixed_support:'Mixed support',inconclusive:'Inconclusive',pending:'Awaiting review'}
const date=t=>new Date(t*1000).toISOString().replace('T',' ').replace('.000Z',' UTC')
const inputTime=t=>new Date(t*1000).toISOString().slice(0,16)
const show=t=>{$('notice').textContent=t}
const add=(el,tag,text,cls='')=>{
 const n=document.createElement(tag);n.className=cls;n.textContent=text;el.append(n);return n
}
const read=(functionName,args=[])=>reader.readContract({address,functionName,args,transactionHashVariant:'latest-final'})
async function guard(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(e){show(e.shortMessage||e.message||String(e))}
 finally{busy=false}
}
async function check(){
 if(!/^0x[0-9a-f]{40}$/i.test(address)||deployment.chainId!==61999)throw Error('Awaiting verified Studionet deployment.')
 if(await read('version')!=='rpccause.2')throw Error('Unexpected contract identity.')
 $('network').href='https://explorer-studio.genlayer.com/address/'+address
}
async function get(id){
 const raw=await read('get_case',[id]);if(!raw)throw Error('Unknown case.')
 const r=await validate(JSON.parse(raw));if(r.id!==id)throw Error('Wrong case returned.')
 return r
}
function exportCase(r){
 const u=URL.createObjectURL(new Blob([JSON.stringify({chainId:61999,address,record:r},null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=u;a.download='rpccause-'+r.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)
}
async function detail(id){
 const r=await get(id),c=r.config,a=r.assessment?.result,head=await read('current',[r.root])
 selected=id;location.hash=id
 document.querySelectorAll('.item').forEach(b=>b.classList.toggle('active',b.dataset.id===id))
 const pane=$('detail');pane.replaceChildren()
 const top=add(pane,'div','','sectionhead');add(top,'h2',c.service)
 add(top,'span',r.state+(head===id?' · current':' · superseded'),'badge '+r.state)
 const meta=add(pane,'div','','metadata')
 for(const [label,value]of [['Public endpoint',c.endpoint],['Incident interval',date(c.start)+' to '+date(c.end)],['Reporter',c.reporter],['Named reviewer',c.reviewer],['Review deadline',date(c.deadline)],['Case ID',r.id]]){
  const v=add(meta,'div','');add(v,'small',label);add(v,'span',value)
 }
 const note=add(pane,'div','','reportnote');add(note,'small','Reporter assertion · HTTP '+c.http_status);add(note,'p',c.observation)
 const actions=add(pane,'div','','actions'),live=head===id&&Date.now()<c.deadline*1000
 if(actor===c.reviewer&&live&&r.state==='filed')add(actions,'button','Assess evidence','primary').onclick=()=>guard(()=>send('assess',[id],id))
 if(actor===c.reporter){
  if(live&&r.state==='assessed')add(actions,'button','Acknowledge review','primary').onclick=()=>guard(()=>send('acknowledge',[id],id))
  if(head===id)add(actions,'button','Revise evidence').onclick=()=>guard(()=>edit(r))
  if(r.state!=='withdrawn')add(actions,'button','Withdraw').onclick=()=>guard(()=>send('withdraw',[id],id))
  if(!live&&['filed','assessed'].includes(r.state)&&Date.now()>=c.deadline*1000)add(actions,'button','Expire stalled review').onclick=()=>guard(()=>send('expire',[id],id))
 }
 add(actions,'button','Export case').onclick=()=>exportCase(r)
 if(c.parent!=='-')add(actions,'button','Previous revision').onclick=()=>guard(()=>detail(c.parent))
 if(head!==id)add(actions,'button','Current revision').onclick=()=>guard(()=>detail(head))
 add(pane,'h3',a?labels[a.classification]:'Awaiting evidence assessment')
 if(a){
  for(const [key,anchor,label]of [['quota_supported','quota_anchor','Quota exhaustion'],['incident_supported','incident_anchor','Provider incident']]){
   const row=add(pane,'div','','criterion'),body=add(row,'div','')
   add(body,'p',label);add(body,'code',a.claims[anchor]||'No supporting anchor')
   add(row,'span',a.claims[key]?'Supported':'Not established','badge '+(a.claims[key]?'met':'unknown'))
  }
  add(pane,'p','Scope match: '+(a.claims.scope_matches?'yes':'not established')+' · '+a.reason)
  add(pane,'small','Assessment '+date(r.assessment.time)+' · Acknowledged '+(r.acknowledged_at?date(r.acknowledged_at):'not yet'))
 }
 const tabs=add(pane,'div','','tabs'),view=add(pane,'div','')
 for(const name of ['Documents','Receipt']){
  const b=add(tabs,'button',name)
  b.onclick=()=>{
   for(const n of tabs.children)n.classList.toggle('active',n===b)
   view.replaceChildren()
   if(name==='Receipt'){add(view,'pre',JSON.stringify(r,null,2)).id='codeview';return}
   const grid=add(view,'div','','sourcegrid')
   c.documents.forEach((d,i)=>{
    const col=add(grid,'div',''),h=add(col,'div','','sourcehead')
    add(h,'b',i?'Provider status':'Quota evidence')
    const link=add(h,'a','Public source');link.href=d.url;link.target='_blank';link.rel='noreferrer'
    add(col,'pre',d.text)
    const m=add(col,'div','','docmeta'),s=a?.snapshots[i]
    add(m,'div','Committed anchor: '+d.anchor)
    add(m,'div',s?s.state+' / HTTP '+s.status:'Not fetched by validators yet')
    if(s){add(m,'div','Expected SHA-256: '+s.expected);add(m,'div','Observed SHA-256: '+(s.observed||'unavailable'))}
   })
  }
 }
 tabs.firstChild.click()
}
async function list(focus=''){
 await check()
 const ids=JSON.parse(await read('recent',[BigInt(offset),12n]))
 const records=await Promise.all(ids.map(get))
 $('list').replaceChildren();$('metrics').replaceChildren()
 for(const [key,n]of Object.entries(summary(records))){
  const m=add($('metrics'),'div','','metric');add(m,'b',String(n));add(m,'small',labels[key]+' · page')
 }
 for(const r of records){
  const b=add($('list'),'button','','item');b.dataset.id=r.id
  add(b,'b',r.config.service)
  add(b,'span',labels[r.assessment?.result?.classification||'pending'],'badge '+(r.assessment?.result?.classification||'pending'))
  add(b,'small',r.state+' · '+date(r.config.created_at))
  b.onclick=()=>guard(()=>detail(r.id))
 }
 $('page').textContent='Page '+(offset/12+1);$('prev').disabled=offset===0;$('next').disabled=ids.length<12
 if(focus||ids.length)await detail(focus||ids[0]);else $('detail').textContent='No finalized cases on this page.'
}
async function identity(){
 if(!client||!actor||Number(await wallet.request({method:'eth_chainId'}))!==61999||(await wallet.request({method:'eth_accounts'}))[0]?.toLowerCase()!==actor)throw Error('Connect the selected wallet to Studionet.')
}
$('provider').onchange=()=>{actor=client=wallet=null;$('account').textContent='Connect'}
$('connect').onclick=()=>guard(async()=>{
 const p=$('provider').value==='okx'?window.okxwallet:window.ethereum
 if(!p?.request)throw Error('Selected wallet unavailable.')
 const [a]=await p.request({method:'eth_requestAccounts'})
 if(Number(await p.request({method:'eth_chainId'}))!==61999){
  try{await p.request({method:'wallet_switchEthereumChain',params:[{chainId:'0xf22f'}]})}
  catch(e){
   if(e.code!==4902)throw e
   await p.request({method:'wallet_addEthereumChain',params:[{chainId:'0xf22f',chainName:'GenLayer Studionet',nativeCurrency:{name:'Test GEN',symbol:'GEN',decimals:18},rpcUrls:[studionet.rpcUrls.default.http[0]]}]})
  }
 }
 actor=a.toLowerCase();wallet=p;client=createClient({chain:studionet,provider:p,account:actor})
 await identity();$('account').textContent=a.slice(0,6)+'...'+a.slice(-4);show('Connected to Studionet.')
 if(selected)await detail(selected)
})
function track(p){$('tx').hidden=$('resume').hidden=false;$('tx').href='https://explorer-studio.genlayer.com/tx/'+p.tx}
async function finish(p){
 if(p.address!==address)throw Error('Pending contract mismatch.')
 track(p);show('Awaiting finalized execution: '+p.tx)
 const tx=await reader.waitForTransactionReceipt({hash:p.tx,waitUntil:'finalized',fullTransaction:true,retries:80,interval:8000})
 try{finalized(tx,p)}catch(e){
  if(tx.statusName==='FINALIZED'){localStorage.removeItem(pending);$('resume').hidden=true}
  throw e
 }
 await checkRecord(p,await get(p.id))
 localStorage.removeItem(pending);$('resume').hidden=true;$('editor').close()
 offset=0;await list(p.id);show('Finalized execution and specific case state verified.')
}
async function send(method,args,id){
 if(localStorage.getItem(pending))throw Error('Check the pending transaction first.')
 await check();await identity()
 const req={address,functionName:method,args,value:0n},fees=await client.estimateTransactionFeesForWrite(req)
 if(!confirm(method+'\nAccount: '+actor+'\nContract: '+address+'\nEstimated fee: '+formatEther(BigInt(fees.feeValue))+' test GEN. No transfer. All submitted content is public.'))return
 await identity()
 const tx=await client.writeContract({...req,fees:{feeValue:fees.feeValue,distribution:fees.distribution,messageAllocations:fees.messageAllocations}})
 const p={actor,address,tx,method,args,id};localStorage.setItem(pending,JSON.stringify(p));await finish(p)
}
function populate(m){
 for(const k of ['service','endpoint','reviewer','observation'])$(k).value=m[k]
 $('start').value=inputTime(m.start);$('end').value=inputTime(m.end)
 $('httpstatus').value=m.http_status;$('hours').value=m.review_seconds/3600
 for(const [i,prefix]of ['quota','status'].entries()){
  $(prefix+'url').value=m.documents[i].url;$(i?'statusdoc':'quota').value=m.documents[i].text;$(prefix+'anchor').value=m.documents[i].anchor
 }
}
async function edit(r=null){
 await check();await identity();revision=r
 $('editorheading').textContent=r?'Revise evidence':'File case'
 $('parent').value=r?r.id:'-'
 for(const k of ['service','endpoint','start','end','reviewer'])$(k).readOnly=Boolean(r)
 $('fixture').disabled=Boolean(r)
 if(r)populate({...r.config,review_seconds:86400})
 $('editor').showModal()
}
$('new').onclick=()=>guard(()=>edit())
$('cancel').onclick=()=>$('editor').close()
$('fixture').onclick=()=>guard(async()=>populate(await(await fetch('./fixture.json')).json()))
$('compose').onsubmit=e=>{
 e.preventDefault();guard(async()=>{
  await identity()
  const m={service:$('service').value,endpoint:$('endpoint').value,start:Date.parse($('start').value+'Z')/1000,end:Date.parse($('end').value+'Z')/1000,http_status:Number($('httpstatus').value),observation:$('observation').value,reviewer:$('reviewer').value.toLowerCase(),review_seconds:Number($('hours').value)*3600,documents:[{kind:'quota',url:$('quotaurl').value,text:$('quota').value,anchor:$('quotaanchor').value},{kind:'status',url:$('statusurl').value,text:$('statusdoc').value,anchor:$('statusanchor').value}]}
  if(m.documents.some(d=>utf8(d.text).length>6000))throw Error('Each complete source must be at most 6,000 UTF-8 bytes.')
  const token=crypto.randomUUID()
  await send('file_case',[JSON.stringify(m),token,$('parent').value],await caseId(actor,token))
 })
}
$('resume').onclick=()=>guard(()=>finish(JSON.parse(localStorage.getItem(pending))))
$('refresh').onclick=()=>guard(()=>list(selected))
$('prev').onclick=()=>guard(()=>{offset=Math.max(0,offset-12);return list()})
$('next').onclick=()=>guard(()=>{offset+=12;return list()})
await guard(async()=>{
 const saved=localStorage.getItem(pending);if(saved)track(JSON.parse(saved))
 await list(/^#[0-9a-f]{64}$/.test(location.hash)?location.hash.slice(1):'')
 show(saved?'Pending transaction: check finality.':'Finalized documentary reviews · Studionet')
})
