// SPDX-License-Identifier: MIT
function OpenlotApp(root,E,io,runTests){
  'use strict'
  const demo=io.local
  const deep=!demo&&/^#m[1-9][0-9]*$/.test(window.location.hash)?+window.location.hash.slice(2):0
  const github='https://github.com/tokenlubq/tokenlubq/tree/open-market-v1'
  const seeds=[
    ['Silica','机器人','关注能直接感测力的机器人执行器。按完全摊薄股权估值报价。','silica','F26'],
    ['Exosat','卫星通信','关注卫星物联网和专用通信网络。按完全摊薄股权估值报价。','exosat','S26'],
    ['Ethos Space Resources','太空能源','关注在月球就地制取硅的技术路线。按完全摊薄股权估值报价。','ethos-space-resources','S26']
  ].map(([name,category,about,url,batch])=>({name,category,about,batch,unit:'百万美元',link:'https://www.ycombinator.com/companies/'+url}))
  let v,tab=demo||deep?'desk':'find',mid=deep||1,side='B',px='',qty='1',note='',err='',busy=false,step=0,walkId=0,query='',more=6,offset=0,show=0,checks=[],raw='',draft={},readSeq=0
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const fmt=x=>x==null?'—':new Intl.NumberFormat('en-US',{maximumSignificantDigits:7}).format(x)
  const pts=x=>x==null?'—':(x/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  const pnl=x=>'<b class="'+(x>0?'up':x<0?'dn':'')+'">'+(x>0?'+':'')+pts(x)+'</b>'
  const who=u=>demo?['旁观','席位 A','席位 B','席位 C','样例 D','样例 E'][u]||'—':u?'账户 '+String(u).padStart(3,'0'):'旁观'
  const market=()=>v?.markets.find(m=>m.id===mid)
  const $=key=>root.querySelector('[data-el="'+key+'"]')
  const b=(act,label,cls='',arg='')=>'<button type="button" class="cursor-interaction '+cls+'" data-act="'+act+'" data-arg="'+arg+'">'+label+'</button>'
  const link=(url,name)=>'<a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">'+esc(name)+' ↗</a>'
  const unit=m=>esc(m.unit)
  const val=(m,p)=>fmt(E.value(p,m.k))
  const round=m=>m.history.length+(m.done?0:1)
  const tag=m=>'#'+String(m.id).padStart(3,'0')
  const position=m=>m.z.q?(m.z.q>0?'多 ':'空 ')+fmt(Math.abs(m.z.q))+' 份':'无持仓'
  const title=(left,right='')=>'<div class="line head"><h3>'+left+'</h3>'+right+'</div>'
  const row=(l,r)=>'<div class="line item"><span>'+l+'</span><div>'+r+'</div></div>'
  const days=sec=>sec%86400===0?sec/86400+' 天':sec%3600===0?sec/3600+' 小时':sec%60===0?sec/60+' 分钟':sec+' 秒'
  const metric=(l,r)=>'<div><small>'+l+'</small><strong>'+r+'</strong></div>'
  const input=(key,label,value,attrs='')=>'<label>'+label+'<input data-field="'+key+'" value="'+esc(value)+'" '+attrs+'></label>'
  const zero=()=>{side='B';px='';qty='1';more=6;show=0;raw=''}
  const dir=s=>s==='B'?'买入':'卖出'
  const marked=m=>m.z.q?Math.abs(m.z.q)*(m.z.q>0?m.last:E.C-m.last)-m.z.basis:0
  function navigation(){
    return '<header><div class="logo"><em>///</em> OPENLOT <span>序数</span></div><nav>'+
      [['find','市场'],['desk','交易'],['wallet','账户'],['rules','规则']].map(([id,label])=>b('tab',label,tab===id?'on':'',id)).join('')+'</nav>'+
      b('new','＋ 创建市场','primary')+'</header>'+
      '<div class="bar"><div class="row"><span class="pulse">'+(demo?'本机演练':'多人模拟')+'</span><small>模拟金 · 不可提现</small></div><div class="row">'+
      (v.u?'<span>可用 <b>'+pts(v.free)+'</b></span>':'')+
      (demo?'<select data-field="seat" aria-label="切换演练席位">'+[1,2,3].map(i=>'<option value="'+i+'" '+(i===v.u?'selected':'')+'>'+who(i)+'</option>').join('')+'</select>':v.u?'<b>'+who(v.u)+'</b>':b('join','领取 10,000 点','solid'))+'</div></div>'
  }
  function walk(){
    if(!demo)return ''
    const text=['用三个席位，走完第一笔交易。','A 买入、B 卖出，各锁 50 点。','C 用 60 点接手。A 平仓，赚 10 点。','B 花 60 点平空，亏 10 点。C 平仓，盈亏为零。']
    const label=['三人演练 →','让 C 接手 →','让 B 平仓 →','看账户 →']
    return '<div class="guide line"><span><b>'+(step?step+' / 3':'快速体验')+'</b>　'+text[step]+'</span><div class="row">'+
      (step?b('stop','结束','quiet'):'')+b(step===3?'finish':'walk',label[step],'ink')+'</div></div>'
  }
  function list(){
    const rows=v.markets.filter(m=>(m.name+' '+m.category+' '+m.about+' '+tag(m)).toLowerCase().includes(query.trim().toLowerCase())).reverse()
    return rows.map(m=>'<button type="button" class="listing cursor-interaction" data-act="open" data-arg="'+m.id+'"><span><small>'+tag(m)+'　'+esc(m.category)+'</small><strong>'+esc(m.name)+'</strong></span><span>'+(!m.done?'第 '+round(m)+' / '+m.rounds+' 轮':'已结算')+'<small>未平仓 '+fmt(m.oi)+' 份</small></span><span><b>'+(m.last==null?'等待首笔':val(m,m.last))+'</b><small>'+unit(m)+'</small></span><span>→</span></button>').join('')||
      '<div class="empty">'+(query?'没有匹配的市场。':'这里还没有合约。创建一个市场，无须自己接单。')+'</div>'
  }
  function find(){
    return '<section class="box">'+title('全部市场 · '+v.markets.length,b('new','创建自定义合约','solid'))+
      '<input data-field="query" aria-label="搜索市场" placeholder="搜索名称、行业或合约编号" value="'+esc(query)+'"><div data-el="list">'+list()+'</div></section>'+
      '<div class="spaced">'+title('早期项目','<small>YC 2026 · 资料样本</small>')+
      '<p>从一个有公开资料的团队开始。以下项目没有预设价格，未表示参与或认可。</p></div>'+
      '<div class="trio">'+seeds.map((s,i)=>'<section class="box seed"><small>YC '+s.batch+'　/　'+s.category+'</small><h3>'+esc(s.name)+'</h3><p>'+s.about+'</p><div class="line">'+link(s.link,'查看原文')+b('seed','用它建市场','solid',i)+'</div></section>').join('')+'</div>'
  }
  function create(){
    const f=draft
    return '<section class="box narrow">'+title('创建市场',b('tab','返回市场','quiet','find'))+
      '<p>定义大家要给什么报价。发布后口径和规则锁定，任何人可用不同参数另开一份。</p><div class="form">'+
      input('name','标的名称',f.name,'maxlength="48" placeholder="公司、设备、原料或自定义指数"')+input('category','分类',f.category,'maxlength="20" placeholder="如 机器人"')+
      '<label class="wide">报价口径<textarea data-field="about" maxlength="300" rows="3" placeholder="例如该公司完全摊薄后的整体股权估值。请明确所报数值的含义。">'+esc(f.about)+'</textarea></label>'+
      '<div class="wide">'+input('link','公开资料链接（可选）',f.link,'maxlength="240" placeholder="https://"')+'</div>'+
      input('unit','报价单位',f.unit,'maxlength="20" placeholder="如 百万美元、元 / 公斤"')+
      input('k','换算基准 K',f.k,'type="number" step="any" placeholder="自定正数"')+
      '<div class="wide help" data-el="range"></div>'+
      input('seconds','每轮秒数',f.seconds,'type="number" min="15" max="604800"')+
      input('rounds','总轮次',f.rounds,'type="number" min="3" max="720"')+
      '<div class="wide help">最后三轮的有效合约点数取中位数结算，空轮沿用上次成交。没有任何成交就不产生结算价。'+(demo?'演练时手动推进所选市场。':'发布后按服务器时钟运行。')+'</div>'+
      '<div class="wide">'+b(v.u?'publish':'join',v.u?'发布市场 · 持仓为零':'领取模拟账户后发布','primary full')+'</div></div></section>'
  }
  function range(){
    if(!$('range'))return
    const k=+draft.k
    $('range').textContent=k>0&&Number.isFinite(k)?'K 对应每份 50 点。可报 '+fmt(k/9999)+' 至 '+fmt(k*9999)+' '+(draft.unit||'')+'。K 不产生首笔成交价。':'K 只决定换算比例。输入一个正数，查看可报价范围。'
  }
  function chart(m){
    const data=m.history.slice(-36)
    if(!data.some(h=>h.p!==null))return '<div class="empty chartblank">'+(m.last==null?'等待首次成交':'近 36 轮没有成交')+'<small>空轮不画价格，双方限价交叉后才会成交。</small></div>'
    return '<div data-el="plot" class="plot"></div><div class="line caption"><small>轮次 '+data[0].round+' — '+data.at(-1).round+'　·　隐含报价 / '+unit(m)+'</small><small>柱高为成交份数</small></div>'
  }
  function draw(){
    const el=$('plot'),m=market()
    if(!el||!m)return
    const w=Math.max(115,Math.floor(el.clientWidth)),h=192
    const data=m.history.slice(-36), values=data.map(r=>E.value(r.p,m.k)),live=values.filter(p=>p!=null)
    const low=Math.min(...live),high=Math.max(...live),pad=(high-low||high)*.12
    const top=high+pad,bottom=Math.max(0,low-pad),vol=Math.max(...data.map(r=>r.qty))
    const x0=Math.min(100,Math.max(70,Math.max(fmt(low).length,fmt(high).length)*7+8),w*.39), x1=w-8
    const dx=(x1-x0)/Math.max(data.length-1,1)
    const y=p=>8+132*(top-p)/(top-bottom)
    let grid='',bars='',marks='',line='',hit='',prev=false
    for(let i=0;i<=3;i++){
      const p=bottom+(top-bottom)*i/3,yy=y(p)
      grid+='<path d="M'+x0+' '+yy+' H'+w+'" stroke="var(--ol-rule)" stroke-dasharray="3 4"/><text x="1" y="'+(yy+4)+'">'+esc(fmt(p).length*7>x0-3?p.toExponential(2):fmt(p))+'</text>'
    }
    data.forEach((r,i)=>{
      const x=data.length===1?(x0+x1)/2:x0+i*dx,p=values[i],bw=Math.min(13,dx*.64)
      if(p!=null){
        line+=(prev?' L':' M')+x+' '+y(p)
        marks+='<circle cx="'+x+'" cy="'+y(p)+'" r="'+(i===data.length-1?4:2)+'"/>'
        bars+='<rect x="'+(x-bw/2)+'" y="'+(188-31*r.qty/vol)+'" width="'+bw+'" height="'+31*r.qty/vol+'" rx="1"/>'
      }
      prev=p!=null
      const msg='第 '+r.round+' 轮 · '+(p==null?'未成交':fmt(p)+' '+m.unit+' · '+r.qty+' 份')
      hit+='<rect data-plot-round="'+r.round+'" x="'+(x-dx/2)+'" y="0" width="'+dx+'" height="'+h+'" fill="transparent"><title>'+esc(msg)+'</title></rect>'
    })
    el.innerHTML='<svg role="img" aria-label="近 '+data.length+' 轮隐含报价，最低 '+fmt(low)+'，最高 '+fmt(high)+'" width="100%" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+grid+'<g fill="var(--ol-chart)" opacity=".32">'+bars+'</g><path d="'+line+'" stroke="var(--ol-chart)" stroke-width="2.5" stroke-linejoin="round" fill="none"/><g fill="var(--ol-chart)">'+marks+'</g>'+hit+'</svg>'
  }
  function summary(m){
    const previous=m.history.filter(h=>h.p!=null).at(-2)?.p
    const delta=previous?(E.value(m.last,m.k)/E.value(previous,m.k)-1)*100:null
    return '<section class="box main"><div class="line"><small>'+tag(m)+'　/　'+esc(m.category)+'　/　'+(m.done?'已到期':'第 '+round(m)+' / '+m.rounds+' 轮')+'</small>'+
      '<div class="row">'+(!demo?b('share','分享','quiet'):'')+b('tab','切换市场','quiet','find')+'</div>'+'</div>'+
      '<h2>'+esc(m.name)+'</h2><div class="price"><strong>'+val(m,m.last)+'</strong> '+unit(m)+(delta==null?'':'<b class="'+(delta<0?'dn':'up')+'">'+(delta>0?'+':'')+delta.toFixed(2)+'%</b>')+'</div>'+
      '<small>上次成交隐含报价'+(m.last?'　·　合约 '+pts(m.last)+' 点 / 份':'')+'</small>'+
      chart(m)+'<div class="metrics">'+metric('未平仓',fmt(m.oi)+' 份')+metric('上轮成交',fmt(m.history.at(-1)?.qty||0)+' 份')+metric(m.done?'结算点数':'每轮',m.done?pts(m.settle):days(m.seconds))+'</div>'+
      '<details><summary>标的与合约条款</summary><p>'+esc(m.about)+'</p>'+
      row('发起人',who(m.creator))+row('基准 K',fmt(m.k)+' '+unit(m))+row('可报区间',fmt(m.k/9999)+' – '+fmt(m.k*9999))+
      row('到期结算','末三轮有效点数中位数')+(!demo?row('到期时刻',esc(new Date(m.start+m.rounds*m.seconds*1000).toLocaleString())):'')+
      '<div class="line">'+(m.link?link(m.link,'发起人提供的资料'):'')+b('fork','复制条款另建市场','solid')+'</div></details></section>'
  }
  function ticket(m){
    const end=m.done
    return '<section class="box ticket">'+title('限价委托','<small data-el="time">'+(end?'已到期':demo?'手动推进':'等待同步')+'</small>')+
      (end?'<p>合约已结束，未平仓份额已全部结清。</p>'+row('结算隐含报价',val(m,m.settle))+row('结算点数',pts(m.settle))+b('fork','沿用条款新建市场','primary full'):
      '<div class="switch">'+b('side','买入','buy '+(side==='B'?'active':''),'B')+b('side','卖出','sell '+(side==='S'?'active':''),'S')+'</div>'+
      input('px','报价 · '+unit(m),px,'type="number" step="any" placeholder="输入你的判断"')+
      input('qty','份数',qty,'type="number" min="1" max="100000" step="1"')+
      '<div data-el="preview" aria-live="polite"></div>'+
      b(v.u?'place':'join',v.u?'提交'+dir(side)+'委托':'领取模拟账户','full '+(side==='B'?'buy':'sell')+' active')+
      '<p class="explain">本轮结束后统一定价，未成交部分自动撤销。先平反向仓位，超出部分开仓。</p>'+
      (demo?b('next','结束本轮并撮合','solid full'):'') )+
      '<div class="position">'+row('当前仓位',position(m))+row('已实现盈亏',pnl(m.z.realized))+
      (m.z.q?row('按末次成交估算',pnl(marked(m)))+b('exit','填入平仓单','quiet'):'')+'</div></section>'
  }
  function calc(m){
    const p=E.tick(Number(px),m.k),q=Number(qty)
    const f=E.quote(m.z,m.mine,side,p,q)
    return {p,q,...f}
  }
  function preview(){
    const m=market(),el=$('preview')
    if(!el||!m)return
    try{
      if(!px){
        el.innerHTML=row('可用模拟金',pts(v.free))+row('每份多空合计','100.00 点')
        return
      }
      const a=calc(m)
      el.innerHTML=row('档位对应报价',val(m,a.p))+row('合约点数 / 份',pts(a.p))+
        row('新增冻结',pts(a.delta)+' 点')+row('新增平仓 / 开仓',a.exit+' / '+a.open+' 份')+
        (v.u&&a.delta>v.free?'<small class="dn">余额不足</small>':'')
    }catch(e){el.innerHTML='<p class="dn">'+esc(e.message)+'</p>'}
  }
  function orders(m){
    return '<section class="box">'+title('我的委托 · '+m.mine.length,'<small>本轮有效</small>')+
      (m.mine.map(o=>row('<b class="'+(o.side==='B'?'up':'dn')+'">'+dir(o.side)+'</b>　'+val(m,o.p)+' × '+o.q+' 份',b('cancel','撤销','quiet',o.id))).join('')||
        '<p>本轮没有挂单。'+(demo&&!m.done?'提交后可切换席位，给出另一侧的报价。':'')+'</p>')+'</section>'
  }
  function audit(m){
    const recent=m.history.slice(-more).reverse()
    const selected=show?m.history[show-1]:null
    const h=selected||recent[0]
    if(!h)return '<section class="box">'+title('公开成交记录')+'<p>每轮结束后，参与撮合的全部限价与分配结果在这里公开。</p></section>'
    return '<section class="box">'+title('公开成交记录',b('export','导出核验数据','quiet'))+
      '<div class="tape"><div class="trow labels"><span>轮次</span><span>隐含报价</span><span>合约点数</span><span>成交份数</span></div>'+
      recent.map(r=>'<button type="button" class="trow cursor-interaction '+(h.round===r.round?'selected':'')+'" data-act="inspect" data-arg="'+r.round+'"><span>R'+r.round+'</span><span>'+val(m,r.p)+'</span><span>'+pts(r.p)+'</span><span>'+r.qty+'</span></button>').join('')+
      '</div>'+(more<m.history.length?b('more','展开更早轮次','quiet'):'')+
      '<div class="receipt">'+title('第 '+h.round+' 轮回执',b('verify','重算本轮','solid',h.round))+
      '<p>'+(h.p?('可成交区间 '+pts(h.lo)+' – '+pts(h.hi)+' 点，统一成交 '+pts(h.p)+' 点。'):'没有相交报价，本轮无价格。')+'</p>'+
      h.orders.map(o=>row('#'+o.id+' '+who(o.u)+'　'+dir(o.side)+' '+pts(o.p)+' 点','成交 '+o.fill+' / '+o.q)).join('')+
      '<div data-el="verified" role="status"></div></div></section>'
  }
  function desk(){
    const m=market()
    if(!m)return find()
    return '<div class="grid"><div class="stack">'+summary(m)+orders(m)+'</div>'+ticket(m)+'</div>'+audit(m)
  }
  function wallet(){
    const rows=v.markets.filter(m=>m.z.q||m.z.realized||m.mine.length||m.history.some(h=>h.orders.some(o=>o.u===v.u&&o.fill)))
    const total=fn=>rows.reduce((a,m)=>a+fn(m),0)
    return '<section class="box">'+title(who(v.u)+' · 模拟账户',!v.u?b('join','领取模拟账户','solid'):'')+
      '<div class="metrics">'+metric('可用 / 点',pts(v.free))+metric('挂单冻结',pts(v.held))+metric('持仓成本',pts(total(m=>m.z.basis)))+'</div>'+
      row('已实现盈亏',pnl(total(m=>m.z.realized)))+row('持仓浮动盈亏',pnl(total(marked)))+
      row('按最后成交估算的净值',pts(v.cash+total(m=>m.z.basis+marked(m))))+
      '<p>模拟账户初始 10,000 点。估算净值不保证能按该价格退出。</p></section>'+
      '<section class="box">'+title('持仓与交易过的市场')+(rows.map(m=>'<div class="entry">'+title(esc(m.name),b('open','查看','solid',m.id))+row(position(m),'挂单 '+m.mine.length+' 笔')+
      row('已实现',pnl(m.z.realized))+row('浮动',pnl(marked(m)))+'</div>').join('')||'<p>暂无成交或挂单。</p>')+'</section>'
  }
  function rules(){
    return '<section class="box narrow">'+title('公开规则　v'+E.version,link(github,'MIT 源码'))+
      '<h4>01　自由创建</h4><p>任何模拟账户都能定义标的、单位、换算基准 K、轮长和期限。创建者无须报价，平台不持仓。合同只记模拟点数，不授予股权、现货或兑付权。</p>'+
      '<h4>02　每份 100 点</h4><p>输入报价 V，取最接近的整数档 p = round(10000 × V ÷ (V + K))，半档向上。显示报价 K × p ÷ (10000 − p)。有效档位 1 至 9999。K 决定精度，可报区间为 K / 9999 至 9999 K。</p>'+
      '<p>每份多头投入 p / 100 点，空头投入剩余部分。限价按最近档位生效，核对预览后再提交。盈亏按点差计算，与估值涨跌幅不成正比。</p>'+
      '<h4>03　按轮撮合</h4><p>每账户每市场每轮限一个方向，最多 32 档。买价高者、卖价低者优先，同价按提交顺序。两边从最优开始配对，直到不能成交。最后一对的买卖档位取平均并向下取整，全轮统一结算。未成交余额解冻。</p>'+
      '<h4>04　退出与到期</h4><p>反向成交先平仓，余量开仓。平仓不重复收取保证金。末三轮各取最近成交档位的中位数，首笔之前的空轮跳过。只剩两个值取均值向下取整，只有一个值就用该值。全程无成交则无结算价。</p>'+
      '<h4>05　可复核的范围</h4><p>收盘公开入选订单和各自成交量。复算能验证所列订单的分配，无法证明运营者没有漏单。轮内报价对其他账户隐藏，服务器能读取。允许多账号的模拟系统可能被操纵，价格仅代表参与者的模拟交易。</p>'+
      '<div class="line">'+b('check','运行规则测试','primary')+(demo?b('backup','导出演练记录','solid'):'')+'</div>'+
      (checks.length?'<p class="up">'+checks.length+' 组测试通过</p>'+checks.map(x=>'<div class="item">✓　'+esc(x)+'</div>').join(''):'')+'</section>'
  }
  function clock(){
    const el=$('time'),m=market()
    if(!demo&&el&&m&&!m.done){
      const seconds=Math.max(0,Math.ceil((m.due-Date.now()-offset)/1000))
      el.textContent=seconds?'剩余 '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'等待出清'
    }
  }
  function render(){
    if(!v)return
    root.innerHTML='<div class="wrap">'+navigation()+
      '<main>'+(tab==='desk'||tab==='find'?walk():'')+
      '<div role="status" data-el="notice"></div>'+
      (v.warning?'<p class="dn">'+esc(v.warning)+'</p>':'')+
      ({desk,find,wallet,rules,create}[tab]||find)()+
      (raw?'<section class="box">'+title('复制 JSON',b('hide','收起','quiet'))+'<textarea readonly rows="6">'+esc(raw)+'</textarea></section>':'')+
      '</main><footer class="line"><span>OPENLOT　 /　 v1.0　 模拟合约 · 无股权交割</span>'+link(github,'查看开源规则')+'</footer></div>'
    notify()
    preview()
    range()
    draw()
    clock()
  }
  function notify(){
    const n=$('notice')
    if(n)n.innerHTML=err?'<div class="notice bad" role="alert">'+esc(err)+'</div>':note?'<div class="notice">'+esc(note)+'</div>':''
  }
  function exportJSON(obj,file){
    raw=JSON.stringify(obj,null,2)
    try{
      const a=document.createElement('a')
      const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
      a.href=url
      a.download=file+'.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(url),3000)
    }catch(_){}
    note='下方也可复制完整 JSON。'
  }
  function accept(next){
    v=next
    offset=v.now-Date.now()
    if(!market()&&v.markets.length){if(deep===mid){tab='find';note='此实例暂未找到链接中的市场。'}mid=v.markets.at(-1).id}
  }
  async function load(){
    if(busy)return
    const seq=++readSeq
    try{
      const next=await io.act()
      if(seq!==readSeq||busy)return
      if(v&&!demo){
        const same=JSON.stringify({...v,now:0,id:0})===JSON.stringify({...next,now:0,id:0})
        if(same&&err!=='同步失败，正在重试。'){offset=next.now-Date.now();return}
      }
      const prior=market(),focus=root.ownerDocument?.activeElement?.dataset?.field
      accept(next)
      if(prior&&market()&&prior.history.length!==market().history.length){show=0;note='已进入新轮次或到期，请核对最新回执。'}
      if(err==='同步失败，正在重试。')err=''
      render()
      if(focus)root.querySelector('[data-field="'+focus+'"]')?.focus()
    }catch(e){
      err='同步失败，正在重试。'
      if(v)notify()
      else root.innerHTML='<div class="box" role="alert">'+err+' '+b('retry','重试','solid')+'</div>'
    }
  }
  root.addEventListener('input',e=>{
    const field=e.target.dataset.field,val=e.target.value
    if(field==='px'){px=val;preview()}
    else if(field==='qty'){qty=val;preview()}
    else if(field==='query'){query=val;$('list').innerHTML=list()}
    else if(field&&tab==='create'&&field!=='seat'){draft[field]=val;range()}
  })
  root.addEventListener('change',e=>{
    if(e.target.dataset.field==='seat')action('seat',e.target.value)
  })
  root.addEventListener('click',e=>{
    const button=e.target.closest('[data-act]')
    if(button)action(button.dataset.act,button.dataset.arg)
    else if(e.target.dataset.plotRound)action('inspect',e.target.dataset.plotRound)
  })
  async function action(key,arg){
    if(busy)return
    if(key==='retry')return load()
    busy=true
    readSeq++
    err=note=''
    const m=market()
    const send=async a=>accept(await io.act({...a,nonce:v.nonce||0}))
    try{
      switch(key){
        case 'share':{
          const url=window.location.origin+'/#m'+mid
          try{await navigator.clipboard.writeText(url);note='已复制该市场链接。'}
          catch(_){note='市场链接 '+url}
          break
        }
        case 'tab':tab=arg;raw='';break
        case 'open':mid=+arg;tab='desk';zero();break
        case 'seat':await send({op:'seat',u:+arg});zero();break
        case 'join':await send({op:'join'});note='已领取账户。清除浏览器登录信息会丢失此账户。';break
        case 'new':case 'seed':case 'fork':
          draft={unit:'百万美元',seconds:300,rounds:12,...(key==='seed'?seeds[+arg]:key==='fork'?E.spec(m):{})}
          tab='create';raw='';break
        case 'publish':{
          const spec=E.spec({...draft,k:Number(draft.k),rounds:Number(draft.rounds),seconds:Number(draft.seconds)})
          await send({op:'new',spec})
          mid=v.id;tab='desk';zero();note='市场已创建，首笔价格由交叉报价产生。';break
        }
        case 'side':side=arg;break
        case 'exit':
          if(m.mine.length)throw Error('请先撤掉当前委托，再填入全部平仓份额')
          side=m.z.q>0?'S':'B';qty=String(Math.abs(m.z.q));px=String(E.value(m.last,m.k))
          note='已按末次成交填入平仓单，请核对限价并提交。';break
        case 'place':{
          const {p,q}=calc(m)
          await send({op:'order',m:mid,round:round(m),p,q,side})
          note=demo?'委托已登记。切换到另一席位提交对向报价，再结束本轮。':'委托已登记，等待本轮截止。'
          px='';qty='1';break
        }
        case 'cancel':await send({op:'cancel',m:mid,round:round(m),id:+arg});note='已撤销，冻结金额已重算。';break
        case 'next':{
          await send({op:'step',m:mid,round:round(m)})
          const h=market().history.at(-1)
          note='第 '+h.round+' 轮'+(h.p?'成交 '+h.qty+' 份，每份 '+pts(h.p)+' 点。':'未成交，已释放挂单冻结。')+(market().done?' 已到期。':'')
          show=0;raw='';break
        }
        case 'walk':
          await send({op:'walk',stage:step+1,m:walkId});step++;mid=walkId=v.id;tab='desk';zero();break
        case 'stop':step=0;break
        case 'finish':step=0;tab='wallet';break
        case 'inspect':show=+arg;more=Math.max(more,m.history.length-show+1);break
        case 'more':more+=12;break
        case 'verify':{
          const h=m.history[+arg-1],a=E.auction(h.orders)
          const ok=a.p===h.p&&a.qty===h.qty&&a.lo===h.lo&&a.hi===h.hi&&a.orders.every((o,i)=>o.fill===h.orders[i].fill)
          $('verified').textContent=ok?'✓ 已重算，价格、数量和逐单分配一致。':'核验失败，请检查数据。'
          return
        }
        case 'check':checks=runTests(E,true);break
        case 'export':exportJSON({version:E.version,terms:E.spec(m),id:m.id,start:m.start,history:m.history,settle:m.settle,done:m.done},'openlot-'+mid);break
        case 'backup':exportJSON(io.records(),'openlot-demo');break
        case 'hide':raw='';break
      }
      render()
    }catch(e){
      err=e.message||'操作失败'
      notify()
    }finally{busy=false}
  }
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(root)
  else window.addEventListener('resize',draw)
  if(!demo){setInterval(clock,1000);setInterval(load,3500)}
  load()
  return load
}
