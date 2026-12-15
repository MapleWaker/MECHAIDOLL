// Each cue is a small local synthesizer patch, never a network request.
// [starting pitch, final pitch, duration, gain, optional band noise]
const cues={
  beam:[[1420,196,.28,.47],[95,41,.21,.65],[4300,680,.27,.83,1]],
  pulse:[[752,182,.095,.46],[2070,651,.14,.69,1]],
  slash:[[330,920,.21,.24],[540,4360,.37,1.5,1]],
  enemy:[[480,82,.32,.32],[620,193,.26,.62,1]],
  hit:[[2510,1780,.078,.23],[3600,1740,.12,.46,1]],
  hurt:[[132,40,.23,.73],[2450,137,.26,1.1,1]],
  kill:[[172,37,.49,.79],[1930,85,.62,1.77,1],[1175,1175,.26,.24]],
  death:[[231,24,.8,.72],[1270,82,.83,1.81,1]],
  spawn:[[551,1102,.32,.17]]
}

export function battleSound(){
  let ctx,noise,bus,on=false
  function reset(){
    if(!ctx)return
    bus?.disconnect()
    bus=ctx.createGain()
    bus.gain.value=.23
    bus.connect(ctx.destination)
  }
  async function enable(enabled){
    on=enabled
    try{
      if(on){
        if(!ctx){
          ctx=new AudioContext()
          noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
          const data=noise.getChannelData(0)
          for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
          reset()
        }
        await ctx.resume()
      }else if(ctx){
        reset()
        await ctx.suspend()
      }
    }catch{on=false}
    return on
  }
  function play(type){
    if(!on||ctx?.state!=='running'||!cues[type])return
    const t=ctx.currentTime
    for(const [from,to,duration,gain,hiss] of cues[type]){
      const src=hiss?ctx.createBufferSource():ctx.createOscillator()
      const tone=hiss?ctx.createBiquadFilter():src
      if(hiss){
        src.buffer=noise
        tone.type='bandpass'
        src.connect(tone)
      }
      tone.frequency.setValueAtTime(from,t)
      tone.frequency.exponentialRampToValueAtTime(to,t+duration)
      const amp=ctx.createGain()
      amp.gain.setValueAtTime(0,t)
      amp.gain.linearRampToValueAtTime(gain,t+.005)
      amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
      tone.connect(amp).connect(bus)
      src.start(t)
      src.stop(t+duration+.01)
    }
  }
  return {play,enable,reset}
}
