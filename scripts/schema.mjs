import{readFileSync}from'node:fs'
import{createClient}from'genlayer-js'
import{studionet}from'genlayer-js/chains'
console.log(JSON.stringify(await createClient({chain:studionet}).getContractSchemaForCode(new TextEncoder().encode(readFileSync('contracts/rpc_cause.py','utf8'))),null,2))
