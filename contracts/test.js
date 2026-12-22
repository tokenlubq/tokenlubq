// SPDX-License-Identifier: MIT
function test(P){
  const ok=(b,m='校验失败')=>{if(!b)throw Error(m)}
  const reject=fn=>{let err=false;try{fn()}catch(e){err=true}ok(err,'预期应拒绝')}
  const results=[]
  function one(name,fn){fn();results.push(name)}
  let serial=0
  const terms={v:P.V,id:'case',maker:'founder',asset:'工坊',metric:'累计出货',scope:'全厂',unit:'台',source:'备案表',judges:['j1','j2','j3'],born:1,end:2000,until:2500,fee:10}
  const empty=()=>P.create(terms),view=(r,t=1000)=>P.replay(r,t),acct=(s,id)=>s.accounts.find(x=>x.id===id)
  const put=(r,w,op,args={},t=2)=>P.post(r,{id:'x'+(++serial),w,op,...args},t)
  const offer=(r,w='a')=>put(r,w,'offer',{k:P.units('1000')})
  const take=(r,w='b',dir='L')=>put(r,w,'take',{dir,target:view(r).quotes[0].id})
  const opened=()=>take(offer(empty()))
  const order=(r,w,side,p,q=1)=>put(r,w,'limit',{side,p,q})
  const vote=(r,w,v=3000,at=2000)=>put(r,w,'vote',{v:P.units(v,true),proof:'示例凭据'},at)
  const cancel=(r,w,target)=>put(r,w,'cancel',{target})
  one('无默认价格、冻结和撤单',()=>{
    const r=offer(empty()),s=view(r),a=acct(s,'a')
    ok(s.K===null&&!s.tape.length&&a.free.cash===44990&&s.pool===0&&s.accounts[0].cash===0)
    ok(acct(view(cancel(r,'a',s.quotes[0].id)),'a').free.cash===50000)
    ok(view(r,2000).phase==='done'&&view(r,2000).tape.length===0)
    reject(()=>take(r,'a'));reject(()=>cancel(r,'b',s.quotes[0].id));reject(()=>offer(r))
  })
  one('选边、竞争要约释放和发现费',()=>{
    const r=take(offer(offer(empty()),'c'),'b','S'),s=view(r)
    ok(s.K===10000000&&s.quotes.length===0&&s.pool===10000&&s.accounts[0].cash===20)
    ok(acct(s,'b').short===1&&acct(s,'a').long===1&&acct(s,'c').free.cash===50000)
    reject(()=>offer(r));reject(()=>order(r,'b','XL',4000));reject(()=>order(r,'a','BL',4500,80))
  })
  one('两个原对手平仓，无须第三人',()=>{
    let r=order(opened(),'b','XL',6000)
    ok(view(r).tape.length===1&&acct(view(r),'b').free.l===0)
    reject(()=>order(r,'b','BL',6000))
    r=order(r,'a','XS',6200)
    const s=view(r)
    ok(s.pool===0&&s.tape[1].p===6000&&acct(s,'b').realized===990&&acct(s,'a').realized===-1010&&s.accounts[0].cash===20)
  })
  one('先转手再到期，出现两份一致证据才兑付',()=>{
    let r=order(order(opened(),'b','XL',6000),'c','BL',6500)
    let s=view(r)
    ok(s.pool===10000&&acct(s,'b').realized===990&&acct(s,'c').cash===44000)
    reject(()=>vote(r,'j1',3000,1999));reject(()=>vote(r,'b'))
    r=vote(r,'j1');reject(()=>vote(r,'j1'));ok(view(r,2001).phase==='observe')
    r=vote(r,'j2',2500);ok(view(r,2001).phase==='observe')
    r=vote(r,'j3');s=view(r,2010)
    ok(s.pool===0&&s.final.p===7500&&acct(s,'a').realized===-2510&&acct(s,'c').realized===1500)
    reject(()=>vote(r,'j2'))
  })
  one('撤余量、差价释放和排序',()=>{
    let r=order(opened(),'d','BL',4000,3)
    r=order(r,'e','BL',5000,2);r=order(r,'f','BL',5000,1)
    r=order(r,'g','BS',3900,4)
    let s=view(r)
    ok(s.pool===50000&&s.tape.slice(1).map(t=>t.a).join()==='e,f,d'&&s.book[0].q===2)
    ok(acct(s,'g').cash===28960&&acct(s,'d').free.cash===37970)
    r=cancel(r,'d',s.book[0].id);ok(acct(view(r),'d').free.cash===45990)
  })
  one('合并赎回、空方转手与无结果兜底',()=>{
    const r=order(order(opened(),'a','XS',6200),'b','BS',6200)
    ok(view(r).tape[1].kind==='转手')
    const s=view(put(r,'b','join',{q:1}))
    ok(s.pool===0&&acct(s,'b').realized===1190)
    let x=order(order(opened(),'b','XL',6000),'c','BL',6100)
    x=order(x,'c','XL',6500)
    ok(!view(x,2000).book.length)
    ok(view(x,2500).final.p===5000&&acct(view(x,2500),'c').realized===-1000)
    reject(()=>vote(x,'j1',0,2500))
    ok(view(vote(vote(x,'j2',0),'j1',0),2200).final.p===0)
  })
  one('拒绝过时副本、重复计账、跨约和异常精度',()=>{
    let r=offer(empty()),a={id:'new',m:r.t.id,w:'b',op:'take',dir:'L',target:r.log[0].id}
    const packet={v:'INTENT/1',base:r,cmd:a}
    const s=P.receive(r,packet,4)
    ok(P.receive(s,packet,8)===s)
    reject(()=>P.receive(s,{...packet,cmd:{...a,dir:'S'}},8))
    reject(()=>P.receive(offer(r,'d'),packet,8))
    reject(()=>P.receive(r,{...packet,cmd:{...a,m:'other'}},8))
    reject(()=>P.post(r,a,2000));reject(()=>P.units('1.00001'));reject(()=>P.units('0'))
    reject(()=>order(s,'c','BL',0));reject(()=>order(s,'c','BS',4000,-1))
    reject(()=>P.create({...terms,judges:['a','A','b']}))
    ok(P.payout(1000000000000000,1)===9999)
  })
  one('原生限价开市、同时挂单与保守取整',()=>{
    const seed=(r,w,k,dir)=>put(r,w,'offer',{k:P.units(k),dir})
    let r=seed(seed(empty(),'a',900,'L'),'b',1200,'S')
    ok(view(r).K===null&&view(r).quotes.length===2)
    reject(()=>take(r,'e','L'))
    r=seed(r,'c',1000,'L');r=seed(r,'d',1000,'L')
    const u=seed(r,'e',910,'S'),s=view(u)
    ok(s.K===P.units(1000)&&s.tape[0].a==='c'&&s.quotes.length===0&&acct(s,'e').short===1)
    ok(P.convert(P.units('1500'),s.K,'XL')===6000&&P.equivalent(s.K,6000)===1500)
    ok(P.convert(P.units('999'),s.K,'BL')===4997&&P.convert(P.units('999'),s.K,'XL')===4998)
    reject(()=>put(u,'d','limit',{p:6300,q:1,side:'XL',native:P.units('1500')}))
    reject(()=>P.convert(1,1e15,'BL'))
    const f=seed(seed(empty(),'c',1000,'S'),'b',1300,'L')
    ok(view(f).K===P.units(1000)&&acct(view(f),'b').long===1)
  })
  return results
}
if(typeof module==='object'&&module.exports)module.exports=test
