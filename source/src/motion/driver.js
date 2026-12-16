import {labelFor} from './labels.js'
import {step,mix} from './library.js'
import {clips} from './clips.js'
import {plant,legScale} from './rig.js'

const {min,max,hypot,sin,cos,atan2}=Math
const directions={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0]}
const smooth=n=>n*n*(3-2*n)
const approach=(x,y,step)=>x+min(step,max(-step,y-x))
const jumpSeconds=1.36
const jumpWeight=t=>smooth(min(1,t*6,(1-t)*6))
// Match the contact boundaries of clips.jump. Ramp horizontal travel
// entirely inside the airborne interval, leaving both planted poses fixed.
const {takeoff,landing}=clips.jump

// Camera follows the pelvis. Scroll a world-aligned floor under the feet
// at the same velocity as the stance part of each gait.
export function driver(tempo=1){
  const $=id=>document.getElementById(id)
  const stick=$('stick'),thumb=stick.firstElementChild
  const keys=new Set()
  let analogX=0,analogY=0,pointer=null
  let motion=locomotion(),fixed=false
  $('strafe').onclick=()=>{
    fixed=!fixed
    $('strafe').setAttribute('aria-pressed',fixed)
  }
  const clearStick=()=>{
    analogX=analogY=0
    pointer=null
    thumb.style.transform=''
  }
  const clear=()=>{keys.clear();clearStick()}
  addEventListener('blur',clear)
  addEventListener('keyup',e=>{
    keys.delete(e.code)
    if(!e.shiftKey)keys.delete('Shift')
  })
  stick.onpointerdown=e=>{
    if(pointer!==null)return
    pointer=e.pointerId
    stick.setPointerCapture(pointer)
    stick.onpointermove(e)
  }
  stick.onpointermove=e=>{
    if(e.pointerId!==pointer)return
    const rect=stick.getBoundingClientRect(),radius=rect.width*.34
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
    const distance=max(hypot(dx,dy),radius)
    analogX=dx/distance
    analogY=dy/distance
    thumb.style.transform='translate('+radius*analogX+'px,'+radius*analogY+'px)'
  }
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(e.pointerId===pointer)clearStick()
  }
  $('leap').onclick=()=>motion.leap()
  function keydown(e,enter){
    if(Object.hasOwn(directions,e.code)){
      enter()
      keys.add(e.code)
    }
    if(e.shiftKey)keys.add('Shift')
  }
  function reset(){
    clear()
    motion=locomotion()
  }
  function sample(dt,yaw){
    let dx=analogX,dy=analogY
    for(const key of keys){
      if(!directions[key])continue
      dx+=directions[key][0]
      dy+=directions[key][1]
    }
    const moving=hypot(dx,dy)>.16
    const running=hypot(analogX,analogY)>.82||keys.has('Shift')
    const pose=motion.sample(dt*tempo,atan2(dx,dy)+yaw,moving?(running?2:1):0,fixed)
    const status=labelFor(motion.state)
    if($('locomotion').textContent!==status)$('locomotion').textContent=status
    return pose
  }
  function floor(scale,pitch,yaw){
    const size=22*scale,style=$('track').style
    style.backgroundSize=size+'px '+size+'px'
    style.backgroundPosition='calc(50% - '+(motion.x%22)*scale+'px) calc(50% - '+(motion.z%22)*scale+'px)'
    style.transform='translate(-50%,-50%) scaleY('+sin(pitch)+') rotate('+yaw+'rad)'
  }
  return {sample,reset,keydown,floor,get heading(){return motion.heading},get motion(){return motion}}
}

