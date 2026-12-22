// SPDX-License-Identifier: MIT
async function testProtocol(P,doSeals=true){
  const passed=[]
  function ok(b){if(!b)throw Error('断言失败 '+passed.length)}
  async function test(n,f){await f();passed.push(n)}
  async function reject(f){let caught=false;try{await f()}catch{caught=true}ok(caught)}
  const terms={v:P.version,id:'one',ref:'t',name:'Sample',metric:'自定义指标',unit:'个',place:'全球',asof:'本期',digits:2,rule:'mid',mode:'local',created:100}
  const b=P.parse(terms,'A','A地','B','1.20 1\n1 2')
  const c=P.parse(terms,'C','B地','S','0.8 1\n0.9 1')
  const b2=P.parse(terms,'B','','B','1 1')
  const put=o=>({kind:'put',o,id:terms.id})
  const close={kind:'close',id:terms.id}
  const end=async orders=>{
    let r=P.open(terms)
    for(const o of orders)r=await P.add(r,put(o),101)
    return P.add(r,close,102)
  }
  await test('整数精度与越界',async()=>{
    ok(P.display(P.ticks('15.046',3),3)==='15.046')
    for(const s of ['1.234','9e9','-1','0','999999999999999'])await reject(()=>P.ticks(s,2))
    await reject(()=>P.parse(terms,'X','','S','1 1.2'))
  })
  await test('空轮、单边与不交叉',async()=>{
    ok(P.clear([],'mid').state==='empty')
    ok(P.clear([b],'mid').price===null&&P.clear([c],'mid').state==='noBid')
    const a=P.clear([b,{...c,levels:[[121,1]]}],'mid')
    ok(a.price===null&&a.gap===1&&!a.qty)
  })
  await test('边际区间、部分成交与按比例分配',async()=>{
    const r=P.clear([b,b2,c],'mid')
    ok(r.qty===2&&r.lo===90&&r.hi===100&&r.price===95)
    ok(r.orders.map(a=>a.fill).join()==='1,1,0,1,1')
    ok(P.clear([b,c],'range').price===null)
    const a=P.clear([{...b,levels:[[100,1]]},b2,{...c,levels:[[99,1]]}],'mid')
    ok(a.price===99&&a.orders[0].fill===1)
  })
  await test('代号去重、撤回、重挂与轮次隔离',async()=>{
    let r=await P.add(P.open(terms),put(b),101)
    await reject(()=>P.add(r,put({...c,who:'Ａ'}),102))
    await reject(()=>P.add(r,{...put(c),id:'other'},102))
    await reject(()=>P.add(r,put(c),99))
    r=await P.add(r,{id:'one',kind:'cancel',who:'a'},103)
    r=await P.add(r,put(b),104)
    ok((await P.replay(r)).live.size===1)
  })
  await test('封存、复算及错误回执',async()=>{
    const r=await end([c,b,b2])
    await reject(()=>P.add(r,put(b)))
    const receipt=await P.receipt(r)
    ok(await P.verify(receipt))
    receipt.result.qty+=1;await reject(()=>P.verify(receipt))
  })
  await test('1,296 组订单簿与逐价扫描相符',async()=>{
    for(let k=0;k<1296;k++){
      const list=[0,1,2,3].map(i=>({who:'p'+i,side:i<2?'B':'S',levels:[[1+Math.floor(k/6**i)%6,i%2+1]]}))
      const r=P.clear(list,'mid')
      const vol=p=>Math.min(...['B','S'].map(s=>list.reduce((a,o)=>a+(o.side===s&&(s==='B'?o.levels[0][0]>=p:o.levels[0][0]<=p)?o.levels[0][1]:0),0)))
      const all=[1,2,3,4,5,6],vs=all.map(vol)
      ok(r.qty===Math.max(...vs))
      if(r.qty)ok(r.lo===vs.indexOf(r.qty)+1&&r.hi===vs.lastIndexOf(r.qty)+1&&vol(r.price)===r.qty)
      for(const s of ['B','S'])ok(r.orders.filter(o=>o.side===s).reduce((a,o)=>a+o.fill,0)===r.qty)
      for(const o of r.orders)ok(o.fill>=0&&o.fill<=o.q&&(!o.fill||(o.side==='B'?o.p>=r.price:o.p<=r.price)))
    }
  })
  await test('地区、时间与区间的交集和最小距离',async()=>{
    const r=await end([b,b2,c])
    const second=async(p,q,id,place='乙地',digits=2)=>{
      let z=P.open({...terms,id,place,digits,asof:'下期'})
      if(p)for(const o of [{...b,levels:[[p,1]]},{...c,levels:[[q,1]]}])z=await P.add(z,{...put(o),id},101)
      return P.add(z,{...close,id},102)
    }
    const s=await second(120,105,'two')
    const d=await P.compare(r,s)
    ok(d.distance===5&&d.placeChanged&&d.timeChanged&&d.overlap===null)
    ok((await P.compare(s,r)).distance===-5)
    ok((await P.compare(r,await second(105,99,'3'))).overlap.join(',')==='99,100')
    ok((await P.compare(r,await second(0,0,'4'))).distance===null)
    await reject(()=>P.compare(r,r))
    await reject(async()=>P.compare(r,await second(120,110,'5','乙地',3)))
  })
  await test('外部通道默认关闭',async()=>ok(!P.external().enabled&&!P.external().orders))
  if(doSeals)await test('跨设备承诺、开封、缺席与篡改拒绝',async()=>{
    const t={...terms,mode:'sealed'},[i,j]=await P.seal(t,b),[k,l]=await P.seal(t,c)
    let r=P.open(t)
    r=await P.add(r,i,101);r=await P.add(r,k,102)
    await reject(()=>P.add(r,j,103))
    r=await P.add(r,{kind:'lock',id:t.id},104)
    await reject(()=>P.add(r,{...j,o:{...b,side:'S'}},105))
    r=await P.add(r,l,106)
    await reject(()=>P.add(r,close,107))
    const voided=await P.add(r,{kind:'void',id:t.id},108)
    ok((await P.receipt(voided)).result===null)
    r=await P.add(r,j,109);r=await P.add(r,close,110)
    const receipt=await P.receipt(r)
    ok(await P.verify(receipt)&&receipt.result.price===95)
    receipt.t.unit='changed';await reject(()=>P.verify(receipt))
  })
  return passed
}
if(typeof module==='object'&&module.exports)module.exports=testProtocol
