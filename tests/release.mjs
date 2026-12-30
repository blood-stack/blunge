import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const page = readFileSync('dist/index.html','utf8')
const wasm = readFileSync('dist/blunge.wasm')
const module = new WebAssembly.Module(wasm)
assert.deepEqual(WebAssembly.Module.imports(module), [])
for (const section of ['name','.debug_info','.debug_line']) {
  assert.equal(WebAssembly.Module.customSections(module,section).length, 0)
}
assert.ok(page.includes(wasm.toString('base64')))
assert.doesNotMatch(page, /<(script|img|audio|video|link)\b[^>]*\s(?:src|href)=["'](?!data:)|@import|__WASM__|\/\*(SCRIPT|STYLE)\*\//i)
const sizes = JSON.parse(readFileSync('dist/sizes.json'))
assert.equal(sizes.html, Buffer.byteLength(page))
assert.equal(sizes.shell + sizes.js + sizes.css + sizes.wasm + sizes.encoding, sizes.html)
assert.equal(sizes.wasm, wasm.length)
console.log('PASS self-contained release', sizes)