// Ground speed and gait share their blend weights. Integrate steering in
// short steps so a reversal follows the same arc at different frame rates.
export function locomotion(){
  const body={x:0,z:0,heading:0,state:'待机',sample,leap(){if(!jump)jump=.001}}
  let fixed=false,bearing=0
  let turn=0,speed=0,gaze=0,load=0,phase=0,idle=0,jump=0,run=0,walk=0
  function advance(dt,course,throttle){
    const delta=course-body.heading
    let angle=!fixed&&throttle?atan2(sin(delta),cos(delta)):0
    // Near a full reversal, keep the current pivot direction through ±π.
    if(Math.abs(angle)>3&&Math.abs(turn)>.4)angle=Math.sign(turn)*Math.abs(angle)
    if(jump)jump=min(1,jump+dt/jumpSeconds)
    const stride=1-jumpWeight(jump)
    const airborne=min(jump-takeoff,landing-jump)
    const previous=speed,heading=body.heading
    if(airborne<=0){
      const limit=6.6-1.3*speed
      turn+=(max(-limit,min(limit,angle*7))-turn)*(1-Math.exp(-dt*16))
      if(fixed){
        turn=0
        if(throttle)bearing=course
      }else body.heading+=turn*dt*stride
      const target=throttle*max(0,cos(angle))
      speed=approach(speed,target,dt*(jump?1.5:target<speed?4.8:3.8))
    }
    gaze+=(angle*14-gaze)*(1-Math.exp(-dt*14))
    load+=((speed-previous)/(4.8*dt)-load)*(1-Math.exp(-dt*11))
    run=smooth(max(0,speed-1))
    walk=smooth(min(1,speed))
    const pace=(1-run)/clips.walk.seconds+run/clips.run.seconds
    const glide=smooth(max(0,min(1,airborne/.05)))
    if(!fixed)bearing=(heading+body.heading)/2
    const speedAlong=fixed?2*stepSize()*legScale*pace/.6:(1-run)*clips.walk.velocity+run*clips.run.velocity
    const distance=dt*(stride+glide)*walk*speedAlong
    body.x+=sin(bearing)*distance
    body.z+=cos(bearing)*distance
    if(jump>=landing&&jump<1){
      // Start at mid-stance. The foot displacement is itself blended, so
      // its elapsed stride time is the integral of smooth(q) divided by smooth(q).
      const q=max(0,1-6*(1-jump))
      const elapsed=jumpSeconds/6*q*(1-.5*q)/(3-2*q)
      phase=(phase<.5?0:.5)+(clips.walk.stance*(1-run)+clips.run.stance*run)/2+pace*elapsed
    }else if(walk||throttle)phase=(phase+dt*pace)%1
    idle=(idle+dt/clips.idle.seconds)%1
  }
  const stepSize=()=>11-5*Math.abs(sin(bearing-body.heading))
  function sample(dt,course,throttle,lockHeading=false){
    fixed=lockHeading
    const steps=Math.ceil(dt*120)
    for(let i=0;i<steps;i++)advance(dt/steps,course,throttle)
    let pose=clips.idle.sample(idle)
    const brake=max(0,-load),pivot=min(1,Math.abs(turn)/5)
    if((brake>.001||pivot>.001)&&walk<1){
      // Settle the pelvis back over the heels and re-solve both contacts.
      pose.base[1]-=3*legScale*brake
      pose.base[2]-=3*legScale*brake
      const step=sin(phase*Math.PI*2)
      plant(pose,'L',0,6*legScale*pivot*max(0,step)**2)
      plant(pose,'R',0,6*legScale*pivot*max(0,-step)**2)
    }
    if(walk){
      const direction=bearing-body.heading
      const stride=fixed?step(phase,sin(direction),cos(direction),stepSize()):mix(clips.walk.sample(phase),clips.run.sample(phase),run)
      pose=mix(pose,stride,walk)
    }
    // Look through the turn, lean in at speed and counter-roll the head.
    const lean=turn*speed*1.15
    pose.waist[0]+=1.4*turn
    pose.waist[1]+=8*load
    pose.waist[2]-=lean
    pose.head[0]=max(-50,min(50,pose.head[0]+gaze))
    pose.head[1]-=3*load
    pose.head[2]+=.55*lean
    pose.shoulderL[0]-=6*load
    pose.shoulderR[0]-=6*load
    if(jump){
      pose=mix(pose,clips.jump.sample(jump),jumpWeight(jump))
      if(jump===1)jump=0
    }
    body.state=jump?'跳跃':!throttle&&(speed>.05||brake>.1)?'制动':fixed&&speed>.05?(Math.abs(sin(bearing-body.heading))>.6?'侧移':cos(bearing-body.heading)<0?'后退':'行走'):speed>1.5?'奔跑':speed>.05?'行走':throttle?'转向':'待机'
    return pose
  }
  return body
}
