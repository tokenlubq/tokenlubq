// SPDX-License-Identifier: MIT
// Optional zero-dependency single-file builder. Do not commit a filled catalog.
const fs = require('node:fs')
const path = require('node:path')
const read = name => fs.readFileSync(path.join(__dirname,name), 'utf8')
const source = process.argv[2]
const entry = read('index.html')
const data = source ? JSON.parse(fs.readFileSync(source, 'utf8')) :
  {n:[],l:[],e:[],s:[],f:[],q:[],j:[],k:[],stamp:'本机'}
for (const name of ['n','l','e','s','f','q','j','k']) {
  if (!Array.isArray(data[name])) throw Error('Missing catalog table ' + name)
}
const scripts = ['protocol.js','test.js','response.js','desk.js','boot.js'].map(read).join('\n')
const json = JSON.stringify(data).replace(/</g,'\\u003c')
const shell = entry.slice(0,entry.indexOf('<style id="fp-style">')) +
  '<style id="fp-style">' + read('style.css') + '</style>' +
  entry.slice(entry.indexOf('</head>'),entry.indexOf('<script src='))
const call = '\nstartFP(document.getElementById("fp"),' + json +
  ',document.getElementById("fp-style").textContent,false,null,null)'
const html = shell + '<script>\n' + scripts + call + '\n</script>\n</body></html>\n'
const dest = process.argv[3] || 'first-price.html'
fs.writeFileSync(dest,html,{flag:'wx'})
console.log('Created',dest)
