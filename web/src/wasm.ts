interface Core extends WebAssembly.Exports {
  memory: WebAssembly.Memory
  version(): number
  capacity(): number
  init(base:number, rush:number, touch:number): void
  frame(base:number, seconds:number): void
  stress_prepare(address:bigint, sample:number): void
}

const layout = [1,281712,96,44,144,128,272,-1,64,12,1040,-1,2048,64,
  132112,-1,512,24,144400,-1,1536,4,150544,4]

export async function load(base64:string) {
  const bytes = Uint8Array.from(atob(base64), c=>c.charCodeAt(0))
  const {instance} = await WebAssembly.instantiate(bytes)
  const api = instance.exports as Core
  if(api.version()!==1 || api.capacity()!==layout[1]) throw Error('Unsupported Blunge ABI')
  const memory = api.memory
  const base = memory.grow(Math.ceil(layout[1]/65536))*65536
  function validate(h:Uint32Array) {
    for(let i=0;i<24;i++){
      if(layout[i]<0 ? h[i]>layout[i+1] : h[i]!==layout[i])
        throw Error('Invalid WASM header field '+i)
    }
  }
  function ranges(h:Uint32Array,g:Uint32Array) {
    for(let i=0;i<8;i+=2){
      if(!g[i+1] || g[i]+g[i+1]>h[19]) throw Error('Invalid WASM mesh range')
    }
  }
  api.init(base,0,0)
  function views() {
    const m = memory.buffer
    const header = new Uint32Array(m,base,24)
    validate(header)
    const groups = new Uint32Array(m,base+150544,8)
    ranges(header,groups)
    const indices = new Uint32Array(m,base+144400,1536)
    for(let i=0;i<header[19];i++){
      if(indices[i]>=header[15]) throw Error('Invalid WASM vertex index')
    }
    return {
      header,groups,indices,
      input:new Float32Array(m,base+96,11),
      hud:new Float32Array(m,base+144,32),
      events:new Float32Array(m,base+272,64*3),
      instances:new Float32Array(m,base+1040,2048*16),
      vertices:new Float32Array(m,base+132112,512*6),
    }
  }
  const bridge = {
    memory,base,...views(),
    init(rush:boolean,touch:boolean) {
      api.init(base,+rush,+touch)
      bridge.refresh()
    },
    frame(seconds:number) {
      api.frame(base,seconds)
      bridge.refresh()
    },
    stress(sample:number) {
      api.stress_prepare(BigInt(base+150576),sample)
    },
    refresh() {
      if(bridge.header.buffer!==memory.buffer) Object.assign(bridge,views())
      validate(bridge.header)
      ranges(bridge.header,bridge.groups)
    }
  }
  return bridge
}

export type Bridge = Awaited<ReturnType<typeof load>>
