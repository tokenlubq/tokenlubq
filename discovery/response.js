// SPDX-License-Identifier: MIT
function Respond(root,P,t){
  const e=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
  root.innerHTML='<div class="sheet"><div class="brand">序数 · 密封询价</div><p>这只是一份模拟询价。不会转移任何资金或生成交易持仓。</p>'+
    '<section class="terms"><h2>'+e(t.name)+'</h2><h3>'+e(t.metric)+'</h3><p>'+e(t.place)+' · '+e(t.asof)+' · '+e(t.unit)+' · '+t.digits+' 位小数</p>'+
    '<small>'+e(t.id)+'　'+(t.rule==='range'?'只报区间':'中点向下取档')+' · 发起人手动封盘</small></section>'+
    '<label>代号<input id="alias" maxlength="40"></label><label>地区 · 可空<input id="region" maxlength="48"></label>'+
    '<label>模拟意向<select id="side"><option value="B">买入上限</option><option value="S">卖出下限</option></select></label>'+
    '<label>每行写价格和整份数量，中间用空格分隔<textarea id="bids" rows="3"></textarea></label>'+
    '<button class="primary" id="send">生成两段代码</button><div role="alert" id="warning"></div><div id="answer"></div>'+
    '<p>所有代码在本地生成。先向发起人提供承诺码，核对封盘清单内的代号和哈希后才提供开封码。开封后代号、地区和报价将进入回执。发起人能选择收录哪些报价。请保留两段代码。</p></div>'
  const $=id=>root.querySelector('#'+id)
  $('send').onclick=async()=>{
    try{
      const o=P.parse(t,$('alias').value,$('region').value,$('side').value,$('bids').value)
      const [a,b]=await P.seal(t,o)
      $('answer').innerHTML='<label>承诺码 · 现在发给对方<textarea readonly rows="5">'+e(JSON.stringify(a))+'</textarea></label><label>开封码 · 先自行保存，封盘后再发<textarea readonly rows="6">'+e(JSON.stringify(b))+'</textarea></label>'
      $('send').disabled=true
      $('warning').textContent='请在关闭前存好两段代码。'
    }catch(err){$('warning').textContent=err.message}
  }
}
