import {T,box,ring,poly,cyl} from '../kit.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {gripSide,stroke} from './pilot.js'
import {profile} from '../motion/rig.js'

// The game's props are separate from the paint groups, drawings and exports.
// Bake the decorative cuts into one mesh per finish when a form is selected.
function form(slot,sign,materials){
  const group=new T.Group()
  const {ink,silver,bronze,blue,light,core,glow}=materials
  const paint=material=>{group.paint=material;return group}
  function plate(material,outline,width,x=0){
    const m=poly(paint(material),outline,0,width,Math.min(.55,width*.3))
    m.rotation.y=-Math.PI/2
    m.position.set(x-m.position.z,0,0)
  }
  function band(material,z,r,w,d){
    ring(paint(material),[0,0,z],r,r-w,d,'z',undefined,16)
  }
  function spine(material,z,r,d,n=12){
    cyl(paint(material),[0,0,z],r,d,'z',undefined,n)
  }
  // Local +Z runs from the grip to the luminous tip. The emitter sits on
  // the outer side of the fist to keep it visible from behind the pilot.
  const x=slot===2?0:sign*15
  box(paint(ink),[-x,0,0],[5,21,6],1)
  box(paint(bronze),[-x,-10,0],[6,3,7],.8)
  if(slot!==2){
    box(paint(blue),[-x*.5,6,0],[20,10,14],2)
    spine(ink,5,10,31)
    band(silver,-10,10,3,3)
    band(light,-11.6,7,2.7,1)
    spine(core,-12,2.3,1)
    band(bronze,13,11,1.8,3)
  }
  let length
  if(slot===0){
    // Split white fins frame a floating, bright blue filament.
    length=86
    spine(blue,22,8,17)
    spine(light,53,3,55,8)
    spine(core,78,1.65,17,8)
    spine(glow,56,5.8,57,8)
    for(const d of [-1,1]){
      const fin=(mat,pts,w)=>plate(mat,pts.map(([z,y])=>[z,d*y]),w)
      fin(blue,[[-7,6],[13,6],[23,3],[64,4],[77,7],[54,13],[10,14],[-7,11]],12)
      fin(silver,[[1,11],[37,11],[79,7],[66,12],[28,18],[9,18]],14)
      fin(light,[[15,8],[61,6],[68,7],[37,9],[15,10]],13)
      fin(bronze,[[7,14],[11,18],[17,18],[13,14]],15)
    }
    band(bronze,30,13,2,3)
    band(light,34,11,1.2,2)
    band(silver,64,10,2.5,3)
  }else if(slot===1){
    // A short faceted drum with three illuminated vanes.
    length=56
    spine(blue,23,15.5,21)
    band(ink,16,17,3,4)
    band(bronze,30,17,3,3)
    band(light,27,16,2,2)
    spine(ink,39,7,19)
    spine(core,51,3,10)
    band(light,48,7.5,3.3,4)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      const vane=(mat,r,z,size)=>box(paint(mat),[r*Math.cos(a),r*Math.sin(a),z],size,1,[0,0,a])
      vane(i%2?blue:silver,13,6,[5,9,20])
      vane(light,13,-4.4,[3,6,1.3])
      if(i%2)continue
      vane(silver,10,40,[7,9,18])
      vane(light,13.5,42,[1.4,5,13])
      vane(blue,9,48,[6,10,8])
    }
  }else{
    // The swept crystal has a white centre, a coloured edge and a faint
    // outer silhouette. Rotate the broad face towards the chase camera.
    length=121
    spine(ink,3,4.6,35)
    for(let z=-12;z<9;z+=5)band(bronze,z,5,1,2)
    plate(blue,[[7,-20],[17,-11],[20,0],[17,11],[7,20],[11,7],[11,-7]],9)
    plate(silver,[[6,-18],[13,-9],[14,9],[6,18],[8,6],[8,-6]],11)
    band(bronze,15,9,2,5)
    band(light,18,7,2.5,2)
    plate(light,[[18,-3],[24,-6],[86,-5],[108,-2],[length,7],[38,7],[18,3]],4.2)
    plate(core,[[18,-1],[25,-3],[88,-2],[113,5],[39,4],[18,1]],4.8)
    plate(glow,[[17,-5],[24,-10],[89,-9],[111,-5],[125,10],[36,11],[17,6]],8)
  }
  const batches=new Map()
  for(const m of group.children){
    m.updateMatrix()
    const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    geo.deleteAttribute('uv')
    geo.applyMatrix4(m.matrix)
    geo.translate(x,0,0)
    if(!batches.has(m.material))batches.set(m.material,[])
    batches.get(m.material).push(geo)
  }
  group.clear()
  for(const [material,geos] of batches)group.add(new T.Mesh(mergeGeometries(geos),material))
  return {group,tip:new T.Vector3(x,slot===2?7:0,length)}
}

export function createGear(craft,parts){
  const side=gripSide(),sign=side==='L'?1:-1
  const hand=profile.groups[side==='L'?'hand':'handR']
  const palm=parts.find(p=>hand.includes(p.idCode)&&/掌骨|手掌|掌部|手部/.test(p.label))
    ??parts.find(p=>hand.includes(p.idCode))
  const shell=(color,metalness=.35)=>new T.MeshStandardMaterial({color,metalness,roughness:.34})
  const materials={
    ink:shell(0x182337),silver:shell(0xe0edfb),blue:shell(0x344877),bronze:shell(0xffb74d,.54),
    light:new T.MeshBasicMaterial(),core:new T.MeshBasicMaterial({color:0xf2ffff}),
    glow:new T.MeshBasicMaterial({transparent:true,opacity:.28,depthWrite:false})
  }
  const forms=[],point=new T.Vector3()
  point.grip=new T.Vector3()
  let active=null,opened=0
  return function update(state,dt){
    const b=state.battle
    if(!b||b.respawn>0){
      if(active)active.group.visible=false
      active=null
      return null
    }
    const {slot,down,kick,slash,accent}=b
    if(!forms[slot]){
      forms[slot]=form(slot,sign,materials)
      craft.add(forms[slot].group)
    }
    if(active!==forms[slot]){
      if(active)active.group.visible=false
      active=forms[slot]
      opened=0
    }
    const {group,tip}=active
    opened=dt?1-(1-opened)*Math.exp(-22*dt):1
    group.visible=down<.4
    group.scale.setScalar((.28+.72*opened)*Math.max(0,1-down*2.5))
    group.position.copy(palm.position)
    const {out,across,reach}=stroke(slash)
    const blade=slot===2
    const yaw=sign*(blade?(b.preview?.92:1.26+.12*out-2.31*across):b.preview?.25:0)
    const angle=blade?(b.preview?.54:-.3+1.2*out+.15*across):b.preview?-.24:b.aim
    const minPitch=-Math.asin(Math.min(1,Math.max(0,palm.position.y-19)/tip.z))
    const pitch=Math.max(minPitch,angle+.07*kick-.36*(1-opened))
    group.rotation.set(-pitch,yaw,sign*(blade?-.25:.09*state.turn),'YXZ')
    materials.light.color.setHex(accent)
    materials.glow.color.copy(materials.light.color)
    materials.glow.opacity=.26+.3*kick+.24*reach
    point.grip.copy(palm.position)
    craft.localToWorld(point.grip)
    return group.localToWorld(point.copy(tip))
  }
}
