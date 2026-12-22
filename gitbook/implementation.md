# 开发者指南

## 最小可执行示例

进入[固定版本的 contracts 目录](https://github.com/tokenlubq/tokenlubq/tree/5b8921e68848083bcbb93b235a9df9994c47d880/contracts)，把下面这段代码保存为同目录下的 `demo.cjs`，再运行 `node demo.cjs`。建议使用 Node.js 20 或更高版本。下列时间戳只用来演示事件次序，单位为毫秒。

```js
const P = require('./engine.js')()
let r = P.create({
  v: P.V, id: 'demo-01', maker: '发现者',
  asset: 'X 工坊', metric: '验收台数', unit: '台',
  scope: '示例园区', source: '客户签收记录，按设备编号去重',
  judges: ['核验甲', '核验乙', '核验丙'],
  born: 1, end: 2000, until: 2500, fee: 10
})
r = P.post(r, { id: 'a', w: '阿澈', op: 'offer',
  dir: 'B', k: P.units('1000') }, 2)
r = P.post(r, { id: 'b', w: '小林', op: 'take',
  target: 'a', dir: 'L' }, 3)
r = P.post(r, { id: 'c', w: '小林', op: 'limit',
  side: 'XL', p: 6000, q: 1 }, 4)
r = P.post(r, { id: 'd', w: '阿澈', op: 'limit',
  side: 'XS', p: 6000, q: 1 }, 5)
const s = P.replay(r, 6)
console.log(s.tape.map(x => x.kind), s.pool)
console.log(s.accounts.map(a => [a.id, a.realized]))
```

应得到两笔成交“首笔、双平”，抵押为 0。发现者、阿澈、小林的已实现变化分别为 +20、−1,010、+990 点。时间 6 仍在交易期内。

## 账本的数据结构

`P.create(t)` 返回规范化条款 `t` 与空指令列表 `log`。条款还可用 `ref` 记录研究对象 ID，用 `parent` 指向原合约 ID。引用只记录来源，各合约的抵押与持仓仍然独立。

`P.post(r, cmd, at)` 把市场编号 `m` 和本次接收时间 `at` 写进指令，校验后返回新账本。保留返回值。失败会抛出异常，原账本仍可使用。每条指令都有独立编号 `id`、操作者代号 `w` 和动作 `op`。

| 动作 | 关键参数 | 用途 |
| --- | --- | --- |
| `offer` | `k`、`dir` | 开市报价。B 可由对方选边，L 单向做多，S 单向做空 |
| `take` | `target`、`dir` | 接指定开市要约，方向是接单人自己的 L 或 S |
| `limit` | `side`、`p`、`q` | 二级限价单，四种方向见[订单簿](orderbook.md) |
| `cancel` | `target` | 撤销自己尚未完成的委托 |
| `join` | `q` | 合并本账户的未冻结多空对 |
| `vote` | `v`、`proof` | 核验人提交观测值和证据说明 |

### 数值约定

- `P.units('1000')` 返回 10,000,000。`k`、可选的原始限价 `native`、观测值 `v` 都使用放大一万倍后的整数。允许零观测值时用 `P.units('0', true)`。
- `p` 是 1 至 9,999 的整数，`q` 是 1 至 50,000 的整数。若同时传入 `native`，`p` 必须和 `P.convert(native, K, side)` 一致。
- `P.replay(r, at)` 从条款和日志重新计算状态。查询时间不得早于最后指令。`seed`、`trade`、`observe`、`done` 分别表示等待开市、交易、核验、结束。

### 文件交换与共享模式

`P.receive(r, packet, at)` 接收带 `base` 和 `cmd` 的 `INTENT/1` 回单。基准条款与历史须匹配。引擎用 JSON 序列化结果比较对象，跨语言实现需保留字段顺序。同编号指令的重试沿用原接收时刻。

| 代码 | 可检查的职责 |
| --- | --- |
| [engine.js](https://github.com/tokenlubq/tokenlubq/blob/5b8921e68848083bcbb93b235a9df9994c47d880/contracts/engine.js) | 规范化、撮合、账户与结算 |
| [app.js](https://github.com/tokenlubq/tokenlubq/blob/5b8921e68848083bcbb93b235a9df9994c47d880/contracts/app.js) | 个人模式、演示、回单、导出 |
| [sequencer.js](https://github.com/tokenlubq/tokenlubq/blob/5b8921e68848083bcbb93b235a9df9994c47d880/contracts/sequencer.js) · [serve.cjs](https://github.com/tokenlubq/tokenlubq/blob/5b8921e68848083bcbb93b235a9df9994c47d880/contracts/serve.cjs) | 接收次序、会话、持久化与本机服务 |
| [net.js](https://github.com/tokenlubq/tokenlubq/blob/5b8921e68848083bcbb93b235a9df9994c47d880/contracts/net.js) | 浏览器与本机服务交互 |

开源许可见 [MIT 文本](https://github.com/tokenlubq/tokenlubq/blob/5b8921e68848083bcbb93b235a9df9994c47d880/LICENSE)。

---

[上一章 · 常见问题与术语](faq.md)　·　[下一章 · 复算账本与测试](verification.md)
