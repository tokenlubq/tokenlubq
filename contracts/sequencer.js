// SPDX-License-Identifier: MIT
// One writer. A staged snapshot is installed only when the disk write succeeds.
function Sequencer(P,seed,write){
  const ok=P.check
  let state=seed||{rev:0,members:[],markets:[],v:2}
  for(const r of state.markets)P.replay(r)
  function save(patch){
    const next={...state,...patch,rev:state.rev+1}
    write(next)
    state=next
  }
  function member(token){
    return token&&state.members.find(x=>x.token===token)?.name
  }
  function register(token,name){
    const w=P.nick(name)
    ok(token&&!member(token)&&!state.members.some(m=>m.name===w),'代号已被领取')
    ok(state.members.length<500,'试验房间已满')
    save({members:state.members.concat({name:w,token})})
    return w
  }
  function read(token){
    const me=member(token)
    return me?{me,rev:state.rev,v:2,markets:state.markets}:{me:null}
  }
  function submit(token,body,at=Date.now()){
    const me=member(token)
    ok(me,'请先领取代号')
    if(body.action==='create'){
      ok(body.t.maker===me,'请用本人代号')
      const r=P.create({...body.t,born:at})
      ok(r.t.end>at&&r.t.until>r.t.end,'时间无效')
      ok(!state.markets.some(q=>q.t.id===r.t.id),'重复合约')
      ok(state.markets.length<200,'试验房合约已满')
      save({markets:state.markets.concat(r)})
    }else{
      ok(body.action==='post','未知请求')
      const c=body.cmd
      ok(c?.w===me,'本次操作只能使用已领取的代号')
      const r=state.markets.find(q=>q.t.id===c.m)
      ok(r,'找不到市场')
      if(!r.log.some(e=>e.id===c.id)){
        ok(body.seq===r.log.length&&body.head===(r.log.at(-1)?.id||''),'盘口已变化，请同步后重新确认')
      }
      const next=P.post(r,c,at)
      if(next!==r)save({markets:state.markets.map(q=>q===r?next:q)})
    }
    return read(token)
  }
  return {register,read,submit,member}
}
if(typeof module==='object'&&module.exports)module.exports=Sequencer
