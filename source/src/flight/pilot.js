import {clamp,constrain,createRig,legScale,profile,restPose,sides,strideDepth} from '../motion/rig.js'
import {stand} from '../motion/ik.js'
import {mix} from '../motion/library.js'

const {abs,cos,exp,hypot,max,min,PI,sin}=Math
function ramp(x,a,b){
  const t=clamp((x-a)/(b-a),0,1)
  return t*t*(3-2*t)
}

// Keep the support foot level even when the player is moving diagonally.
// At high speed the drive takes over, without speeding up the legs indefinitely.
function stride(phase,forward,right,turn,impact,breath){
  const p=restPose(),speed=hypot(forward,right)
  const walk=ramp(speed,0,2)*(1-.82*impact),run=ramp(speed,2,8)
  const x=-right/max(1,speed),z=forward/max(1,speed)
  const swing=phase*2*PI,load=cos(2*swing-1.8)
  const reach=walk*(12+5*run-6*abs(x))*legScale
  const stance=.61-.18*run
  p.base=[
    walk*(3*sin(swing-.3)+3*x),
    -1.6-.5*breath-walk*(3+run*2+1.3*load)-12*impact,
    walk*strideDepth-9*impact
  ]
  p.waist=[walk*z*5*cos(swing-.25)+turn*4,3+walk*(5+6*run*z)+15*impact,-x*walk*6-turn*4]
  p.head=[turn*13-p.waist[0]*.7,-p.waist[1]*.65+impact*7,-p.waist[2]*.7]
  const feet={}
  for(const [side,s] of sides){
    const t=(phase+(s<0?.5:0))%1,q=max(0,(t-stance)/(1-stance))
    const offset=reach*(1+2*(q*q*(3-2*q)-t)/stance)
    const lift=walk*sin(PI*q)**2
    feet[side]=[offset*x,lift*(7+4.5*run),offset*z,-lift*run*14]
    const arm=s*cos(swing-.36)*walk
    p['shoulder'+side]=[-4+19*impact-(20+14*run)*arm*z,7+7*impact+6*abs(x)*walk,7+9*run]
    p['elbow'+side]=[10+run*33-arm*z*12+3*breath]
    p['fine'+side][0]=10*lift
  }
  return stand(p,feet)
}

function airborne({forward,right,turn,speed,power,hover,lift,dive},breath){
  const p=restPose()
  const travel=ramp(speed,1,24)
  const ahead=forward/max(speed,5),sideways=right/max(speed,5)
  const bank=clamp(sideways*travel-turn*(.35+.55*travel),-1,1)
  const rush=travel*max(0,ahead)
  const pitch=4+rush*(10+13*power)+18*dive-5*lift
  p.body=[0,pitch,bank*(13+13*power)]
  p.waist=[turn*8-sideways*5,3+5*power,bank*3]
  p.head=[turn*10,-.48*pitch-4*lift,-bank*5]
  for(const [side,s] of sides){
    // The leading knee stays slightly raised in the hover. Trail the feet
    // and draw the arms in as the wings sweep back into a dash.
    const lead=s*(1-travel*.35)
    const spread=25+10*hover+lift*8-12*power+bank*s*6
    p['shoulder'+side]=[-12-16*rush-6*dive+lift*7+2*breath-6*lead,spread,7]
    p['elbow'+side]=[16+8*hover+9*lift+4*lead]
    p['wrist'+side]=[9+7*power,-6*lift]
    p['hip'+side]=[13+20*lead+7*lift-18*rush-6*dive,1+3*bank*s,4]
    p['knee'+side]=[26+10*lead+10*lift+7*hover-8*rush+2*breath]
    p['ankle'+side]=[-13+8*lead+13*rush,-bank*s*5]
  }
  return p
}

// Keep the right arm free when the resting pose already has that hand raised.
export function gripSide(){
  const {wristR,elbowR}=profile.points
  return wristR.y>elbowR.y?'L':'R'
}

// Positive angle points out on the carrying side. Both the wrist and the
// visual blade follow this stroke, including the return to guard.
export function stroke(slash){
  const draw=ramp(1-slash,0,.2),sweep=ramp(1-slash,.2,.68),recover=ramp(1-slash,.68,1)
  return {out:draw-sweep,across:sweep-recover,reach:sin(PI*sweep)}
}

