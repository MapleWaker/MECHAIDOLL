import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {T} from '../kit.js'
import {legScale as u,profile,clamp} from './rig.js'
import {reach} from './ik.js'

const V=T.Vector3
function ramp(t,a,b){
  const f=clamp((t-a)/(b-a),0,1)
  return f*f*(3-2*f)
}
// Describe one contact in scene space. Both the arm solver and the prop
// renderer read these same grip coordinates, including when scrubbing.
export function targets(kind,t){
  if(!['grasp','carry','push','pull','handshake'].includes(kind))return null
  const {shoulder,elbow,wrist,elbowR,wristR}=profile.points
  const length=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist)
  const single=kind==='grasp'||kind==='handshake'
  const grip=ramp(t,.13,.32)-ramp(t,.69,.87)
  const effort=ramp(t,.32,.47)-ramp(t,.57,.69)
  const bent=!single&&wristR.y>elbowR.y
  const y=shoulder.y-(bent?.43:.55)*length,z=shoulder.z+(bent?.55:.68)*length
  const half=shoulder.x+2*u
  const mid=new V(single?half:0,y,z)
  if(kind==='grasp')mid.add(new V(0,.20,-.055).multiplyScalar(effort*length))
  if(kind==='handshake')mid.y+=5*u*Math.sin(6*Math.PI*t)*effort
  if(kind==='carry'){
    mid.x=2*u*Math.sin(4*Math.PI*t)*effort
    mid.y+=7*u*effort
  }
  if(kind==='push')mid.z+=6*u*effort
  if(kind==='pull')mid.z-=5*u*effort
  if(bent&&kind==='push')mid.z+=2*u
  if(bent&&kind==='pull'){mid.z-=2*u;mid.y+=2*u}
  const goals={L:mid.clone()}
  if(!single){
    goals.L.x+=half
    goals.R=mid.clone().setX(mid.x-half)
  }
  return {mid,goals,grip,y,half}
}
export function touch(rig,pose,kind,t){
  const target=targets(kind,t)
  if(!target?.grip)return
  const dy=rig.apply(pose)
  rig.forward(pose)
  for(const [s,goal] of Object.entries(target.goals)){
    goal.y-=dy
    const point=rig.hands[s].clone().lerp(goal,target.grip)
    reach(rig,pose,s,point)
  }
}

export function props(scene,rig,clips){
  const root=new T.Group()
  scene.add(root)
  const paint=[0x354054,0xa6afbd,0xff722c,0xe9eef3,0x2ddec5].map(color=>
    new T.MeshStandardMaterial({color,roughness:.46,metalness:.25}))
  const group=()=>{const g=new T.Group();root.add(g);return g}
  function piece(parent,geometry,key,x,y,z){
    const o=new T.Mesh(geometry,paint[key])
    o.position.set(x,y,z)
    o.castShadow=o.receiveShadow=true
    parent.add(o)
    return o
  }
  const box=(p,k,x,y,z,w,h,d,r=.65)=>piece(p,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/3,h/3,d/3)),k,x,y,z)
  const post=(p,k,x,y,z,r,h)=>piece(p,new T.CylinderGeometry(r,r,h,16),k,x,y,z)
  const cargo=group(),dock=group(),grip=group(),stand=group(),stool=group()
  const {half,y}=targets('carry',0),w=half/u
  box(cargo,0,0,0,10,2*w-4,17,15,1.5)
  box(cargo,1,0,0,17.5,w*1.5,11,1)
  for(const s of [1,-1]){
    box(cargo,2,s*(w-5),0,10,4,18,16)
    box(cargo,0,s*w,0,4,3,3,12)
    post(cargo,1,s*w,0,0,1.5,13)
    for(let j=0;j<3;j++)box(cargo,0,s*(w*.5-j*2),1,18.1,.7,4,.6,.1)
  }
  box(cargo,0,0,1,18.5,10,5,1)
  box(cargo,4,0,1,19.2,6,1.25,.5)
  box(cargo,3,0,9,10,2*w-14,1.3,11)
  for(const s of [1,-1]){
    const x=s*w*.57
    box(dock,0,x,1.5,10,9,3,18)
    post(dock,1,x,y/u/2-4,10,2.1,y/u-12)
    post(dock,0,x,7,10,3,9)
    post(dock,2,x,12,10,3.1,1.6)
  }
  box(dock,0,0,y/u-11,10,w*1.56,4,15)
  box(dock,2,0,y/u-11,17.4,10,1,.6)
  post(grip,0,0,0,0,1.6,14)
  for(const s of [1,-1])post(grip,2,0,s*7,0,4.8,3)
  post(stand,0,0,1,0,9,2)
  post(stand,1,0,y/u/2-3,0,2.5,y/u-11)
  post(stand,0,0,y/u-10,0,6,3)
  const palm=group(),pedestal=group()
  box(palm,0,0,0,8,12,15,9,2)
  for(let i=0;i<4;i++)box(palm,3,5.9,i*3-4,3,4,2.5,12)
  box(palm,2,-5.5,4,5,4,4,10)
  box(palm,1,0,0,24,8,8,26)
  box(pedestal,0,0,y/u/2,37,10,y/u,10)
  box(pedestal,2,0,y/u,37,14,14,14,2)
  box(pedestal,0,0,2,37,24,4,22)
  // Seat below the actual pelvis, independent of the height of the helmet.
  rig.apply(clips.sit.sample(.5))
  const hips=rig.nodes[0].groups
  const h=Math.min(...hips.map(p=>p.position.y-p.dims.y/2))/u
  box(stool,0,0,2,0,38,4,26)
  box(stool,1,0,h/2,0,23,h-4,14)
  box(stool,2,0,h-4,0,36,1.5,22)
  box(stool,0,0,h-1.5,0,42,3,24)
  stool.position.z=-30*u
  for(const g of root.children){g.scale.setScalar(u);g.visible=false}
  return (kind,t)=>{
    for(const g of root.children)g.visible=false
    if(kind==='sit'||kind==='stand')stool.visible=true
    const target=targets(kind,t)
    if(!target)return
    const {mid}=target
    if(kind==='grasp'){
      grip.visible=stand.visible=true
      grip.position.copy(mid)
      stand.position.copy(targets(kind,0).mid).setY(0)
    }else if(kind==='handshake'){
      palm.visible=pedestal.visible=true
      palm.position.copy(mid)
      pedestal.position.copy(mid).setY(0)
    }else{
      cargo.visible=dock.visible=true
      cargo.position.copy(mid)
      dock.position.copy(kind==='carry'?targets(kind,0).mid:mid).setY(0)
    }
  }
}
