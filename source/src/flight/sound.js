// Keep the turbine and airflow running in phase across throttle changes.
export function flightSound(){
  let ctx,master,noise,wind,whine,drive,air,enabled=false
  function start(){
    ctx=new AudioContext()
    master=ctx.createGain()
    master.gain.value=.34
    master.connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const gain=node=>{
      const volume=ctx.createGain()
      volume.gain.value=0
      node.connect(volume).connect(master)
      return volume.gain
    }
    const flow=ctx.createBufferSource()
    flow.buffer=noise
    flow.loop=true
    wind=ctx.createBiquadFilter()
    wind.type='bandpass'
    wind.Q.value=.58
    flow.connect(wind)
    air=gain(wind)
    flow.start()
    whine=ctx.createOscillator()
    whine.type='triangle'
    drive=gain(whine)
    whine.start()
  }
  async function enable(on){
    enabled=on
    try{
      if(on){
        if(!ctx)start()
        await ctx.resume()
      }else await ctx?.suspend()
    }catch{enabled=false}
    return enabled
  }
  // A short pressure burst and a pitched component give the initial
  // impulse definition even on small speakers.
  function pulse(freq,end,volume,duration,hiss=false){
    const now=ctx.currentTime,v=ctx.createGain()
    const src=hiss?ctx.createBufferSource():ctx.createOscillator()
    const tone=hiss?ctx.createBiquadFilter():src
    if(hiss){
      src.buffer=noise
      tone.type='bandpass'
      src.connect(tone)
    }
    tone.frequency.setValueAtTime(freq,now)
    tone.frequency.exponentialRampToValueAtTime(end,now+duration)
    tone.connect(v).connect(master)
    v.gain.setValueAtTime(0,now)
    v.gain.linearRampToValueAtTime(volume,now+.009)
    v.gain.exponentialRampToValueAtTime(.0001,now+duration)
    src.start(now)
    src.stop(now+duration+.01)
  }
  function update(speed,power,ignition,impact,passed){
    if(!enabled||ctx?.state!=='running')return
    const now=ctx.currentTime
    wind.frequency.setTargetAtTime(240+830*speed+320*power,now,.09)
    air.setTargetAtTime(.24*speed+.23*power,now,.055)
    whine.frequency.setTargetAtTime(57+43*speed+60*power,now,.14)
    drive.setTargetAtTime(.034*speed+.082*power,now,.04)
    if(ignition){
      pulse(115,306,.19,.38)
      pulse(2900,370,1.25,.59,true)
    }
    if(impact){
      pulse(142,41,.66*impact,.27)
      pulse(1560,172,.97*impact,.19,true)
    }
    if(passed){
      pulse(880,880,.19,.28)
      pulse(1320,1320,.12,.48)
    }
  }
  return {enable,update,dispose(){enabled=false;ctx?.close();ctx=null}}
}
