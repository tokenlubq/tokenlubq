// SPDX-License-Identifier: MIT
'use strict'
const fs=require('node:fs')
const read=file=>fs.readFileSync(file,'utf8')
const js=['rules.js','test.js','client.js','demo.js','boot.js'].map(read).join('\n').replace('HOST_MODE','false')
const offline=read('index.html')
  .replace('<link rel="stylesheet" href="./app.css">',()=>'<style>'+read('app.css')+'</style>')
  .replace(/<script src=.*<\/script>/s,()=>'<script>\n'+js+'\n</script>')
fs.writeFileSync('openlot.html',offline)
