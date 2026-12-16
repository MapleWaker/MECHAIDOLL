import assert from 'node:assert/strict'
import {gyrfalcon} from './model.mjs'
import {plan} from './sweep.mjs'
import {staticCheck} from './probe.mjs'
import measures from '../drawing/measure.json' with {type:'json'}
import {materials} from '../src/materials.js'
import {balance} from './balance.js'
import {inspectSeats,inspectMotion} from './fit-check.mjs'
import {palette} from './palette.js'

const encode=typed=>Buffer.from(typed.buffer,typed.byteOffset,typed.byteLength).toString('base64')
function mesh(p){
  const shaded=p.solid.calculateNormals(24)
  const m=shaded.getMesh()
  const groups=new Map()
  assert.equal(m.numProp,6)
  for(let i=0;i<m.runOriginalID.length;i++){
    const key=p.surfaces.get(m.runOriginalID[i])
    const start=m.runIndex[i],end=m.runIndex[i+1]
    if(end===start)continue
    assert.ok(palette[key],p.id+' 缺少材质 '+key)
    if(!groups.has(key))groups.set(key,[])
    const list=groups.get(key)
    for(let k=start;k<end;k++)list.push(m.triVerts[k])
  }
  assert.ok(m.vertProperties.length/6<65536)
  assert.ok(m.vertProperties.every(Number.isFinite))
  const faces=Array.from(groups,([k,v])=>[k,v.length])
  shaded.delete()
  return {data:encode(m.vertProperties),indices:encode(Uint16Array.from([...groups.values()].flat())),faces}
}
// Signed tetrahedra in a local coordinate frame. Axes of all R03 hinges
// coincide with coordinate axes, so only diagonal inertias are needed.
export function massProperties(solid,density){
  const {vertProperties:v,triVerts:t}=solid.getMesh()
  const {min,max}=solid.boundingBox()
  const origin=min.map((x,i)=>(x+max[i])/2)
  const point=i=>origin.map((n,k)=>v[3*i+k]-n)
  const first=[0,0,0],second=[0,0,0]
  let sum=0
  for(let i=0;i<t.length;i+=3){
    const a=point(t[i]),b=point(t[i+1]),c=point(t[i+2])
    const w=(a[0]*(b[1]*c[2]-c[1]*b[2])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-c[0]*b[1]))/6
    sum+=w
    for(let j=0;j<3;j++){
      const x=a[j],y=b[j],z=c[j]
      first[j]+=w*(x+y+z)/4
      second[j]+=w*(x*x+y*y+z*z+x*y+x*z+y*z)/10
    }
  }
  const volume=solid.volume(),mass=volume*density/1000
  assert.ok(Math.abs(sum/volume-1)<.0001,'三角网格与实体体积不一致')
  const centroid=first.map((x,i)=>x/sum+origin[i])
  const moments=second.map((x,i)=>mass*(x/sum-(first[i]/sum)**2))
  const inertia=moments.map((_,i)=>moments[(i+1)%3]+moments[(i+2)%3])
  assert.ok(inertia.every(x=>x>0&&Number.isFinite(x)))
  return {volume:round(volume),mass,centroid,inertia}
}
export const round=x=>Math.round(x*1000)/1000
export function compile(kit=gyrfalcon(),{motion=false}={}){
  const issues=staticCheck(kit)
  assert.deepEqual(issues,[],'装配态实体检查 '+JSON.stringify(issues))
  const {ordered,missing,needs,hits}=plan(kit)
  assert.deepEqual(missing,[],'路径互锁 '+JSON.stringify(missing))
  assert.deepEqual([...new Set(ordered.map(p=>p.group))].sort(),measures.parts.map(p=>p.id).sort())
  const count=ordered.filter(p=>p.kind==='frame').length
  assert.ok(ordered.slice(0,count).every(p=>p.kind==='frame'),'外装挡住骨架装配')
  const parts=ordered.map((p,index)=>{
    const {solid,surfaces,...info}=p
    const bounds=solid.boundingBox(),mapped=mesh(p)
    const size=bounds.max.map((v,j)=>round(v-bounds.min[j]))
    const [surface,,density]=palette[p.finish]
    assert.ok(materials[surface])
    return {...info,requires:[...needs.get(p.id)],index,metric:{size,origin:bounds.min,...massProperties(solid,density)},
      center:bounds.min.map((v,i)=>(v+bounds.max[i])/2),...mapped}
  })
  const size=[0,1,2].map(i=>round(Math.max(...ordered.map(p=>p.solid.boundingBox().max[i]))-Math.min(...ordered.map(p=>p.solid.boundingBox().min[i]))))
  assert.equal(size[1],160)
  const feet={}
  for(const p of ordered.filter(p=>/^[GH]0[89]$/.test(p.id))){
    const {vertProperties:v}=p.solid.getMesh()
    const points=[]
    for(let j=0;j<v.length;j+=3)if(Math.abs(v[j+1])<1e-5)points.push([v[j],v[j+1],v[j+2]])
    feet[p.id]=points
  }
  const rest=balance(parts,feet)
  assert.ok(rest.tip>0,'站姿重心投影不在足底支承范围内')
  const seats=inspectSeats(kit)
  const sweep=motion?inspectMotion(ordered):null
  const pairs=new Set(hits.map(h=>h.moving+'/'+h.obstruction)).size
  return {parts,count,size,feet,rest,seats,sweep,pairs,hits:hits.map(h=>({...h,at:round(h.at)}))}
}
