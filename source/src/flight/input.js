import {clamp,step} from './simulation.js'

export function controls(panel,{pause,restart}){
  const area=panel.querySelector('.pan'),stick=panel.querySelector('.stick')
  const keys=new Set(),tap=new Map(),fingers=new Map()
  let pitch=.145,yaw=0,x=0,z=0,pan,hover,thumb,pulse=false,jump=false
  const combat=()=>panel.classList.contains('combat')
  const active=()=>panel.open&&!panel.matches('.paused,.fitting,.finished')
  let cmd={},mouse=false
  function capture(){
    panel.classList.remove('released')
    if(document.pointerLockElement!==area)area.requestPointerLock?.()?.catch(()=>{})
  }
  function focus(){
    area.focus()
    // Direct #flight visits have no activation. Use in-field mouse movement until a click.
    if(matchMedia('(pointer:fine)').matches&&navigator.userActivation?.isActive!==false)capture()
  }
  const held=id=>keys.has(id)
  const direction=()=>({forward:held('KeyW')-held('KeyS')+z,right:held('KeyD')-held('KeyA')+x})
  function clear(keepLock=false){
    cmd={}
    mouse=false
    pan=hover=thumb=null
    keys.clear()
    tap.clear()
    fingers.clear()
    x=z=0
    pulse=jump=false
    stick.firstElementChild.style.transform=''
    for(const b of panel.querySelectorAll('.held'))b.classList.remove('held')
    panel.classList.remove('released')
    if(!keepLock&&document.pointerLockElement===area)document.exitPointerLock()
  }
  function reset(){
    clear(active())
    pitch=combat()?-.08:.145
    yaw=0
  }
  const clampPitch=value=>combat()?clamp(value,-1.17,1.17):clamp(value,-.42,1.03)
  const mouseGain=.0032
  function look(dx,dy,k=mouseGain){
    yaw+=clamp(dx*k,-.55,.55)
    pitch=clampPitch(pitch+dy*k)
  }
  panel.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const id=e.code
    if(id==='KeyF'&&active()){
      e.preventDefault()
      if(e.repeat)return
      if(document.pointerLockElement===area)document.exitPointerLock()
      else capture()
      return
    }
    if(combat()&&active()&&['KeyJ','KeyE','KeyQ','Digit1','Digit2','Digit3'].includes(id)){
      e.preventDefault()
      if(e.repeat)return
      if(id==='KeyE')cmd.lock=true
      if(id==='KeyQ')cmd.cycle=true
      if(id==='KeyJ'){keys.add(id);cmd.fire=true}
      if(id.startsWith('Digit'))cmd.slot=Number(id.at(-1))-1
      return
    }
    if(!['Space','KeyW','KeyS','KeyA','KeyD','KeyC','ShiftLeft','ShiftRight','KeyR','KeyP','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(id))return
    if(!active()&&id!=='KeyP')return
    e.preventDefault()
    if(e.repeat)return
    if(id==='KeyP')return pause()
    if(id==='KeyR')return restart()
    keys.add(id)
    if(id==='Space')jump=true
    if(id.startsWith('Shift'))pulse=direction()
    if(['KeyW','KeyA','KeyS','KeyD'].includes(id)){
      if(e.timeStamp-tap.get(id)<245)pulse=direction()
      tap.set(id,e.timeStamp)
    }
  })
  panel.addEventListener('keyup',e=>keys.delete(e.code))
  for(const b of panel.querySelectorAll('[data-slot]'))b.onclick=()=>{
    if(active())cmd.slot=Number(b.dataset.slot)
  }
  area.oncontextmenu=e=>e.preventDefault()
  area.onwheel=e=>{
    if(active()&&combat()){
      e.preventDefault()
      cmd.switch=Math.sign(e.deltaY)
    }
  }
  area.onmousedown=e=>{
    if(!combat()||!active()||e.sourceCapabilities?.firesTouchEvents)return
    e.preventDefault()
    if(e.button===0)mouse=cmd.fire=true
    if(e.button===2)cmd.lock=true
  }
  document.addEventListener('mouseup',e=>{if(e.button===0)mouse=false})
  area.onpointerdown=e=>{
    if(!active()||pan||document.pointerLockElement===area)return
    // Suppress compatibility mouse presses after a touch drag.
    if(combat()&&e.pointerType!=='mouse')e.preventDefault()
    if(combat()&&e.pointerType==='mouse'&&e.button===2)return
    area.setPointerCapture(e.pointerId)
    hover=null
    pan={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0}
  }
  area.onpointerleave=()=>{hover=null}
  area.onpointermove=e=>{
    if(!active()||document.pointerLockElement===area)return
    if(!pan){
      if(e.pointerType!=='mouse'||e.buttons)return
      // Start a new delta on entry so returning from a menu never turns the camera.
      if(hover)look(e.clientX-hover.x,e.clientY-hover.y)
      hover={x:e.clientX,y:e.clientY}
      return
    }
    if(pan.id!==e.pointerId)return
    const dx=e.clientX-pan.x,dy=e.clientY-pan.y
    pan.travel+=Math.abs(dx)+Math.abs(dy)
    pan.x=e.clientX
    pan.y=e.clientY
    const gain=e.pointerType==='mouse'?(combat()?mouseGain:.0065):.009
    look(dx,dy,gain)
  }
  area.onpointerup=area.onpointercancel=area.onlostpointercapture=e=>{
    if(pan?.id!==e.pointerId)return
    const click=e.type==='pointerup'&&e.pointerType==='mouse'&&e.button===0&&pan.travel<4
    pan=null
    if(click&&!combat())capture()
  }
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===area&&active())look(e.movementX,e.movementY)
  })
  document.addEventListener('pointerlockchange',()=>{
    const locked=document.pointerLockElement===area
    if(locked&&!active())return document.exitPointerLock()
    pan=null
    hover=null
    if(!locked)mouse=false
    panel.classList.toggle('released',!locked&&active())
  })
  stick.onpointerdown=e=>{
    if(thumb!=null||!active())return
    thumb=e.pointerId
    stick.setPointerCapture(thumb)
    stick.onpointermove(e)
  }
  stick.onpointermove=e=>{
    if(thumb!==e.pointerId)return
    const b=stick.getBoundingClientRect(),r=b.width*.43
    const dx=(e.clientX-b.left-b.width/2)/r,dz=(e.clientY-b.top-b.height/2)/r
    const length=Math.hypot(dx,dz),divisor=length<.09?Infinity:Math.max(length,1)
    x=dx/divisor
    z=-dz/divisor
    stick.firstElementChild.style.transform='translate('+x*r+'px,'+(-z*r)+'px)'
  }
  stick.onpointerup=stick.onlostpointercapture=stick.onpointercancel=e=>{
    if(thumb!==e.pointerId)return
    x=z=0
    thumb=null
    stick.firstElementChild.style.transform=''
  }
  for(const b of panel.querySelectorAll('[data-drive]')){
    b.onpointerdown=e=>{
      if(!active())return
      b.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId,b)
      b.classList.add('held')
      if(b.dataset.drive==='up')jump=true
      if(b.dataset.drive==='boost')pulse=direction()
      if(b.dataset.drive==='attack')cmd.fire=true
      if(b.dataset.drive==='cycle')cmd.cycle=true
      if(b.dataset.drive==='lock')cmd.lock=true
    }
    b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>{
      fingers.delete(e.pointerId)
      if(![...fingers.values()].includes(b))b.classList.remove('held')
    }
  }
  function read(){
    let fire=mouse||held('KeyJ')||!!cmd.fire
    let up=held('Space'),down=held('KeyC'),boost=held('ShiftLeft')||held('ShiftRight')
    for(const b of fingers.values()){
      fire||=b.dataset.drive==='attack'
      up||=b.dataset.drive==='up'
      down||=b.dataset.drive==='down'
      boost||=b.dataset.drive==='boost'
    }
    yaw+=step*2.55*(held('ArrowRight')-held('ArrowLeft'))
    pitch=clampPitch(pitch+step*1.35*(held('ArrowDown')-held('ArrowUp')))
    const state={...direction(),up,down,boost,pulse,jump,yaw,pitch,...cmd,fire}
    cmd={}
    pulse=jump=false
    return state
  }
  return {read,reset,clear,focus,face(a,b){yaw=a;pitch=b},get pitch(){return pitch}}
}
