// SPDX-License-Identifier: MIT
function startFP(root,base,style,host,seed,sheet){
  const plain=fn=>fn.toString()
  function portable(db,state,t){
    const safe=x=>JSON.stringify(x).replace(/</g,'\\u003c')
    const code=t?[Discovery,Respond]:[Discovery,testProtocol,Respond,FieldDesk,startFP]
    const target="document.getElementById('fp')"
    const app=t?'Respond('+target+',Discovery(),'+safe(t)+')':
      'startFP('+target+','+safe(db)+',document.getElementById("fp-style").textContent,false,'+safe(state)+','+safe(sheet)+')'
    return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>序数 · '+(t?'询价邀请':'自主价格发现')+'</title><style id="fp-style">'+style+'</style></head><body style="margin:0;background:light-dark(#f3f2ec,#151617)"><div id="fp"></div><scr'+'ipt>\n'+code.map(plain).join('\n')+'\n'+app+'\n</scr'+'ipt></body></html>'
  }
  return FieldDesk(root,base,Discovery(),testProtocol,{start:seed,host,sheet,portable,source:'// SPDX-License-Identifier: MIT\n'+plain(Discovery)+'\nif(typeof module!=="undefined")module.exports=Discovery\n'})
}
