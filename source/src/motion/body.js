import {T} from '../kit.js'
import {legScale,restPose,clamp} from './rig.js'

const V=T.Vector3
// Relative masses, independent of user paint. Use the mesh volume when
// closed, with a bounded fallback for open sheets and overlapping details.
const density={joint:1.5,steel:1.25,glass:.75,light:.4}
function weigh(p){
  const a=new V(),b=new V(),c=new V()
  let volume=0
  for(const {geometry:g} of p.children){
    const v=g.attributes.position,idx=g.index.array
    let sum=0
    for(let i=0;i<idx.length;i+=3){
      a.fromBufferAttribute(v,idx[i])
      b.fromBufferAttribute(v,idx[i+1])
      c.fromBufferAttribute(v,idx[i+2])
      sum+=a.dot(b.cross(c))
    }
    volume+=Math.abs(sum)/6
  }
  const box=p.dims.x*p.dims.y*p.dims.z
  return clamp(volume,.12*box,box)*(density[p.key]??1)
}

// Conservative inner boxes for the rigid plates. Ignore the socket shared
// by two adjacent links and subtract the overlap built into the rest pose.
const delta=new V(),edge=new V()
function overlap(a,b){
  delta.subVectors(b.p.position,a.p.position)
  if(delta.lengthSq()>(a.radius+b.radius)**2)return 0
  let depth=Infinity
  function separate(axis){
    const r=(o)=>Math.abs(axis.dot(o.x))*o.h.x+Math.abs(axis.dot(o.y))*o.h.y+Math.abs(axis.dot(o.z))*o.h.z
    depth=Math.min(depth,r(a)+r(b)-Math.abs(delta.dot(axis)))
    return depth<=0
  }
  if(a.axes.some(separate)||b.axes.some(separate))return 0
  for(const x of a.axes)for(const y of b.axes){
    edge.crossVectors(x,y)
    if(edge.lengthSq()>1e-7&&separate(edge.normalize()))return 0
  }
  return depth
}
function oriented(p,node){
  const h=p.dims.clone().multiplyScalar(.39)
  const axes=[new V(),new V(),new V()],[x,y,z]=axes
  function align(){
    x.set(1,0,0).applyQuaternion(p.quaternion)
    y.set(0,1,0).applyQuaternion(p.quaternion)
    z.set(0,0,1).applyQuaternion(p.quaternion)
  }
  align()
  return {p,node,h,axes,x,y,z,align,radius:h.length(),mass:weigh(p)}
}
export function bodyModel(rig){
  rig.apply(restPose())
  const bodies=rig.nodes.flatMap(node=>node.groups.map(p=>oriented(p,node)))
  const total=bodies.reduce((m,o)=>m+o.mass,0)
  const pairs=[],inertia={}
  for(const [i,a] of bodies.entries()){
    a.mass/=total
    for(let n=a.node;n;n=n.parent){
      if(n.parent?.id===n.id)continue
      const r2=a.p.rest.distanceToSquared(n.pivot)+a.p.dims.lengthSq()/12
      inertia[n.id]=(inertia[n.id]??0)+a.mass*r2/legScale**2
    }
    for(let j=0;j<i;j++){
      const b=bodies[j]
      if(a.node===b.node||a.node.parent===b.node||b.node.parent===a.node||
         a.node.pivot===b.node.pivot)continue
      pairs.push({a,b,rest:overlap(a,b)})
    }
  }
  function center(){
    const point=new V()
    for(const {p,mass} of bodies)point.addScaledVector(p.position,mass)
    return point
  }
  function contacts(){
    for(const b of bodies)b.align()
    const hits=[]
    for(const {a,b,rest} of pairs){
      const depth=overlap(a,b)-rest
      if(depth>.45*legScale)hits.push({a:a.p,b:b.p,depth})
    }
    return hits.sort((a,b)=>b.depth-a.depth)
  }
  return {center,contacts,inertia,mass:total/legScale**3}
}

// Limit only new obstructions. Adjacent skirts and shoulder shells have their
// own guides in the rig. Do not freeze an arm because a knee was already bent.
export function guardPose(rig,body,from,goal){
  const changed=[]
  let extent=0
  for(const key in goal)goal[key].forEach((v,i)=>{
    const delta=v-from[key][i]
    if(Math.abs(delta)>1e-7){
      changed.push({key,i,delta})
      extent=Math.max(extent,Math.abs(delta))
    }
  })
  if(!changed.length)return null
  const contacts=t=>{
    for(const {key,i,delta} of changed)goal[key][i]=from[key][i]+delta*t
    rig.forward(goal)
    rig.transform(goal)
    return body.contacts()
  }
  const id=o=>o.a.idCode+o.b.idCode
  const seen=new Map(contacts(0).map(o=>[id(o),o.depth]))
  const hard=o=>{
    const {a,b}=o
    if([a,b].some(p=>p.mod==='waist'&&rig.jointFor(p).startsWith('hip')))return false
    return o.depth>Math.max(2.2*legScale,(seen.get(id(o))??0)+.001*legScale)
  }
  let safe=0
  const steps=Math.ceil(extent/6)
  for(let i=1;i<=steps;i++){
    let t=i/steps
    const hit=contacts(t).find(hard)
    if(!hit){safe=t;continue}
    for(let j=0;j<7;j++){
      const mid=(safe+t)*.5
      if(contacts(mid).some(hard))t=mid
      else safe=mid
    }
    contacts(safe)
    return hit
  }
  return null
}

// Leave space between wrists and moving side plates. Measure the actual
// reach of each side so a short, already bent arm can keep its own pose.
export function clearArms(rig,body,pose,pinned={}){
  rig.forward(pose)
  rig.transform(pose)
  const hits=body.contacts()
  for(const side of ['L','R']){
    if(pinned[side])continue
    const contact=hits.find(({a,b})=>a.mod==='waist'&&b.mod==='arm'+side)
    if(!contact)continue
    const shoulder=pose['shoulder'+side]
    shoulder[1]=Math.min(100,shoulder[1]+Math.min(17,contact.depth*2.1/legScale))
  }
  return hits
}
