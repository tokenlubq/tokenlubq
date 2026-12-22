// SPDX-License-Identifier: MIT
;(async()=>{
  const root=document.getElementById('pact')
  const request=async(url,body)=>{
    const r=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
    const d=await r.json()
    if(!r.ok)throw Error(d.error||'本地服务无法接收指令')
    return d
  }
  const rpc=body=>request('/orders',body)
  const sync=()=>request('/state')
  function start(seed){
    let rev=seed.rev
    const remote={me:seed.me,seed,sync,create:t=>rpc({action:'create',t}),
      post:(r,cmd)=>rpc({action:'post',seq:r.log.length,head:r.log.at(-1)?.id||'',cmd}),
      watch:notify=>setInterval(async()=>{
        if(document.hidden)return
        try{
          const s=await request('/revision')
          if(s.rev>rev){const fresh=await sync();notify(fresh);rev=fresh.rev}
        }catch{}
      },2000)}
    Pact(root,Exchange(),null,{remote})
  }
  const d=await sync()
  if(d.me)return start(d)
  document.getElementById('join').onsubmit=async e=>{
    e.preventDefault()
    try{start(await rpc({action:'join',name:document.getElementById('alias').value}))}
    catch(err){document.getElementById('err').textContent=err.message}
  }
})().catch(error=>{document.getElementById('pact').textContent=error.message})
