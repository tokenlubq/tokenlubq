// SPDX-License-Identifier: MIT
// Autonomous Price Discovery v0.1. Positive integer ticks, no custody or delivery.
function Discovery(cryptoAPI=globalThis.crypto){
  const version='APD/0.1'
  const check=(ok,why)=>{if(!ok)throw Error(why)}
  function text(v,n=80,empty=false){
    check(typeof v==='string'&&(empty||v.trim())&&v.length<=n&&!/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(v),'请检查文字长度或空白字段')
    return v.trim()
  }
  function num(v,min=1,max=1e14){
    check(Number.isSafeInteger(v)&&v>=min&&v<=max,'数量、时间或报价超出允许范围')
    return v
  }
  function ticks(input,digits){
    num(digits,0,6)
    const match=/^(\d{1,15})(?:\.(\d{1,6}))?$/.exec(String(input).trim())
    check(match&&(match[2]||'').length<=digits,'请用正数，最多 '+digits+' 位小数，不要写千分位或单位')
    return num(Number(match[1]+(match[2]||'').padEnd(digits,'0')))
  }
  function display(t,d){
    if(t==null)return '—'
    const a=String(num(t)).padStart(d+1,'0')
    if(!d)return a
    return (a.slice(0,-d)+'.'+a.slice(-d)).replace(/0+$/,'').replace(/\.$/,'')
  }
  function spec(t){
    check(t&&t.v===version,'不匹配的协议版本')
    check(['range','mid'].includes(t.rule)&&['local','sealed'].includes(t.mode),'未知的出清或收单方式')
    return {v:version,id:text(t.id),ref:text(t.ref,120),name:text(t.name,150),metric:text(t.metric,180),unit:text(t.unit,36),place:text(t.place,48),asof:text(t.asof,60),digits:num(t.digits,0,6),rule:t.rule,mode:t.mode,created:num(t.created,0,8e15),prev:text(t.prev||'',80,true)}
  }
  function open(t){return {t:spec(t),events:[]}}
  function book(o){
    const who=text(o.who,40).normalize('NFKC').toLowerCase().trim()
    check(who&&['B','S'].includes(o.side)&&Array.isArray(o.levels)&&o.levels.length>0&&o.levels.length<=16,'每人限一个方向，1 至 16 档')
    const merged=new Map()
    for(const [p,q] of o.levels){
      num(p);num(q,1,1000000)
      merged.set(p,num((merged.get(p)||0)+q,1,1000000))
    }
    return {who,region:text(o.region||'',48,true),side:o.side,levels:Array.from(merged).sort((a,b)=>a[0]-b[0])}
  }
  function parse(t,who,region,side,lines){
    const levels=lines.trim().split(/\n|;|；/).map(line=>{
      const parts=line.trim().split(/[\s,，×*]+/)
      check(parts.length<=2&&(!parts[1]||/^\d+$/.test(parts[1])),'每行写一个价格和整份数量，用空格隔开')
      return [ticks(parts[0],t.digits),parts.length===2?+parts[1]:1]
    })
    return book({who,region,side,levels})
  }
  // Give each marginal price level its pro-rata shares, then largest remainders.
  function allocate(orders,qty){
    for(let i=0;i<orders.length&&qty>0;){
      let j=i+1
      while(j<orders.length&&orders[j].p===orders[i].p)j++
      const g=orders.slice(i,j),total=g.reduce((a,o)=>a+o.q,0),take=Math.min(total,qty)
      let extra=take
      for(const a of g){a.fill=Math.floor(a.q*take/total);extra-=a.fill}
      g.sort((a,b)=>(b.q*take%total)-(a.q*take%total)||a.seq-b.seq)
      for(let k=0;k<extra;k++)g[k].fill++
      qty-=take;i=j
    }
  }
  function clear(list,rule){
    check(['mid','range'].includes(rule)&&list.length<=256,'规则或人数不符')
    const bids=[],asks=[],ids=new Set()
    list.forEach((order,i)=>{
      const {who,region,side,levels}=book(order)
      check(!ids.has(who),'同一代号每轮只能有一笔有效提交');ids.add(who)
      for(const [p,q] of levels)(side==='B'?bids:asks).push({seq:i+1,who,region,side,p,q,fill:0})
    })
    bids.sort((a,b)=>b.p-a.p||a.seq-b.seq)
    asks.sort((a,b)=>a.p-b.p||a.seq-b.seq)
    let i=0,j=0,x=0,y=0,qty=0,lo=null,hi=null
    while(i<bids.length&&j<asks.length&&bids[i].p>=asks[j].p){
      const b=bids[i],s=asks[j],take=Math.min(b.q-x,s.q-y)
      hi=b.p;lo=s.p;qty+=take;x+=take;y+=take
      if(x===b.q){x=0;i++}
      if(y===s.q){y=0;j++}
    }
    allocate(bids,qty);allocate(asks,qty)
    const state=qty?'cross':!list.length?'empty':!bids.length?'noBid':!asks.length?'noAsk':'apart'
    const price=qty&&rule==='mid'?lo+Math.floor((hi-lo)/2):null
    const gap=state==='apart'?asks[0].p-bids[0].p:null
    return {state,lo,hi,qty,price,gap,people:ids.size,orders:[...bids,...asks]}
  }
  const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
  async function digest(t,o,salt){
    check(cryptoAPI?.subtle&&/^[\da-f]{48}$/.test(salt),'密封模式需支持 Web Crypto 的浏览器及完整开封码')
    const msg=JSON.stringify([spec(t),book(o),salt])
    return hex(new Uint8Array(await cryptoAPI.subtle.digest('SHA-256',new TextEncoder().encode(msg))))
  }
  async function seal(t,input){
    check(t.mode==='sealed'&&cryptoAPI?.getRandomValues,'本轮不支持密封报价或环境不可用')
    const salt=hex(cryptoAPI.getRandomValues(new Uint8Array(24))),o=book(input)
    const hash=await digest(t,o,salt)
    return [{kind:'commit',id:t.id,who:o.who,hash},{kind:'reveal',id:t.id,o,salt}]
  }
  // All durable events are replayed in receive order. The host chooses when to close.
  async function replay(r){
    const t=spec(r.t)
    check(Array.isArray(r.events)&&r.events.length<=800,'记录过长')
    const live=new Map(),sealed=t.mode==='sealed'
    let submitted=0,phase='open',last=t.created,result=null
    for(const a of r.events){
      check(a.id===t.id,'这份记录来自另一轮')
      last=num(a.at,last,8e15)
      if(['put','commit','cancel'].includes(a.kind))check(++submitted<=540,'本轮委托事件已满')
      check(phase!=='done'&&phase!=='void','本轮已结束')
      if(a.kind==='lock'){
        check(sealed&&phase==='open'&&live.size>0,'尚无有效承诺或已经封盘')
        phase='locked'
      }else if(a.kind==='reveal'){
        check(phase==='locked','请先封盘')
        const o=book(a.o),e=live.get(o.who)
        check(e&&!e.o&&e.hash===await digest(t,o,a.salt),'开封码与提交不符，或已经开封')
        e.o=o
      }else if(a.kind==='close'){
        check(phase===(sealed?'locked':'open'),'请先封盘')
        const orders=Array.from(live.values(),x=>x.o)
        check(orders.every(Boolean),'仍有未开封报价，无法选择性出清')
        result=clear(orders,t.rule);phase='done'
      }else if(a.kind==='void'){
        check(sealed&&phase==='locked'&&Array.from(live.values()).some(x=>!x.o),'仅缺席开封时可作废')
        phase='void'
      }else{
        check(phase==='open','本轮已封盘')
        if(a.kind==='cancel'){check(live.delete(text(a.who,40)),'找不到该有效报价');continue}
        check(live.size<256,'每轮最多 256 人')
        if(a.kind==='commit'){
          const id=text(a.who,40).normalize('NFKC').toLowerCase().trim()
          check(sealed&&!live.has(id)&&/^[0-9a-f]{64}$/.test(a.hash),'承诺重复或格式错误')
          live.set(id,{hash:a.hash})
        }else{
          check(a.kind==='put'&&!sealed,'本轮只收承诺码')
          const o=book(a.o)
          check(!live.has(o.who),'此代号已有报价，调整前请先撤回')
          live.set(o.who,{o})
        }
      }
    }
    return {phase,live,result,last}
  }
  async function add(r,a,at=Date.now()){
    if(['cancel','put','commit'].includes(a.kind))check(r.events.length<540,'本轮委托事件已满，请结束本轮')
    const next={t:spec(r.t),events:r.events.concat({...a,at})}
    await replay(next)
    return next
  }
  async function receipt(r){
    const {result,phase}=await replay(r)
    check(['done','void'].includes(phase),'尚未结束')
    return {t:spec(r.t),events:r.events,phase,result}
  }
  async function verify(x){
    check(JSON.stringify(await receipt(x))===JSON.stringify(x),'回执不一致，请核对规则、顺序和分配')
    return true
  }
  // Distance between maximum-volume intervals, in the CURRENT round's direction.
  // Equal tick size required. No interpolation or use of a midpoint.
  function contrast(a,b){
    const x=spec(a.t),y=spec(b.t)
    check(x.id!==y.id&&['ref','metric','unit','digits'].every(k=>x[k]===y[k]),'只能对照同一对象、口径、单位、精度的不同轮次')
    const wrap={from:x.id,to:y.id,placeChanged:x.place!==y.place,timeChanged:x.asof!==y.asof}
    if(!a.res?.qty||!b.res?.qty)return {...wrap,distance:null,overlap:null}
    const lo=Math.max(a.res.lo,b.res.lo),hi=Math.min(a.res.hi,b.res.hi)
    return {...wrap,distance:lo<=hi?0:b.res.lo>a.res.hi?lo-hi:hi-lo,overlap:lo<=hi?[lo,hi]:null}
  }
  async function compare(first,second){
    const x=await replay(first),y=await replay(second)
    check(['done','void'].includes(x.phase)&&['done','void'].includes(y.phase),'请先结束两轮询价')
    return contrast({t:first.t,res:x.result},{t:second.t,res:y.result})
  }
  // Explicitly separate native and external books. No implicit fallback or auto-orders.
  function external(adapter,terms){
    if(!adapter)return Object.freeze({name:'AZverse',enabled:false,orders:false})
    check(typeof adapter.describe==='function','缺少市场映射')
    return adapter.describe(spec(terms))
  }
  return Object.freeze({version,spec,open,parse,ticks,display,book,clear,seal,replay,add,receipt,verify,compare,contrast,external})
}
if(typeof module==='object'&&module.exports)module.exports=Discovery
