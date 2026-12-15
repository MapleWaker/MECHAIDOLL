import {lowest} from './detail.js'
import {T} from '../kit.js'
import {restPose,clamp,constrain,legScale as unit,limits,plant,profile,sides} from './rig.js'

// A foot target is the displacement of the assembled ankle, in millimetres.
// Lower the hips just enough to keep the longer of the two reaches possible.
export function stand(pose,feet={}){
  const {width,drop,a,b,u,v,depth}=profile.leg
  const [x,,z]=pose.base
  const length2=a*a+b*b+2*a*b*Math.cos(Math.max(0,u-v))+width*width
  for(const [side,s] of sides){
    const [dx,dy,dz]=feet[side]??[0,0,0]
    const reach=length2-(width+s*(dx-x))**2-(depth+dz-z)**2
    pose.base[1]=Math.min(pose.base[1],Math.sqrt(Math.max(0,reach))-drop+dy)
  }
  for(const [side] of sides){
    const [dx,dy,dz,pitch,bank]=feet[side]??[0,0,0]
    plant(pose,side,dz,dy,pitch,dx)
    if(bank)pose['ankle'+side][1]+=bank
  }
  return constrain(pose)
}

// Damped least squares on the actual arm chain. Sampling the joint axes
// also covers models whose right wrist is already raised in the rest pose.
// Reuse the same chain for the pointer, a pinned hand and contact with a prop.
export function reach(rig,pose,side,target){
  const limb=rig.limbs[side==='L'?0:1],palm=rig.hands[side]
  const axes=[['shoulder',0],['shoulder',1],['shoulder',2],['elbow',0],['wrist',1],['fine',1]]
    .map(([name,i])=>{
      const id=name+side,[,low,high]=limits(id)[i]
      return {values:pose[id],i,low,high,d:new T.Vector3()}
    })
  const error=new T.Vector3(),before=new T.Vector3(),m=new T.Matrix3()
  rig.forward(pose)
  let best=Infinity,bestAngles=[]
  for(let k=0;k<24;k++){
    const distance=error.copy(target).sub(palm).length()
    if(distance<best){
      best=distance
      bestAngles=axes.map(a=>a.values[a.i])
    }
    if(distance<.025*unit)break
    before.copy(palm)
    const damping=(.04*unit)**2
    m.set(damping,0,0,0,damping,0,0,0,damping)
    for(const {values,i,d,low,high} of axes){
      const angle=values[i]
      values[i]=angle+.1
      limb.arm(pose)
      values[i]=angle
      d.copy(palm).sub(before).multiplyScalar(10)
      if((angle>=high&&d.dot(error)>0)||(angle<=low&&d.dot(error)<0))d.setScalar(0)
      for(let row=0;row<3;row++)for(let col=0;col<3;col++)
        m.elements[row*3+col]+=d.getComponent(row)*d.getComponent(col)
    }
    error.applyMatrix3(m.invert())
    const step=Math.min(1,12/Math.max(...axes.map(a=>Math.abs(a.d.dot(error)))))
    for(const a of axes)a.values[a.i]=clamp(a.values[a.i]+step*a.d.dot(error),a.low,a.high)
    limb.arm(pose)
  }
  axes.forEach((a,j)=>{a.values[a.i]=bestAngles[j]})
  limb.arm(pose)
  return best
}

// With the trailing toe vertical, flexion raises its tip monotonically.
// Solve once on the finished boot and kneepad, then fit the other leg to
// that same plane. The front sole remains level throughout the descent.
export function kneeling(rig){
  const p=restPose()
  const groups=id=>rig.nodes.filter(n=>n.id===id).flatMap(n=>n.groups)
  const shin=groups('kneeR'),toe=groups('ankleR'),front=groups('ankleL')
  function fit(lo,hi,measure){
    for(let i=0;i<16;i++){
      const mid=(lo+hi)/2
      if(measure(mid)<0)lo=mid
      else hi=mid
    }
    return measure((lo+hi)/2)
  }
  p.hipR=[4,2,0]
  for(let tip=100;tip<=140;tip+=5){
    const gap=fit(Math.max(80,tip-52),125,k=>{
      p.kneeR[0]=k
      p.ankleR[0]=k-tip
      rig.forward(p)
      rig.transform(p)
      return lowest(toe)-lowest(shin)
    })
    if(Math.abs(gap)<.01*unit)break
  }
  const plane=Math.min(lowest(shin),lowest(toe))
  for(let slope=10;slope<=50;slope+=2){
    const gap=fit(40,Math.min(105,125-slope),hip=>{
      p.hipL[0]=hip
      p.kneeL[0]=hip+slope
      p.ankleL[0]=slope
      rig.forward(p)
      rig.transform(p)
      return lowest(front)-plane
    })
    if(Math.abs(gap)<.01*unit)break
  }
  p.base=[0,-plane,profile.points.ankle.z-rig.pivots.ankleL.z]
  return p
}
