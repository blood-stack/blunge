import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { build, transform } from 'esbuild'
import assert from 'node:assert/strict'

const dir = 'dist'
const path = dir + '/blunge.wasm'
execFileSync('scripts/build-wasm',{stdio:'inherit'})
const wasm = readFileSync(path)
const bytes = wasm.toString('base64')
const bundle = await build({entryPoints:['web/src/main.ts'], bundle:true, write:false, minify:true, target:'es2022'})
const js = bundle.outputFiles[0].text
const css = (await transform(readFileSync('web/src/styles.css','utf8'),{loader:'css',minify:true})).code
const template = readFileSync('web/index.html','utf8')
const parts = {'/*SCRIPT*/':js, '/*STYLE*/':css, '__WASM__':bytes}
let html = template
for (const [key,value] of Object.entries(parts)) {
  assert.equal(template.split(key).length,2,key)
  html = html.replace(key, () => value)
}
const sizes = {wasm:wasm.length, encoding:bytes.length-wasm.length, js:Buffer.byteLength(js),
  css:Buffer.byteLength(css), shell:Buffer.byteLength(template)-Object.keys(parts).join('').length,
  html:Buffer.byteLength(html)}
writeFileSync(dir+'/index.html',html)
writeFileSync(dir+'/sizes.json',JSON.stringify(sizes))
console.log(process.env.CLI_PLAIN?'':'📦', 'Offline page',sizes.html,'bytes')
