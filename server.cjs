// SPDX-License-Identifier: MIT
// Single-process paper market. Start one instance per DATA file.
'use strict'
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {randomBytes}=require('node:crypto')
const E=require('./rules.js')()
function service(filename,clock=Date.now){
  const data=fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename,'utf8')):{state:E.init(),keys:{}}
  if(data.state.version!==E.version)throw Error('Unsupported ledger version')
  E.verify(data.state)
  function commit(next){
    E.verify(next.state)
    fs.writeFileSync(filename+'.tmp',JSON.stringify(next),{mode:0o600})
    fs.renameSync(filename+'.tmp',filename)
    Object.assign(data,next)
  }
  function roll(now=clock()){
    if(!data.state.markets.some(m=>!m.done&&m.due<=now))return
    const next=structuredClone(data)
    E.advance(next.state,now)
    commit(next)
  }
  function run(key,op){
    const now=clock()
    roll(now)
    let session=Object.hasOwn(data.keys,key)?data.keys[key]:null
    let id=0,cookie=''
    if(op){
      if(op.op==='join'){
        if(!session){
          const next=structuredClone(data)
          cookie=randomBytes(32).toString('hex')
          session=next.keys[cookie]={u:E.join(next.state),nonce:0}
          commit(next)
        }
      }else{
        if(!session)throw Error('请先领取模拟账户')
        if(session.nonce!==op.nonce)throw Error('账户已更新，请刷新确认，勿重复提交')
        const next=structuredClone(data)
        id=E.submit(next.state,session.u,op,now)
        session=next.keys[key]
        session.nonce++
        commit(next)
      }
    }
    return {cookie,result:{...E.view(data.state,session?.u||0),id,now,nonce:session?.nonce||0}}
  }
  return {run,roll}
}
function start(){
  const svc=service(path.resolve(process.env.DATA||'ledger.private.json'))
  const assets={'/':['index.html','text/html'],'/rules.js':['rules.js','text/javascript'],
    '/client.js':['client.js','text/javascript'],'/test.js':['test.js','text/javascript'],
    '/app.css':['app.css','text/css'],'/online.js':['online.js','text/javascript'],
    '/LICENSE':['LICENSE','text/plain'],'/README.md':['README.md','text/plain']}
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; style-src 'self' 'unsafe-inline'")
    const reply=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))}
    try{
      if(req.method==='GET'&&Object.hasOwn(assets,req.url)){
        const [file,type]=assets[req.url]
        const content=fs.readFileSync(path.join(__dirname,file))
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'})
        return res.end(content)
      }
      const key=(req.headers.cookie||'').match(/(?:^|;\s*)ol=([a-f0-9]{64})(?:;|$)/)?.[1]||''
      let op=null
      if(req.method==='POST'&&req.url==='/api'){
        const origin=process.env.ORIGIN||'http://'+req.headers.host
        if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')
          return reply(403,{error:'请求来源或格式不符'})
        let body=''
        req.setEncoding('utf8')
        for await(const part of req){
          body+=part
          if(body.length>8192)return reply(413,{error:'请求过长'})
        }
        op=JSON.parse(body)
        if(!op||typeof op.op!=='string')throw Error('请检查操作')
      }else if(req.method!=='GET'||req.url!=='/api')return reply(404,{error:'路径不存在'})
      const {cookie,result}=svc.run(key,op)
      if(cookie)res.setHeader('Set-Cookie','ol='+cookie+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000'+(process.env.ORIGIN?.startsWith('https://')?'; Secure':''))
      reply(200,result)
    }catch(e){
      if(e.code)console.error(e)
      reply(e.code?500:400,{error:e.code?'存储异常，操作未确认':e instanceof SyntaxError?'JSON 格式错误':e.message})
    }
  })
  const timer=setInterval(()=>{try{svc.roll()}catch(e){console.error(e)}},1000)
  timer.unref()
  const port=Number(process.env.PORT||8787),host=process.env.HOST||'127.0.0.1'
  server.listen(port,host,()=>console.log('Openlot http://'+host+':'+port))
  return server
}
module.exports={service,start}
if(require.main===module)start()
