import {T} from '../kit.js'
const V=T.Vector3,rad=Math.PI/180
const partDepth=new V(),depth=new V(),normal=new V(),inverse=new T.Quaternion(),q=new T.Quaternion(),offset=new V()
const vertex=new V()

// Project the actual vertices on world up, including the articulated toe.
// A hand or the backpack can take the load when the body tips over.
export function lowest(parts,ground){
  let low=Infinity
  for(const p of parts){
    normal.set(0,1,0).applyQuaternion(inverse.copy(p.quaternion).invert())
    if(ground)partDepth.set(0,0,1).applyQuaternion(inverse)
    for(const mesh of p.children){
      const height=p.position.y+mesh.position.dot(normal)
      const {x,y,z}=offset.copy(normal).applyQuaternion(inverse.copy(mesh.quaternion).invert()).multiply(mesh.scale)
      // Sample the terrain at the same transformed vertex used for height.
      const originZ=ground?p.position.z+partDepth.dot(mesh.position):0
      if(ground)depth.copy(partDepth).applyQuaternion(inverse).multiply(mesh.scale)
      const data=mesh.geometry.attributes.position.array
      if(mesh.morphTargetInfluences?.length){
        for(let j=0;j<data.length/3;j++){
          mesh.getVertexPosition(j,vertex)
          const surface=ground?ground(originZ+depth.dot(vertex)):0
          low=Math.min(low,offset.dot(vertex)+height-surface)
        }
      }else if(!ground){
        for(let j=0;j<data.length;j+=3)low=Math.min(low,x*data[j]+y*data[j+1]+z*data[j+2]+height)
      }else{
        for(let j=0;j<data.length;j+=3){
          const surface=ground(originZ+depth.x*data[j]+depth.y*data[j+1]+depth.z*data[j+2])
          low=Math.min(low,x*data[j]+y*data[j+1]+z*data[j+2]+height-surface)
        }
      }
    }
  }
  return low
}

function bounds(group){
  const b=new T.Box3()
  for(const p of group)b.union(new T.Box3().setFromCenterAndSize(p.rest,p.dims))
  return b
}

// The paint group is the stable identifier. A finger can own several
// material islands within it. Their local origin remains the paint centre.
const names=['拇指','食指','中指','无名指','小指']
function fingers(p,sign){
  const digits=new Map()
  for(const m of p.children){
    const i=m.digit??names.findIndex(name=>p.label.includes(name))
    if(i<0)continue
    if(!digits.has(i))digits.set(i,{box:new T.Box3(),meshes:[]})
    m.geometry.computeBoundingBox()
    digits.get(i).box.union(m.geometry.boundingBox)
    digits.get(i).meshes.push(m)
  }
  const upward=/食指|中指/.test(p.label)&&p.dims.y>p.dims.x*2
  for(const [i,d] of digits){
    d.at=d.box.getCenter(new V())
    d.at.y=upward?d.box.min.y:d.box.max.y
    d.at.x+=sign*(i===0?-.1:.24)*(d.box.max.x-d.box.min.x)
  }
  return values=>{
    for(const [i,{meshes,at}] of digits){
      const angle=sign*rad*values[i+2]*(i===0?-.64:1)
      for(const m of meshes){
        m.rotation.z=angle
        m.position.copy(at).applyQuaternion(m.quaternion).negate().add(at)
      }
    }
  }
}

export function secondary(parts,limbs,driven){
  const motions=[],rot=new T.Euler()
  function hinge(group,at,angles){
    if(!group.length)return
    const pivot=at(bounds(group))
    motions.push(pose=>{
      const [x,y,z]=angles(pose)
      if(!x&&!y&&!z)return
      q.setFromEuler(rot.set(x*rad,y*rad,z*rad))
      for(const p of group){
        offset.copy(pivot).sub(p.rest).applyQuaternion(p.quaternion)
        p.position.add(offset)
        p.quaternion.multiply(q)
        offset.copy(pivot).sub(p.rest).applyQuaternion(p.quaternion)
        p.position.sub(offset)
      }
    })
  }
  const top=b=>b.getCenter(new V()).setY(b.max.y)
  const bottom=b=>b.getCenter(new V()).setY(b.min.y)
  const pack=parts.filter(p=>p.mod==='pack')
  const bearings=new Set(pack.filter(p=>p.packTrim).map(p=>p.packTrim.axis))
  // Only older, unregistered models depend on the original Chinese labels.
  const registered=pack.some(p=>driven.has(p.idCode))
  const axles=pack.filter(p=>bearings.size?bearings.has(p.idCode):!registered&&/分翼轴座/.test(p.label))
  if(!axles.length&&!registered)hinge(pack,top,({lag:[x,y]})=>[y*.25,0,x*.22])
  for(const axle of axles){
    const sign=Math.sign(axle.rest.x)
    for(const section of [1,-1]){
      const blades=pack.filter(p=>bearings.size?p.packTrim?.axis===axle.idCode&&p.packTrim.section===section:
        p.rest.x*sign>0&&p.label.includes(section===1?'上翼':'下翼'))
      hinge(blades,()=>axle.rest,({waist,pack:[sweep,fan],lag:[x,y]})=>
        [y*.22,sign*sweep,sign*(section*fan+Math.abs(waist[2])*.48)-waist[2]+x*.35])
    }
  }
  const passive=p=>!driven.has(p.idCode)
  hinge(parts.filter(p=>passive(p)&&p.mod==='waist'&&/垂结|玉环|挂饰|吊坠/.test(p.label)),top,({lag:[x,y]})=>[y,0,x])
  limbs.forEach(({foot,hand,shield},i)=>{
    const sign=i?-1:1,key=i?'fineR':'fineL'
    const move=hand.groups.filter(passive).map(p=>fingers(p,sign))
    motions.push(pose=>move.forEach(fn=>fn(pose[key])))
    const toe=foot.groups.filter(p=>passive(p)&&/足尖|靴尖|前掌|翘尖|脚背|脚趾|趾甲|足背斜甲/.test(p.label))
    foot.hasToe=toe.length>0
    hinge(toe,b=>b.getCenter(new V()).setZ(b.min.z),pose=>[-pose[key][0],0,0])
    hinge(parts.filter(p=>passive(p)&&p.mod==='head'&&p.rest.x*sign>0&&/天线|耳翼|探头/.test(p.label)),
      bottom,({lag:[x,y]})=>[-y*.6,0,-x*.7])
    hinge(shield.groups.filter(p=>passive(p)&&/垂甲|稳定鳍/.test(p.label)),top,({lag:[x,y]})=>[y,0,x*.55])
  })
  return {hasPackAxes:axles.length>0,apply(pose){for(const fn of motions)fn(pose)}}
}
