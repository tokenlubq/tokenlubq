// SPDX-License-Identifier: MIT
function verifySuite(P,Sequencer){
  const ok=(x,why='断言失败')=>{if(!x)throw Error(why)}
  const expectError=fn=>{let yes=false;try{fn()}catch{yes=true}ok(yes)}
  let disk=null,fail=false
  const write=d=>{if(fail)throw Error('模拟写入失败');disk=JSON.parse(JSON.stringify(d))}
  const room=Sequencer(P,null,write)
  const now=Date.now()-10000
  const terms={v:P.V,id:'test',maker:'owner',asset:'示例',scope:'本地',metric:'交付量',unit:'台',judges:['j1','j2','j3'],born:now,end:now+100000,until:now+200000,fee:10,source:'测试单据'}
  const tokens={owner:'session0',a:'session1',b:'session2',c:'session3'}
  for(const [w,token] of Object.entries(tokens))room.register(token,w)
  expectError(()=>room.register('session4','A'))
  const send=(w,b)=>room.submit(tokens[w],b,now)
  let z=send('owner',{action:'create',t:terms})
  const first={action:'post',seq:0,head:'',cmd:{w:'a',m:'test',op:'offer',id:'1',k:P.units(1000)}}
  expectError(()=>send('b',first))
  fail=true;expectError(()=>send('a',first));fail=false
  ok(room.read(tokens.a).markets[0].log.length===0)
  z=send('a',first)
  const accept=w=>({action:'post',seq:1,head:'1',cmd:{id:'next'+w,op:'take',w,m:'test',dir:'L',target:'1'}})
  z=send('b',accept('b'));expectError(()=>send('c',accept('c')))
  ok(send('b',accept('b')).rev===z.rev)
  const reopened=Sequencer(P,disk,write)
  const snapshot=reopened.read(tokens.b)
  ok(!JSON.stringify(snapshot).includes('session'))
  ok(!reopened.read('outsider').markets)
  ok(P.replay(snapshot.markets[0]).pool===10000)
  let x=2718281;const rng=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x%n}
  let n=0,success=0,trade=0
  for(let j=0;j<25;j++){
    let r=snapshot.markets[0]
    for(let i=0;i<100;i++){
      const s=P.replay(r,now)
      const w='p'+rng(14)
      const a=s.accounts.find(y=>y.id===w)
      let side=rng(101)<50?'BL':'BS'
      if(a&&a.free.l&&rng(101)<45)side='XL'
      else if(a&&a.free.s&&rng(101)<45)side='XS'
      const p=1+rng(9999),q=1+rng(3)
      let e={op:'limit',w,id:'s'+i,side,p,q}
      if(s.book.length&&i%5===0){
        const o=s.book[rng(s.book.length)]
        e={op:'cancel',w:o.w,id:'x'+i,target:o.id}
      }
      n++
      try{r=P.post(r,e,now);success++}
      catch(err){if(!/与自己的挂单|余额或可卖/.test(err.message))throw err}
      const after=P.replay(r,now)
      ok(after.pool===after.accounts.reduce((sum,z)=>sum+z.long,0)*P.D)
      const bids=after.book.filter(o=>P.bid(o.side)),asks=after.book.filter(o=>!P.bid(o.side))
      ok(!bids.some(b=>asks.some(a=>b.p>=a.p)))
      ok(after.accounts.reduce((sum,a)=>sum+a.cash-a.seed,after.pool)===0)
    }
    const final=P.replay(r,terms.until)
    trade+=final.tape.length
    ok(!final.pool&&!final.book.length&&final.accounts.reduce((z,a)=>z+a.realized,0)===0)
  }
  return {n,success,trade,rooms:25}
}
if(typeof module==='object'&&module.exports)module.exports=verifySuite
