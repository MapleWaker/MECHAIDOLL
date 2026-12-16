import {skirtFor,lift} from './cam.js'
import {Matrix4,Vector3} from 'three'

export function transforms(parts,angles={}){
  const map=new Map()
  for(const p of parts){
    let m=map.get(p.parent)??new Matrix4()
    const joint=p.joint,value=angles[p.id]||0
    if(joint&&value){
      if(value<joint.min||value>joint.max)throw Error('关节超出试验范围 '+p.id)
      const [x,y,z]=joint.at
      m=m.clone().multiply(new Matrix4().makeTranslation(x,y,z))
        .multiply(new Matrix4().makeRotationAxis(new Vector3(...joint.axis),value*Math.PI/180))
        .multiply(new Matrix4().makeTranslation(-x,-y,-z))
    }
    map.set(p.id,m)
  }
  return map
}
export function trajectory(part,t){
  // t=0 seated, t=1 at the exterior staging position.
  const points=[[0,0,0],...(part.path||[])]
  const lengths=points.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-points[i][j])))
  let remaining=Math.max(0,Math.min(1,t))*lengths.reduce((a,b)=>a+b,0)
  for(let i=0;i<lengths.length;i++){
    if(remaining<=lengths[i]){
      return points[i].map((v,j)=>v+(points[i+1][j]-v)*remaining/lengths[i])
    }
    remaining-=lengths[i]
  }
  return points.at(-1)
}

export function jointAngles(id,angle,pan){
  const pose={[id]:angle}
  if(skirtFor(id))pose[skirtFor(id)]=pan??lift(angle)
  return pose
}
export function gesture(t){
  // Bench exercise, not a free-standing gait. Each curve comes back to zero.
  const beat=(a,b)=>t<a||t>b?0:Math.sin(Math.PI*(t-a)/(b-a))**2
  const leg=beat(.48,.96),arm=beat(.06,.61)
  return {'B01':22*beat(0,.42)-25*beat(.52,1),'E01.U':arm*37,E07:arm*68,E11:arm*13,
    'F01.U':10*leg,F07:24*leg,...jointAngles('G02.T',leg*36),G02:leg*54,G07:leg*-9}
}

// Local fitting uses just the final straight approach, without the long travel
// past other assemblies. Approaching a hinge means seating the eye, then
// inserting the separate pin. Extraction runs the same two steps in reverse.
export function fitting(p,index){
  const pin=index.get(p.sites.find(s=>s.pin)?.pin)
  const arm=pin ? .38 : 0
  const last=piece=>({...piece,path:[piece.dir.map(v=>v*piece.travel)],exit:null})
  const main=last(p),shaft=pin&&last(pin)
  const ids=new Set([p.id,p.parent])
  if(pin)ids.add(pin.id)
  if(p.id.endsWith('.P')){
    const eye=index.get(p.id.slice(0,-2))
    ids.add(eye.id)
    ids.add(eye.parent)
  }
  if(!p.parent)for(const id of ['D01','B01','E01','F01'])ids.add(id)
  ids.delete(null)
  return {ids,main,shaft,arm,at(t){
    const body=Math.max(0,(t-arm)/(1-arm)),pin=shaft?Math.min(1,t/arm):0
    const item=shaft&&t<=arm?shaft:main
    return {body,pin,item,distance:item.travel*(item===main?body:pin)}
  }}
}
