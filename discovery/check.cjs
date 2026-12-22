// SPDX-License-Identifier: MIT
// Run the protocol suite, check a saved receipt or compare two saved receipts.
const fs = require('node:fs')
const P = require('./protocol.js')(require('node:crypto').webcrypto)
const tests = require('./test.js')
async function run(paths) {
  if (!paths.length) {
    const names = await tests(P)
    for (const name of names) console.log('✓', name)
    return names
  }
  if (paths.length > 2) throw Error('node check.cjs [round-1.json [round-2.json]]')
  const rounds = []
  for (const path of paths) {
    const r = JSON.parse(fs.readFileSync(path,'utf8'))
    await P.verify(r)
    rounds.push(r)
    console.log('✓', r.t.id, r.phase, 'matched', r.result?.qty ?? 0)
  }
  if (rounds.length === 2) {
    const result = await P.compare(...rounds)
    console.log(JSON.stringify({...result, digits: rounds[1].t.digits, unit: rounds[1].t.unit},null,2))
    return result
  }
  return true
}
run(process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
