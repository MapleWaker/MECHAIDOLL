import {buildings} from './field-layout.js'

export const step = 1/120
export const ceiling = 47
export const maxSpeed = 52
export const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const {sin,cos,hypot,exp,abs}=Math

// Distances here are on the training deck. The 160 mm model is scaled only in the renderer.
export const gates = [
  [0,2,110],[0,7,54],[0,15,-10],[-32,23,-75],
  [-75,15,-120],[-100,6,-40],[-82,12,50],[-34,6,105]
].map(([x,y,z],i,route)=>{
  const [ax,,az]=route[i-1]??[0,0,148]
  const [bx,,bz]=route[i+1]??[0,0,148]
  return {x,y,z,angle:Math.atan2(bx-ax,bz-az),radius:i===0?4:5}
})

export function spawn(){
  return {x:0,y:0,z:148,vx:0,vy:0,vz:0,yaw:0,turn:0,forward:0,right:0,
    boost:false,hover:false,lift:false,dive:false,grounded:true,landing:0,
    energy:100,delay:0,empty:false,burst:0,dashRight:0,dashForward:1,hold:0,level:false,
    elapsed:0,passed:0,peak:0}
}

// One kinematic hull, independent of animated feather tips. At top speed a
// substep advances < 49 cm, much less than the narrowest deck feature.
const inset=1.32
const inside=(v,w)=>abs(v)<w/2+inset-1e-7
export function floorAt(x,z){
  let y=0
  for(const b of buildings)if(inside(x-b.x,b.w)&&inside(z-b.z,b.d))y=Math.max(b.h,y)
  return y
}

function slide(s,axis,key,half,other,span,limit){
  const start=s[axis]
  let next=clamp(start+s[key]*step,-limit,limit)
  for(const b of buildings){
    if(s.y>=b.h || !inside(s[other]-b[other],b[span]) || !inside(next-b[axis],b[half]))continue
    next=b[axis]+Math.sign(start-b[axis])*(b[half]/2+inset)
  }
  if(abs(next-start-s[key]*step)>1e-7)s[key]=0
  s[axis]=next
}

function vertical(s,input,power){
  const wasDown=s.grounded
  if(input.jump&&wasDown&&power){
    s.vy=12.5
    s.grounded=false
    s.landing=0
  }
  s.hold=input.up&&power?s.hold+step:0
  s.dive=!s.grounded&&input.down
  // Give even a short tap its full jump arc. Once airborne the lift control
  // responds immediately, so small taps can trim the height in a hover.
  s.lift=!s.grounded&&!s.dive&&s.hold>0&&(s.level||s.hold>.12||s.vy<=0)
  if(s.grounded||s.dive||!power)s.level=false
  else if(s.lift||(s.boost&&s.vy<=0))s.level=true
  s.hover=s.level&&!s.lift
  if(s.dive)s.vy+=(-29-s.vy)*(1-exp(-12*step))
  else if(s.lift)s.vy+=((s.tune?.lift??17)-s.vy)*(1-exp(-13*step))
  else if(s.hover)s.vy*=exp(-16*step)
  else s.vy=Math.max(-24,s.vy-30*step)
  s.y+=s.vy*step
  if(s.y>=ceiling){s.y=ceiling;s.vy=Math.min(0,s.vy)}
  const floor=floorAt(s.x,s.z)
  s.grounded=s.y<=floor
  s.landing=Math.max(0,s.landing-step/.28)
  if(s.grounded){
    if(!wasDown)s.landing=clamp(-s.vy/24,.25,1)
    s.vy=0
    s.y=floor
    s.hover=s.lift=s.dive=s.level=false
  }
}

// A gate counts only when crossing the disc. Approach from either side so
// a missed gate can be recovered without restarting the whole circuit.
function cross(s,x,y,z){
  const g=gates[s.passed]
  if(!g)return
  const nx=sin(g.angle),nz=cos(g.angle)
  const before=(x-g.x)*nx+(z-g.z)*nz,after=(s.x-g.x)*nx+(s.z-g.z)*nz
  if(before*after>0||before===after)return
  const t=before/(before-after)
  if(hypot(x+(s.x-x)*t-g.x,y+1.2+(s.y-y)*t-g.y,z+(s.z-z)*t-g.z)<=g.radius){
    s.passed++
    s.energy=Math.min(100,s.energy+20)
    s.empty=false
  }
}

export function advance(s,input){
  const {x,y,z}=s
  const power=!s.empty
  if(input.pulse&&power){
    s.burst=.24
    s.dashRight=input.pulse.right||0
    s.dashForward=input.pulse.forward||0
  }
  s.boost=power&&(input.boost||s.burst>0)
  s.burst=Math.max(0,s.burst-step)
  const turn=clamp(input.yaw-s.yaw,-.15,.15)
  s.turn+=(-turn/step-s.turn)*(1-exp(-12*step))
  s.yaw+=turn
  const a=sin(s.yaw),b=cos(s.yaw)
  if(input.right||input.forward){
    s.dashRight=input.right
    s.dashForward=input.forward
  }
  const r=input.right||(!input.forward&&s.boost?s.dashRight:0)
  const f=input.forward||(!r&&s.boost?s.dashForward||1:0)
  const v=(s.boost?(s.tune?.speed??maxSpeed):s.grounded?9:14)/Math.max(1,hypot(r,f))
  const tx=(a*f+b*r)*v,tz=(-b*f+a*r)*v
  // Attack quickly, then coast a little on release. Explicit reverse input
  // should cancel momentum much faster than releasing the stick in flight.
  const reverse=tx*s.vx+tz*s.vz<0
  const gain=reverse?18:s.boost?15:r||f?12:s.grounded?9:4.6
  const response=1-exp(-gain*step)
  s.vx+=(tx-s.vx)*response
  s.vz+=(tz-s.vz)*response
  slide(s,'x','vx','w','z','d',132.5)
  slide(s,'z','vz','d','x','w',177.5)
  vertical(s,input,power)
  s.forward=s.vx*a-s.vz*b
  s.right=s.vx*b+s.vz*a

  const cost=(s.boost?16*(s.tune?.drain??1):0)+(s.lift?14:s.hover&&!s.boost?4:0)*(s.tune?.air??1)
  s.delay=cost?.32:Math.max(0,s.delay-step)
  s.energy=clamp(s.energy+step*((s.grounded&&!s.delay?36:0)-cost),0,100)
  if(s.energy===0){s.empty=true;s.burst=0}
  if(s.energy>=22)s.empty=false

  if(!s.battle&&s.passed<gates.length){
    const speed=hypot(s.vx,s.vy,s.vz)
    if(s.elapsed||speed>.01||!s.grounded)s.elapsed+=step
    s.peak=Math.max(s.peak,speed)
    cross(s,x,y,z)
  }
}
