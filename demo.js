// SPDX-License-Identifier: MIT
function localDesk(E,host,refresh){
  const key='openlot:1'
  const base={name:'栖轨科技',unit:'百万美元',category:'航天',k:100,seconds:900,rounds:36,about:'虚构演练公司。以在轨制造设备团队的完全摊薄股权估值为报价口径。历史由两个样例账户按本版规则撮合生成。'}
  function apply(s,u,a){
    if(a.op==='new')return E.submit(s,u,a,0)
    const m=E.market(s,a.m)
    if(a.op==='step'){
      if(a.round!==m.history.length+1)throw Error('轮次已更新')
      E.close(s,m.id,m.due)
    }else E.submit(s,u,a,m.due-1)
    return m.id
  }
  function pair(s,m,p,q,b,a){
    const round=E.market(s,m).history.length+1
    apply(s,b,{op:'order',m,round,p,q,side:'B'})
    apply(s,a,{op:'order',m,round,p,q,side:'S'})
    apply(s,b,{op:'step',m,round})
  }
  function build(log){
    const s=E.init()
    for(let i=0;i<5;i++)E.join(s)
    apply(s,4,{op:'new',spec:base})
    ;[3810,4060,4000,4280,4390,4150,3970,4120,4430,4520,4710,4800,4620,4730,4910,5230,5050,5100,5390,5450,5360,5580,5710,5620].forEach((p,i)=>{
      pair(s,1,p,3+(i*13%11),i%2?5:4,i%2?4:5)
    })
    apply(s,5,{op:'new',spec:{...base,name:'白术 · 亳州',category:'原料',unit:'元 / 公斤',k:50,about:'示例合约。以亳州市场的白术统货每公斤报价为讨论口径，不挂钩现货成交或交割。'}})
    for(const [u,a] of log){
      if(![1,2,3].includes(u))throw Error('无效席位')
      apply(s,u,a)
    }
    E.verify(s)
    return s
  }
  let log=[],s=build([]),seat=1,warning=''
  function restore(v){
    if(!v||v.v!==1||!Array.isArray(v.log))return
    try{
      const next=build(v.log)
      s=next
      log=v.log
    }catch(_){warning='保存的演练不兼容，已保留当前视图。'}
  }
  try{
    restore(host?window.openai?.widgetState?.privateContent:JSON.parse(window.localStorage.getItem(key)))
  }catch(_){warning='当前仅在本次打开期间保存。'}
  if(host)window.addEventListener('openai:set_globals',e=>{
    const v=e.detail?.globals?.widgetState?.privateContent
    if(v&&JSON.stringify(v.log)!==JSON.stringify(log)){restore(v);refresh()}
  })
  async function save(){
    const v={v:1,log}
    try{
      if(host){
        if(!window.openai?.setWidgetState||new TextEncoder().encode(JSON.stringify(v)).length>15800)throw Error()
        await window.openai.setWidgetState({privateContent:v})
      }else window.localStorage.setItem(key,JSON.stringify(v))
      warning=''
    }catch(_){warning='最新操作仅在本次打开期间有效，请及时导出演练记录。'}
  }
  const view=id=>({...E.view(s,seat),id,warning,now:0})
  async function act(a){
    if(!a)return view(0)
    if(a.op==='seat'){if([1,2,3].includes(a.u))seat=a.u;return view(0)}
    const next=JSON.parse(JSON.stringify(s))
    const additions=[]
    const push=(u,c)=>{additions.push([u,c]);return apply(next,u,c)}
    let id
    if(a.op==='walk'){
      const t=a.stage
      id=t===1?push(1,{op:'new',spec:{...base,name:'X 公司 · 三人接力',about:'虚构企业，按完全摊薄估值报价。三轮后结算。',category:'演练',rounds:3}}):a.m
      const m=E.market(next,id)
      if(m.history.length!==t-1||m.book.length>0)throw Error('本轮已有其他操作，请手动推进或重新演练')
      const order={op:'order',m:id,round:t,p:t===1?5000:6000,q:1}
      push([0,1,3,2][t],{...order,side:'B'})
      push([0,2,1,3][t],{...order,side:'S'})
      push(1,{op:'step',m:id,round:t})
    }else id=push(seat,a)
    E.verify(next)
    s=next
    log=log.concat(additions)
    if(a.op==='walk')seat=1
    await save()
    return view(id)
  }
  return {act,local:true,records:()=>({v:1,log})}
}
