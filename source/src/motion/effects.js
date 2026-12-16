import {T} from '../kit.js'
import spec from '../machine.json' with {type:'json'}
import {clamp,legScale as u} from './rig.js'
import {sound} from './sound.js'
const V=T.Vector3,up=new V(0,1,0)
const colors={dark:0x344054,steel:0xbac6d0,orange:0xfb642c}

// Both ends of a telescopic actuator follow actual moving links.
// These helpers live in the motion scene, outside the bill of materials.
export function actuators(rig,group){
  if(spec.motionLinkages!==true)return ()=>{}
  const geom=new T.CylinderGeometry(1,1,1,10)
  const materials=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,
    new T.MeshStandardMaterial({color,metalness:.5,roughness:.31})]))
  const links=[]
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1
    for(const end of ['knee','elbow']){
      const distal=rig.nodes.filter(n=>n.id===end+side).at(-1)
      if(!distal?.groups.length||!distal.parent?.groups.length)continue
      function anchor(node){
        const p=node.groups.reduce((a,b)=>a.dims.y>b.dims.y?a:b)
        return p.rest.clone().add(new V(sign*p.dims.x*.43,0,-p.dims.z*.23))
      }
      const a=anchor(distal.parent),b=anchor(distal),x=new V(),y=new V(),dir=new V()
      const r=(end==='knee'?1.28:.97)*u
      const pieces=[[0,.55,r,'dark'],[.51,.6,r*1.06,'orange'],[.6,1,r*.61,'steel'],[.90,1,r,'dark']]
        .map(([lo,hi,radius,color])=>{
          const mesh=new T.Mesh(geom,materials[color])
          mesh.scale.set(radius,1,radius)
          mesh.name=end+side+' linkage'
          group.add(mesh)
          return {mesh,lo,hi}
        })
      links.push(()=>{
        distal.parent.point(x,a)
        distal.point(y,b)
        const length=dir.subVectors(y,x).length()
        dir.normalize()
        for(const {mesh,lo,hi} of pieces){
          mesh.position.lerpVectors(x,y,(lo+hi)/2)
          mesh.scale.y=Math.max(.001,length*(hi-lo))
          mesh.quaternion.setFromUnitVectors(up,dir)
        }
      })
    }
  }
  return ()=>links.forEach(fn=>fn())
}

export function effects(scene,rig,button){
  const audio=sound(button)
  const group=new T.Group()
  scene.add(group)
  const move=actuators(rig,group)
  const eyes=new Map()
  for(const p of rig.parts)if(p.mod==='head')for(const m of p.children){
    if(m.material.userData.materialId==='emitter')eyes.set(m.material,m.material.emissiveIntensity)
  }
  const clouds=rig.feet.map(()=>{
    const geometry=new T.BufferGeometry(),points=new T.Float32BufferAttribute(new Float32Array(54),3)
    geometry.setAttribute('position',points)
    const mesh=new T.Points(geometry,new T.PointsMaterial({size:3,color:0x9b968e,opacity:0,transparent:true,depthWrite:false,sizeAttenuation:false}))
    mesh.frustumCulled=false
    group.add(mesh)
    return {points,mesh,age:1,height:0}
  })
  let previous=null,kick=0
  function frame(dt,pose,name,phase,kind,playing){
    group.visible=true
    move()
    let speed=0
    const moving=dt>0&&previous
    if(moving){
      for(const key of ['waist','head','shoulderR','shoulderL','kneeR','kneeL']){
        speed+=Math.abs(pose[key][0]-previous[key][0])/dt
      }
      if(pose.air[0]>.15*u&&previous.air[0]<=.15*u)audio.hit('vent')
    }
    if(playing)audio.motor(Math.min(1,speed/500))
    else audio.mute()
    const dim=name==='sleep'||name==='wake'
    const light=dim?1-clamp(pose.head[1]/13,0,1)*.96:1+.12*Math.sin(phase*4*Math.PI)+Math.min(speed/900,.6)
    for(const [m,intensity] of eyes)m.emissiveIntensity=intensity*light
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    for(const [i,foot] of rig.feet.entries()){
      const d=clouds[i],height=foot.height/u
      if(moving&&d.height>.12&&height<=.12){
        const impact=clamp((d.height-height)/dt/80,.3,1)
        audio.hit(kind,impact)
        if(!reduced){
          kick=Math.max(kick,impact)
          d.mesh.position.set(foot.center.x,foot.ground+.3*u,foot.center.z)
          d.age=0
        }
      }
      d.height=height
      d.age+=dt
      d.mesh.visible=playing&&d.age<.38&&!reduced
      if(!d.mesh.visible)continue
      const t=d.age/.38
      d.mesh.material.opacity=(1-t)*.65
      for(let j=0;j<d.points.count;j++){
        const theta=j*2.4,r=(6+t*(9+7*(j%3)))*u
        d.points.setXYZ(j,r*Math.cos(theta),u*(4+j%5)*Math.sin(t*Math.PI),r*Math.sin(theta))
      }
      d.points.needsUpdate=true
    }
    previous=playing?structuredClone(pose):null
    kick=playing?kick*Math.exp(-dt*16):0
    return kick**2*u*.95*Math.sin(kick*11)
  }
  function close(){
    group.visible=false
    audio.reset()
    previous=null
    for(const [m,intensity] of eyes)m.emissiveIntensity=intensity
    for(const d of clouds)d.age=1
    kick=0
  }
  return {frame,close,hit:audio.hit,mute:audio.mute}
}
