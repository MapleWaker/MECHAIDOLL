import {Box3,Plane,Vector3} from 'three'
import {restPose} from './rig.js'
import {mechanismTravel} from './mechanism.js'

// Build only, in assembly millimetres. Project each triangle's cut by the
// opposite plane onto the planes' common line. A shared edge or a coplanar
// mounting face is not by itself evidence of penetration.
const epsilon=1e-5
function interval(points,plane,line){
  const d=points.map(p=>plane.distanceToPoint(p))
  if(Math.min(...d)>=-epsilon||Math.max(...d)<=epsilon)return null
  let lo=Infinity,hi=-Infinity
  for(let i=0;i<3;i++){
    const j=(i+1)%3
    if(d[i]*d[j]>0)continue
    const t=d[i]/(d[i]-d[j])
    const value=(1-t)*points[i].dot(line)+t*points[j].dot(line)
    lo=Math.min(lo,value)
    hi=Math.max(hi,value)
  }
  return [lo,hi]
}

function triangles(part){
  const faces=[]
  part.traverse(mesh=>{
    if(!mesh.isMesh)return
    const {index,attributes:{position}}=mesh.geometry
    const vertices=Array.from({length:position.count},(_,i)=>
      mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld))
    const vertex=i=>vertices[index?index.getX(i):i]
    for(let i=0;i<(index?.count??position.count);i+=3){
      const points=[vertex(i),vertex(i+1),vertex(i+2)]
      faces.push({points,box:new Box3().setFromPoints(points),plane:new Plane().setFromCoplanarPoints(...points)})
    }
  })
  return faces
}

function intersects(a,b){
  if(!a.box.intersectsBox(b.box))return false
  a.faces??=triangles(a.part)
  b.faces??=triangles(b.part)
  const line=new Vector3()
  for(const x of a.faces){
    if(!x.box.intersectsBox(b.box))continue
    for(const y of b.faces){
      if(!x.box.intersectsBox(y.box))continue
      line.crossVectors(x.plane.normal,y.plane.normal).normalize()
      const u=interval(x.points,y.plane,line)
      if(!u)continue
      const v=interval(y.points,x.plane,line)
      if(v&&Math.min(u[1],v[1])-Math.max(u[0],v[0])>epsilon)return true
    }
  }
  return false
}

// The first sample is the assembled pose. For the synchronized preview the
// percent is distance along the stroke. On an individual control it is the
// slider reading, including the opposite side of any neutral middle setting.
function* samples(controls){
  const stops=Array.from({length:11},(_,i)=>10*i)
  for(const percent of stops)yield {values:mechanismTravel(controls,percent/100),percent}
  if(controls.length===1&&[0,100].includes(controls[0].rest))return
  const rest=controls.map(c=>c.rest)
  for(const [i,{id}] of controls.entries()){
    for(const percent of stops.toSorted((a,b)=>Math.abs(a-rest[i])-Math.abs(b-rest[i]))){
      if(percent===rest[i])continue
      const values=[...rest]
      values[i]=percent
      yield {values,id,percent}
    }
  }
}

// Report each part pair once, omitting all crossings present at rest.
export function mechanismClearance(rig,links){
  if(!links.length)return []
  const owners=new Map(links.flatMap(link=>link.parts.map(id=>[id,link])))
  const items=rig.parts.map(part=>({part,link:owners.get(part.idCode),box:new Box3()}))
  let pairs=[]
  for(const [i,a] of items.entries())for(const b of items.slice(i+1)){
    if(a.link!==b.link)pairs.push([a,b])
  }
  const records=[],rest={...restPose(),mechanisms:rig.mechanisms.map(c=>c.rest)}
  const assembled=rest.mechanisms.join(','),seen=new Set()
  try{
    for(const {values,...sample} of samples(rig.mechanisms)){
      if(!pairs.length)break
      const key=values.join(',')
      if(seen.has(key))continue
      seen.add(key)
      rig.apply({...rest,mechanisms:values})
      for(const item of items){
        item.part.updateWorldMatrix(true,true)
        item.box.setFromObject(item.part,!!item.part.motionSurface)
        item.faces=null
      }
      const pending=[]
      for(const pair of pairs){
        const [a,b]=pair
        if(!intersects(a,b))pending.push(pair)
        else if(key!==assembled){
          records.push({parts:[a.part.idCode,b.part.idCode],...sample})
          if(records.length===32)return records
        }
      }
      pairs=pending
    }
    return records
  }finally{
    rig.apply(rest)
    for(const {part} of items)part.updateWorldMatrix(true,true)
  }
}
