// SPDX-License-Identifier: MIT
// APD 0.2 · one contract, one event log, integer sandbox credits.
function Exchange(){
  'use strict'
  const V='APD/0.2',D=10000,M=5000,grant=50000,DAY=86400000
  const check=(b,m)=>{if(!b)throw Error(m)}
  const I=(x,a=1,b=1e12)=>{check(Number.isSafeInteger(x)&&x>=a&&x<=b,'数值或精度超出规则');return x}
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  function str(v,n=120,blank=false){
    check(typeof v==='string'&&(blank||v.trim())&&v.length<=n&&!/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(v),'请补全条款，去掉换行或缩短文字')
    return v.trim()
  }
  const nick=s=>str(str(s,32).normalize('NFKC').trim().toLowerCase(),32)
  const time=(t,low=0)=>I(t,low,8e15)
  function units(text,zero=false){
    const m=/^(\d{1,12})(?:\.(\d{1,4}))?$/.exec(String(text).trim())
    check(m,'用非负数字填写，最多 4 位小数')
    return I(Number(m[1]+(m[2]||'').padEnd(4,'0')),zero?0:1,1e15)
  }
  function spec(t){
    check(t?.v===V&&Array.isArray(t.judges)&&t.judges.length===3,'协议或核验人数量不符')
    const maker=nick(t.maker),judges=t.judges.map(nick)
    check(new Set([maker,...judges]).size===4,'发起人和三名核验人要用四个不同代号')
    const born=time(t.born),end=time(t.end,born+1),until=time(t.until,end+1)
    return {v:V,id:str(t.id,80),maker,ref:str(t.ref||'',120,true),asset:str(t.asset,150),
      metric:str(t.metric,200),unit:str(t.unit,30),scope:str(t.scope,80),source:str(t.source,450),
      judges,born,end,until,fee:I(t.fee,0,100),parent:str(t.parent||'',80,true)}
  }
  const create=t=>({t:spec(t),log:[]})
  const L=x=>x==='BL'||x==='XL'
  const buy=x=>x==='BL'||x==='BS'
  const bid=x=>x==='BL'||x==='XS'
  const cost=(side,p)=>L(side)?p:D-p
  const sideKey=x=>L(x)?'L':'S'
  const total=lots=>lots.reduce((a,x)=>a+x.q,0)
  const payout=(v,K)=>Number(BigInt(D)*BigInt(v)/(BigInt(K)+BigInt(v)))
  // Use integer math. Round a bid down and an ask up, so no one crosses their own limit.
  function convert(u,K,side){
    I(u,1,1e15);I(K,1,1e15)
    const z=BigInt(u)+BigInt(K)
    const p=Number((BigInt(D)*BigInt(u)+(bid(side)?0n:z-1n))/z)
    check(p>0&&p<D,'这个限价在可用档位之外，无法在不越过限价的情况下报价')
    return p
  }
  const equivalent=(k,p)=>k/D*p/(D-p)
  function accrual(a){
    const basis=x=>x.reduce((sum,r)=>sum+r.p*r.q,0)
    return a.cash+basis(a.L)+basis(a.S)-a.seed
  }
  function replay(r,at=Date.now()){
    const t=spec(r.t)
    check(eq(r.t,t)&&Array.isArray(r.log)&&r.log.length<=5000,'条款格式不一致或记录过长')
    const all=new Map(),ids=new Set(),votes=[],tape=[],moves=[]
    let quotes=[],book=[],pool=0,K=null,phase='seed',final=null,last=t.born
    function account(id){
      if(!all.has(id)){
        check(all.size<201,'单一模拟市场最多 201 个账户')
        all.set(id,{id,cash:0,seed:0,L:[],S:[],income:0,fees:0})
      }
      return all.get(id)
    }
    const creator=account(t.maker)
    function avail(a){
      let cash=a.cash,l=total(a.L),s=total(a.S)
      for(const x of quotes)if(x.w===a.id)cash-=M+t.fee
      for(const o of book)if(o.w===a.id){
        if(buy(o.side))cash-=(cost(o.side,o.p)+t.fee)*o.q
        else if(L(o.side))l-=o.q
        else s-=o.q
      }
      return {cash,l,s}
    }
    function remove(a,key,q){
      const lots=a[key]
      while(q){
        const f=lots[0];check(f,'持仓不足')
        const n=Math.min(q,f.q)
        q-=n;f.q-=n
        if(!f.q)lots.shift()
      }
    }
    function side(o,p,q,pair){
      const a=account(o.w),price=cost(o.side,p),k=sideKey(o.side)
      if(buy(o.side)){
        a.cash-=price*q
        a[k].push({p:price,q})
      }else{
        remove(a,k,q)
        a.cash+=price*q
      }
      if(pair){
        const fee=t.fee*q
        a.fees+=fee;a.cash-=fee
        creator.income+=fee;creator.cash+=fee
      }
    }
    function fill(x,y,p,q,first=false){
      const count=Number(buy(x.side))+Number(buy(y.side))
      side(x,p,q,count===2);side(y,p,q,count===2)
      pool+=(count-1)*D*q
      tape.push({at:last,p,q,kind:first?'首笔':count===2?'双开':count===1?'转手':'双平',a:x.w,b:y.w,sa:x.side,sb:y.side})
    }
    function initial(offer,w,dir){
      check(phase==='seed'&&offer&&offer.w!==w,'开市要约无效或为自己所报')
      check(dir==='L'||dir==='S','请选择你的方向')
      check(offer.dir==='B'||offer.dir!==dir,'只能接对方愿意提供的方向')
      K=offer.k;phase='trade';quotes=[]
      fill({w:offer.w,side:dir==='L'?'BS':'BL'},{w,side:'B'+dir},M,1,true)
    }
    function finish(v,mode){
      const p=v===null||K===null?M:payout(v,K)
      final={v,p,mode};phase='done'
      for(const a of all.values()){
        const amount=total(a.L)*p+total(a.S)*(D-p)
        a.cash+=amount;pool-=amount;a.L=[];a.S=[]
        if(amount)moves.push({w:a.id,amount,what:'到期兑付'})
      }
    }
    function advance(now){
      if(phase==='done')return
      if(now>=t.end){
        phase='observe';quotes=[];book=[]
        if(!pool)finish(null,'无待兑付仓位')
        else if(now>=t.until)finish(null,'未达共识，各兑付一半')
      }
    }
    function invariant(){
      let l=0,s=0,surplus=pool
      for(const a of all.values()){
        const f=avail(a)
        check([a.cash,f.cash,f.l,f.s].every(x=>Number.isSafeInteger(x)&&x>=0),'余额、冻结或持仓异常')
        l+=total(a.L);s+=total(a.S)
        surplus+=a.cash-a.seed
      }
      check(l===s&&l*D===pool&&surplus===0,'抵押与资金守恒失败')
    }
    function step(e){
      check(e&&e.m===t.id,'跨市场指令')
      const id=str(e.id,90),w=nick(e.w),op=e.op
      check(id===e.id&&w===e.w&&!ids.has(id),'代号格式错误或重复指令')
      last=time(e.at,last);advance(last)
      ids.add(id)
      check(phase!=='done','本合约已结算')
      if(op==='vote'){
        check(phase==='observe'&&t.judges.includes(w),'须在核验期内由约定的核验人提交')
        check(!votes.some(v=>v.w===w),'该代号已报过结果')
        const v=I(e.v,0,1e15)
        votes.push({w,v,source:str(e.proof,450)})
        if(votes.filter(z=>z.v===v).length>=2)finish(v,'两票一致')
        return
      }
      check(phase!=='observe','已停止交易，等待核验')
      check(!t.judges.includes(w),'核验代号不参与交易')
      const a=account(w)
      if(!a.seed){a.seed=grant;a.cash+=grant}
      const f=avail(a)
      if(op==='cancel'){
        const found=[...book,...quotes].find(x=>x.id===e.target&&x.w===w)
        check(found,'委托已失效或不属于此代号')
        quotes=quotes.filter(x=>x!==found);book=book.filter(x=>x!==found)
      }else if(op==='offer'){
        check(phase==='seed'&&f.cash>=M+t.fee,'开市已完成或冻结资金不足')
        check(!quotes.some(x=>x.w===w),'请先撤销你之前的双向报价')
        const k=I(e.k,1,1e15),dir=e.dir??'B'
        check(['B','L','S'].includes(dir),'首单方向无效')
        const opposing=dir==='B'?[]:quotes.filter(o=>o.dir!=='B'&&o.dir!==dir&&(dir==='L'?o.k<=k:o.k>=k))
        opposing.sort((x,y)=>(dir==='L'?x.k-y.k:y.k-x.k)||x.seq-y.seq)
        if(opposing.length)initial(opposing[0],w,dir)
        else quotes.push({id,w,k,dir,seq:ids.size})
      }else if(op==='take'){
        const offer=quotes.find(o=>o.id===e.target)
        check(f.cash>=M+t.fee,'可用资金不足')
        initial(offer,w,e.dir)
      }else if(op==='join'){
        const q=I(e.q,1,50000)
        check(phase==='trade'&&f.l>=q&&f.s>=q,'需各有足量未冻结的多空份额')
        remove(a,'L',q);remove(a,'S',q);a.cash+=D*q;pool-=D*q
        moves.push({w,amount:D*q,what:'合并赎回'})
      }else if(op==='limit'){
        const p=I(e.p,1,D-1),q=I(e.q,1,50000),side=e.side
        check(phase==='trade'&&['BL','BS','XL','XS'].includes(side),'未开市或方向错误')
        if(e.native!=null)check(convert(e.native,K,side)===p,'折算档位与原始限价不符')
        check(buy(side)?f.cash>=(cost(side,p)+t.fee)*q:(L(side)?f.l:f.s)>=q,'可用余额或可卖份额不足，买入按可能产生的费用预留')
        const inBid=bid(side),o={id,w,side,p,q,seq:ids.size}
        const cross=book.filter(y=>bid(y.side)!==inBid&&(inBid?y.p<=p:y.p>=p))
          .sort((a,b)=>(inBid?a.p-b.p:b.p-a.p)||a.seq-b.seq)
        for(const y of cross){
          if(!o.q)break
          check(y.w!==w,'会与自己的挂单成交，请先撤单')
          const amount=Math.min(y.q,o.q)
          fill(y,o,y.p,amount);o.q-=amount;y.q-=amount
        }
        book=book.filter(y=>y.q)
        if(o.q)book.push(o)
      }else throw Error('无效指令')
    }
    for(const e of r.log){step(e)}
    time(at,last);advance(at);invariant()
    const accounts=[...all.values()].map(a=>({...a,free:avail(a),long:total(a.L),short:total(a.S),realized:accrual(a)}))
    return {t,phase,K,quotes,book,pool,tape,accounts,final,votes,moves,last}
  }
  function post(r,cmd,at=Date.now()){
    const e={...cmd,w:nick(cmd.w),m:r.t.id,at}
    const old=r.log.find(x=>x.id===e.id)
    if(old){check(eq(old,{...e,at:old.at}),'相同编号的指令内容不同');return r}
    check(!cmd.m||cmd.m===r.t.id,'指令不属于本合约')
    const next={t:r.t,log:r.log.concat(e)}
    replay(next,at);return next
  }
  function receive(r,packet,at=Date.now()){
    check(packet?.v==='INTENT/1'&&eq(r.t,packet.base?.t),'合约条款不符')
    const cmd=packet.cmd
    check(cmd&&cmd.m===r.t.id,'指令市场不符')
    if(r.log.some(x=>x.id===cmd.id))return post(r,cmd,at)
    check(eq(r.log,packet.base.log),'盘口有变化，请用最新市场副本重新确认')
    return post(r,cmd,at)
  }
  return Object.freeze({V,D,M,grant,DAY,check,eq,nick,units,create,spec,bid,buy,cost,post,replay,receive,payout,convert,equivalent})
}
if(typeof module==='object'&&module.exports)module.exports=Exchange
