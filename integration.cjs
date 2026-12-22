// SPDX-License-Identifier: MIT
'use strict'
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {service}=require('./server.cjs')
const rules=require('./rules.js')()
console.log(require('./test.js')(rules,true))
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'openlot-'))
const file=path.join(dir,'state.json')
try{
  let now=100000, market=service(file,()=>now)
  const call=(key,cmd)=>market.run(key,cmd).result
  const join=()=>market.run('',{op:'join'}).cookie
  const check=x=>{if(!x)throw Error('integration assertion failed')}
  const reject=fn=>{let failed=false;try{fn()}catch(_){failed=true}check(failed)}
  const a=join(),b=join(),c=join()
  const spec={name:'New',category:'other',unit:'USD',k:100,about:'Example only',rounds:3,seconds:15}
  check(call(a,{op:'new',spec,nonce:0}).id===1)
  const order={op:'order',m:1,round:1,side:'B',p:5000,q:1,nonce:0,u:2}
  reject(()=>call('',order))
  call(b,order)
  reject(()=>call(b,order))
  check(!call(a).markets[0].mine.length)
  reject(()=>call(c,{op:'cancel',m:1,round:1,id:1,nonce:0}))
  call(c,{...order,side:'S'})
  now+=15000
  const v=call('')
  check(v.markets[0].history[0].qty===1&&v.markets[0].oi===1)
  check(!call(a).markets[0].z.q&&call(b).markets[0].z.q===1&&call(c).markets[0].z.q===-1)
  reject(()=>call(b,{...order,nonce:1}))
  now+=30000
  market=service(file,()=>now)
  check(call(a).markets[0].done&&call(b).cash===rules.GRANT&&call(c).cash===rules.GRANT)
  console.log('PASS: independent sessions, isolation, duplicate, ownership, rollover, restart, maturity.')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
