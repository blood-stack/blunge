import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const {instance:{exports:api}} = await WebAssembly.instantiate(readFileSync('dist/blunge.wasm'))
const base = api.memory.grow(Math.ceil(api.capacity()/65536))*65536
const input = new Float32Array(api.memory.buffer,base+96,11)
const hud = new Float32Array(api.memory.buffer,base+144,32)
const header = new Uint32Array(api.memory.buffer,base,24)
const pages = api.memory.buffer.byteLength
api.init(base,0,0)
assert.equal(header[0],1)
assert.ok(hud[7]>0 && hud[11]===1)
input[5]=1
api.frame(base,0)
assert.equal(hud[24],0)
api.frame(base,0.05)
assert.equal(hud[24],6)
assert.ok(hud[5]>=37.9)
for(let i=0;i<7;i++) api.frame(base,0.05)
assert.ok(hud[27]>=1)
input[10]=1
api.frame(base,0)
assert.equal(hud[27],0)
assert.equal(hud[16],0)
api.init(base,1,1)
assert.equal(hud[16],60)
assert.equal(hud[17],1)
input[2]=NaN
input[3]=Infinity
api.frame(base,0.05)
assert.ok(hud.every(Number.isFinite))
function replay(hz) {
  api.init(base,0,0)
  for(let i=0;i<hz*3;i++) {
    input[1]=1
    if(i===0) input[5]=1
    if(i===hz) input[8]=1
    api.frame(base,1/hz)
    assert.ok(header[11]>0 && header[11]<=header[12])
  }
  return [...hud.slice(0,24),...hud.slice(25)]
}
assert.deepEqual(replay(60),replay(144))
assert.deepEqual(replay(120),replay(30))
for(let i=0;i<120;i++) {
  api.stress_prepare(BigInt(base+150576),i)
  api.frame(base,1/60)
  assert.equal(hud[11],5)
  assert.ok(header[11]>300 && header[11]<=2048)
}
assert.equal(api.memory.buffer.byteLength,pages)
console.log('PASS restart, Rush, non-finite input, 30/60/120/144 Hz replay, Wave 5 and fixed memory')
