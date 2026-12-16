import {contact,skirtFor} from './cam.js'

// Generalised coordinates are in radians. Internal units are g, mm, s.
// The chest is supported on a bench. A hip and its loose front panel have
// independent angular velocities. Contact transmits compression only.
const g=9806.65,rad=Math.PI/180
export const sampleRate=720

function chain(parts,root){
  const {at,axis}=root.joint
  const k=axis.findIndex(n=>n)
  const moving=new Set()
  let mass=0,inertia=0,along=0,across=0
  for(const p of parts){
    if(p!==root&&!moving.has(p.parent))continue
    moving.add(p.id)
    const m=p.metric.mass
    const [x,y,z]=p.metric.centroid.map((v,i)=>v-at[i])
    mass+=m
    inertia+=p.metric.inertia[k]+m*(x*x+y*y+z*z-[x,y,z][k]**2)
    along+=m*y*(1-axis[1]**2)
    across+=m*(axis[2]*x-axis[0]*z)
  }
  if(!Number.isFinite(inertia)||inertia<=0)throw Error('转动惯量无效 '+root.id)
  return {mass,inertia,min:root.joint.min*rad,max:root.joint.max*rad,
    strength:g*Math.hypot(along,across),
    torque:q=>g*(along*Math.sin(q)-across*Math.cos(q)),
    potential:q=>g*(along*Math.cos(q)+across*Math.sin(q))}
}
function body(link,start,damping){
  const drag=2*damping*Math.sqrt(link.strength*link.inertia)
  return {q:start,w:0,inv:1/link.inertia,
    momentum(dt){
      return link.inertia*this.w+(link.torque(this.q)-this.w*drag)*dt
    },
    advance(dt){
      this.q+=this.w*dt
      this.limit()
    },
    limit(){
      if(this.q<=link.min){this.q=link.min;this.w=Math.max(0,this.w)}
      if(this.q>=link.max){this.q=link.max;this.w=Math.min(0,this.w)}
    },
    energy(){return (link.potential(this.q)+.5*link.inertia*this.w**2)/1e6}
  }
}

// Shrink the predicted angular momentum by at most the Coulomb impulse.
// Contact with a loose skirt can add load to a stationary hip. Solve both
// impulses together before integrating, so a loaded brake can actually stick.
const resist=(momentum,limit)=>Math.sign(momentum)*Math.max(0,Math.abs(momentum)-limit)
function advance(hinge,free,dt,friction){
  const a=hinge.momentum(dt),limit=friction*dt
  hinge.w=resist(a,limit)*hinge.inv
  if(free){
    const b=free.momentum(dt)
    free.w=b*free.inv
    const {min,slope}=contact(hinge.q),gapSpeed=(free.q-min)/dt
    if(free.w+gapSpeed<slope*hinge.w){
      // Inelastic contact, p' = lift'(q) q' - gap/dt. Eliminate the normal
      // impulse using conservation of momentum in the tangent direction.
      const drive=a+slope*(b+gapSpeed/free.inv)
      hinge.w=resist(drive,limit)/(1/hinge.inv+slope*slope/free.inv)
      free.w=slope*hinge.w-gapSpeed
    }
    free.advance(dt)
  }
  hinge.advance(dt)
  if(free)resolve(hinge,free)
}

// Correct the remaining curvature error after the linear velocity step.
// Project g = skirt - lift(hip) >= 0 with inverse inertia weighting.
function resolve(hip,skirt){
  for(let step=0;step<5;step++){
    const {min,slope}=contact(hip.q)
    const gap=skirt.q-min
    if(gap>1e-10)return
    const inv=skirt.inv+hip.inv*slope*slope
    const impulse=Math.max(0,slope*hip.w-skirt.w)/inv
    skirt.w+=impulse*skirt.inv
    hip.w-=impulse*slope*hip.inv
    if(gap>=-1e-12)return
    skirt.q-=gap*skirt.inv/inv
    hip.q+=gap*slope*hip.inv/inv
    hip.limit();skirt.limit()
  }
}

export function hinge(parts,id){
  const pivot=parts.find(p=>p.id===id)
  const main=chain(parts,pivot),skirtId=skirtFor(id)
  const follower=skirtId&&chain(parts,parts.find(p=>p.id===skirtId))
  const {min,max,brake}=pivot.joint
  // Integral of r dA / integral of dA on one uniformly loaded annulus.
  const radius=brake?2*(brake.outer**3-brake.inner**3)/(3*(brake.outer**2-brake.inner**2)):0
  const capacity=force=>brake?brake.faces*brake.mu*force*radius:0
  function trace(deg,{damping=.21,duration=1.4,hz=sampleRate,panel,preload=0,unlatched=false}={}){
    if(deg<min||deg>max||!Number.isFinite(deg))throw Error('试动范围外的起点')
    if(!(hz>0&&duration>=0&&damping>=0&&Number.isFinite(hz*duration+damping)))throw Error('无效的试动参数')
    if(!(preload>=0&&Number.isFinite(preload)))throw Error('压紧力必须非负')
    const mainBody=body(main,deg*rad,damping)
    // The ideal magnetic catch is a boundary condition at zero opening only.
    const latched=pivot.joint.catch&&deg===min&&!unlatched
    const friction=capacity(preload)*1e6
    let free
    if(follower){
      const limit=contact(mainBody.q).min
      const start=panel==null?limit:panel*rad
      if(!Number.isFinite(start)||start<limit-1e-8||start>follower.max)throw Error('前裙角度与髋关节不相容')
      free=body(follower,start,damping)
    }
    const frames=[]
    for(let i=0;i<=Math.round(duration*hz);i++){
      if(i&&!latched)advance(mainBody,free,1/hz,friction)
      frames.push({angle:Math.min(max,Math.max(min,mainBody.q/rad)),panel:free?free.q/rad:undefined,
        energy:mainBody.energy()+(free?.energy()||0)})
    }
    return frames
  }
  return {
    id,min,max,radius,capacity,mass:main.mass,inertia:main.inertia,vertical:main.strength===0,
    // Virtual work in the quasi-static position. When the follower has
    // separated there is no additional moment on the hip.
    torque(deg,pan){
      const q=deg*rad,{min,slope}=follower?contact(q):{}
      const supported=follower&&(pan==null||pan*rad<=min+1e-8)
      return (main.torque(q)+(supported?follower.torque(min)*slope:0))/1e6
    },
    energy(deg){
      const q=deg*rad
      return (main.potential(q)+(follower?follower.potential(contact(q).min):0))/1e6
    },
    trace,
    release:(deg,options)=>trace(deg,options).map(frame=>frame.angle)
  }
}
