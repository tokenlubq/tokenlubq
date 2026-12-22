// SPDX-License-Identifier: MIT
const assert=require('node:assert/strict')
const P=require('./engine.js')()
const test=require('./test.js')
const sequence=require('./sequencer.js')
const verifySuite=require('./simulation.js')
if(process.argv.length>2){
  const f=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8'))
  const v=P.replay(f.market,f.at)
  assert.deepEqual(f,{version:'RECEIPT/1',at:f.at,market:f.market,K:v.K,tape:v.tape,pool:v.pool,accounts:v.accounts,final:v.final})
  console.log('Verified',f.market.t.id,v.tape.length,'fills at',new Date(f.at).toISOString())
}else{
  for(const line of test(P))console.log('✓',line)
  console.log(verifySuite(P,sequence))
}
