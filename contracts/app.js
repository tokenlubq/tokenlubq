// SPDX-License-Identifier: MIT
function Portable(catalog,seed,guest,style){
  const safe=x=>JSON.stringify(x).replace(/</g,'\\u003c')
  const app=[Exchange,test,Portable,Pact].map(f=>f.toString()).join('\n')
  const start='Pact(document.getElementById("pact"),Exchange(),'+safe(catalog)+',{seed:'+safe(seed)+',guest:'+safe(guest)+',style:document.getElementById("pact-style").textContent})'
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>盲池 · '+(guest?'接单副本':'开放合约')+'</title><style id="pact-style">'+style+'</style></head><body style="margin:0"><div id="pact"></div><scr'+'ipt>\n'+app+'\n'+start+'\n</scr'+'ipt></body></html>'
}
function Pact(root,P,db,opt){
  'use strict'
  const net=opt.remote||null
  const J=JSON.stringify,ok=P.check,guest=opt.guest||null,host=!!opt.host
  const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12)
  const S=x=>String(x??'')
  const E=x=>S(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
  const read=x=>{try{return JSON.parse(x)}catch{throw Error('请粘贴完整的 JSON 数据')}}
  const by=k=>root.querySelector('[data-key="'+k+'"]'),val=k=>by(k)?.value.trim()||''
  const trim=x=>Number(x).toLocaleString('zh-CN',{maximumFractionDigits:6})
  const signed=x=>(x>0?'+':'')+trim(x)
  const native=x=>trim(x/P.D),tick=x=>x==null?'—':trim(x)
  const stamp=x=>new Date(x).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
  const local=x=>{const t=new Date(x);return new Date(x-t.getTimezoneOffset()*60000).toISOString().slice(0,16)}
  const btn=(a,txt,c='',v='')=>'<button type="button" class="cursor-interaction '+c+'" data-act="'+E(a)+'" data-arg="'+E(v)+'">'+txt+'</button>'
  const small=x=>'<small>'+x+'</small>',tag=x=>'<span class="tag">'+x+'</span>',label=x=>'<span class="label">'+x+'</span>'
  const num=(x,c='')=>'<span class="num '+c+'">'+x+'</span>'
  const line=(l,r='',c='')=>'<div class="row '+c+'"><div>'+l+'</div><div>'+r+'</div></div>'
  const stack=(...xs)=>'<div class="stack">'+xs.join('')+'</div>'
  const card=(...xs)=>'<div class="panel">'+stack(...xs)+'</div>'
  const duo=(a,b,f=false)=>'<div class="duo'+(f?' forms':'')+'">'+a+b+'</div>'
  const cols=(a,b)=>'<div class="split">'+a+b+'</div>'
  const note=(s,c='bar')=>'<div class="'+c+'">'+s+'</div>'
  const entry=(k,title,value='',hint='',max=120,type='text')=>'<label>'+title+'<input type="'+type+'" data-key="'+k+'" maxlength="'+max+'" placeholder="'+E(hint)+'" value="'+E(value)+'" autocomplete="off"></label>'
  const box=(k,title,value='',hint='',n=3,max=500000)=>'<label>'+title+'<textarea rows="'+n+'" maxlength="'+max+'" data-key="'+k+'" placeholder="'+E(hint)+'">'+E(value)+'</textarea></label>'
  const pick=(k,title,pairs,v)=>'<label>'+title+'<select data-key="'+k+'">'+pairs.map(([x,y])=>'<option value="'+E(x)+'" '+(v===x?'selected':'')+'>'+E(y)+'</option>').join('')+'</select></label>'
  const link=(s,t)=>/^https?:\/\/[^\s"<>]+$/i.test(s)?'<a href="'+E(s)+'" target="_blank" rel="noopener noreferrer">'+E(t)+' ↗</a>':''
  const fold=(s,h)=>'<details><summary>'+s+'</summary>'+h+'</details>'
  const stat=(s,h)=>'<div>'+small(s)+'<div class="num">'+h+'</div></div>'
  const stats=(...x)=>'<div class="trio sum">'+x.join('')+'</div>'
  const dbIndex=new Map((db?.n||[]).map(r=>[r[0],r])),who=k=>dbIndex.get(k)?.[1]||k
  const help='https://github.com/tokenlubq/tokenlubq/tree/open-market-v1/contracts'
  const title={seed:'等第一笔',trade:'可交易',observe:'核验中',done:'已结束'}
  const sides={BL:'买多',BS:'买空',XL:'卖出多份',XS:'卖出空份'}
  const blank=()=>({v:2,markets:[]})
  const key='pact.02.'+(opt.seed?.edition||'local')
  let store=blank(),page=guest?'room':'new',active='',tab='trade',alias='',draft={},error='',notice='',warn='',pending=null,out=null,busy=false,query='',offset=0,object='',demo=0,ending='',checks=[]
  function load(d){
    ok(d&&d.v===2&&Array.isArray(d.markets),'备份版本不符')
    const ids=new Set()
    for(const r of d.markets){P.replay(r,Math.max(Date.now(),r.log.at(-1)?.at||0,r.t.born));ok(!ids.has(r.t.id),'重复市场');ids.add(r.t.id)}
    return d
  }
  function current(){return guest||store.markets.find(r=>r.t.id===active)}
  function view(r=current()){return P.replay(r,Date.now())}
  function goto(id){
    active=id;tab='trade';page='room';alias=net?.me||''
  }
  async function persist(d){
    if(net)throw Error('共享市场必须经服务端入账')
    store=d;warn=''
    if(guest)return
    try{
      if(host){
        const s={privateContent:{pact:store}}
        if(encodeURIComponent(J(s)).replace(/%[0-9A-F]{2}/g,'x').length>15840||!window.openai?.setWidgetState)throw Error()
        await window.openai.setWidgetState(s)
      }else window.localStorage.setItem(key,J(store))
    }catch{warn='本页保存空间不足或暂不可用。新操作只在当前窗口，离开前请保存独立版或账本。'}
  }
  function send(name,content,caption,mime='application/json;charset=utf-8'){
    out={name,content,caption}
    try{
      const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:mime}))
      a.href=url;a.download=name;root.appendChild(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(url),15000)
    }catch{}
  }
  function newMarket(){
    const d=draft,now=Date.now(),end=d.end>now?d.end:now+30*P.DAY
    const left=stack(
      line(label(d.parent?'FORK　/　复制条款':'01　/　标的与可核验结果'),dbIndex.size?btn('library','从研究图谱选 →','link'):''),
      entry('asset','我要为这个标的建市场',d.asset,'例如 一家尚未融资的机器人公司',150),
      entry('metric','到期时，究竟观察哪个数字？',d.metric,'例如 一季度客户实际验收的机器人数',200),
      duo(entry('unit','原始单位',d.unit,'台、小时、百万美元',30),entry('scope','适用地区或范围',d.scope,'例如 中国大陆',80)),
      entry('source','依据和取数规则',d.source,'例如 到期前客户联名签收清单，按设备编号去重',450),
      label('02　/　时间与核验'),
      duo(entry('end','停止交易 · 本地时间',local(end),'',50,'datetime-local'),entry('until','核验截止',local(end+7*P.DAY),'',50,'datetime-local'),true),
      entry('judges','三名核验人代号 · 逗号分开',(d.judges||['核验甲','核验乙','核验丙']).join('，'),'公开指定，核验人不能交易',110),
      duo(net?note('发起人　'+E(net.me)):entry('maker','发起人代号',d.maker||'发起人','',32),entry('fee','每开一对，每人付给发起人',d.fee??0,'0 至 100',3)),
      btn('create','锁定条款，创建空合约　→','solid wide'),
      small('仅使用模拟点。创建后条款不可修改，可复制新建。不预设初始仓位和报价。'))
    const right=stack('<div class="slip">'+stack(line(label('OPEN CONTRACT　/　草稿'),small('APD 0.2')),
      '<h2 data-key="look">'+E(d.asset||'等待定义标的')+'</h2>',
      '<div>'+small('首笔交易基准')+'<div class="big">—</div></div>',
      line('发起人出资',num('0 点'),'cut'),line('已开合约',num('0 对')),
      small('发现者写条款。可以一人开价，另一人选边，也可以双方各挂一张限价单。只有成交，才会产生第一笔。'))+'</div>',
      card('<h3>三个人如何把市场做出来？</h3>',small('从空合约到第一笔，再到双平或转手。示例可逐步推进，独立于你的账本。'),btn('demo','亲手走一笔　↗','solid')),
      '<div>'+label('TEMPLATES　/　仅填条款')+'<div class="wrap">'+btn('preset','未上市公司','','equity')+btn('preset','商品价格','','goods')+btn('preset','产品交付','','units')+'</div></div>',
      note('每对合约锁 10,000 点。到期用两名核验人确认的同一非负数分配。逾期无共识各兑 5,000 点，可能发生损失。'+btn('rules','看完整公式','link')))
    return stack(line('<h1>为还没有市场的事物，<br>创建第一份合约。</h1>',btn('demo','三人演示　→','link')),cols(left,right))
  }
  function results(){
    const words=query.trim().toLowerCase().split(/\s+/)
    const list=(db?.n||[]).filter(r=>words.every(w=>r.slice(0,6).join(' ').toLowerCase().includes(w)))
    const part=list.slice(offset,offset+9)
    return line(small(list.length+' 个对象 · '+E(db?.stamp)),(offset?btn('page','上页','link',-9):'')+'　'+(offset+9<list.length?btn('page','下页','link',9):''))+
      part.map(r=>btn('object',line('<b>'+E(r[1])+'</b>　'+small(E(r[4])),small(E(r[0]))),'lineBtn',r[0])).join('')
  }
  function library(){
    if(!dbIndex.size)return stack('<h2>自建标的</h2>',note('这份通用版没有附带私人数据库。可从任意标的直接创建合约。'),btn('new','建合约','solid'))
    const r=dbIndex.get(object),k=object
    const list=stack(entry('search','研究图谱 · 搜索名称或领域',query,'例如 机器人、交易市场'),'<div data-key="results">'+results()+'</div>')
    if(!r)return list
    const edges=db.l.filter(e=>e[1]===k||e[3]===k),source=db.s.filter(e=>S(r[6]).split(',').includes(e[0]))
    return cols(list,stack(label(E(k)+'　/　'+E(r[4])),'<h2>'+E(r[1])+'</h2>',E(r[5]),
      ...db.q.filter(x=>x[0]===k).slice(0,2).map(x=>note(E(x[1]))),
      btn('use','以此为标的创建合约　→','solid',k),
      source.map(x=>link(x[2],x[1])).join('　'),
      fold('事件与融资披露',db.e.filter(x=>x[2]===k).map(x=>'<p>'+E(x[1])+'　'+E(x[3])+'</p>').join('')+db.f.filter(x=>x[0]===k).map(x=>'<p>'+E(x[1])+'　'+E(x[2])+' 轮 '+(x[3]?E(x[3])+' 百万 '+E(x[4]):'未披露金额')+'</p>').join('')),
      '<div><h3>直接关系 · '+edges.length+'</h3>'+edges.map(e=>{const x=e[1]===k?e[3]:e[1];return btn('object',line(E(who(x)),small(E(e[2])+(e[1]===k?' →':' ←'))),'lineBtn',x)}).join('')+'</div>'))
  }
  function listMarkets(){
    return stack(line('<h2>合约簿</h2>',btn('new','＋ 创建市场','solid')),
      small('本账本中各市场独立记账。相同标的可以有不同的到期日、地区与结算依据。'),
      ...(store.markets.length?store.markets.slice().reverse().map(r=>{
        const s=view(r),t=r.t
        return btn('room',line('<span class="bold">'+E(t.asset)+'</span>　'+tag(title[s.phase]),num(s.tape.length?trim(s.tape.at(-1).p)+' 点':'尚无成交'))+
          line(small(E(t.metric)+' · '+E(t.scope)+' · '+stamp(t.end)),small(s.tape.length+' 笔　'+s.pool/P.D+' 对')),'lineBtn',t.id)
      }):[note('还没有合约。你可以自己创建，或导入一份市场副本。')]),
      net?btn('refresh','同步多人账本'):btn('importRoom','导入市场，生成回单',''))
  }
  function terms(t){
    return stack('<h3>'+E(t.asset)+'</h3>',
      line('核验指标',E(t.metric)+' · '+E(t.unit)),
      line('范围',E(t.scope)),line('发起人',E(t.maker)),
      note('取数依据　'+E(t.source)),
      line('截止交易',stamp(t.end)),line('核验截止',stamp(t.until)),
      line('核验人',t.judges.map(E).join(' / ')),line('每次双开，每边每份支付',num(t.fee+' 点')),
      small('到期兑付按原始指标计算。无共识各兑一半。试验账本不验证现实身份或证据真实性。'),
      small(E(t.v)+'　'+E(t.id)+(t.parent?'　复制自 '+E(t.parent):'')))
  }
  function ticker(s){
    const {t,K,phase,final,tape}=s,last=tape.at(-1)
    return stack(line(tag(title[phase])+'　'+small(E(t.scope)+'　/　'+stamp(t.end)+' 截止'),label('模拟点　APD 0.2')),
      '<div><h2>'+E(t.asset)+'</h2><p>'+E(t.metric)+'　·　'+E(t.unit)+'</p></div>',
      stats(stat('首笔基准 K',K?native(K)+' '+E(t.unit):'—'),stat('最新成交折算值',last?trim(P.equivalent(K,last.p))+' '+E(t.unit):'—'),stat('抵押总额',tick(s.pool)+' 点')),
      last?small('多份成交 '+tick(last.p)+' 点 · 空份 '+tick(P.D-last.p)+' 点。折算值为不含费用与取整的到期盈亏平衡值。'):'',
      line(small('成交 '+tape.length+' 笔　·　未平 '+s.pool/P.D+' 对'),small('发起人累计收到 '+trim(s.accounts[0].income)+' 点')),
      final?note(E(final.mode)+(final.v!==null?' · 指标 '+native(final.v)+' '+E(t.unit):'')+(K&&final.mode!=='无待兑付仓位'?' · 每份多 '+final.p+' / 空 '+(P.D-final.p)+' 点':''),'ok'):'')
  }
  function balances(s){
    return '<div><h3>账户与已实现盈亏</h3>'+s.accounts.map(a=>'<div class="item">'+line('<b>'+E(a.id)+'</b>'+(a.id===s.t.maker?'　'+tag('发起人'):''),num(signed(a.realized)+' 点',a.realized>=0?'bid':'ask'))+
        line(small('可用 '+trim(a.free.cash)+'　冻结 '+trim(a.cash-a.free.cash)),small('多 '+a.long+'　空 '+a.short))+
        (a.long||a.short?small('可卖多 '+a.free.l+' · 可卖空 '+a.free.s):'')+
        (a.income||a.fees?'<br>'+small('收到 '+a.income+'　支付 '+a.fees+'　/　发现费'):'')+'</div>').join('')+
        small('每个交易代号首次提交交易指令，领取本市场 50,000 练习点。发起人创建时为零。盈亏含费用，按先进先出结转。')+'</div>'
  }
  function history(s){
    return '<div><h3>逐笔成交</h3>'+(s.tape.slice().reverse().map(x=>'<div class="item">'+line(tag(x.kind)+'　'+num(tick(x.p)+' × '+x.q),small(stamp(x.at)))+
      small('折合 '+trim(P.equivalent(s.K,x.p))+' '+E(s.t.unit)+'　·　'+E(x.a)+' '+sides[x.sa]+'　↔　'+E(x.b)+' '+sides[x.sb])+'</div>').join('')||'<p class="sub">还没有两方成交。单方报价不会写入这里。</p>')+
      s.moves.map(x=>line(E(x.w)+'　'+x.what,num('+'+trim(x.amount)),'item')).join('')+'</div>'
  }
  function orders(s){
    if(!s.book.length)return note('盘口为空。可先挂出买入或转让委托。')
    return '<div><h3>订单簿　'+small('统一显示多份价 × 份数')+'</h3>'+s.book.slice().sort((a,b)=>Number(P.bid(b.side))-Number(P.bid(a.side))||(P.bid(a.side)?b.p-a.p:a.p-b.p)||a.seq-b.seq).map(o=>line(
      num((P.bid(o.side)?'买侧 ':'卖侧 ')+tick(o.p)+' × '+o.q,P.bid(o.side)?'bid':'ask')+'　'+small(E(o.w)+' · '+sides[o.side]+' · 约 '+trim(P.equivalent(s.K,o.p))+' '+E(s.t.unit)),
      btn('cancel','撤单','link',o.id),'item')).join('')+'</div>'
  }
  const aliasField=()=>net?note('交易账户　'+E(net.me)):entry('alias','当前交易代号 · 可以换人',alias,'每个人使用自己的代号',32)
  function orderTip(s){
    const side=val('side'),q=Number(val('qty'))
    let p
    if(!val('limit'))return '直接按指标报临界值，也可切换为多份点数。买侧向下取档，卖侧向上取档。'
    try{p=val('denom')==='points'?Number(val('limit')):P.convert(P.units(val('limit')),s.K,side)}catch(e){return E(e.message)}
    if(!Number.isInteger(p)||!Number.isInteger(q)||p<1||p>=P.D||q<1||q>50000)return '多份限价 1 至 9,999 点，数量为正整数。'
    const cp=P.cost(side,p),k=trim(s.K/P.D*p/(P.D-p))
    return '折合多份限价 '+p+' 点。每份'+(P.buy(side)?'最多付 ':'至少收 ')+trim(cp)+' 点，'+(P.buy(side)?'预留 '+trim((cp+s.t.fee)*q)+' 点（含可能的发现费）。':'冻结 '+q+' 份。')+
      ' 该价对应的到期指标盈亏平衡值约为 '+k+' '+E(s.t.unit)+'，未计取整和费用。'
  }
  function trade(s){
    const t=s.t
    const f=small('每对锁 10,000 点，双方各付 '+t.fee+' 点发现费给 '+E(t.maker)+'。仅新开一对时收取。')
    if(s.phase==='seed')return stack(aliasField(),f,
      ...s.quotes.map(o=>'<div class="quote">'+stack(
        line(({B:'双向要约',L:'愿做多 · 最高',S:'愿做空 · 最低'})[o.dir]+' · '+E(o.w),btn('cancel','撤回','link',o.id)),
        '<div class="huge">'+native(o.k)+' '+E(t.unit)+'</div>',
        small('接单后双方各付 5,000 点及费用，持有相反方向。'),
        duo(o.dir!=='L'?btn('takeL','我接多 ↑','long',o.id):'',o.dir!=='S'?btn('takeS','我接空 ↓','short',o.id):''))+'</div>'),
      card('<h3>'+(s.quotes.length?'或者提出自己的条件':'挂第一张单')+'</h3>',
        pick('first','选择承诺',[['B','我报基准，对手选边'],['L','只愿做多 · 报最高可接受的基准'],['S','只愿做空 · 报最低可接受的基准']],'B'),
        entry('strike','首份合约基准 · '+E(t.unit),'','输入一个正数',18),
        note('报双向价时对方选边。单向限价相交时按先挂单的基准直接成交。下单冻结 '+trim(P.M+t.fee)+' 点。'),
        btn('offer','提交开市委托　→','solid')),
      small('首笔确定 K。双向只接受指定接单。其余委托释放，之后按同一套条款交易。'))
    if(s.phase==='trade')return stack(aliasField(),card(
      pick('side','交易动作',[['BL','买多 · 给出最高买入价'],['BS','买空 · 给出最低接受价'],['XL','转让多份 · 给出最低卖价'],['XS','转让空份 · 给出最高接受价']],'BL'),
      pick('denom','限价口径',[['native','按指标报限价 · '+t.unit],['points','按多份报限价 · 点']],'native'),
      duo(entry('limit','限价','','输入数字',18),entry('qty','份数','1','整数',5)),
      '<div class="bar" data-key="calc">买多或卖空份填最高接受价。买空或卖多份填最低接受价。空份支付 10,000 减多份点数。</div>',f,
      btn('order','提交可成交限价单','solid')),
      orders(s),fold('持有两边时，合并赎回',stack(small('每组未冻结的多空份额，可赎回 10,000 点。'),entry('joinN','合并对数','1'),btn('join','合并'))))
    if(s.phase==='observe')return stack('<h3>已封盘 · 等待两名核验人一致</h3>',note(E(t.source)),
      net?note('核验代号 '+E(net.me)):pick('judge','核验人代号',t.judges.map(n=>[n,n]),t.judges.find(n=>!s.votes.some(x=>x.w===n))),
      entry('result','观测值 · '+E(t.unit),'','非负数',18),entry('proof','证据链接或可核对的记录','','不能留空',450),
      btn('vote','按约定提交一次结果','solid'),small('截止 '+stamp(t.until)+'。仍未达成共识将各兑付 5,000 点，二次交易者仍可能亏损。'))
    return stack('<h3>结算已完成</h3>',balances(s))
  }
  function room(){
    const r=current(),s=view(r),t=s.t
    const right=stack(
      net?note('同一服务中的其他账户可直接在市场列表查看并下单。'+btn('refresh','同步盘口','link')):'',
      guest?note('市场副本。点击操作只生成一份待接收指令。以发起人收到、复核并入账的记录为准。'):'',
      '<div class="tab">'+[['trade',s.phase==='observe'?'核验':s.phase==='done'?'结算':'交易'],['ledger','账本'],['terms','条款'],...(!guest&&!net?[['invite','邀请 / 收单']]:[])].map(([k,n])=>btn('tab',n,tab===k?'chosen':'',k)).join('')+'</div>',
      tab==='trade'?trade(s):tab==='terms'?stack(terms(t),guest?'':btn('fork','复制条款，换个地区或时间'),formula()):tab==='ledger'?stack(balances(s),history(s),btn('receipt','导出本市场回执'),fold('完整事件序列',box('log','可按顺序重放',J(r.log), '',6,2000000))):invite(r),
      s.votes.length?'<div>'+s.votes.map(v=>line(E(v.w)+' · '+native(v.v),link(v.source,'证据')||E(v.source),'item')).join('')+'</div>':'')
    const left=stack(ticker(s),s.phase==='seed'?note('这是一份空合约。每对多空由两个人共同出资。发起者可以全程不交易。'):history(s),
      s.phase==='done'?'':fold('账户与冻结',balances(s)),fold('交易前核对结算规则',stack(terms(t),formula())),
      line(btn('refresh','刷新状态','link'),guest?'':btn('fork','复制合约','link')))
    return cols(left,right)
  }
  function invite(r){
    return stack('<h3>把同一本账传给下一位</h3>',small('副本只包含当前合约条款和本市场完整事件，包括代号与价格。对方用浏览器打开，选择自己的代号，生成回单后交还。'),
      btn('share','保存对手方交易页','solid'),btn('snapshot','复制市场数据'),
      note('每次入账后重新发送最新副本。过时指令不会自动追价。代号没有身份认证，主持人需要线下确认发送者。'),
      box('incoming','收到对方的指令','','粘贴回单 JSON',4,2000000),
      btn('previewIntent','复算并预览'),
      pending?.packet?card('<h3>待入账</h3>',E(pending.info),btn('approve','已核对发送者，确认入账','solid')):'')
  }
  function formula(){
    return stack('<h3>一份合约，两个互补头寸</h3>',
      note('每对锁定 10,000 模拟点。设到期实际观测值为 X，第一笔交易确立的基准为 K。多份兑付取 10,000 × X ÷ (X + K) 向下取整，空份取得余款。'),
      small('X 无经济封顶，兑付有界，不能线性追踪企业价值。每份最大损失为买入成本和费用。首笔双方各出 5,000。之后多份按成交点数交易，空份价格为 10,000 减多份价格。'),
      small('交易按原始单位报价时，按 K 将临界值 U 折为多份点数 10,000 × U ÷ (U + K)，买侧向下取整，卖侧向上取整。用点数报价时，临界值为 K × 多份点数 ÷ 空份点数。共用一张订单簿，按价格优先、时间优先，以簿内挂单价执行。买多或卖出空份在买侧，买空或卖出多份在卖侧。两边都买则双开，都卖则双平，一买一卖转让同一方向。'),
      small('交易到期按本机时间自动释放挂单。三名指定核验人中两个代号提交相同的非负数及证据后兑付。超时各兑付 5,000 点，不是按交易成本退款。'))
  }
  function rules(){
    return stack(line('<h2>公开合约规则 · APD 0.2</h2>',link(help,'开源代码')),formula(),
      '<h3>第一笔从哪里来</h3>',
      '<p>任何人都能写条款。发起人不用给初始价。选择双向时，报价者把选边权交给对手，自己承担相反头寸。也可以只报一个方向，反向限价相交时按先挂一方的基准成交。第一笔同时决定整份合约的收益曲线。两人可以串通，首笔不代表公允价值。</p>',
      '<p>到期前可挂单转让，或者与反向持有人协商双平。没有买家就不能保证随时变现。外部指标不需要有现成行情，但要能按约定核验。没有可核验数据时，双方仍可能因兜底分配产生盈亏。</p>',
      note('首笔基准和观测值支持小数点后四位，换算成整数后最多 10¹⁵。多份价格 1 至 9,999 点。每边每对发现费 0 至 100 点。每个市场各自记账，交易代号首次提交获 50,000 模拟点。每市场最多 201 个账户、5,000 条指令。'),
      '<h3>谁在记账</h3>',
      small('这个原型由持有主账本的人顺序接收指令。代号可切换，不证明身份独立。回执可检查规则与资金守恒，不能防止改写历史、选择性收单或虚报证据。底表为快照，不自动更新。没有托管、充值、提现、实际股权、杠杆或外部流动性。AZverse 未连接。'),
      line(btn('check','运行协议自测','solid'),btn('audit','复核回执')),checks.map(x=>'<div class="ok">✓ '+E(x)+'</div>').join(''))
  }
  function receipt(r,at){
    const s=P.replay(r,at)
    return {version:'RECEIPT/1',at,market:r,K:s.K,tape:s.tape,pool:s.pool,accounts:s.accounts,final:s.final}
  }
  function describe(e){
    const z={offer:'双向开价 '+(e.k?native(e.k):''),take:'按要约接'+(e.dir==='L'?'多':'空'),cancel:'撤单',limit:S(sides[e.side])+'，多份限价 '+e.p+' × '+e.q,join:'合并 '+e.q+' 对',vote:'核验 '+(e.v!=null?native(e.v):'')}
    return e.w+' · '+z[e.op]+(e.target?' · 指定委托 '+e.target:'')+(e.proof?' · '+e.proof:'')
  }
  function backup(){
    return stack('<h2>保留你的市场</h2>',
      small('本地模拟账本 · '+store.markets.length+' 份合约。页面存储有限，建议保存独立版。数据以明文保存，和别人交易只发送「邀请 / 收单」里的对手方交易页。'),
      btn('offline','保存完整独立版','solid'),duo(btn('export','导出账本 JSON'),btn('clean','导出无数据源码')),
      box('restore','导入另一份账本 · 同 ID 冲突时拒绝覆盖','','复制 JSON',4,2000000),
      btn('bring','检查并合并'),small('相同市场仅允许在原有记录完全一致时续接后面的新指令。导入前请核实来源。'),
      btn('audit','检查交易回执'))
  }
  function play(n,route=''){
    const born=Date.UTC(2026,0,1),end=born+P.DAY
    const t={v:P.V,id:'DEMO',maker:'发现者',asset:'X 工坊 · 虚构演示',metric:'客户验收的设备台数',scope:'示例园区',unit:'台',source:'示例交付表',judges:['甲证','乙证','丙证'],born,end,until:end+P.DAY,fee:10}
    let r=P.create(t),at=born
    const ops=[
      ['阿澈','offer',{k:P.units('1000')}],
      ['小林','take',{target:'a0',dir:'L'}],
      ['小林','limit',{side:'XL',p:6000,q:1}],
      route==='sale'?['小周','limit',{side:'BL',p:6000,q:1}]:['阿澈','limit',{side:'XS',p:6000,q:1}],
      ['甲证','vote',{v:P.units('3000'),proof:'示例交付表第 1 页'}],
      ['乙证','vote',{v:P.units('3000'),proof:'示例交付表第 1 页'}]]
    for(let i=0;i<n;i++){
      const [w,op,data]=ops[i];at=i>=4?end+i:at+60000
      r=P.post(r,{w,op,id:'a'+i,...data},at)
    }
    return P.replay(r,at)
  }
  function stage(){
    const s=play(demo,ending),closed=demo===4&&ending==='close'
    const items=[
      ['发现者写合约，没出一分钱。','X 工坊的设备还没有交易市场。发现者把客户验收台数写成到期指标，约好每开一对双方各付 10 点发现费。','阿澈锁 5,010 点，双向报 1,000 台'],
      ['有人愿意承担报价的另一边。','阿澈报出 1,000 台。他现在不能挑方向。小林有权选多、选空，或者不接。此时没有成交。','小林选多，阿澈自动持空'],
      ['第一笔成交，发现者收入 20 点。','两人各出 5,000 点形成一对头寸，另各付 10 点给发现者。1,000 台从此成为双方同意的基准 K。','小林挂出多份，想卖 6,000 点'],
      ['小林想赚差价，得有人接。','她花 5,000 点买入，现在挂 6,000 点。没成交就没有这笔利润。阿澈可以同时卖掉空份，或者由第三个人买走多份。',''],
      closed?['两人就能平仓。','两边都交回头寸。抵押池支付小林 6,000，阿澈 4,000。计入发现费，小林赚 990，阿澈亏 1,010，发现者得 20。三个人的盈亏加起来为零。','']:['小林赚了 990 点，小周接手。','小周支付 6,000 点获得多份。原来那 10,000 点仍在抵押池。到期后按已公布的函数兑付。','推进到期，第一人核验 3,000 台'],
      ['一个人的报告还不能结算。','第一人报了 3,000 台。还要另一名指定核验人报告同一个数字。','第二人核验 3,000 台，执行兑付'],
      ['交易结束，账本归零。','3,000 ÷ (3,000 + 1,000) 为 75%。小周拿回 7,500，赚 1,500。阿澈拿回 2,500，含费用亏 2,510。加上小林和发现者的收益，合计为零。','']]
    const [h,d,a]=items[demo]
    return stack(line(label('演示沙盒 · 虚构数据，不计入你的账本'),btn('resetDemo','从头来','link')),
      '<div class="steps">'+Array.from({length:closed?5:7},(_,j)=>'<span class="'+(j<=demo?'on':'')+'"></span>').join('')+'</div>',
      cols(stack('<h1>'+h+'</h1>','<p>'+d+'</p>',
        demo===3?stack(btn('path','阿澈愿收 4,000，双方一起平仓','solid','close'),btn('path','小周付 6,000，接走多份','','sale')):
        a?btn('nextDemo',a+' →','solid'):stack(btn('new','创建自己的合约　→','solid'),btn('path',closed?'改走第三人接手':'改走双方平仓','',closed?'sale':'close')),
        demo?btn('backDemo','← 退回一步','link'):'',history(s)),
        stack(card(ticker(s)),balances(s))))
  }
  function render(){
    const activeTab=page==='room'?'markets':page
    const menu=[['new','建合约'],['markets','市场 '+store.markets.length],['library','图谱'],['demo','走一笔'],['rules','规则']]
    const views={new:newMarket,library,markets:listMarkets,room,backup,rules,demo:stage,
      audit:()=>stack('<h2>核对一份回执</h2>',small('按回执所列时刻重放全部事件。校验不证明交易者身份或来源真实。'),box('verify','粘贴回执 JSON','','',6,2000000),btn('verify','重放并核对','solid')),
      importRoom:()=>stack('<h2>导入市场副本</h2>',small('打开后可生成交易指令。副本本身无法记账。'),box('snap','粘贴市场 JSON','','',6,2000000),btn('openSnapshot','打开副本','solid'))}
    const body=views[page]()
    root.innerHTML='<header><button type="button" class="brand cursor-interaction" data-act="'+(guest?'refresh':'new')+'"><i></i>盲池<span>OPEN CONTRACT</span></button>'+(guest?tag('接单副本'):'<nav>'+menu.map(([k,s])=>btn(k,s,k===activeTab?'on':'')).join('')+'</nav>')+'</header>'+
      '<div data-key="notice" role="status"></div>'+
      (out?'<div class="out">'+stack(line('<h3>'+E(out.name)+'</h3>',btn('hide','关闭','link')),small(E(out.caption)),box('clip','可复制完整内容',out.content,'',5,10000000),btn('copy','复制','solid'))+'</div>':'')+
      '<div class="in '+(['rules','backup','audit','importRoom'].includes(page)?'narrow':'')+'">'+body+'</div>'+
      '<footer>'+small('APD 0.2　/　模拟交易　·　无真实资金　·　AZverse 未连接')+(net?btn('refresh','同步 · '+E(net.me),'link'):guest?'':btn('backup','备份与独立版','link'))+'</footer>'
    flash()
  }
  function flash(){
    const el=by('notice')
    if(el)el.innerHTML=(error?'<div class="err" role="alert">'+E(error)+'</div>':notice?note(E(notice),'ok'):'')+(warn?note(E(warn)+'　'+btn('backup','去备份','link'),'err'):'')
  }
  function confirmCmd(a,x){
    const w=net?.me||P.nick(val(a==='vote'?'judge':'alias'))
    const c={m:current().t.id,id:uid(),w}
    if(a==='offer')return {...c,op:a,k:P.units(val('strike')),dir:val('first')}
    if(a==='takeL'||a==='takeS')return {...c,op:'take',target:x,dir:a.slice(-1)}
    if(a==='order'){
      ok(/^\d+$/.test(val('qty')),'数量请填正整数')
      const side=val('side'),native=val('denom')==='native'?P.units(val('limit')):null
      return {...c,op:'limit',side,p:native?P.convert(native,view().K,side):+val('limit'),q:+val('qty'),native}
    }
    if(a==='join')return {...c,op:a,q:+val('joinN')}
    if(a==='vote')return {...c,op:a,v:P.units(val('result'),true),proof:val('proof')}
    return {...c,op:'cancel',target:x}
  }
  async function commit(next){
    const before=current(),s=P.replay(next)
    const count=P.replay(before).tape.length
    await persist({...store,markets:store.markets.map(x=>x.t.id===next.t.id?next:x)})
    notice=next===before?'已记录过这条指令，没有重复执行。':s.tape.length>count?'成交 '+(s.tape.length-count)+' 笔 · 最新多份价 '+s.tape.at(-1).p+' 点。':'已记入模拟账本。'
    pending=null
  }
  function preset(name){
    const m={
      equity:['下一轮融资公告首次明确披露的投后股权估值','百万美元','全球','创建至截止日，取公司官网最早明确披露这一数字的融资公告，不用融资额推算。未披露则等待超时处理。'],
      goods:['指定等级货物在截止日前最后一笔公开现货成交单价','元 / 公斤','',''],
      units:['创建后至截止日由客户签收的设备总数','台','','客户公开签收单，按唯一设备编号去重。资料不完整则不报数。']
    }[name]
    draft={asset:val('asset')||draft.asset,ref:draft.ref,metric:m[0],unit:m[1],scope:m[2]||val('scope'),source:m[3],maker:val('maker'),fee:Number(val('fee'))}
  }
  async function act(a,x=''){
    if(busy)return
    busy=true
    const oldout=out
    try{
      error='';notice=''
      if(a!=='copy')out=null
      if(guest)ok(['tab','refresh','offer','takeL','takeS','cancel','order','join','vote','hide','copy','receipt'].includes(a),'副本只生成单条指令')
      if(net&&['markets','room','new'].includes(a))store=load(await net.sync())
      if(['markets','library','rules','backup','audit','importRoom'].includes(a)){
        page=a
        if(page==='library'&&!object)object=db?.focus?.[0]||db?.n[0]?.[0]||''
      }else if(a==='new'){draft={};page='new'}
      else if(a==='preset')preset(x)
      else if(a==='object'){object=x;page='library'}
      else if(a==='page'){offset=Math.max(0,offset+Number(x));by('results').innerHTML=results();return}
      else if(a==='use'){draft={asset:who(x),ref:x};page='new'}
      else if(a==='fork'){draft={...current().t,parent:current().t.id};page='new'}
      else if(a==='create'){
        const end=Date.parse(val('end')),until=Date.parse(val('until'))
        ok(end>Date.now()&&until>end,'请把交易截止设在未来，核验截止放在其后')
        const t={v:P.V,id:uid(),asset:val('asset'),maker:net?.me||val('maker'),ref:val('asset')===draft.asset?draft.ref||'':'',
          parent:draft.parent||'',metric:val('metric'),unit:val('unit'),scope:val('scope'),source:val('source'),
          judges:val('judges').split(/[，,]/),fee:Number(val('fee')),born:Date.now(),end,until}
        const r=P.create(t)
        if(net)store=load(await net.create(r.t));else await persist({...store,markets:[...store.markets,r]})
        goto(t.id)
        notice='空合约已建立。没有人被自动分配仓位。'
      }else if(a==='room')goto(x)
      else if(a==='tab'){tab=x;pending=null}
      else if(a==='refresh'){if(net)store=load(await net.sync());notice=net?'已向主账本同步。':'已按本机时间复算。'}
      else if(['offer','takeL','takeS','cancel','order','join','vote'].includes(a)){
        const r=current(),cmd=confirmCmd(a,x),next=P.post(r,cmd)
        if(guest){
          out={name:'待主持人接收 · '+describe(cmd),caption:'本机没有成交。复制下方内容发给主持人，等待新版回执确认。',content:J({v:'INTENT/1',base:r,cmd})}
        }else{
          if(net){
            store=load(await net.post(r,cmd))
            notice='服务端已接收。可在账本中复核。'
          }else await commit(next)
          alias=cmd.op==='vote'?'':cmd.w
          if(!net&&cmd.op==='offer'&&!view(next).K){alias='';notice='开市单已冻结。可换人接单，也可从「邀请 / 收单」发出副本。'}
        }
      }else if(a==='snapshot')out={name:'当前市场数据',content:J(current()),caption:'对方可在「市场 → 导入市场」中粘贴，不含其他合约。'}
      else if(a==='share'){
        send('counterparty.html',Portable(null,null,current(),opt.style),'仅含这个市场的条款与完整事件。若下载被拦截，复制内容存为同名文件。','text/html;charset=utf-8')
      }else if(a==='openSnapshot'){
        const r=read(val('snap'));view(r)
        send('counterparty.html',Portable(null,null,r,opt.style),'在浏览器中打开这个独立副本后即可生成回单。','text/html;charset=utf-8')
      }else if(a==='previewIntent'){
        const packet=read(val('incoming')),r=current(),next=P.receive(r,packet)
        pending={packet,info:describe(packet.cmd)+' · '+(next===r?'已经入账':(view(next).tape.length-view(r).tape.length)+' 笔新成交')}
      }else if(a==='approve'){
        ok(pending?.packet,'请先预览')
        await commit(P.receive(current(),pending.packet))
        tab='ledger'
      }else if(a==='receipt')send('receipt.json',J(receipt(current(),Date.now())),'含本市场条款、代号、事件、头寸和结算。')
      else if(a==='verify'){
        const v=read(val('verify'))
        ok(P.eq(v,receipt(v.market,v.at)),'回执与重放结果不一致')
        notice='重放一致 · '+v.market.t.asset+' · '+v.tape.length+' 笔成交 · 抵押 '+v.pool+' 点。'
      }else if(a==='check'){checks=test(P)}
      else if(a==='demo'||a==='resetDemo'){page='demo';demo=0;ending=''}
      else if(a==='nextDemo'){demo++}
      else if(a==='path'){ending=x;demo=4}
      else if(a==='backDemo'){demo=Math.max(0,demo-1)}
      else if(a==='offline'||a==='clean'){
        const clean=a==='clean'
        send(clean?'open-contract.html':'my-markets.html',Portable(clean?null:db,{...(clean?blank():store),edition:uid()},null,opt.style),clean?'纯净源码，无底表和既有账本。':'仅供自己保存，包含私人研究底表和全部已存市场。','text/html;charset=utf-8')
      }else if(a==='export')send('ledger.json',J(store),'包含所有市场的条款、代号与原始指令。')
      else if(a==='bring'){
        const data=load(read(val('restore'))),set=new Map(store.markets.map(r=>[r.t.id,r]))
        for(const m of data.markets){
          const old=set.get(m.t.id)
          if(old)ok(P.eq(m.t,old.t)&&P.eq(old.log,m.log.slice(0,old.log.length)),'同一市场存在冲突或缺失记录，未应用')
          set.set(m.t.id,m)
        }
        await persist({...store,markets:[...set.values()]});page='markets';notice='合并成功。'
      }else if(a==='copy'){
        try{await navigator.clipboard.writeText(by('clip').value);notice='已复制。'}catch{by('clip').select();notice='内容已选中，请用系统复制快捷键。'}
        flash();return
      }
      render()
    }catch(e){out=oldout;error=e.message;flash()}
    finally{busy=false}
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-act]')
    if(b)act(b.dataset.act,b.dataset.arg||'')
  })
  function input(e){
    const k=e.target.dataset.key
    if(k==='asset')by('look').textContent=val(k)||'等待定义标的'
    if(k==='search'){query=val(k);offset=0;by('results').innerHTML=results()}
    if(k==='alias')alias=val(k)
    if(k==='incoming'&&pending){pending=null;notice='回单内容已变化，请重新预览';flash()}
    if(k==='denom')by('limit').value=''
    if(['side','limit','qty','denom'].includes(k))by('calc').innerHTML=orderTip(view())
  }
  root.addEventListener('input',input)
  root.addEventListener('change',e=>{if(['side','denom'].includes(e.target.dataset.key))input(e)})
  if(net){
    store=load(net.seed);page=store.markets.length?'markets':'new'
    net.watch(d=>{
      if(!busy&&d.rev>store.rev){
        if(page==='markets'){store=load(d);render()}
        else if(page==='room'){notice='有新指令抵达，请同步盘口后再交易。';flash()}
      }
    })
  }else if(!guest){
    try{
      const saved=host?window.openai?.widgetState?.privateContent?.pact:JSON.parse(window.localStorage.getItem(key)||'null')
      store=load(saved||opt.seed||blank());if(store.markets.length)page='markets'
    }catch{store=opt.seed||blank();warn='无法载入保存的账本，请核对备份。'}
    if(host)window.addEventListener('openai:set_globals',e=>{
      const next=e.detail?.globals?.widgetState?.privateContent?.pact
      if(!next||busy||warn||P.eq(next,store))return
      try{store=load(next);pending=null;if(page==='room'&&!current())page='markets';render()}catch{}
    })
  }
  render()
  return {act,read:()=>JSON.parse(J(store)),play,current,receipt}
}
