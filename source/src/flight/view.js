import * as T from 'three'
import {buildings} from './field-layout.js'
import {clamp, floorAt, gates, maxSpeed} from './simulation.js'
import {createField} from './field.js'
import {createPilot} from './pilot.js'
import {createFX} from './fx.js'
import {createGear} from './gear.js'
import {createBattleFX} from './battle-fx.js'

const V=T.Vector3
const {sin,cos,hypot,PI}=Math
const damp=T.MathUtils.damp

function chase(camera){
  const walls=buildings.map(({x,z,w,d,h})=>new T.Box3(
    new V(x-w/2-.32,-1,z-d/2-.32),new V(x+w/2+.32,h+.36,z+d/2+.32)))
  const ray=new T.Ray(),hit=new V()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let pull=0,roll=0,distance=0,pitch=0
  return (s,look,dt)=>{
    const speed=clamp(hypot(s.vx,s.vz)/maxSpeed,0,1)
    pull=dt?damp(pull,speed**2,8,dt):0
    roll=dt?damp(roll,clamp(-s.turn*.014+s.right*.0008,-.049,.049),9,dt):0
    const thin=clamp(.95-camera.aspect,0,.65)
    const arm=6.75+thin*(s.battle?11:8)+(reduced?0:pull*.55)
    const b=s.battle
    const angle=b?-b.aim:look+(s.grounded?0:.087)-s.vy*.004
    pitch=dt?damp(pitch,angle,15,dt):angle
    const yaw=s.yaw,orbit=pitch+(b?.32:.164-thin*.09)
    ray.origin.set(s.x,s.y+1.22,s.z)
    ray.direction.set(-sin(yaw)*cos(orbit),sin(orbit),cos(yaw)*cos(orbit))
    let limit=arm
    for(const box of walls)if(ray.intersectBox(box,hit))limit=Math.min(limit,ray.origin.distanceTo(hit))
    // Snap in to avoid clipping. Ease back out once the obstruction has cleared.
    distance=dt?Math.min(limit,damp(distance,limit,6,dt)):limit
    camera.position.copy(ray.origin).addScaledVector(ray.direction,distance)
    camera.position.y=Math.max(.42,camera.position.y)
    // At a wall, lift just over the crest and keep the horizon in view.
    // Looking straight down at the feet would hide the way out.
    const close=clamp(1-distance/4.6,0,1)
    camera.position.y=Math.max(camera.position.y,s.y+1.22+close*2.12)
    const tilt=Math.atan2(camera.position.y-ray.origin.y,distance*cos(orbit))
    const down=Math.min(tilt-(.164-thin*.09)*(1-close),Math.max(pitch,.125)+.21*close)
    camera.fov=54+(reduced?0:pull*11)+close*17
    if(b){
      // Align the reticle above the helmet. Free aim resolves the true camera
      // ray, including the change in distance while backed against a wall.
      const range=b.locked?hypot(b.locked.x-s.x,b.locked.z-s.z):24
      const offset=Math.atan(.16*Math.tan(camera.fov*PI/360))
      const slope=Math.atan2(camera.position.y-ray.origin.y+Math.tan(pitch)*range,distance*cos(orbit)+range)
      const kick=reduced?0:.028*b.kick+.017*b.hit
      camera.rotation.set(-slope-offset+kick,-yaw,reduced?0:roll*.54,'YXZ')
    }else camera.rotation.set(-down,-yaw,reduced?0:roll,'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if(b){
      b.ray??={origin:new V(),dir:new V()}
      b.ray.origin.copy(camera.position)
      b.ray.dir.set(0,.16,.5).unproject(camera).sub(camera.position).normalize()
    }
  }
}

