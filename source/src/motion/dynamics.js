import {clamp,constrain,legScale as u,restPose} from './rig.js'
import {stand} from './ik.js'
import {mix} from './library.js'

// Calibrate scene gravity to the robot's jump height and flight time.
// The table model is a scaled representation, not a 160 mm falling toy.
export const gravity=8*24*u/(2.32*.33)**2
export function servos(body){
  const axes=Object.entries(body.inertia).filter(([key])=>/^(waist|head|shoulder|elbow|wrist)/.test(key))
    .map(([key,I])=>({key,frequency:42/(1+Math.cbrt(I)*.052),accel:18500/(1+Math.cbrt(I)*.14)}))
  let current,velocity
  function reset(){current=null;velocity=restPose()}
  reset()
  function track(target,dt){
    if(!current||!dt){
      current=structuredClone(target)
      velocity=restPose()
      return target
    }
    const n=Math.ceil(dt*120),h=dt/n
    // Do not filter foot or pelvis targets. The contact solution takes priority.
    for(const {key,frequency:w,accel} of axes){
      const d=velocity[key],values=current[key]
      for(let j=0;j<values.length;j++){
        const goal=target[key][j]
        for(let i=0;i<n;i++){
          const torque=(goal-values[j])*w*w-1.55*w*d[j]
          d[j]+=clamp(torque,-accel,accel)*h
          values[j]+=d[j]*h
        }
        target[key][j]=values[j]
      }
    }
    const sway=[-velocity.head[0]*.033-velocity.waist[2]*.06,-velocity.waist[1]*.085]
    for(let j=0;j<2;j++){
      const x=current.lag,d=velocity.lag
      for(let i=0;i<n;i++){
        d[j]+=((sway[j]-x[j])*215-d[j]*11)*h
        x[j]+=d[j]*h
      }
      target.lag[j]+=x[j]
    }
    return constrain(target)
  }
  return {track,reset}
}

// Horizontal support in the heading frame. A small disturbance is absorbed
// by moving the pelvis over the soles. A larger one tips the body and triggers
// a brace, a bent-knee recovery and a return to the previous movement.
export function balance(rig,body){
  let speed=0,tilt=0,down=0,side=1
  const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
  const weight=clamp(Math.cbrt(body.mass/360000),.8,1.2)
  function push(force=1){if(!down)speed+=force*1.45/weight}
  function correct(pose,dt,heading=0){
    if(!speed&&!tilt&&!down)return pose
    rig.apply(pose,heading)
    const centre=body.center(),right=p=>p.x*Math.cos(heading)-p.z*Math.sin(heading)
    const radius=Math.max(...rig.feet.map(f=>Math.abs(right(f.center))+f.size.x*.38))
    const height=Math.max(centre.y,u*20)
    const margin=Math.atan2(radius-Math.abs(right(centre)),height)
    const n=Math.ceil(dt*120)
    for(let i=0;i<n;i++){
      const h=dt/n
      if(down){down+=h;continue}
      const inside=Math.abs(tilt)<Math.max(.12,margin)
      speed+=((gravity/height)*Math.sin(tilt)-(inside?tilt*52+speed*7:0))*h
      tilt+=speed*h
      if(Math.abs(tilt)>.82){
        side=Math.sign(tilt)
        down=.001
      }
      if(Math.abs(tilt)+Math.abs(speed)<.001)tilt=speed=0
    }
    const load=clamp(Math.abs(tilt)*3,0,1)
    const p=restPose()
    p.base=[-clamp(tilt,-.4,.4)*19*u,-9*u*load,-6*u*load]
    p.waist=[0,9*load,clamp(-tilt*42,-18,18)]
    p.head[2]=clamp(tilt*18,-12,12)
    p.shoulderL[1]=p.shoulderR[1]=43*load
    stand(p)
    if(down){
      const rise=ease((down-.86)/.86)
      const fall=ease(down/.27)*(1-rise)
      p.body[2]=side*fall*(85+5*Math.sin(down*23)*Math.exp(-down*2))
      p.base[0]=-side*u*26*fall
      p.waist[1]+=15*rise
      p['shoulder'+(side>0?'R':'L')]=[40*fall,16*fall,0]
      p.kneeL[0]+=39*fall
      p.kneeR[0]+=22*fall
      mix(p,pose,ease((down-1.58)/.68))
      if(down>=2.26)down=speed=tilt=0
      return constrain(p)
    }
    return mix(pose,p,load)
  }
  return {push,correct,get fallen(){return down>0},get state(){return down?(down>.86?'起身':'失衡'):speed||tilt?'稳住重心':''}}
}
