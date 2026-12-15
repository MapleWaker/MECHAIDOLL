import {restPose,plant,sides,legScale as scale,strideDepth,adapt,limits,clamp} from './rig.js'

const tau=Math.PI*2
const {sin,cos,PI}=Math
const smooth=t=>t*t*(3-2*t)
const ramp=(t,start,end)=>smooth(Math.max(0,Math.min(1,(t-start)/(end-start))))

// Contact travels at constant speed under the camera. Match that velocity
// at both ends of the swing so the reversing foot doesn't snap at toe-off.
function stride(t,run,stance,reach){
  const pose=restPose(),a=t*tau
  const sway=sin(a-.28),swing=cos(a-.21)
  const load=cos(a*2-(run?1.9:1))
  pose.base=[(run?4:8)*sway*scale,(run?-6.6-2.35*load:-4.6-1.55*load)*scale,strideDepth]
  if(run){
    const flight=Math.max(0,(t%.5-stance)/(.5-stance))
    pose.air[0]=scale*2.4*4*flight*(1-flight)
  }
  pose.waist=[(run?13:8)*swing,(run?16:5)+2.2*load,2.6*sway]
  pose.head=[-pose.waist[0]*.8,run?-10-2*cos(2*a-2.5):-3-1.4*cos(2*a-1.6),-1.7*sin(a-.5)]
  for(const [side,s] of sides){
    const f=(t+(s<0?.5:0))%1
    const q=Math.max(0,(f-stance)/(1-stance))
    const z=reach*(1-2*f/stance+2*smooth(q)/stance)
    const lift=sin(PI*q)**2
    plant(pose,side,z,lift*scale*(run?16:10),-lift*(run?21+19*cos(PI*q):11*cos(PI*q)))
    // Only the airborne shoe may change pitch to fit a shorter shin.
    if(q>0&&q<1){
      const ankle='ankle'+side,[,min,max]=limits(ankle)[0]
      pose[ankle][0]=clamp(pose[ankle][0],min,max)
    }
    // Let the forefoot roll free on toe-off, then level it before contact.
    pose['fine'+side][0]=lift*((run?12:8)+4*cos(PI*q))
    pose['shoulder'+side]=[(run?-10:-5)-s*(run?35:24)*cos(a-.38),run?6:2,run?18:7]
    pose['elbow'+side]=[(run?55:14)-s*(run?19:12)*cos(a-.62)]
    pose['wrist'+side]=[s*7*sin(a-.58),s*7*sin(a-.82)]
  }
  return adapt(pose)
}

const takeoff=.34,landing=.67
function jump(t){
  const pose=restPose()
  const crouch=ramp(t,.03,.24)-ramp(t,.24,takeoff)
  const flight=Math.max(0,Math.min(1,(t-takeoff)/(landing-takeoff)))
  const tuck=sin(PI*flight)**2
  const land=ramp(t,landing,.75)-ramp(t,.75,.95)
  const compress=crouch+land,load=compress+tuck
  pose.air[0]=scale*24*4*flight*(1-flight)
  pose.base=[0,(-13*compress-7*tuck)*scale,(-13*compress-4*tuck)*scale]
  const drive=ramp(t,.23,.39)-ramp(t,.47,.73)
  pose.waist=[0,22*compress-5*drive,0]
  pose.head=[0,9*land-12*crouch-6*drive,0]
  for(const [side,s] of sides){
    plant(pose,side,tuck*s*7*scale,tuck*scale*(3+s*2),-tuck*26)
    pose['fine'+side][0]=-9*tuck
    pose['shoulder'+side]=[92*drive-42*crouch+26*land,20*load+8*drive,4*load]
    pose['elbow'+side]=[22*load+8*drive]
    pose['wrist'+side]=[0,-16*drive]
  }
  return adapt(pose)
}

function standing(t,wave){
  const pose=restPose(),a=t*tau
  const scan=ramp(t,.06,.27)-2*ramp(t,.38,.65)+ramp(t,.76,.98)
  const salute=ramp(t,.03,.27)-ramp(t,.73,.97)
  pose.base=[wave?-4*salute:3.6*sin(a),-1.8-.38*sin(a*2),-1.5].map(n=>n*scale)
  for(const [side,s] of sides){
    plant(pose,side)
    pose['shoulder'+side]=[-3+2*s*sin(a-.3),2+1.5*cos(2*a),6]
    pose['elbow'+side]=[8+4*cos(2*a-.7)]
  }
  if(wave){
    const swish=sin(6*a)*salute
    pose.waist=[-12*salute,4*salute,-4*salute]
    pose.head=[22*salute,5*salute+3*swish,-5*salute]
    pose.shoulderL=[(94+5*swish)*salute,(32+14*swish)*salute,8*salute]
    pose.elbowL=[(48-7*swish)*salute]
    pose.wristL=[52*salute,20*swish]
    pose.fineL=[0,4*salute,24*salute,43*salute,42*salute,39*salute,35*salute]
  }else{
    pose.waist=[12*sin(a-.46),2+1.5*sin(2*a),1.8*sin(a)]
    pose.head=[32*scan,6*sin(a+.3),-3*sin(a)]
  }
  return adapt(pose)
}

function gait(seconds,run,stance,reach){
  reach*=scale
  return {seconds,stance,velocity:2*reach/(stance*seconds),sample:t=>stride(t,run,stance,reach)}
}
export const clips={
  walk:gait(1.52,false,.60,12.5),
  run:gait(.88,true,.43,17),
  jump:{seconds:2.32,takeoff,landing,sample:jump},
  wave:{seconds:3.8,sample:t=>standing(t,true)},
  idle:{seconds:6.4,sample:t=>standing(t,false)}
}