function course(scene){
  const rings=gates.map(g=>{
    const group=new T.Group()
    group.position.set(g.x,g.y,g.z)
    group.rotation.y=g.angle
    const band=new T.MeshBasicMaterial({color:0xff6b17,side:T.DoubleSide})
    const rim=new T.MeshBasicMaterial({color:0xfff5d2,side:T.DoubleSide})
    const arc=(radius,width,span,mat,start=0)=>{
      const m=new T.Mesh(new T.RingGeometry(radius,radius+width,96,1,start,span),mat)
      group.add(m)
      return m
    }
    arc(g.radius-.17,.32,PI*2,band)
    arc(g.radius-.22,.066,PI*2,rim)
    const ticks=new T.Group()
    group.add(ticks)
    for(let i=0;i<4;i++)ticks.add(arc(g.radius+.26,.13,.83,band,i*PI/2-.415))
    scene.add(group)
    return {group,ticks,band,rim}
  })
  let time=0,passed=0,flash=0
  return (s,dt)=>{
    time+=dt
    flash=s.passed>passed?.29:Math.max(0,flash-dt)
    passed=s.passed
    rings.forEach(({group,ticks,band,rim},i)=>{
      const current=i===passed,done=i===passed-1&&flash>0
      group.visible=!s.battle&&(current||i===passed+1||done)
      if(!group.visible)return
      ticks.rotation.z=time*.6
      ticks.visible=current
      band.color.setHex(current?0xff641a:done?0x60ffdf:0x49d9ff)
      rim.color.setHex(current?0xfff6d4:0xebffff)
      group.scale.setScalar(done?1+(.29-flash)*3:1)
    })
  }
}

function shadow(scene){
  const c=document.createElement('canvas')
  c.width=c.height=96
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'#071632')
  g.addColorStop(.44,'#112244b0')
  g.addColorStop(1,'#12294900')
  ctx.fillStyle=g
  ctx.fillRect(0,0,96,96)
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})
  const mesh=new T.Mesh(new T.PlaneGeometry(4.9,3.3),mat)
  mesh.rotation.x=-PI/2
  scene.add(mesh)
  return s=>{
    const y=floorAt(s.x,s.z)
    mesh.position.set(s.x,y+.045,s.z)
    mat.opacity=.79/(1+.2*(s.y-y))
  }
}

// Share static meshes and live paint materials with the bench, but never its
// joint transforms, visibility, or exploded positions.
export function createView(st,parts){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.09,1000)
  scene.environment=st.scene.environment
  scene.environmentIntensity=.45
  const sun=new T.DirectionalLight(0xfff6e8,2.35)
  sun.position.set(-55,90,40)
  scene.add(sun,new T.HemisphereLight(0xe5f4ff,0xaeccff,1.8))
  const field=createField(scene),nav=course(scene),contact=shadow(scene)
  const craft=new T.Group()
  craft.scale.setScalar(2.4/160)
  const local=parts.map(p=>{
    const copy=p.clone()
    for(const key of ['rest','dims','mod','label','packTrim','idCode','paint','key'])copy[key]=p[key]
    copy.visible=true
    copy.children.forEach((m,i)=>{m.digit=p.children[i].digit})
    craft.add(copy)
    return copy
  })
  scene.add(craft)
  const pose=createPilot(local),effects=createFX(scene,craft,local,camera),follow=chase(camera)
  const gear=createGear(craft,local),battleFX=createBattleFX(scene,camera)
  const dock=new T.Group()
  scene.add(dock)
  for(const r of [2.08,2.15,2.7]){
    const arc=new T.Mesh(new T.RingGeometry(r,r+.024,100),new T.MeshBasicMaterial({color:0x86f9ff}))
    arc.rotation.x=-PI/2
    dock.add(arc)
  }
  dock.position.set(0,.037,148)
  let time=0
  function showcase(b){
    const tall=camera.aspect<.95
    const x=tall?0:Math.min(.225,204/b.width+.048)
    const y=tall?.248:.035
    camera.fov=36
    camera.setViewOffset(b.width,b.height,x*b.width,y*b.height,b.width,b.height)
    const distance=Math.max(tall?11.7:6.45,(tall?7.3:b.width<1080?13.4:11.3)/camera.aspect)
    camera.position.set(0,1.42+distance*.105,148+distance)
    camera.lookAt(0,1.24,148)
    camera.updateMatrixWorld()
  }
  function draw(s,look,dt){
    time+=dt
    pose(s,dt)
    craft.position.set(s.x,s.y,s.z)
    const b=s.battle
    dock.visible=!!b?.preview
    craft.visible=!b?.respawn||b.respawn>1.72
    craft.rotation.y=b?.preview?b.rotation:PI-s.yaw
    const point=gear(s,dt)
    if(b)b.muzzle=point
    craft.updateMatrixWorld(true)
    if(b?.preview)showcase(b)
    else{
      if(camera.view?.enabled)camera.clearViewOffset()
      follow(s,look,dt)
    }
    field?.(time,dt)
    contact(s)
    nav(s,dt)
    effects.update(s,dt)
    battleFX.update(s,dt)
    st.renderer.render(scene,camera)
  }
  return {camera,draw,effects,battleFX}
}
