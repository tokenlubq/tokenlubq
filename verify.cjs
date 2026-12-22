// SPDX-License-Identifier: MIT
// Recompute disclosed orders, fills and settlement without contacting a server.
'use strict'
const E=require('./rules.js')()
function replay(t){
  function check(x){if(!x)throw Error('Invalid receipt')}
  const terms=E.spec(t.terms)
  check(t.version===E.version&&Array.isArray(t.history)&&t.history.length<=terms.rounds)
  check(Number.isSafeInteger(t.start)&&t.start>=0)
  let seq=0,total=0
  t.history.forEach((h,i)=>{
    check(h.round===i+1&&h.at===t.start+terms.seconds*1000*h.round)
    const sides=new Map()
    check(Array.isArray(h.orders)&&h.orders.length<=5000)
    for(const o of h.orders){
      check(Number.isSafeInteger(o.u)&&o.u>0&&Number.isSafeInteger(o.id)&&o.id>seq)
      seq=o.id
      check(Number.isSafeInteger(o.p)&&o.p>0&&o.p<E.C)
      check(Number.isSafeInteger(o.q)&&o.q>0&&o.q<=100000)
      const prior=sides.get(o.u)||{side:o.side,count:0}
      check(['B','S'].includes(o.side)&&o.side===prior.side&&++prior.count<=32)
      sides.set(o.u,prior)
    }
    const result=E.auction(h.orders)
    for(const k of ['p','lo','hi','qty'])check(result[k]===h[k])
    result.orders.forEach((o,j)=>check(o.fill===h.orders[j].fill))
    total+=h.qty
  })
  check((t.history.length===terms.rounds)===t.done)
  check((t.done?E.maturity(t.history):null)===t.settle)
  return {rounds:t.history.length,volume:total,settlementTick:t.settle}
}
if(require.main===module){
  const file=process.argv[2]
  if(!file)throw Error('node verify.cjs openlot-1.json')
  console.log(replay(JSON.parse(require('node:fs').readFileSync(file,'utf8'))))
}
module.exports=replay
