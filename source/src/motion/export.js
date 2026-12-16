import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {T,parts} from '../kit.js'
import {exportModel} from '../model.js'
import {createRig} from './rig.js'
import {touch} from './props.js'
import {actuators} from './effects.js'
import {bodyModel,clearArms} from './body.js'

// Bake transforms and surface weights on a private clone. The live selection, time cursor,
// inherited paint and in-progress drag are never borrowed for sampling.
export function bake(track,name,custom=false){
  const out=exportModel(),targets=[]
  const groups=parts.map(p=>{
    const clone=out.getObjectByName(p.name)
    for(const k of ['idCode','label','key','rest','dims','mod','packTrim','shoulderGuide','motionSurface'])clone[k]=p[k]
    targets.push(clone)
    clone.children.forEach((m,i)=>{m.digit=p.children[i].digit})
    if(/指/.test(p.label)||p.children.some(m=>m.digit!==undefined))targets.push(...clone.children)
    return clone
  })
  const rig=createRig(groups),body=bodyModel(rig)
  const mechanism=new T.Group()
  mechanism.name='Linkages'
  const update=actuators(rig,mechanism)
  if(mechanism.children.length)out.add(mechanism)
  targets.push(...mechanism.children)
  const frames=Math.min(1440,Math.max(2,Math.ceil(30*track.seconds)))
  const knots=Array.from({length:frames+1},(_,i)=>i/frames)
  // Preserve exact authored keys even when the sampling grid misses them.
  const times=[...knots,...(track.times??[])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-6)
  const seconds=times.map(t=>t*track.seconds)
  const channels=targets.flatMap(node=>(node.parent===mechanism?['position','quaternion','scale']:['position','quaternion'])
    .map(key=>({node,key,size:key==='quaternion'?4:3,data:new Float32Array(times.length*(key==='quaternion'?4:3))})))
  for(const group of groups)for(const node of group.children){
    const size=node.morphTargetInfluences?.length
    if(size)channels.push({node,key:'morphTargetInfluences',size,data:new Float32Array(times.length*size)})
  }
  for(const [i,t] of times.entries()){
    const pose=track.sample(t)
    if(!custom)clearArms(rig,body,pose)
    touch(rig,pose,track.contact,t)
    rig.apply(pose,0,undefined,t,track.seconds)
    update()
    for(const {node,key,data,size} of channels){
      const start=size*i,value=node[key]
      if(key==='morphTargetInfluences'){
        data.set(value,start)
        continue
      }
      value.toArray(data,start)
      if(i&&key==='quaternion'&&data[start-4]*value.x+data[start-3]*value.y+data[start-2]*value.z+data[start-1]*value.w<0)
        for(let k=start;k<start+4;k++)data[k]*=-1
    }
  }
  const tracks=[]
  for(const {node,key,data,size} of channels){
    const morph=key==='morphTargetInfluences'
    if(morph)node[key]=Array.from(data.subarray(0,size))
    else node[key].fromArray(data)
    if(!data.some((v,i)=>Math.abs(v-data[i%size])>1e-6))continue
    const Track=morph?T.NumberKeyframeTrack:key==='quaternion'?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
    tracks.push(new Track(node.uuid+'.'+key,seconds,data))
  }
  if(!tracks.length)throw Error('请先选择包含运动的动作')
  return {out,clip:new T.AnimationClip(name,track.seconds,tracks)}
}
export async function animatedGlb(track,name,custom){
  const {out,clip}=bake(track,name,custom)
  return new GLTFExporter().parseAsync(out,{binary:true,trs:true,onlyVisible:false,animations:[clip]})
}