function battlePose(p,b,side,draw){
  const sign=side==='L'?1:-1,blade=b.slot===2
  const {out,across,reach}=stroke(blade?b.slash:0)
  const lift=clamp(b.aim*180/PI,-46,47)
  const kick=b.kick*(blade?0:b.slot===0?1:.53)
  const hit=b.hit,drop=1-draw
  const brace=blade?10:12
  p.waist[0]=p.waist[0]*.34+sign*((brace+18)*out-16*across-(b.preview?4:brace))+7*hit
  p.waist[1]=max(2,p.waist[1]*.65+(b.preview?0:7)-.19*lift-6*kick-12*hit+8*across)
  p.waist[2]=p.waist[2]*.58+sign*(3*out-5*across)+6*hit
  p.head[0]=p.head[0]*.45-p.waist[0]*.82
  p.head[1]=-.54*lift-p.waist[1]*.47-5*hit
  const tilt=lift+p.body[1]+p.waist[1]
  const raise=blade?12+39*out+60*reach+46*across:b.preview?15:8+tilt*.54+12*kick
  const spread=blade?29+22*out-14*across:b.preview?22:11+5*kick
  p['shoulder'+side]=[raise-21*drop-18*hit,spread+9*hit,blade?28*across-13*out:-6]
  p['elbow'+side]=[blade?31+21*out-18*reach:(b.preview?44:53)+tilt*.34+11*kick]
  p['wrist'+side]=[blade?14+32*across:-12,blade?-14*out+15*across:6+kick*4]
  p['fine'+side].splice(2,5,15,31,38,41,39)
  if(side==='L'){
    p.shoulderR=[2,6,3]
    p.elbowR=[-2]
    p.wristR=[0,0]
  }else{
    p.shoulderL[0]=p.shoulderL[0]*.44-7-20*reach+14*hit
    p.shoulderL[1]+=12*hit+9*reach
    p.elbowL[0]=p.elbowL[0]*.48+19
  }
  if(b.down>0){
    const kneel=ramp(b.down,0,.58),fall=ramp(b.down,.23,1)
    p.body[1]=p.body[1]*(1-kneel)+16*kneel+57*fall
    p.body[2]=p.body[2]*(1-kneel)-4*fall
    p.air[0]*=1-kneel
    p.waist[0]*=1-kneel
    p.waist[1]=p.waist[1]*(1-kneel)+14*kneel-3*fall
    p.waist[2]*=1-kneel
    p.head[0]*=1-kneel
    p.head[1]=p.head[1]*(1-kneel)+9*kneel-7*fall
    for(const [limb,s] of sides){
      const settle=(name,goal)=>{
        const key=name+limb
        p[key]=goal.map((v,i)=>p[key][i]+(v-p[key][i])*kneel)
      }
      settle('hip',[39-21*fall+s*6,7,0])
      settle('knee',[98-48*fall+10*s])
      settle('ankle',[10-29*fall,0])
      settle('shoulder',[21+27*fall+s*10,32+8*s,0])
      settle('elbow',[18-13*fall])
    }
  }
}

// The parent owns world position and heading. Only local joint transforms
// and the small ground-skimming clearance belong to this animation.
export function createPilot(parts){
  const rig=createRig(parts)
  const wings=rig.mechanisms.findIndex(control=>control.id==='wings')
  const side=gripSide()
  const vector=rig.mechanisms.findIndex(control=>control.id==='vector')
  const nozzle=rig.mechanisms.findIndex(control=>control.id==='nozzle')
  const motion={}
  let phase=0,time=0
  return function update(state,dt){
    if(!dt)phase=time=0
    time+=dt
    const approach=(key,target,rate)=>{
      const old=motion[key]
      motion[key]=old===undefined||!dt?target:target+(old-target)*exp(-rate*dt)
    }
    approach('forward',state.forward,22)
    approach('right',state.right,22)
    approach('turn',clamp(state.turn/3,-1,1),11)
    approach('hover',+state.hover,12)
    approach('lift',max(+state.lift,ramp(state.vy,2,18)),13)
    approach('dive',state.dive?1:.42*ramp(-state.vy,4,23),13)
    approach('power',+state.boost,15)
    approach('impact',state.landing,26)
    const {forward,right,turn,power,lift,dive,impact}=motion
    const speed=motion.speed=hypot(forward,right)
    const skim=ramp(speed,10,19)
    approach('flight',state.grounded?max(+state.boost,skim):1,state.grounded&&!state.boost?20:13)
    const flight=ramp(motion.flight,0,1)
    phase=(phase+dt*min(2.45,speed*.49)*(1-flight))%1
    const breath=sin(time*3.2)
    const p=stride(phase,forward,right,turn,impact,breath)
    if(flight>.001)mix(p,airborne(motion,breath),flight)
    p.air[0]=flight*(2+3*power+breath*.6+18*dive*power)
    if(wings>=0){
      const sweep=max(power,dive*.86,ramp(speed,14,52)*.66)
      approach('span',78+flight*20+lift*4+impact*15-sweep*51,10)
      p.mechanisms[wings]=motion.span
      p.pack[1]=flight*(1.6+breath*.8-4*sweep)-impact*4
    }
    if(vector>=0)p.mechanisms[vector]=flight*(44+43*lift-30*power-25*dive)
    if(nozzle>=0)p.mechanisms[nozzle]=flight*(42+54*power+15*lift-10*dive)
    if(state.battle){
      if(motion.slot!==state.battle.slot)motion.draw=0
      motion.slot=state.battle.slot
      approach('draw',1,17)
      battlePose(p,state.battle,side,motion.draw)
      if(wings>=0&&!state.battle.preview)p.pack[1]-=7*(1-flight)
    }else motion.slot=null
    rig.apply(constrain(p),0)
  }
}
