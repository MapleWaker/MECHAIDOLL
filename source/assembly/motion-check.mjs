import {gyrfalcon} from './model.mjs'
import {plan} from './sweep.mjs'
import {jointAngles,transforms} from './kinematics.js'
import {nearby,overlap} from './probe.mjs'

export function poseHits(parts,pose){
  const moves=transforms(parts,pose),items=[],hits=[]
  for(const p of parts){
    const m=moves.get(p.id)
    const still=m.elements.every((x,j)=>x===(j%5===0?1:0))
    const shape=still?p.solid:p.solid.transform(m.elements)
    const b=shape.boundingBox()
    for(const q of items){
      if(m===q.m||still&&q.still||!nearby(b,q.b,-.000001))continue
      const v=overlap(shape,q.shape)
      if(v>1e-5)hits.push({a:p.id,b:q.id,volume:+v.toFixed(5)})
    }
    items.push({m,shape,still,id:p.id,b})
  }
  for(const q of items)if(!q.still)q.shape.delete()
  return hits
}
export function exercise(parts,pose,steps=8,path){
  const hits=new Map()
  for(let i=1;i<=steps;i++){
    const angles=path?path(i/steps):Object.fromEntries(Object.entries(pose).map(([id,d])=>[id,d*i/steps]))
    for(const hit of poseHits(parts,angles)){
      const k=hit.a+'·'+hit.b
      if(!hits.has(k))hits.set(k,[i/steps,hit.volume])
      else hits.get(k)[1]=Math.max(hits.get(k)[1],hit.volume)
    }
  }
  return Object.fromEntries(hits)
}
if(import.meta.main){
  const {ordered}=plan(gyrfalcon())
  for(const p of ordered.filter(p=>p.joint)){
    if(process.argv[2]&&!process.argv.slice(2).includes(p.id))continue
    for(const angle of [p.joint.min,p.joint.max])if(angle) {
      const hits=exercise(ordered,jointAngles(p.id,angle),8,t=>jointAngles(p.id,t*angle))
      console.log(p.id,angle,Object.keys(hits).length?JSON.stringify(hits):'ok')
    }
  }
}
