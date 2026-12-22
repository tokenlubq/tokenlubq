// SPDX-License-Identifier: MIT
'use strict'
async function request(a){
  const r=await fetch('/api',a?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(a)}:{})
  const v=await r.json()
  if(!r.ok)throw Error(v.error||'无法连接')
  return v
}
OpenlotApp(document.getElementById('ol'),Openlot(),{act:request,local:false},suite)
