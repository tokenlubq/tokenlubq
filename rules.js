// SPDX-License-Identifier: MIT
// Openlot 1.0 | deterministic integer ledger. No network, storage, or wall clock.
function Openlot(){
  'use strict'
  const C=10000, GRANT=1000000, version='1.0'
  const check=(ok,msg)=>{if(!ok) throw Error(msg)}
  function int(x,a,b,msg='整数超出范围'){
    check(Number.isSafeInteger(x)&&x>=a&&x<=b,msg)
    return x
  }
  function str(x,n,optional=false){
    check(typeof x==='string'&&x.trim().length<=n&&(optional||x.trim())&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(x),'请检查文字是否完整或过长')
    return x.trim()
  }
  function spec(raw){
    const name=str(raw.name,48), unit=str(raw.unit,20), about=str(raw.about,300)
    const category=str(raw.category,20), link=str(raw.link||'',240,true)
    check(!link||/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?(?:[/?#][^\s<>"'\\]*)?$/i.test(link),'资料链接须以 https:// 开头')
    const k=raw.k
    check(Number.isFinite(k)&&k>=1e-6&&k<=1e12,'换算基准须在 0.000001 至 1 万亿之间')
    const rounds=int(raw.rounds,3,720,'总轮次须为 3 至 720')
    const seconds=int(raw.seconds,15,604800,'每轮须为 15 秒至 7 天')
    return {name,category,about,unit,k,link,rounds,seconds}
  }
  function tick(v,k){
    check(Number.isFinite(v)&&v>=k/9999&&v<=9999*k,'超出该合约的可报价区间')
    return Math.round(C*v/(v+k))
  }
  const value=(p,k)=>p==null?null:k*p/(C-p)
  const units=(side,p)=>side==='B'?p:C-p
  const cmp=(a,b)=>(a.side==='B'?b.p-a.p:a.p-b.p)||a.id-b.id
  function auction(book){
    const orders=book.map(o=>({...o,fill:0}))
    const bids=orders.filter(o=>o.side==='B').sort(cmp)
    const asks=orders.filter(o=>o.side==='S').sort(cmp)
    let i=0,j=0,qty=0,lo=null,hi=null
    while(i<bids.length&&j<asks.length){
      const b=bids[i],a=asks[j]
      if(b.p<a.p) break
      const n=Math.min(b.q-b.fill,a.q-a.fill)
      b.fill+=n
      a.fill+=n
      qty+=n
      lo=a.p
      hi=b.p
      if(b.fill===b.q)i++
      if(a.fill===a.q)j++
    }
    return {p:qty?Math.floor((lo+hi)/2):null,qty,lo,hi,orders}
  }
  function maturity(history){
    let prior=null, last=[]
    for(const h of history){
      if(h.p!=null)prior=h.p
      if(prior!==null)last.push(prior)
    }
    const a=last.slice(-3).sort((x,y)=>x-y)
    return a.length===3?a[1]:a.length===2?Math.floor((a[0]+a[1])/2):a[0]??null
  }
  function init(){return {version,users:[],markets:[]}}
  function join(s){
    const id=s.users.length+1
    int(id,1,100000)
    s.users.push({id,cash:GRANT})
    return id
  }
  function market(s,id){return s.markets[int(id,1,s.markets.length,'未找到合约')-1]}
  function user(s,id){return s.users[int(id,1,s.users.length,'请先领取模拟账户')-1]}
  const blank=()=>({q:0,basis:0,realized:0})
  const pos=(m,u)=>m.positions[u]||blank()
  // Only unmatched opening quantity needs new collateral.
  function reserve(position,orders){
    if(!orders.length)return 0
    const dir=orders[0].side==='B'?1:-1
    let left=Math.max(0,-position.q*dir),cost=0
    for(const o of [...orders].sort(cmp)){
      const exit=Math.min(o.q,left)
      left-=exit
      cost+=(o.q-exit)*units(o.side,o.p)
    }
    return cost
  }
  function locked(s,u,skip=0){
    let n=0
    for(const m of s.markets)if(m.id!==skip&&m.book.length)
      n+=reserve(pos(m,u),m.book.filter(o=>o.u===u))
    return n
  }
  function quote(position,mine,side,p,q){
    check(side==='B'||side==='S','未知方向')
    int(p,1,C-1,'档位须为 1 至 9999')
    int(q,1,100000,'每单限 1 至 100000 整份')
    check(mine.every(o=>o.side===side),'同轮同一账户仅能挂一个方向，请先撤单')
    const exit=Math.max(0,Math.min(q,(side==='B'?-1:1)*position.q-mine.reduce((v,o)=>v+o.q,0)))
    const delta=reserve(position,mine.concat({side,p,q,id:1e9}))-reserve(position,mine)
    return {exit,open:q-exit,delta}
  }
  function submit(s,u,a,now){
    const account=user(s,u)
    if(a.op==='new'){
      const data=spec(a.spec)
      check(s.markets.length<5000,'此实例已达市场容量')
      const id=s.markets.length+1
      s.markets.push({...data,id,creator:u,start:now,due:now+data.seconds*1000,
        history:[],book:[],positions:{},next:1,oi:0,last:null,done:false,settle:null})
      return id
    }
    const m=market(s,a.m)
    check(!m.done&&now<m.due&&a.round===m.history.length+1,'轮次已变，请刷新并重新确认')
    if(a.op==='cancel'){
      const n=m.book.findIndex(o=>o.id===a.id&&o.u===u)
      check(n>=0,'找不到可撤销的委托')
      m.book.splice(n,1)
    }else{
      check(a.op==='order','未知操作')
      const {side,p,q}=a
      const mine=m.book.filter(o=>o.u===u)
      check(mine.length<32&&m.book.length<5000,'每人每轮最多 32 档，每轮最多 5000 单')
      const {delta}=quote(pos(m,u),mine,side,p,q)
      check(delta<=account.cash-locked(s,u),'可用模拟金不足')
      m.book.push({id:m.next++,u,side,p,q})
    }
    return m.id
  }
  function trade(s,m,u,side,q,p){
    const a=user(s,u), z=m.positions[u]||(m.positions[u]=blank())
    const dir=side==='B'?1:-1, price=units(side,p)
    const closed=Math.min(q,Math.max(0,-dir*z.q)),opened=q-closed
    if(closed){
      const cost=closed===Math.abs(z.q)?z.basis:Number(BigInt(z.basis)*BigInt(closed)/BigInt(Math.abs(z.q)))
      const cash=closed*(C-price)
      z.realized+=cash-cost
      z.basis-=cost
      a.cash+=cash
    }
    z.q+=dir*q
    z.basis+=opened*price
    a.cash-=opened*price
  }
  function close(s,id,now){
    const m=market(s,id)
    check(!m.done&&now>=m.due,'尚未到本轮截止时间或已到期')
    const h={round:m.history.length+1,at:m.due,...auction(m.book)}
    for(const o of h.orders.filter(o=>o.fill>0).sort((a,b)=>a.side===b.side?cmp(a,b):a.side==='B'?-1:1))
      trade(s,m,o.u,o.side,o.fill,h.p)
    m.book=[]
    m.history.push(h)
    if(h.p!==null)m.last=h.p
    if(m.history.length>=m.rounds){
      m.done=true
      m.settle=maturity(m.history)
      for(const [u,z] of Object.entries(m.positions)){
        if(z.q)trade(s,m,+u,z.q>0?'S':'B',Math.abs(z.q),m.settle)
      }
    }else m.due+=m.seconds*1000
    m.oi=Object.values(m.positions).reduce((n,z)=>n+Math.max(0,z.q),0)
    return h
  }
  function advance(s,now){
    let n=0
    for(const m of s.markets)while(!m.done&&m.due<=now){close(s,m.id,now);n++}
    return n
  }
  function verify(s){
    let sum=0
    const held=s.users.map(()=>0)
    for(const m of s.markets){
      let net=0,oi=0
      for(const z of Object.values(m.positions)){
        net+=z.q
        oi+=Math.max(0,z.q)
        int(z.basis,0,C*Math.abs(z.q))
      }
      check(!net&&oi===m.oi&&(!m.done||!oi),'多空持仓不平衡')
      const groups={}
      for(const o of m.book)(groups[o.u]||(groups[o.u]=[])).push(o)
      for(const u of Object.keys(groups))held[u-1]+=reserve(pos(m,u),groups[u])
      sum+=C*oi
    }
    for(const a of s.users)sum+=int(a.cash,held[a.id-1],GRANT*s.users.length,'可用余额为负')
    check(sum===GRANT*s.users.length,'模拟金不守恒')
    return sum
  }
  function view(s,u){
    const cash=u?user(s,u).cash:0,held=u?locked(s,u):0
    return {version,u,cash,held,free:cash-held,markets:s.markets.map(m=>{
      const {book,positions,next,...pub}=m
      return {...pub,mine:book.filter(o=>o.u===u),z:pos(m,u)}
    })}
  }
  return {version,C,GRANT,init,join,submit,auction,close,advance,view,verify,quote,reserve,
    market,tick,value,maturity,spec,units}
}
if(typeof module!=='undefined')module.exports=Openlot
