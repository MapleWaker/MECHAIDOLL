import {t} from '../../templates/locale.js'
import {restPose,legScale,limits,extras,mechanisms} from './rig.js'
import {validMechanismId} from './mechanism.js'
import spec from '../machine.json' with {type:'json'}

export const capacity=32
const motionFormat='MECHAIDOLL.Motion'
const keys=Object.keys(restPose())
const axisKeys=keys.filter(k=>k!=='mechanisms')
const unit=key=>key==='base'||key==='air'?legScale:1

// Only the two distances change units across models. No mesh IDs or materials in a clip.
export function exportSequence(frames){
  return {format:motionFormat,version:1,model:spec.id,frames:frames.map(({ms,pose,curve})=>{
    const saved=Object.fromEntries(axisKeys.map(k=>[k,pose[k].map(v=>v/unit(k))]))
    // Declaration order and installed mechanisms can differ between machines.
    if(mechanisms.length)saved.mechanisms=Object.fromEntries(mechanisms.map(({id},i)=>[id,pose.mechanisms[i]]))
    return {ms,...(curve?{curve:[...curve]}:{}),pose:saved}
  })}
}
export function importSequence(data){
  if(data?.format!==motionFormat||data.version!==1||!Array.isArray(data.frames)||
     !data.frames.length||data.frames.length>capacity)throw Error(t('请选择有效的动作 JSON','Choose a valid motion JSON file.'))
  return data.frames.map((frame,index)=>{
    const invalid=()=>{throw Error(t('第 '+(index+1)+' 帧的时间或角度无效','Invalid duration or angle in frame '+(index+1)))}
    if(!Number.isInteger(frame?.ms)||frame.ms<200||frame.ms>3000||frame.ms%100)invalid()
    const pose=restPose()
    for(const key of axisKeys){
      const angles=frame.pose?.[key]
      if(angles===undefined&&extras.includes(key))continue
      if(!Array.isArray(angles)||angles.length!==pose[key].length)invalid()
      pose[key]=angles.map((v,i)=>{
        const [,min,max]=key==='base'?['',-45,45]:key==='air'?['',0,45]:limits(key)[i]
        if(!Number.isFinite(v)||v<min-.00001||v>max+.00001)invalid()
        return v*unit(key)
      })
    }
    const values=frame.pose.mechanisms
    if(values!==undefined){
      if(!values||Object.getPrototypeOf(values)!==Object.prototype||
         Object.entries(values).some(([id,v])=>!validMechanismId(id)||!Number.isFinite(v)||v<0||v>100))invalid()
      mechanisms.forEach(({id},i)=>{
        if(Object.hasOwn(values,id))pose.mechanisms[i]=values[id]
      })
    }
    const {curve}=frame
    if(curve===undefined)return {ms:frame.ms,pose}
    if(!Array.isArray(curve)||curve.length!==4||!curve.every(n=>Number.isFinite(n)&&n>=0&&n<=1)||
      curve[0]>curve[2]||curve[1]>curve[3])invalid()
    return {ms:frame.ms,pose,curve:[...curve]}
  })
}
// Axis handles are shared by a segment, so fingers and body arrive together.
export function bezier([x1,y1,x2,y2],x){
  if(x<=0||x>=1)return x
  const at=(t,a,b)=>3*t*(1-t)*((1-t)*a+t*b)+t**3
  let lo=0,hi=1
  for(let i=0;i<20;i++){
    const t=(lo+hi)/2
    if(at(t,x1,x2)<x)lo=t
    else hi=t
  }
  return at((lo+hi)/2,y1,y2)
}

// Monotone Hermite segments. Shared tangents pass through intermediate frames
// without stopping, and flatten at reversals so no axis overshoots its limits.
function tangent(left,right){
  return left*right<=0?0:2*left*right/(left+right)
}
export function sequence(frames){
  const total=frames.reduce((sum,f)=>sum+f.ms,0)
  const times=frames.map((_,i)=>frames.slice(0,i).reduce((s,f)=>s+f.ms,0)/total)
  function at(t){
    return t>=1?0:times.findLastIndex(start=>start<=t)
  }
  function sample(t){
    const i=at(t),n=frames.length
    const prev=frames[(i+n-1)%n],from=frames[i],to=frames[(i+1)%n],next=frames[(i+2)%n]
    const u=t>=1?0:(t-times[i])*total/from.ms
    const mix=u*u*(3-2*u),a=u*(1-u)**2*from.ms,b=u*u*(u-1)*from.ms
    const eased=from.curve&&bezier(from.curve,u)
    const pose=restPose()
    for(const k of keys)pose[k]=from.pose[k].map((v,j)=>{
      const w=to.pose[k][j],slope=(w-v)/from.ms
      if(from.curve)return v+(w-v)*eased
      return v+(w-v)*mix+a*tangent((v-prev.pose[k][j])/prev.ms,slope)+
        b*tangent(slope,(next.pose[k][j]-w)/to.ms)
    })
    return pose
  }
  return {seconds:total/1000,sample,times,at}
}
