import {T} from '../kit.js'
import {legScale as u,sides,profile,clamp} from './rig.js'
import {stand} from './ik.js'

// The same cross-section drives the rendered treads and the shoe contacts.
// The camera follows the mean height instead of jumping by a whole stair.
export function course(kind,z){
  const step=52*u
  const grade=kind==='slope'?-.14:0
  const k=kind==='hurdle'?0:kind==='stairs'?-.105:grade
  const floor=depth=>{
    const world=z+depth
    if(kind==='stairs')return Math.round(world/step)*k*step-z*k
    if(kind==='hurdle')return Math.abs(Math.abs(world%(step*2))-step)<=5*u?8*u:0
    return grade*depth
  }
  return {floor,step,grade,kind,z}
}

export function followTerrain(rig,pose,heading,surface){
  if(!surface||pose.air[0]>.5*u||Math.abs(pose.body[2])>5)return
  const {floor,grade,kind}=surface
  rig.apply(pose,heading)
  const point=rig.feet.map(f=>f.center.z)
  const pitch=Math.atan(grade*Math.cos(heading))*180/Math.PI
  const bank=-Math.atan(grade*Math.sin(heading))*180/Math.PI
  rig.forward(pose)
  const feet={}
  for(const [i,[s,sign]] of sides.entries()){
    const ankle=rig.pivots['ankle'+s],origin=profile.points[i?'ankleR':'ankle']
    const d=ankle.clone().sub(origin),lift=clamp(d.y/(8*u),0,1)
    const level=floor(point[i])
    const extra=kind==='hurdle'?10*u:kind==='stairs'?5*u:0
    feet[s]=[d.x,d.y+level+lift*extra,d.z,pitch,sign*bank]
  }
  pose.base[1]-=2*u
  pose.waist[1]=clamp(pose.waist[1]+pitch*.56,-15,30)
  // With a long boot the toe may already be on the next tread. Refine
  // the requested height using all transformed vertices under the boot.
  stand(pose,feet)
  rig.apply(pose,heading,surface.floor)
  for(const [i,[side]] of sides.entries()){
    const height=rig.feet[i].height
    const lift=Math.max(0,feet[side][1]-floor(point[i]))
    feet[side][1]+=clamp(lift-height,-10*u,10*u)
  }
  stand(pose,feet)
}

export function terrainView(parent){
  const road=new T.Group(),tiles=[]
  road.visible=false
  parent.add(road)
  const shape=new T.BoxGeometry(1,1,1)
  const base=new T.MeshStandardMaterial({color:0xd7dee6,roughness:.87})
  const accent=new T.MeshStandardMaterial({color:0xff7138,roughness:.68})
  const edge=new T.MeshStandardMaterial({color:0x93a0b0,roughness:.68})
  function slab(group,material){
    const tile=new T.Mesh(shape,material)
    tile.receiveShadow=true
    group.add(tile)
    return tile
  }
  for(let i=-4;i<=4;i++){
    const group=new T.Group()
    road.add(group)
    tiles.push({group,i,pad:slab(group,base),edge:slab(group,edge),bar:slab(group,accent)})
  }
  return surface=>{
    road.visible=!!surface
    if(!surface)return
    const {floor,step,grade,z,kind}=surface
    for(const {i,group,pad,edge,bar} of tiles){
      const d=(Math.round(z/step)+i)*step-z
      group.position.set(0,kind==='hurdle'?0:floor(d),d)
      group.rotation.x=-Math.atan(grade)
      const span=step*Math.hypot(1,grade)
      pad.position.y=-5*u
      pad.scale.set(192*u,10*u,span-.28*u)
      edge.position.set(0,.05*u,span*.44)
      edge.scale.set(192*u,.2*u,.6*u)
      bar.position.set(0,.13*u,span*.44)
      bar.scale.set(26*u,.25*u,1.2*u)
      if(kind==='hurdle'){
        bar.visible=Math.abs(Math.round((z+d)/step))%2===1
        bar.position.set(0,4*u,0)
        bar.scale.set(192*u,8*u,10*u)
      }else bar.visible=true
    }
  }
}
