// SPDX-License-Identifier: MIT
// Local, trusted test room. No real funds or public deployment.
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {randomBytes}=require('node:crypto')
const P=require('./engine.js')()
const Sequencer=require('./sequencer.js')
const file=path.join(__dirname,'room-private.json')
const seq=Sequencer(P,fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null,s=>{
  fs.writeFileSync(file+'.tmp',JSON.stringify(s),{mode:0o600})
  fs.renameSync(file+'.tmp',file)
})
const port=Number(process.env.PORT||8742)
const assets={
  '/':['room.html','text/html'],'/app.js':['app.js','text/javascript'],
  '/engine.js':['engine.js','text/javascript'],'/style.css':['style.css','text/css'],
  '/net.js':['net.js','text/javascript'],'/test.js':['test.js','text/javascript']
}
http.createServer(async(req,res)=>{
  function answer(data,status=200,type='application/json'){
    res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"})
    res.end(type==='application/json'?JSON.stringify(data):data)
  }
  try{
    const host=req.headers.host
    if(!['127.0.0.1:'+port,'localhost:'+port].includes(host))return answer({error:'仅支持本机'},403)
    const login=String(req.headers.cookie||'').match(/(?:^|;\s*)pactroom=([a-f0-9]{48})(?:;|$)/)?.[1]
    if(req.method==='GET'){
      if(req.url==='/state')return answer(seq.read(login))
      if(req.url==='/revision')return answer({rev:seq.read(login).rev})
      if(!Object.hasOwn(assets,req.url))return answer({},404)
      const [part,mime]=assets[req.url]
      return answer(fs.readFileSync(path.join(__dirname,part)),200,mime)
    }
    if(req.method!=='POST'||req.url!=='/orders'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return answer({},403)
    const blocks=[]
    let n=0
    for await(const b of req){
      n+=b.length
      if(n>16384)return answer({error:'请求过大'},413)
      blocks.push(b)
    }
    const body=JSON.parse(Buffer.concat(blocks).toString('utf8'))
    if(body.action==='join'){
      if(seq.member(login))return answer(seq.read(login))
      const token=randomBytes(24).toString('hex')
      seq.register(token,body.name)
      res.setHeader('Set-Cookie','pactroom='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=604800')
      return answer(seq.read(token))
    }
    answer(seq.submit(login,body))
  }catch(error){answer({error:error.code?'本地读写错误':error.message},400)}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
