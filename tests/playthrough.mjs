import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {instance:{exports:e}}=await WebAssembly.instantiate(readFileSync('dist/blunge.wasm'))
const base=e.memory.grow(Math.ceil(e.capacity()/65536))*65536
e.init(base,0,0)
const hud=new Float32Array(e.memory.buffer,base+144,32)
const h=new Uint32Array(e.memory.buffer,base,24)
const objects=new Float32Array(e.memory.buffer,base+1040,2048*16)
const input=new Float32Array(e.memory.buffer,base+96,11)
// Play only through normal inputs. Infer targets and plates from the packed scene.
const waves=[]
for(let t=0;t<14400&&!hud[18];t++){
  if(hud[11]!==waves.at(-1)) waves.push(hud[11])
  let best=Infinity,dx=0,dy=0,dz=0
  for(let j=0;j<h[11]*16;j+=16){
    if(objects[j+3]!==1||Math.abs(objects[j+5]-1.76)>0.001) continue
    const x=objects[j]-hud[0],y=objects[j+1]-hud[1],z=objects[j+2]-hud[2]
    const d=Math.hypot(x,y,z)
    if(d<best){dx=x;dy=y;dz=z;best=d}
  }
  const yaw=Math.atan2(dx,-dz)-hud[3]
  input[2]=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  input[3]=Math.atan2(dy,Math.hypot(dx,dz))-hud[4]
  let shield=false
  for(let j=0;j<h[11]*16;j+=16){
    if(Math.abs(objects[j+4]-1.94)>0.001) continue
    const sx=objects[j]-hud[0]-dx,sy=objects[j+1]-hud[1]-dy,sz=objects[j+2]-hud[2]-dz
    if(Math.hypot(sx,sy,sz)<1 && (-dx*sx-dz*sz)>0.22*best) shield=true
  }
  if(!hud[28] && !hud[23] && !shield) input[5]=1
  if(t%80===0) input[8]=1
  input[0]=shield?-1:0
  input[1]=best>4?1:0
  if(t%12===0)input[6]=1
  e.frame(base,1/120)
}
assert.deepEqual(waves,[1,2,3,4,5])
assert.equal(hud[18],1)
assert.equal(hud[27],46)
assert.ok(hud[19]>=1 && hud[19]<=3)
console.log('PASS five waves, 46 shatters, rank',hud[19],hud[16].toFixed(2),'seconds')
e.init(base,1,1)
for(let i=0;i<1200 && !hud[18];i++) e.frame(base,0.05)
assert.equal(hud[18],1)
assert.equal(hud[16],0)
assert.ok(hud[26]>0)
console.log('PASS Rush expiry with',hud[26],'unblocked hits')
