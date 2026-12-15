import spec from '../machine.json' with {type:'json'}
import {advance,spawn,step} from './simulation.js'
import {createView} from './view.js'
import {controls} from './input.js'
import {interfaceFor,instruments} from './hud.js'
import {battleHUD} from './battle-hud.js'
import {machines,accents,profile} from './roster.js'
import {sortie,tickBattle} from './battle.js'

export function training(st,parts,stage,prepare,restore){
  const {panel,launch,combat,audio}=interfaceFor(stage)
  const $=q=>panel.querySelector(q)
  const canvas=st.renderer.domElement,anchor=canvas.nextSibling
  const config={id:spec.id,mod:0,accent:accents[0],slot:machines[spec.id].slot,rotation:spec.id==='QF-04'?.45:-.45}
  const screen=battleHUD(panel,config,{start,close})
  const input=controls(panel,{pause,restart})
  const hud=instruments(panel)
  let view,s,id=0,paused=false,audible=false,last=0,carry=0,lost=false,mode

  function render(dt){
    const b=s.battle
    if(b?.preview){
      b.rotation=config.rotation
      b.slot=config.slot
      b.accent=config.accent
    }
    view.draw(s,input.pitch,dt)
    if(!b?.preview)hud(s,view.camera)
    screen.draw(s,view.camera)
    if(b)b.events.length=0
  }
  function frame(now){
    const dt=last?Math.min(.1,(now-last)/1000):0
    last=now
    const b=s.battle
    if(!b?.preview)carry+=dt
    while(carry>=step){
      const c=input.read()
      if(b){
        tickBattle(s,c)
        if(b.locked)input.face(s.yaw,-b.aim)
        if(b.reborn){
          input.face(0,-.08)
          b.reborn=false
          view.effects.reset()
        }
      }else advance(s,c)
      carry-=step
    }
    if(dt>0)render(dt)
    if(b?.result){
      input.clear()
      screen.results(b)
      sound(false)
    }else id=requestAnimationFrame(frame)
  }
  function start(value){
    cancelAnimationFrame(id)
    paused=false
    panel.classList.remove('paused')
    mode=value
    screen.mode(value)
    input.reset()
    carry=last=0
    s=value==='flight'?spawn():sortie(config,value==='range',value==='preview')
    if(value==='flight'&&spec.id!=='AY-05')s.tune=profile(spec.id,0)
    if(s.battle)s.battle.aim=value==='preview'?0:.08
    resize()
    view.effects.reset()
    view.battleFX.reset()
    if(audible)sound(value!=='preview')
    render(0)
    if(value==='preview')$('#playMatch').focus({preventScroll:true})
    else $('.pan').focus()
    id=requestAnimationFrame(frame)
  }
  function restart(){start(mode)}
  function resize(){
    if(!panel.open||!view||lost)return
    const w=panel.clientWidth,h=panel.clientHeight
    if(!w||!h)return
    const scale=Math.min(devicePixelRatio,2,Math.sqrt(2400000/(w*h)))
    st.renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    view.camera.aspect=w/h
    if(s?.battle?.preview)Object.assign(s.battle,{width:w,height:h})
    if(paused||s?.battle?.result)render(.001)
  }
  function pause(on=!paused){
    if(!panel.open||on===paused||lost||s?.battle?.preview||s?.battle?.result)return
    paused=on
    input.clear()
    panel.classList.toggle('paused',on)
    if(on){
      cancelAnimationFrame(id)
      $('#resumeFlight').focus()
    }else{
      last=0
      id=requestAnimationFrame(frame)
      $('.pan').focus()
    }
    if(audible)sound(!on)
  }
  function open(battle){
    if(!panel.open){
      prepare()
      panel.showModal()
      panel.prepend(canvas)
      view??=createView(st,parts)
    }
    start(battle?'preview':'flight')
  }
  function close(){
    if(!panel.open)return
    cancelAnimationFrame(id)
    input.clear()
    sound(false)
    audible=false
    audio(false)
    panel.close()
    stage.insertBefore(canvas,anchor)
    if(['#flight','#battle'].includes(location.hash))history.replaceState(null,'',location.href.split('#')[0])
    restore()
  }
  async function sound(on){
    const [enabled]=await Promise.all([view.effects.enable(on),view.battleFX.enable(on&&!!s.battle)])
    return enabled
  }
  launch.onclick=()=>{history.replaceState(null,'','#flight');open(false)}
  combat.onclick=()=>{history.replaceState(null,'','#battle');open(true)}
  $('#flightPause').onclick=()=>pause(true)
  $('#flightExit').onclick=()=>mode==='flight'?close():start('preview')
  $('#leaveFlight').onclick=close
  $('#resumeFlight').onclick=()=>pause(false)
  $('#flightReset').onclick=restart
  $('#flightSound').onclick=async()=>{
    audible=await sound(!audible)
    audio(audible)
  }
  panel.oncancel=e=>{
    e.preventDefault()
    if(s.battle?.result)start('preview')
    else if(mode==='preview')close()
    else pause()
  }
  addEventListener('resize',resize)
  addEventListener('blur',()=>pause(true))
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)})
  canvas.addEventListener('webglcontextlost',()=>{pause(true);lost=true})
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize()})
  return {open,close,get active(){return panel.open}}
}
