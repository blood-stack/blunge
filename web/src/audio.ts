function synth(ctx:AudioContext) {
  const master=ctx.createGain()
  master.connect(ctx.destination)
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  function noise(hz:number,volume:number,duration:number) {
    const source=ctx.createBufferSource()
    source.buffer=buffer
    source.loop=true
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.value=hz
    const gain=ctx.createGain()
    gain.gain.value=volume
    source.connect(filter).connect(gain).connect(master)
    source.start()
    if(duration){
      gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration)
      source.stop(ctx.currentTime+duration)
    }
    return {filter,gain}
  }
  function tone(hz:number,end:number,volume:number,duration:number) {
    const osc=ctx.createOscillator()
    const gain=ctx.createGain()
    const t=ctx.currentTime
    osc.type=hz<160?'sine':'triangle'
    osc.frequency.value=hz
    osc.frequency.exponentialRampToValueAtTime(end,t+duration)
    gain.gain.value=volume
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(gain).connect(master)
    osc.start()
    osc.stop(t+duration)
  }
  const wind=noise(300,0,0)
  const charge=ctx.createOscillator()
  const level=ctx.createGain()
  level.gain.value=0
  charge.connect(level).connect(master)
  charge.start()
  let impact=0
  function stop() {
    master.gain.setTargetAtTime(0,ctx.currentTime,.008)
    wind.gain.gain.setTargetAtTime(0,ctx.currentTime,.01)
    level.gain.setTargetAtTime(0,ctx.currentTime,.01)
    impact=0
  }
  function update(h:Float32Array,events:Float32Array,count:number,muted:boolean) {
    if(muted){ stop(); return }
    const speed=Math.min(h[5]/64,1)
    const now=ctx.currentTime
    master.gain.setTargetAtTime(.62,now,.01)
    wind.gain.gain.setTargetAtTime(.32*speed,now,.04)
    wind.filter.frequency.setTargetAtTime(290+2100*speed,now,.05)
    charge.frequency.setTargetAtTime(160+470*h[6],now,.015)
    level.gain.setTargetAtTime(.075*h[6],now,.015)
    if(impact && h[30]<=0){
      tone(85+55*impact,32,.25*impact,.23)
      impact=0
    }
    for(let i=0;i<count*3;i+=3){
      const strength=events[i+1], p=events[i+2]
      switch(events[i]){
        case 1: tone(710,1120,.055,.08); break
        case 2: noise(780*p,.35,.25); break
        case 3:
          noise(4100,.49,.24)
          tone(1810*p,1580*p,.11,.24)
          tone(1840*p,1630*p,.09,.29)
          impact=strength
          break
        case 4:
          tone(1190,980,.15,.35)
          tone(2780,2650,.09,.24)
          break
        case 5: tone(2880,1920,.12,.055); break
        case 6: tone(210,760,.09*strength,.56); break
        case 7: tone(115,41,.28,.25); break
        case 8: noise(430,.48,.14); break
        case 9: noise(840,.18,.12); break
      }
    }
  }
  return {update,stop}
}

export function createAudio() {
  let ctx:AudioContext | undefined
  let engine:ReturnType<typeof synth> | undefined
  return {
    unlock() {
      if(!window.AudioContext) return
      ctx ??= new AudioContext()
      engine ??= synth(ctx)
      if(ctx.state!=='running') void ctx.resume()
    },
    update(hud:Float32Array,events:Float32Array,count:number,muted:boolean){
      engine?.update(hud,events,count,muted)
    },
    stop(){engine?.stop()}
  }
}
