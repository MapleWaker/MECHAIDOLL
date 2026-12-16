import {t} from '../../templates/locale.js'
// Synthesised locally. No device access, audio requests or automatic playback.
export function sound(button){
  let ctx,master,drive,gain,noise
  function mute(){
    if(gain)gain.gain.setTargetAtTime(0,ctx.currentTime,.025)
  }
  function reset(){
    mute()
    if(ctx)ctx.suspend().catch(()=>{})
    button.setAttribute('aria-pressed','false')
    button.title=t('开启机械声','Enable mechanical sounds')
    button.setAttribute('aria-label',button.title)
  }
  function init(){
    ctx=new AudioContext()
    master=ctx.createGain()
    master.gain.value=.19
    master.connect(ctx.destination)
    drive=ctx.createOscillator()
    drive.type='triangle'
    gain=ctx.createGain()
    gain.gain.value=0
    drive.connect(gain).connect(master)
    drive.start()
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.5),ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  button.onclick=async()=>{
    if(button.getAttribute('aria-pressed')==='true')return reset()
    try{
      if(!ctx)init()
      await ctx.resume()
      button.setAttribute('aria-pressed','true')
      button.title=t('关闭机械声','Mute mechanical sounds')
      button.setAttribute('aria-label',button.title)
      hit('switch')
    }catch{reset();button.title=t('浏览器未启用声音','Sound is blocked in this browser')}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
  function hit(kind,power=1){
    if(ctx?.state!=='running')return
    const t=ctx.currentTime
    function pulse(freq,amp,seconds,noisy=false){
      const v=ctx.createGain(),source=noisy?ctx.createBufferSource():ctx.createOscillator()
      if(noisy){
        source.buffer=noise
        const filter=ctx.createBiquadFilter()
        filter.type='bandpass'
        filter.frequency.value=freq
        source.connect(filter).connect(v)
      }else{
        source.frequency.setValueAtTime(freq,t)
        source.frequency.exponentialRampToValueAtTime(freq*.55,t+seconds)
        source.connect(v)
      }
      v.gain.setValueAtTime(0,t)
      v.gain.linearRampToValueAtTime(amp*power,t+.006)
      v.gain.exponentialRampToValueAtTime(.0001,t+seconds)
      v.connect(master)
      source.start(t)
      source.stop(t+seconds+.01)
    }
    if(kind==='switch'||kind==='clank'){
      pulse(810,.26,.084)
      pulse(1230,.4,.065,true)
    }else if(kind==='vent')pulse(2700,.74,.42,true)
    else{
      const metal=kind==='stairs'||kind==='hurdle'
      pulse(metal?171:102,.83,.24)
      pulse(metal?2200:520,.92,.18,true)
      pulse(metal?680:238,.2,.125)
    }
  }
  function motor(amount){
    if(ctx?.state!=='running')return
    drive.frequency.setTargetAtTime(84+220*amount,ctx.currentTime,.045)
    gain.gain.setTargetAtTime(.17*amount,ctx.currentTime,.055)
  }
  return {motor,hit,mute,reset}
}
