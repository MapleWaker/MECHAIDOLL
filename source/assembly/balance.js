import {Vector3} from 'three'
import {transforms} from './kinematics.js'

const cross=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x)
function hull(points){
  const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const chain=list=>{
    const out=[]
    for(const p of list){
      while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop()
      out.push(p)
    }
    return out.slice(0,-1)
  }
  return chain(sorted).concat(chain(sorted.reverse()))
}
export function balance(parts,points,angles={}){
  const matrix=transforms(parts,angles)
  const sum=new Vector3(),v=new Vector3(),feet=[]
  let mass=0
  for(const p of parts){
    const m=matrix.get(p.id)
    sum.addScaledVector(v.fromArray(p.metric.centroid).applyMatrix4(m),p.metric.mass)
    mass+=p.metric.mass
    if(points[p.id])for(const q of points[p.id])feet.push(v.fromArray(q).applyMatrix4(m).toArray())
  }
  const centre=sum.divideScalar(mass).toArray()
  const lowest=Math.min(...feet.map(p=>p[1]))
  const support=hull(feet.filter(p=>p[1]<lowest+.02).map(([x,,z])=>[x,z]))
  const tip=support.length>=3?Math.min(...support.map((p,j)=>{
    const q=support[(j+1)%support.length]
    return cross(p,q,[centre[0],centre[2]])/Math.hypot(p[0]-q[0],p[1]-q[1])
  })):null
  return {mass,centre,tip,lowest,support}
}
