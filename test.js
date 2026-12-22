// SPDX-License-Identifier: MIT
function suite(E,stress){
  'use strict'
  const passed=[]
  function test(name,fn){fn();passed.push(name)}
  function ok(x){if(!x)throw Error('assertion failed: '+passed.length)}
  function fails(fn){let hit=false;try{fn()}catch(_){hit=true}ok(hit)}
  let s,m
  const spec={name:'X',unit:'M',category:'企业',about:'完全摊薄估值',k:100,seconds:60,rounds:6}
  const fresh=()=>{
    s=E.init()
    for(let i=0;i<4;i++)E.join(s)
    E.submit(s,1,{op:'new',spec},0)
    m=s.markets[0]
  }
  const send=(u,side,p,q=1)=>E.submit(s,u,{op:'order',m:1,round:m.history.length+1,side,p,q},m.due-1)
  const revoke=(u,id)=>E.submit(s,u,{op:'cancel',m:1,round:m.history.length+1,id},m.due-1)
  const end=()=>{const h=E.close(s,1,m.due);E.verify(s);return h}
  const seat=u=>E.view(s,u)
  test('创建零持仓与空轮',()=>{
    fresh()
    ok(!m.oi&&m.last===null&&seat(1).cash===E.GRANT)
    E.advance(s,360000)
    ok(m.done&&m.settle===null&&m.history.length===6)
  })
  test('换算边界与精度',()=>{
    ok(E.tick(100,100)===5000&&E.value(6000,100)===150)
    for(const p of [1,2,51,5000,9999])ok(E.tick(E.value(p,10),10)===p)
    fails(()=>E.tick(1e10,1))
    fails(()=>E.spec({...spec,link:'javascript:alert(1)'}))
    fails(()=>E.spec({...spec,k:0}))
  })
  test('限额、截止与身份校验',()=>{
    fresh()
    for(const args of [[1,'S',1,1000],[1,'S',10000],[1,'B',0],[2,'B',1,0],[1,'S',1,1.5],[0,'B',100],[1,'Z',50]])fails(()=>send(...args))
    fails(()=>E.submit(s,1,{op:'order',m:1,round:1,side:'B',p:1,q:1},m.due))
    fails(()=>E.close(s,1,m.due-1))
    ok(!m.book.length)
  })
  test('报价隔离、取消与解冻',()=>{
    fresh();send(1,'B',5100,20)
    ok(seat(1).held===102000&&!seat(2).markets[0].mine.length&&!('book' in seat(0).markets[0]))
    fails(()=>revoke(2,1));fails(()=>send(1,'S',5200))
    revoke(1,1);ok(seat(1).held===0)
    send(1,'B',1);send(2,'S',2);ok(end().p===null&&seat(2).free===E.GRANT)
  })
  test('优价、同价顺序、部分成交与统一价',()=>{
    fresh()
    send(1,'B',5501,5);send(2,'B',5501,6);send(3,'S',5000,7);send(4,'B',7000)
    const r=end()
    ok(r.qty===7&&r.p===5250&&r.orders.map(o=>o.fill).join()==='5,1,7,1'&&m.oi===7)
    ok(!seat(2).held&&seat(2).cash===E.GRANT-5250)
  })
  test('三人接力，盈亏来自价格变化',()=>{
    fresh()
    send(1,'B',5000);send(2,'S',5000);end()
    send(1,'S',6000);send(3,'B',6000);end()
    ok(seat(1).cash===E.GRANT+1000&&m.oi===1)
    send(2,'B',6000);send(3,'S',6000);end()
    ok(seat(2).cash===E.GRANT-1000&&!m.oi&&seat(3).cash===E.GRANT)
  })
  test('多档平仓不重复抵扣，可用余额为零仍能退出',()=>{
    fresh()
    send(1,'B',5000,200);send(2,'S',5000,200);end()
    send(1,'S',6000,100);send(1,'S',6100,100)
    fails(()=>send(1,'S',5000))
    send(2,'B',7000,200);end()
    ok(!m.oi&&seat(1).free===1310000)
  })
  test('跨市冻结与反向开仓',()=>{
    fresh();E.submit(s,2,{op:'new',spec},0)
    send(1,'B',5000,200)
    fails(()=>E.submit(s,1,{op:'order',m:2,round:1,p:1,q:1,side:'B'},1))
    send(2,'S',5000);end()
    send(2,'B',6000,4);send(1,'S',6000,4);end()
    ok(m.positions[1].q===-3&&m.positions[1].realized===1000)
  })
  test('到期中位数、空轮与结算后守恒',()=>{
    fresh()
    end();end();end()
    send(1,'B',4000);send(2,'S',4000);end()
    end()
    send(3,'B',9000);send(4,'S',9000);end()
    ok(m.settle===4000&&m.done&&seat(3).cash===E.GRANT-5000&&seat(4).cash===E.GRANT+5000)
    ok(E.maturity([{p:null},{p:1},{p:4}])===2)
    fails(()=>send(1,'B',1))
  })
  test('逐档穷举验证最大可成交量',()=>{
    for(let a=1;a<7;a++)for(let b=1;b<7;b++)for(let c=1;c<7;c++)for(let d=1;d<7;d++){
      const book=[a,b,c,d].map((p,id)=>({id,p,q:id%2+1,side:id<2?'B':'S'}))
      const h=E.auction(book)
      const vol=x=>Math.min((a>=x?1:0)+(b>=x?2:0),(c<=x?1:0)+(d<=x?2:0))
      ok(h.qty===Math.max(...[1,2,3,4,5,6].map(vol))&&(!h.qty||vol(h.p)===h.qty))
    }
  })
  if(stress)test('2000 轮随机撮合与逐户损益核验',()=>{
    let seed=3571
    const rand=n=>(seed=seed*16807%2147483647)%n
    for(let k=0;k<100;k++){
      fresh();m.rounds=20
      for(let t=0;t<20;t++){
        for(let i=1;i<=4;i++){
          const dir=rand(2)?'B':'S'
          for(let j=0;j<4;j++){
            try{send(i,dir,1+rand(9999),1+rand(16))}
            catch(e){if(e.message!=='可用模拟金不足')throw e}
          }
        }
        if(m.book.length&&rand(2)){const o=m.book[rand(m.book.length)];revoke(o.u,o.id)}
        end()
        for(const a of s.users){
          const z=m.positions[a.id]
          ok(a.cash+(z?.basis||0)===E.GRANT+(z?.realized||0))
        }
      }
    }
  })
  return passed
}
if(typeof module!=='undefined')module.exports=suite
