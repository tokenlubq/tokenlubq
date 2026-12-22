// SPDX-License-Identifier: MIT
function FieldDesk(root,base,P,tests,kit){
  'use strict'
  const host=kit.host
  const initial=()=>({v:1,origins:{},star:[],mine:[],notes:[],rounds:[],links:[],facts:[],last:'',patch:{}})
  const clone=x=>JSON.parse(JSON.stringify(x))
  const ensure=(ok,msg)=>{if(!ok)throw Error(msg)}
  const S=x=>String(x??'')
  const E=x=>S(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
  const one=k=>root.querySelector('[data-id="'+k+'"]')
  const get=k=>one(k)?.value?.trim()||''
  const stamp=x=>new Date(x).toLocaleString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
  const day=t=>new Date(t).toLocaleDateString('sv-SE')
  const plus=n=>day(Date.now()+n*86400000)
  const key=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)
  const moreInfo='https://github.com/tokenlubq/tokenlubq/tree/open-market-v1/discovery'
  const canSeal=!!globalThis.crypto?.subtle&&!!globalThis.crypto?.getRandomValues
  const storeKey='first-price.1.'+(base.stamp||'blank')+'.'+base.n.length+'.'+(kit.start?.edition||'default')
  const chip=x=>'<span class="pill">'+E(x)+'</span>'
  const dim=x=>'<small>'+x+'</small>'
  const btn=(a,txt,cls='',arg='')=>'<button type="button" class="cursor-interaction '+cls+'" data-do="'+a+'" data-val="'+E(arg)+'">'+txt+'</button>'
  const line=(l,r='',cls='')=>'<div class="line '+cls+'"><div>'+l+'</div><div>'+r+'</div></div>'
  const zone=(ttl,inner,side='')=>'<section class="block">'+line('<h3>'+ttl+'</h3>',side,'zoneTitle')+inner+'</section>'
  const link=(s,txt='原文')=>/^https?:\/\/[^\s"<>]+$/i.test(s)?'<a target="_blank" rel="noopener noreferrer" href="'+E(s)+'">'+E(txt)+' ↗</a>':''
  const field=(k,label,v='',pl='',n=100,kind='text')=>'<label>'+E(label)+'<input data-id="'+k+'" type="'+kind+'" maxlength="'+n+'" value="'+E(v)+'" placeholder="'+E(pl)+'" autocomplete="off"></label>'
  const area=(k,label,v='',pl='',n=560,r=3)=>'<label>'+E(label)+'<textarea data-id="'+k+'" placeholder="'+E(pl)+'" maxlength="'+n+'" rows="'+r+'">'+E(v)+'</textarea></label>'
  const pick=(k,label,items,v)=>'<label>'+E(label)+'<select data-id="'+k+'">'+items.map(([id,name])=>'<option value="'+E(id)+'" '+(S(id)===S(v)?'selected':'')+'>'+E(name)+'</option>').join('')+'</select></label>'
  const duo=(a,b)=>'<div class="duo">'+a+b+'</div>'
  const hint=x=>'<div class="hint">'+x+'</div>'
  const form=(title,body,back='home')=>'<div class="sheet">'+line('<h2>'+E(title)+'</h2>',btn(back,'返回','link'))+body+'</div>'
  const empty=t=>'<div class="empty">'+t+'</div>'
  const layout=(left,main)=>'<div class="desk">'+left+'<article>'+main+'</article></div>'
  const fold=(label,x)=>'<details><summary>'+label+'</summary>'+x+'</details>'
  const jsn=x=>JSON.stringify(x)
  const parse=x=>{try{return JSON.parse(x)}catch{throw Error('这段数据不完整，请复制完整的 JSON。')}}
  let state=initial(),id='',tab='home',keyword='',filter='lens',page=0,expanded=false,path=[],mode='main',status='',error='',warn='',busy=false,active='',view=null,output=null,checks=[],context=null,waiting=null,spot=[],draft=null,answer=null,follow=null
  let db,nodes,src,edges,qmap,rank
  const name=id=>nodes.get(id)?.[1]||id
  const cur=()=>nodes.get(id)
  const recs=(k=id)=>state.notes.filter(n=>n.obj===k)
  const watched=k=>state.star.includes(k)
  const bubble=(k,cls='')=>btn('go',E(name(k)),cls||'link',k)
  const sorted=a=>a.slice().sort((a,b)=>S(b[1]).localeCompare(S(a[1])))
  const isTeam=r=>r[3]==='项目团队'||r[2]==='早期公司'
  const isOrg=r=>r[2]==='公司与组织'&&!isTeam(r)
  const indexBy=(a,j=0)=>new Map(a.map(r=>[r[j],r]))
  const value=(x,u='')=>x===''||x==null?'—':E(x)+' '+E(u)
  const focus=()=>recs().at(-1)
  const kPrice=r=>isTeam(r)||isOrg(r)?'完全摊薄股权估值':'每单位参考价格'
  const kUnit=r=>isTeam(r)||isOrg(r)?'百万美元':'元 / 单位'
  function derive(){
    db={...base}
    for(const k of ['n','l','s','e']){
      const m=indexBy(base[k])
      for(const r of state.patch[k]||[])m.set(r[0],r)
      db[k]=Array.from(m.values())
    }
    db.n=db.n.concat(state.mine)
    db.l=db.l.concat(state.links)
    nodes=indexBy(db.n);src=indexBy(db.s);edges=new Map();qmap=indexBy(db.q)
    for(const e of db.l)for(const k of [e[1],e[3]]){
      if(!edges.has(k))edges.set(k,[])
      edges.get(k).push(e)
    }
    rank=new Map()
    for(const row of db.e)if(row[1]>(rank.get(row[2])||''))rank.set(row[2],row[1])
    if(!nodes.has(id))id=nodes.has(state.last)?state.last:nodes.has(base.focus?.[0])?base.focus[0]:db.n[0]?.[0]||''
  }
  function basics(d){
    ensure(d?.v===1&&d.patch&&['star','mine','notes','rounds','links','facts'].every(k=>Array.isArray(d[k])),'无效备份')
    ensure(d.mine.every(r=>Array.isArray(r)&&typeof r[0]==='string')&&d.links.every(r=>Array.isArray(r)),'对象或关系错误')
    for(const k of ['n','s','l','e'])ensure(!d.patch[k]||d.patch[k].every(r=>Array.isArray(r)&&typeof r[0]==='string'),'更新数据有误')
    return d
  }
  async function validate(d){
    basics(d)
    for(const r of d.rounds)await P.replay(r)
    return d
  }
  async function persist(){
    const s=jsn(state)
    warn=''
    if(host){
      try{
        if(!window.openai?.setWidgetState)throw Error()
        const val={privateContent:{pd1:state}}
        if(encodeURIComponent(jsn(val)).replace(/%[0-9a-f]{2}/ig,'x').length>15900)throw Error()
        await window.openai.setWidgetState(val)
      }catch(_){warn='本次更新暂存于页面内，离开前请用「备份」导出或保存独立版。'}
    }else{
      try{window.localStorage.setItem(storeKey,s)}
      catch(_){warn='浏览器未能保存本次更新，请导出备份。'}
    }
  }
  async function change(fn){
    const old=state
    const next=clone(state)
    fn(next)
    state=next
    try{derive();await persist()}catch(e){state=old;derive();throw e}
  }
  function progress(){
    const a=one('notice')
    if(a)a.innerHTML=(error?'<div role="alert" class="fail">'+E(error)+'</div>':status?'<div class="success">'+E(status)+'</div>':'')+(warn?hint(E(warn)+' '+btn('backup','备份','link')):'')
  }
  function sources(tokens,full=false){
    const ids=Array.from(new Set(S(tokens).split(/[,、，;\s]+/).filter(Boolean)))
    return ids.map(k=>{const s=src.get(k)
      if(!s)return dim(E(k))
      return full?'<div class="source">'+(link(s[2],s[1])||E(s[1]))+' '+dim(E(s[0])+' · '+E(s[3]))+(s[4]?'<p>'+ (link(s[4],'公司官网')||E(s[4]))+'</p>':'')+'</div>':link(s[2],s[0].startsWith('YC')?'YC 档案':s[0])
    }).join(' ')
  }
  function evidence(k){
    const r=nodes.get(k)
    return [r?.[6],...(edges.get(k)||[]).map(e=>e[4]),...db.e.filter(e=>e[2]===k).map(e=>e[4])].join(',')
  }
  function qs(k){
    const r=nodes.get(k),q=qmap.get(k)
    return q?.[1]||(r[2]==='人物'?'有哪些结果可以独立归因于这个人？':r[2]==='另类资产'?'它的稀缺性来自哪里，谁在实际使用？':isOrg(r)?'它连接的项目中，哪两个正在做同一件事？':'哪些真实使用记录，能区分首次尝试和持续需求？')
  }
  function factIDs(k){
    return [...db.e.filter(t=>t[2]===k).map(x=>x[0]),...(edges.get(k)||[]).map(x=>x[0]),...state.facts.filter(x=>x.obj===k).map(x=>x.id)]
  }
  const news=k=>{
    const last=recs(k).at(-1)
    return last?factIDs(k).filter(x=>!(last.seen||[]).includes(x)):[]
  }
  function pool(){
    const query=keyword.toLowerCase().trim().split(/\s+/).filter(Boolean)
    let set=db.n.filter(r=>{
      if(!query.length||filter!=='lens'){
        if(filter==='star'&&!watched(r[0]))return false
        if(filter==='early'&&r[2]!=='早期公司')return false
        if(filter==='team'&&(!isTeam(r)||r[2]==='早期公司'))return false
        if(filter==='org'&&!isOrg(r))return false
        if(filter==='people'&&r[2]!=='人物')return false
        if(filter==='other'&&r[2]!=='另类资产')return false
        if(filter==='mine'&&!r[0].startsWith('U-'))return false
      }
      if(!query.length)return true
      const text=r.concat(qs(r[0]),(edges.get(r[0])||[]).map(e=>[name(e[1]),e[2],name(e[3])].join(' '))).join(' ').toLowerCase()
      return query.every(q=>text.includes(q))
    })
    if(filter==='lens'&&!query.length){
      const top=[...state.star.slice().reverse(),...state.mine.map(x=>x[0]).reverse(),...(base.focus||[])]
      const recent=set.slice().sort((a,b)=>S(rank.get(b[0])).localeCompare(S(rank.get(a[0]))))
      set=Array.from(new Set([...top,...recent.map(r=>r[0])])).map(k=>nodes.get(k)).filter(Boolean)
    }
    return set
  }
  function results(){
    const a=pool(),n=6
    page=Math.max(0,Math.min(Math.ceil(a.length/n)-1,page))
    return line(dim(a.length+' 个对象'),dim((page+1)+' / '+Math.max(1,Math.ceil(a.length/n))),'pageN')+
      (a.slice(page*n,page*n+n).map(r=>btn('go','<strong>'+E(r[1])+'</strong>'+dim(E(r[4])+'  ·  '+E(r[0]))+(watched(r[0])?'<i>●</i>':''),'obj '+(id===r[0]?'sel':''),r[0])).join('')||empty('未找到。可换个词或添加新对象。'))+
      line(page?btn('prev','上一页','sub'):'',page*n+n<a.length?btn('next','下一页','sub'):'','pageN')
  }
  function rail(){
    return '<aside class="'+(expanded?'expanded':'')+'">'+field('find','搜索对象、问题或关系',keyword,'公司 / 人物 / ID / 行业')+
      pick('filter','',[['lens','全部 · 关注优先'],['star','我的收藏'],['mine','我添加的'],['team','公司与项目'],['early','早期公司 '+db.n.filter(r=>r[2]==='早期公司').length],['people','人物'],['org','机构与组织'],['other','另类资产']],filter)+
      btn('directory',expanded?'收起目录':'展开目录','sub dirs')+'<div data-id="results">'+results()+'</div>'+btn('create','＋ 记录新发现','outline full')+'</aside>'
  }
  function facts(){
    const r=cur(),q=qmap.get(id)
    const funding=sorted(db.f.filter(a=>a[0]===id))
    const events=db.e.filter(e=>e[2]===id).sort((a,b)=>S(b[1]).localeCompare(S(a[1])))
    const metrics=db.k.filter(e=>e[1]===id)
    const j=db.j.filter(e=>e[1]===id)
    return db.q.filter(x=>x[0]===id&&x!==q).map(x=>fold('另一个问题 · '+E(x[3]),'<p>'+E(x[1])+'</p>'+dim(E(x[2]))+btn('altQ','回答这个问题','link',x[3]))).join('')+(q?.[4]?'<p>'+E(q[4])+'</p>':'')+
      (r[2]==='早期公司'?'<p>'+E([r[9],r[8],r[10]?r[10]+' 人':''].filter(Boolean).join(' · '))+'</p>':'')+
      (funding.length?fold('查看 '+funding.length+' 轮融资披露',funding.map(x=>'<div class="evi">'+dim(E(x[1])+' · '+E(x[2])+'　'+sources(x[5]))+'<p>本轮 '+(x[3]?E(x[3])+' 百万 '+E(x[4]):'金额未单列')+(x[7]?' · 投后 '+E(x[7])+' 百万美元':'')+'</p>'+dim(E(x[6]))+'</div>').join('')+dim('融资额、披露估值、询价结果分别记录。')):'')+
      (events.length?fold('时间线 · '+events.length,events.map(e=>'<div class="evi">'+dim(E(e[1])+'　'+E(e[0])+'　'+sources(e[4]))+'<p>'+E(e[3])+'</p></div>').join('')):'')+
      (metrics.length?fold('历史指标 · '+metrics.length,metrics.map(x=>'<p>'+E(x[3])+' '+E(x[8]||x[4])+' '+sources(x[7])+'</p>').join('')):'')+
      (j.length?fold('原库判断 · '+j.length,j.map(x=>'<p>'+E(x[7])+' / '+E(x[3])+'　'+E(x[4])+' '+E(x[5])+'</p>').join('')):'')+
      fold('证据来源与边界',sources(evidence(id),true)||dim('尚未附原始来源'))+
      state.facts.filter(x=>x.obj===id).map(x=>'<div class="evi">'+dim(stamp(x.at)+'　我的证据　'+link(x.url))+'<p>'+E(x.body)+'</p></div>').join('')+
      btn('fact','＋ 增加一条证据','link')
  }
  function graph(k,all=false){
    const lines=edges.get(k)||[],limit=all?lines.length:5
    const other=e=>e[1]===k?e[3]:e[1]
    const shown=lines.slice().sort((a,b)=>Number(other(b)[0]==='P')-Number(other(a)[0]==='P')).slice(0,limit)
    const branch=shown.map(e=>{
      const x=other(e)
      return '<div class="limb">'+btn('go','<span>'+E(e[1]===k?e[2]+' →':'← '+e[2])+'</span><strong>'+E(name(x))+'</strong>','node',x)+(all?'<div class="boundary">'+dim(E(e[0])+'　'+E(e[5])+'　'+sources(e[4]))+'</div>':'')+'</div>'
    }).join('')
    const bridges=[]
    for(const e of lines){
      const via=other(e)
      for(const l of edges.get(via)||[]){
        const x=l[1]===via?l[3]:l[1]
        if(x!==k&&nodes.has(x)&&isTeam(nodes.get(x))&&!bridges.some(b=>b[0]===x)&&!lines.some(z=>other(z)===x))bridges.push([x,via,l])
        if(bridges.length>=3)break
      }
      if(bridges.length>=3)break
    }
    const nearby=db.n.filter(x=>x[4]===nodes.get(k)?.[4]&&x[0]!==k&&isTeam(x)).slice(0,4)
    return (lines.length?'<div class="tree"><div class="hub">'+E(name(k))+'</div><div class="twigs">'+branch+'</div></div>':dim('未记录直接关系。'))+
      (bridges.length?'<div class="bridge">'+dim('沿两条关系再走一步')+bridges.map(([x,via,l])=>line(bubble(via)+' <span>· '+E(l[2])+' ·</span> '+bubble(x),btn('carry','带着问题看','sub',x))).join('')+'</div>':
       nearby.length?'<div class="bridge">'+dim('同主题候选 · 非已证实关系')+nearby.map(x=>line(bubble(x[0]),btn('carry','带着问题看','sub',x[0]))).join('')+'</div>':'')+
      line(btn('relate','＋ 连接对象','link'),!all&&lines.length?btn('map','展开 '+lines.length+' 条关系','link'):'')
  }
  function main(){
    if(!id)return layout(rail(),zone('从一个尚未定价的对象开始','<p>添加你发现的人、项目、资产或问题。公开模板没有预置研究数据。</p>'+btn('create','记录第一个对象','primary')))
    const r=cur(),q=qmap.get(id),last=focus(),delta=news(id),total=state.rounds.filter(x=>x.t.ref===id).length
    const pathBar=path.length?'<div class="path">'+path.slice(-3).map(k=>bubble(k)).join(' / ')+' / '+E(name(id))+'</div>':''
    const history=last?line(dim(recs().length+' 次判断　'+(delta.length?'新增 '+delta.length+' 项证据或关系':'自上次记录暂无新增证据')+'　'+(last.when?'复看 '+E(last.when):'')),btn('history','前后对照','link'),'tint'):''
    const prompt=context?.question||qs(id)
    const head=pathBar+line('<span class="eyebrow">'+E(r[0])+'　 /　'+E(r[4])+'</span>',btn('star',watched(id)?'已收藏 ✓':'收藏 ＋','sub'))+
      '<h1>'+E(r[1])+'</h1><p class="desc">'+E(r[5])+'</p>'+
      line(dim(E(r[7])+'　'+E(r[3])),sources(S(r[6]).split(',')[0]),'origin')+
      (context?hint('从 '+E(name(context.from))+' 带来的问题　'+btn('clearContext','换回原问题','link')):'')+
      '<div class="ask"><small>'+(context?'换个对象，再问一次':q?.[3]?'研究问题　'+E(q[3]):q?'原库追问':'待验证的问题')+'</small><h2>'+E(prompt)+'</h2>'+
      (q?.[2]&&!context?'<p>'+E(q[2])+'</p>':'')+
      '<div class="actions">'+btn('note',last?'先不看上次，重新判断':'写下第一条判断','primary')+btn('start','发起询价','outline')+'</div></div>'+history+
      (total?line(dim(total+' 轮已建立'),btn('market','查看询价','link',id)):'')+
      (context?folderNote(context.from,context.question):'')
    return layout(rail(),head+zone('关系图谱',graph(id))+zone('事实与来源',facts()))
  }
  function folderNote(k,question){
    const n=recs(k).filter(x=>x.question===question).at(-1)
    return n?fold('看 '+E(name(k))+' 上的同一问题',noteCard(n)):dim('两次判断分别保留，相同问题可跨对象对照。')
  }
  function newObject(){
    return form('记录新发现','<p>它可以还没有价格，也可以暂时只有你一个人知道。</p>'+
      field('name','名称','','公司、技术或其他事物',100)+duo(pick('cat','类别',[['公司与组织','公司与组织'],['人物','人物'],['另类资产','另类资产'],['自定义','自定义']]),field('theme','领域','','如 能源',40))+
      area('what','我发现了什么','','保留具体事实和待核对的地方')+field('url','资料链接 · 可选','','https://',600)+
      (id?'<label class="tick"><input type="checkbox" data-id="rel"> 同时与 '+E(name(id))+' 建立关系</label>'+field('label','从新对象指向当前对象的关系','','如 共同创立、投资',50):'')+
      btn('saveObj','保存并打开','primary'))
  }
  function newLink(){
    return form('连接两个对象','<p>从 '+E(name(id))+' 指向下方对象。</p>'+
      field('target','搜索终点','','名称或 ID')+'<div data-id="choices">'+options('')+'</div>'+
      field('relname','关系','','如 创办、使用、投资',50)+area('limit','证据或边界','','这条关系能说明什么？')+
      btn('saveLink','加入我的图谱','primary'))
  }
  function options(s){
    const a=db.n.filter(r=>r[0]!==id&&(r[0]+' '+r[1]).toLowerCase().includes(s.toLowerCase())).slice(0,25)
    return pick('other','选择对象',a.map(r=>[r[0],r[1]+' · '+r[0]]))
  }
  function askform(){
    const r=cur(),n=follow||focus(),carry=context
    return form((n?'重新判断 · ':'写下判断 · ')+name(id),
      (n?hint('先独立写一次。保存后再对照旧答案。'):'')+
      area('question','这次在判断什么',carry?.question||n?.question||qs(id),'',300,2)+
      (follow?hint('上次要等的证据　'+E(follow.cond))+pick('outcome','核对后，条件如何？',[['yes','已经发生'],['no','已被反证'],['wait','还无法确认']],'wait')+area('why','新证据与出处','','写下发生了什么，不必回忆旧价格。',450,2):'')+
      area('thought','此刻我怎么想','','可以保留分歧和不确定，价格可空',750,3)+
      area('cond','什么证据会让我改主意？','','约定一个可复核的条件，例如第二批客户连续三个月复购',320,2)+
      duo(field('metric','衡量口径',carry?.metric||n?.metric||kPrice(r),'',150),field('unit','单位',carry?.unit||n?.unit||kUnit(r),'',36))+
      duo(field('value','我今天的判断 · 可空','','不参考上一笔',22),field('ifval','若条件成立，我会改到','','可空',22))+
      '<div data-id="change" aria-live="polite"></div>'+
      duo(field('region','适用地区 / 社群',carry?.region||n?.region||'全球','如 日本独立开发者',48),field('horizon','对应时点',carry?.horizon||n?.horizon||'当下','如 2027 年底',60))+
      field('when','下次复看',plus(7),'',16,'date')+
      (factIDs(id).length?pick('evidence','依据哪条记录',[['','暂不绑定'],...state.facts.filter(x=>x.obj===id).map(x=>[x.id,x.body.slice(0,52)]),...db.e.filter(x=>x[2]===id).map(x=>[x[0],x[1]+' '+x[3].slice(0,54)]),...(edges.get(id)||[]).map(x=>[x[0],name(x[1])+' '+x[2]+' '+name(x[3])])]):'')+
      btn('saveNote','保存，查看前后变化','primary')+dim('只存入你的记录。这里不会自动生成订单。'))
  }
  const money=x=>new Intl.NumberFormat('zh-CN',{maximumFractionDigits:6}).format(x)
  const difference=(a,b,u)=>{
    const x=Number(b)-Number(a)
    return '<strong class="accent">'+(x>0?'+':'')+money(x)+' '+E(u)+'</strong>　'+(x>0?'+':'')+money(Math.round(x/Number(a)*1000)/10)+'%'
  }
  function feedback(){
    if(!one('change'))return
    const a=get('value'),b=get('ifval')
    one('change').innerHTML=+a>0&&+b>0?hint('这条证据会改变我的报价　'+difference(a,b,get('unit'))):''
  }
  function noteCard(n){
    const same=x=>x.question===n.question&&x.metric===n.metric&&x.unit===n.unit&&x.horizon===n.horizon
    const old=recs(n.obj).filter(x=>x.at<n.at&&same(x)&&x.region===n.region&&x.price).at(-1)
    const prior=n.follow?state.notes.find(x=>x.id===n.follow):null
    const comparison=prior&&prior.price&&prior.ifval&&n.price&&same(prior)&&prior.region===n.region
    const proof=db.e.find(x=>x[0]===n.proof)||db.l.find(x=>x[0]===n.proof)
    const fact=state.facts.find(x=>x.id===n.proof)
    return '<div class="note">'+line(dim(stamp(n.at)+'　'+E(n.region)+'　'+E(n.horizon)),bubble(n.obj))+
      '<h4>'+E(n.question)+'</h4><p>'+E(n.thought)+'</p>'+
      (n.price?line(E(n.metric),'<strong>'+value(n.price,n.unit)+'</strong>'):'')+
      (old&&n.price?line(dim('较上次 '+E(old.price)),difference(old.price,n.price,n.unit),'tint'):'')+
      (n.cond?'<p class="soft">如果 '+E(n.cond)+'</p>':'')+
      (n.ifval?line('届时 '+value(n.ifval,n.unit),difference(n.price,n.ifval,n.unit),'tint'):'')+
      (prior?'<div class="tint">'+dim('上次条件 · '+E(prior.cond))+'<p>'+E(n.outcome==='yes'?'已发生':n.outcome==='no'?'已被反证':'尚未确认')+' · '+E(n.why)+'</p>'+
        (comparison?line('当时预想的变化',difference(prior.price,prior.ifval,n.unit))+line('今天实际改价',difference(prior.price,n.price,n.unit))+
          (n.outcome==='yes'?line('比当初条件价高 / 低',difference(prior.ifval,n.price,n.unit)):''):'')+'</div>':'')+
      (n.cond?btn('revisit','核对这条条件，再盲评一次','outline',n.id):'')+
      (proof?dim('依据 '+E(proof[0])+'　'+E(proof[0].startsWith('L')?name(proof[1])+' '+proof[2]+' '+name(proof[3]):proof[3])+' '+sources(proof[4])):fact?dim('依据 '+E(fact.body)):'')+
      line(dim(n.when?'约定复看 '+E(n.when):''),btn('fromNote','用此口径询价','link',n.id))+
      '</div>'
  }
  function timeline(){
    const list=recs().slice().reverse()
    const n=list[0]
    const same=n?state.notes.filter(x=>x.question===n.question&&x.metric===n.metric&&x.unit===n.unit&&x.horizon===n.horizon):[]
    const groups=new Map()
    for(const x of same)if(x.price)groups.set(x.obj+'|'+x.region,x)
    const places=groups.size>1?zone('同一问题，换一个地方或对象',dim('按对象、适用地区取最近一次个人判断。')+Array.from(groups.values()).map(x=>line(bubble(x.obj)+'　'+E(x.region),value(x.price,x.unit),'strip')).join('')):''
    return form('判断的变化 · '+name(id),btn('note','隐藏旧答案再写一次','primary')+places+
      (list.map(noteCard).join('')||empty('还没有判断。'))+
      zone('把最近的问题带到别处',graph(id)))
  }
  function review(){
    const set=Array.from(new Set([...state.star,...state.notes.map(n=>n.obj)])).filter(x=>nodes.has(x))
    const alerts=k=>{const n=recs(k).at(-1);return news(k).length?2:n?.when&&n.when<=day(Date.now())?1:0}
    set.sort((x,y)=>alerts(y)-alerts(x)||S(recs(x).at(-1)?.when||'9999').localeCompare(S(recs(y).at(-1)?.when||'9999')))
    return '<div class="sheet">'+line('<h2>再看一眼</h2>',dim(set.length+' 个对象 · '+state.notes.length+' 次判断'))+
      '<p>先凭今天的证据重答，再看过去的自己。按新增证据与约定复看日排序。</p>'+
      (set.map(k=>{const r=recs(k).at(-1),updated=news(k)
        return '<section class="record">'+line(bubble(k),chip(updated.length?'新增 '+updated.length+' 条':alerts(k)?'今天可复看':r?.when||'已收藏'))+
          '<h3>'+E(r?.question||qs(k))+'</h3>'+
          (updated.length?updated.slice(0,3).map(v=>{const f=state.facts.find(x=>x.id===v),e=db.e.find(x=>x[0]===v),l=db.l.find(x=>x[0]===v)
            return '<p>'+E(f?.body||e?.[3]||(l&&name(l[1])+' '+l[2]+' '+name(l[3]))||v)+'</p>'}).join(''):dim(r?'暂无新增证据':'还没有自己的判断'))+
          line(r?.cond?btn('revisit','核对条件，再次盲评','primary',r.id):btn('note',r?'重新判断':'写下判断','primary',k),r?btn('history','展开 '+recs(k).length+' 次记录','link',k):'','gap')+'</section>'
      }).join('')||empty('收藏一个对象，或留下你的第一条判断。')+btn('home','去发现','primary'))+'</div>'
  }
  function termsForm(){
    const r=cur(),a=draft||{},m=a.metric||kPrice(r),u=a.unit||kUnit(r)
    return form('发起一轮询价',line('<h3>'+E(r[1])+'</h3>',chip(r[0]))+
      '<p>只为一个明确的量提问。创建人可以全程不报价。全部为模拟意向，不交割、无持仓。</p>'+
      field('metric','要给什么报价',m,'例：某型号机器人每台采购价',180)+
      duo(field('unit','报价单位',u,'',36),pick('digits','小数位数',[0,1,2,3,4,5,6].map(n=>[n,n+' 位']),a.digits??2))+
      duo(field('scope','适用地区 / 社群',a.place||a.region||'全球','',48),field('asof','估值或观察时点',a.asof||a.horizon||'当下','',60))+
      pick('rule','遇到交叉的报价时',[['range','只披露可成交区间'],['mid','区间中点作为模拟出清价，向下取档']],a.rule||'range')+
      pick('method','如何收集报价',[['local','本机轮流填写 · 界面隐藏'],['sealed','异地邀请 · 先提交承诺，再开封']],a.mode||'local')+
      hint('发起人手动封盘。创建后条款锁定，所有人按同一规则复算。只公开上方条款，研究笔记留在自己的工作台。')+
      btn('publish','锁定条款并开始','primary'))
  }
  const current=()=>state.rounds.find(r=>r.t.id===active)
  const lastKind=r=>r.events.at(-1)?.kind
  const label=r=>({close:'已结束',void:'已作废',lock:'待开封',reveal:'待开封'}[lastKind(r)]||'收集中')
  const quantity=(t,p)=>E(P.display(p,t.digits))
  const tenor=t=>[t.unit,t.asof,t.place].map(E).join('　/　')
  function markets(){
    const all=state.rounds.filter(x=>!mode||mode==='all'||x.t.ref===mode).reverse()
    return '<div class="sheet">'+line('<h2>独立询价</h2>',id?btn('start','＋ 新一轮','primary'):'')+
      '<p>一轮只记录同一对象、口径、时间和范围的报价。没有相交的买卖意向，就不产生价格。</p>'+
      (mode&&mode!=='all'?line(bubble(mode),btn('market','全部询价','link')):'')+
      (all.map(r=>btn('room',line('<strong>'+E(r.t.name)+'</strong>',chip(label(r)))+'<p>'+E(r.t.metric)+'</p>'+dim(tenor(r.t)+'　·　'+stamp(r.t.created)),'record full',r.t.id)).join('')||empty('还没有询价。可以在任一对象下发起，也可以先试一轮虚构示例。'))+
      line(btn('sample','独立演练 · 虚构对象','outline'),btn('respond','填写他人的邀请','link'))+zone('复核回执',area('verify','粘贴完整 JSON','','',500000,2)+btn('checkReceipt','重放并核对','outline'))+'</div>'
  }
  function summarize(t,a){
    const stateText={empty:'无人报价',noBid:'暂时只有卖方',noAsk:'暂时只有买方',apart:'最高买价仍低于最低卖价',cross:'最大可成交区间'}
    return '<div class="outcome">'+dim(stateText[a.state])+
      (a.qty?'<h2>'+quantity(t,a.lo)+' — '+quantity(t,a.hi)+' '+E(t.unit)+'</h2>'+line('匹配 '+a.qty+' 模拟份',a.price?'模拟出清 '+quantity(t,a.price):'本轮不选单价'):'<h2>未形成价格</h2>'+(a.gap?'仍差 '+quantity(t,a.gap)+' '+E(t.unit):''))+'</div>'+
      '<div class="strip">'+line('<b>'+a.people+' 个报价代号</b>',dim('限价 × 份数　/　匹配'))+a.orders.map(o=>line(E(o.who)+'　'+dim(E(o.region))+'　'+(o.side==='B'?'买':'卖'),quantity(t,o.p)+' × '+o.q+'　/　'+o.fill,'rowdata')).join('')+'</div>'
  }
  function heading(t){
    return '<div class="terms">'+line(chip(t.mode==='sealed'?'异地密封':'本机模拟'),dim(t.v+'　·　'+stamp(t.created)))+
      '<h2>'+E(t.name)+'</h2><h3>'+E(t.metric)+'</h3><p>'+tenor(t)+'</p>'+
      dim(t.digits+' 位小数　·　'+(t.rule==='mid'?'区间中点向下取档':'只给区间')+'　·　手动封盘')+'</div>'
  }
  function bidFields(){
    return duo(field('who','本轮代号','','如 青松',40),field('region','报价者所在地区 · 可空','','如 东京',48))+
      pick('side','模拟方向',[['B','买入 · 我愿付的上限'],['S','卖出 · 我接受的下限']])+
      area('levels','每行写「价格 份数」，最多 16 档','','只填价格默认为 1 份',600,3)
  }
  function quoteForm(t){return P.parse(t,get('who'),get('region'),get('side'),get('levels'))}
  function contrastBoard(t,m){
    if(spot.length<2)return ''
    return zone('跨时间与地区对照',dim('以当前轮为参照，按对应时点和地区分别列出。差距取区间最近两端。样本与收集时间可能不同，不能据此推断地域或时间造成了差距。')+
      spot.map(row=>{
        const other=row.t,u=row.res
        const here=other.id===t.id
        let message=''
        if(!here&&m.result&&m.result.qty&&u.qty){
          if(other.digits!==t.digits)message='报价精度不同，仅并列'
          else{
            const d=P.contrast(row,{t,res:m.result})
            message=d.overlap?'重合 '+quantity(t,d.overlap[0])+' — '+quantity(t,d.overlap[1]):'当前轮至少'+(d.distance>0?'高 ':'低 ')+quantity(t,Math.abs(d.distance))+' '+E(t.unit)
          }
        }
        return line((here?'<b>当前轮 · '+E(other.place)+' · '+E(other.asof)+'</b>':btn('room',E(other.place)+' · '+E(other.asof),'link',other.id))+
          '<br>'+dim(stamp(other.created)+' · '+u.people+' 个代号 · '+u.qty+' 份'),
          (u.qty?quantity(other,u.lo)+' — '+quantity(other,u.hi)+' '+E(other.unit):'本轮未形成价格')+(message?'<br>'+dim(message):''),'strip')
      }).join(''))
  }
  function privateReview(t,m){
    if(!m.result)return ''
    const n=state.notes.find(n=>n.id===state.origins?.[t.id])
    if(!n)return ''
    const same=n.obj===t.ref&&n.region===t.place&&n.horizon===t.asof&&n.metric===t.metric&&n.unit===t.unit
    let mark='口径、适用地区或时点有变化，保留问题，不做价差比较。'
    if(same){
      const lo=Number(P.display(m.result.lo,t.digits)),hi=Number(P.display(m.result.hi,t.digits))
      mark=!n.price?'原判断未填价格。':!m.result.qty?'本轮没有区间，暂时无法比较。':line('当初的个人判断',value(n.price,n.unit))+
        hint(+n.price<lo?'低于区间下沿 '+money(lo-Number(n.price))+' '+E(n.unit):+n.price>hi?'高于区间上沿 '+money(Number(n.price)-hi)+' '+E(n.unit):'落在这轮意向的共同区间内。')
    }
    return zone('回到发起时的问题',dim('只在你的记录里显示，不写入回执。')+'<h4>'+E(n.question)+'</h4>'+mark+
      (n.cond?'<p>还要验证　'+E(n.cond)+'</p>'+btn('revisit','核对这条条件，再盲评一次','outline',n.id):btn('history','查看自己的判断','link')))
  }
  function room(){
    const r=current(),t=r.t,m=view,l=Array.from(m.live),sealed=t.mode==='sealed',ready=m.phase==='locked',done=m.phase==='done'||m.phase==='void'
    const pending=l.filter(x=>!x[1].o).length
    const people=l.map(([who,o])=>line(E(who),m.phase==='open'?btn('cancel','撤回','link',who):dim(o.o?'已开封':'待开封'),'rowdata')).join('')
    const local=!sealed&&m.phase==='open'?zone('留下一份意向',bidFields()+btn('bid','收下并隐藏','primary')+hint('本机仅隐藏界面，可切换代号演练。每个代号只用一个方向。调整前先撤回。')):''
    const action=sealed&&!done?zone(ready?'收集开封码':'发出邀请，收集承诺码',
      (!ready?'<p>把独立答题页发给对方，里面只有本轮条款。等所有人交来承诺码后封盘。</p>'+
      line(btn('inviteFile','保存独立答题页','outline'),btn('invite','复制邀请条款','link'))+btn('mineBid','我要提交密封报价','link'):
      '<p>已封盘。先把承诺清单发给所有人核对，再向他们收取开封码。缺席时只能等待或整轮作废。</p>'+btn('manifest','查看封盘清单','outline'))+
      area('code',ready?'粘贴开封码':'粘贴承诺码','','',12000,2)+btn('accept',ready?'核对并开封':'登记承诺','primary')):''
    const past=state.rounds.filter(a=>a.t.id!==active&&a.t.ref===t.ref&&a.t.metric===t.metric&&a.t.unit===t.unit)
    return form('询价记录',heading(t)+(m.result?summarize(t,m.result):m.phase==='void'?hint('缺席开封，本轮作废，不形成价格。'):action+local+
      zone('收到 '+l.length+' 份'+(ready?'　·　待开封 '+pending+' 份':''),people||dim('目前没有报价'))+
      (ready&&pending?btn('void','作废本轮','outline'):btn('close',sealed&&!ready?'封盘，开始开封':'结束本轮并计算','ink')))+
      (done?line((nodes.has(t.ref)?btn('repeat','沿用条款再问一轮','primary'):btn('market','返回询价','outline')),btn('receipt','导出回执','link'),'gap'):'')+
      (nodes.has(t.ref)?btn('go','回到 '+E(name(t.ref))+' 的研究页','link',t.ref):'')+
      privateReview(t,m)+contrastBoard(t,m)+
      (past.length?zone('同口径的其他轮次',past.map(a=>line(btn('room',E(a.t.place)+'　'+E(a.t.asof),'link',a.t.id),dim(stamp(a.t.created)+' · '+label(a)))).join('')):'')+
      fold('查看锁定条款',area('terms','条款 JSON',jsn(t),'',4000,5)),'market')
  }
  function respond(){
    return form('密封报价',!answer?area('invitation','粘贴邀请条款','','',2400,4)+btn('loadInvite','查看条款','primary'):
      heading(answer)+bidFields()+btn('seal','生成承诺码和开封码','primary')+hint('先提交承诺码。自己保存开封码，核对封盘清单后再交出。关闭后此处不会保留你的开封码。'),'market')
  }
  function lab(){
    return '<div class="sheet">'+line('<h2>规则 · '+P.version+'</h2>',link(moreInfo,'MIT 源码'))+
      '<p>模拟意向的自主价格发现协议。没有资金账户、股权交割、借贷、强平和投资收益。发起者无须当交易对手。</p>'+
      zone('01　先固定问题','<p>对象、量的定义、单位、适用地区、对应时点、报价精度、收单和出清方式一起锁定。发起人手动封盘。外部场所与本地报价分别处理，AZverse 接口默认关闭。</p>')+
      zone('02　收集与封盘','<p>本机模式只在界面隐藏。异地模式用 SHA-256 对条款、报价与随机数作承诺。先封盘，再核对揭示的内容。有人未开封就不能部分结算。收集者可能漏单，时间由本机提供，代号不能证明独立身份。</p>')+
      zone('03　找出交集','<p>每轮最多 256 个代号，每人一个方向，每档 1 至 100 万整份。价格为正，最多 6 位小数，整数档不超过 10¹⁴。买价从高到低，卖价从低到高，逐档配对。最后一对的卖价和买价限定最大可成交区间。无交叉则留空。</p>'+
      '<p>可仅报告区间，也可预先约定中点向下取档。同价按份数比例分配，零头按余数从大到小补足，仍相同按有效提交顺序。撤回重报重新排队。</p>')+
      zone('04　验证一轮','<p>完整回执含撤回记录和开封后的代号、地区与报价。复算能发现与所列输入不一致的分配，无法证明输入完整、操作者诚实或公司真实估值。对外发送前请先检查内容。</p>'+
      btn('checks','运行协议测试','primary')+(checks.length?'<div class="check">'+checks.map(x=>'<p>✓ '+E(x)+'</p>').join('')+(canSeal?'':dim('当前浏览器无法运行密封测试'))+'</div>':'')+
      line(btn('source','查看协议源码','link'),btn('sample','演练一轮','link'),'gap'))+'</div>'
  }
  function backup(){
    return form('我的数据',line(chip(host?'私人工作页':'本机独立版'),dim('底表快照 '+E(base.stamp)))+
      '<p>'+db.n.length+' 个对象　·　'+db.l.length+' 条关系　·　'+db.e.length+' 条事件　·　'+base.f.length+' 条融资记录</p>'+
      '<p>首次载入后独立运行。底表没有实时连接，任何操作都不会回写原表。'+(host?'工作页保存空间有限。需要长期记录时请保存独立版，或定期导出个人备份。':'变化保存在允许本地存储的浏览器里。请定期导出。')+'</p>'+
      zone('保存与迁移','<p>独立版包含底表和私人记录，严禁当作邀请发送。个人备份只含新增记录与更新。密封询价的开封码须自行保存。</p>'+
        line(btn('offline','保存完整独立版','primary'),btn('export','导出个人备份','outline'))+btn('rawbase','导出当前图谱 JSON','link')+
        fold('从个人备份恢复',area('restore','复制个人备份 JSON','','',2500000,4)+btn('restore','预览恢复','outline')))+
      zone('从原表更新图谱','<p>在「图谱数据」复制 A 至 L 列的有效行，粘贴后检查变化。这里按原 ID 合并对象、关系、来源、事件，保留没有出现在本次粘贴中的旧行。独立融资索引和研究问题仍为初始快照。</p>'+
        (kit.sheet?link(kit.sheet,'打开图谱数据'):'')+
        area('paste','粘贴含行类型的表格文本','','',3000000,3)+btn('preview','核对更新','outline'))+
      (waiting?hint(E(waiting.msg)+'　'+btn('apply','确认应用','primary')+btn('backup','取消','link')):''))
  }
  function diffRows(content){
    const input=content.trim()
    ensure(input,'请先粘贴图谱数据')
    const p=clone(state.patch),ids={},maps={}
    let changed=0,added=0,seen=0
    for(const k of ['n','l','e','s']){maps[k]=indexBy(db[k]);ids[k]=indexBy(p[k]||[])}
    for(const s of input.split(/\r?\n/)){
      const [type,...r]=s.split('\t').map(x=>x.trim()||null)
      const k=new Map([['对象','n'],['关系','l'],['事件','e'],['来源','s']]).get(type)
      if(!k)continue
      seen++
      ensure(r[0]&&/^[A-Za-z][A-Za-z0-9_-]{0,79}$/.test(r[0])&&r[1]&&r[2]&&(k==='s'||r[3]),'字段不全，请复制 A 至 L 列')
      const a=k==='n'?[r[0],r[2],r[1],r[3],r[9]||r[1],r[4],r[5],r[6],r[10]].map(x=>x||''):r.slice(0,k==='l'?8:5)
      while(a.at(-1)==null&&a.length>0)a.pop()
      const old=maps[k].get(a[0])
      if(jsn(old)===jsn(a))continue
      ensure(!old||k!=='n'||old[1]===a[1],'同一 ID 对应不同名称，请先核对 '+r[0])
      if(old)changed++;else added++
      ids[k].set(a[0],a);maps[k].set(a[0],a)
    }
    ensure(seen,'找不到对象、关系、事件或来源行')
    for(const [,e] of ids.l)ensure(maps.n.has(e[1])&&maps.n.has(e[3]),'关系缺少端点 '+e[0])
    for(const [,e] of ids.e)ensure(maps.n.has(e[2]),'事件缺少对象 '+e[0])
    for(const k of Object.keys(ids))p[k]=[...ids[k].values()]
    return {data:{...state,patch:p},msg:'已核对 '+seen+' 行，新增 '+added+'，更新 '+changed+'。'}
  }
  const renderers={home:main,map:()=>form('关系图谱 · '+name(id),graph(id,true)),note:askform,history:timeline,review,create:newObject,relate:newLink,
    fact:()=>form('为 '+name(id)+' 留下证据',area('body','观察到的新事实','','原话、实验或可核对的变化')+field('url','链接 · 可空','','https://',600)+btn('saveFact','记入证据','primary')),
    market:markets,start:termsForm,room,lab,backup,respond}
  function render(){
    const v=['market','start','room','respond'].includes(tab)?'market':['review','history'].includes(tab)?'review':tab==='lab'?'lab':'home'
    const text=renderers[tab]()
    root.innerHTML='<div class="top"><div class="brand">序数 <i>·</i> <span>FIRST PRICE</span></div><nav>'+
      [['home','发现'],['review','复看'],['market','询价'],['lab','规则']].map(([a,n])=>btn(a,n,a===v?'act':'')).join('')+btn('backup','备份','quiet')+'</nav></div>'+
      '<div role="status" data-id="notice"></div>'+
      (output?'<div class="sheet output">'+line('<h3>'+E(output.name)+'</h3>',btn('hide','关闭','link'))+(output.items.length?output.items.map(([label,s],i)=>area('clip'+i,label,s,'',5000000,s.length>1000?5:3)+btn('copy','复制','sub',i)).join(''):btn('confirmVoid','确认作废','outline'))+'</div>':'')+
      text+'<div class="foot">'+line(dim('APD 0.1　/　私人研究 · 模拟意向'),dim('AZverse 未连接'))+'</div>'
    progress()
  }
  function out(name,items){output={name,items}}
  function download(name,content,mime,copy=true){
    let started=false
    try{
      const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:mime||'application/json;charset=utf-8'}))
      a.href=url;a.download=name;root.appendChild(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(url),10000)
      started=true
    }catch(_){}
    if(!started||copy||host)out(name,[['浏览器若拦截下载，可复制全部内容保存为同名文件。',content]])
  }
  async function updateRoom(evt){
    const r=current(),next=await P.add(r,evt)
    view=await P.replay(next)
    await change(d=>{d.rounds[d.rounds.findIndex(x=>x.t.id===r.t.id)]=next})
    if(view.phase==='done')await roomAt(active)
  }
  async function roomAt(k){
    const r=state.rounds.find(r=>r.t.id===k)
    ensure(r,'未找到询价')
    view=await P.replay(r);active=k
    spot=[]
    for(const other of state.rounds){
      if(other.t.ref===r.t.ref&&other.t.metric===r.t.metric&&other.t.unit===r.t.unit&&label(other)==='已结束'){
        const a=(await P.replay(other)).result
        spot.push({t:other.t,res:a})
      }
    }
    if(nodes.has(r.t.ref)){id=r.t.ref;context=null}
    tab='room'
  }
  async function showSample(){
    const t={v:P.version,id:'demo-'+key(),ref:'example',name:'虚构工坊 · 规则演练',metric:'设备意向单价',unit:'模拟点 / 台',asof:'本月',place:'演练',mode:'local',rule:'mid',digits:0,created:Date.now()}
    let r=P.open(t)
    for(const [who,side,a] of [['甲','B','120 1\n100 2'],['乙','B','100 1'],['丙','S','80 1\n90 1']])
      r=await P.add(r,{kind:'put',id:t.id,o:P.parse(t,who,'',side,a)})
    r=await P.add(r,{kind:'close',id:t.id})
    await change(d=>d.rounds.push(r));await roomAt(t.id)
    status='演练专用 · 甲买 120×1、100×2，乙买 100×1，丙卖 80×1、90×1。'
  }
  function visit(k,keep=false){
    ensure(nodes.has(k),'对象不存在')
    if(id&&id!==k)path=path.concat(id).slice(-6)
    if(!keep)context=null
    id=k;tab='home'
  }
  async function act(a,x=''){
    if(busy)return
    busy=true
    const savedOutput=output
    error='';status=''
    if(a!=='copy')output=null
    try{
      switch(a){
        case 'home':tab='home';break
        case 'directory':expanded=!expanded;break
        case 'go':expanded=false;visit(x);break
        case 'map':case 'review':case 'create':case 'lab':case 'relate':case 'fact':tab=a;break
        case 'next':case 'prev':page+=a==='next'?1:-1;one('results').innerHTML=results();return
        case 'altQ':context={from:id,question:db.q.find(q=>q[3]===x&&q[0]===id)[1]};follow=null;tab='note';break
        case 'clearContext':context=null;break
        case 'carry':{
          const n=focus()
          context={question:context?.question||n?.question||qs(id),from:id,metric:n?.metric,unit:n?.unit,region:n?.region,horizon:n?.horizon}
          visit(x,true);break
        }
        case 'star':await change(d=>{d.star=watched(id)?d.star.filter(k=>k!==id):d.star.concat(id);d.last=id});break
        case 'saveObj':{
          const title=get('name'),desc=get('what'),url=get('url'),category=get('cat'),k='U-'+key()
          ensure(title&&desc,'请填写名称与发现')
          ensure(!url||link(url),'链接需以 https:// 或 http:// 开头')
          const relation=one('rel')?.checked?get('label'):''
          ensure(!one('rel')?.checked||relation,'请写明关系')
          await change(d=>{
            d.mine.push([k,title,category,category==='公司与组织'?'项目团队':category,get('theme')||category,desc,'','我的发现',''])
            d.star.push(k);d.last=k
            if(url)d.facts.push({obj:k,id:'f-'+key(),at:Date.now(),body:desc,url})
            if(relation)d.links.push(['M-'+key(),k,relation,id,'','个人记录'])
          })
          filter='lens';keyword='';page=0;visit(k);break
        }
        case 'saveLink':{
          const k=get('other'),role=get('relname')
          ensure(nodes.has(k)&&id!==k&&role,'请指定不同的对象与关系')
          await change(d=>d.links.push(['M-'+key(),id,role,k,'',get('limit')||'个人记录']))
          tab='map';break
        }
        case 'saveFact':{
          const url=get('url'),body=get('body')
          ensure(body&&(!url||link(url)),'请填写事实，链接需以 http 或 https 开头')
          await change(d=>{d.facts.push({id:'f-'+key(),obj:id,at:Date.now(),body,url});d.last=id})
          tab='home';status='已追加证据，原有判断仍然保留。';break
        }
        case 'revisit':follow=state.notes.find(n=>n.id===x);visit(follow.obj);context=null;tab='note';break
        case 'note':case 'history':follow=null;if(x)visit(x);tab=a;break
        case 'saveNote':{
          const n={obj:id,id:key(),at:Date.now(),question:get('question'),thought:get('thought'),cond:get('cond'),metric:get('metric'),unit:get('unit'),price:get('value'),ifval:get('ifval'),region:get('region'),horizon:get('horizon'),when:get('when'),proof:get('evidence'),seen:factIDs(id)}
          if(follow){
            ensure(get('why'),'请留下用于核对的新证据或尚不能判断的原因')
            ensure(n.metric===follow.metric&&n.unit===follow.unit&&n.region===follow.region&&n.horizon===follow.horizon&&n.question===follow.question,'核对原条件时请保留相同的问题、单位、口径、时点和地区')
            Object.assign(n,{follow:follow.id,outcome:get('outcome'),why:get('why')})
          }
          ensure(n.question&&n.thought&&n.metric&&n.unit&&n.region&&n.horizon,'请填写问题、判断、口径、单位、地区和时点，价格可空')
          ensure(!n.ifval||(n.cond&&n.price),'条件报价需要原判断价格和具体条件')
          for(const v of [n.price,n.ifval])if(v)ensure(/^\d{1,14}(\.\d{1,6})?$/.test(v)&&+v>0,'价格请用正数，最多 6 位小数')
          await change(d=>{if(n.why){const f={id:'f-'+key(),obj:id,body:n.why,at:n.at,url:''};d.facts.push(f);n.seen.push(f.id)}d.notes.push(n);if(!d.star.includes(id))d.star.push(id);d.last=id})
          context=null;follow=null;tab='history';status='判断已记录，未向市场发送报价。';break
        }
        case 'start':draft=null;tab='start';break
        case 'fromNote':draft=state.notes.find(n=>n.id===x);visit(draft.obj);tab='start';break
        case 'repeat':draft=current().t;ensure(nodes.has(draft.ref),'示例仅用于验算，请在自己的对象上发起');visit(draft.ref);tab='start';break
        case 'publish':{
          ensure(get('method')!=='sealed'||canSeal,'当前环境不支持 Web Crypto，请用独立版浏览器打开')
          const r=P.open({v:P.version,id:key(),ref:id,name:name(id),metric:get('metric'),unit:get('unit'),place:get('scope'),asof:get('asof'),digits:Number(get('digits')),rule:get('rule'),mode:get('method'),created:Date.now(),prev:draft?.ref===id?draft.id:''})
          await change(d=>{d.rounds.push(r);d.last=id
            const original=draft?.obj===id?draft.id:draft?.ref===id?d.origins?.[draft.id]:''
            if(original){d.origins=d.origins||{};d.origins[r.t.id]=original}
          });await roomAt(r.t.id);break
        }
        case 'market':tab='market';mode=x||'all';break
        case 'room':await roomAt(x);break
        case 'sample':await showSample();break
        case 'bid':await updateRoom({kind:'put',id:active,o:quoteForm(current().t)});status='已收下。此时可换人填写，或结束本轮。';break
        case 'cancel':await updateRoom({kind:'cancel',who:x,id:active});break
        case 'close':await updateRoom({kind:current().t.mode==='sealed'&&view.phase==='open'?'lock':'close',id:active});break
        case 'void':out('缺席开封，本轮作废后不能再报价。',[]);break
        case 'confirmVoid':await updateRoom({kind:'void',id:active});break
        case 'invite':out('仅含本轮条款',[['邀请条款',jsn(current().t)]]);break
        case 'inviteFile':download('quote.html',kit.portable(null,null,current().t),'text/html;charset=utf-8',false);break
        case 'manifest':out('全部有效承诺',[['接收顺序 · 请向每位参与者核对',jsn({t:current().t,seals:Array.from(view.live,([who,o])=>[who,o.hash])})]]);break
        case 'accept':{
          const v=parse(get('code'))
          ensure(v.kind===(view.phase==='open'?'commit':'reveal'),'请使用当前阶段对应的代码')
          await updateRoom(v.kind==='commit'?{kind:v.kind,id:v.id,who:v.who,hash:v.hash}:{kind:v.kind,id:v.id,salt:v.salt,o:P.book(v.o)})
          status='已核对并记录。';break
        }
        case 'receipt':download('receipt.json',jsn(await P.receipt(current())));break
        case 'checkReceipt':{
          const v=parse(get('verify'));await P.verify(v)
          status='通过 · '+v.t.name+' / '+v.t.id+' · '+(v.result?'匹配 '+v.result.qty+' 份':'本轮已作废');break
        }
        case 'respond':answer=null;tab='respond';break
        case 'mineBid':answer=current().t;tab='respond';break
        case 'loadInvite':answer=P.spec(parse(get('invitation')));ensure(answer.mode==='sealed','需要密封轮邀请');break
        case 'seal':{
          const codes=await P.seal(answer,quoteForm(answer))
          out('请先保存两段代码',[['第一步 · 只发送承诺码',jsn(codes[0])],['第二步 · 保密到封盘，核对清单后发送开封码',jsn(codes[1])]])
          if(current()?.t.id===answer.id)tab='room';break
        }
        case 'checks':checks=await tests(P,canSeal);break
        case 'source':out('协议源码 · MIT',[['discovery.js',kit.source]]);break
        case 'backup':tab='backup';waiting=null;break
        case 'offline':download('first-price.html',kit.portable(base,{...state,edition:key()},null),'text/html;charset=utf-8',false);break
        case 'export':download('private-backup.json',jsn(state));break
        case 'rawbase':download('catalog.json',jsn(base));break
        case 'preview':waiting=diffRows(get('paste'));break
        case 'restore':{
          const d=await validate(parse(get('restore')))
          ensure([...d.notes.map(n=>n.obj),...d.star].every(k=>base.n.concat(d.mine,d.patch.n||[]).some(a=>a[0]===k)),'请先打开含对应底表的独立版')
          waiting={data:d,msg:'将用 '+d.notes.length+' 条判断和 '+d.rounds.length+' 轮询价替换现有个人记录，建议先导出备份。'};break
        }
        case 'apply':{
          ensure(waiting,'没有待确认操作')
          await change(d=>Object.assign(d,waiting.data));waiting=null;context=null;path=[];tab='home';status='已应用，未写入原表。';break
        }
        case 'copy':{
          try{await navigator.clipboard.writeText(one('clip'+x).value);status='已复制。'}
          catch(_){one('clip'+x)?.select();status='内容已选中，请按系统复制快捷键。'}
          progress();return
        }
        case 'hide':break
      }
      render()
    }catch(e){output=savedOutput;error=e.message||'操作未完成';progress()}
    finally{busy=false}
  }
  root.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)act(b.dataset.do,b.dataset.val)})
  root.addEventListener('input',e=>{
    const k=e.target.dataset.id
    if(k==='find'){expanded=true;e.target.closest('aside')?.classList.add('expanded');keyword=e.target.value;page=0;one('results').innerHTML=results()}
    if(k==='target')one('choices').innerHTML=options(get(k))
    if(['value','ifval','unit'].includes(k))feedback()
  })
  root.addEventListener('change',e=>{
    if(e.target.dataset.id==='filter'){expanded=true;e.target.closest('aside')?.classList.add('expanded');filter=e.target.value;page=0;one('results').innerHTML=results()}
  })
  function loadState(d){
    const old=state
    try{if(d)state=basics(d);id=state.last;derive();tab='home';context=null;render()}
    catch(_){state=old;derive();warn='无法载入对应版本的记录，请检查备份。';render()}
  }
  let saved
  try{saved=host?window.openai?.widgetState?.privateContent?.pd1:JSON.parse(window.localStorage.getItem(storeKey)||'null')}catch(_){}
  loadState(saved||kit.start)
  if(host)window.addEventListener('openai:set_globals',e=>{
    const v=e.detail?.globals?.widgetState?.privateContent?.pd1
    if(!busy&&v&&jsn(v)!==jsn(state))loadState(v)
  })
  return {act,read:()=>clone(state),diffRows}
}
