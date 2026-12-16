import {plan} from './sweep.mjs'
import {gyrfalcon} from './model.mjs'
export function nearby(a,b,tol=0){
  return a.min.every((v,i)=>v<=b.max[i]+tol&&a.max[i]>=b.min[i]-tol)
}
export function overlap(a,b){
  const hit=a.intersect(b)
  const volume=hit.volume()
  hit.delete()
  return volume
}
export function staticCheck(kit){
  const all=[...kit.parts.values()]
  const problems=[]
  for(const [i,p] of all.entries()){
    const pieces=p.solid.decompose()
    if(pieces.length!==1)problems.push([p.id,'非整体',pieces.map(q=>Number(q.volume().toFixed(4))).join('/')])
    for(const s of pieces)s.delete()
    if(p.solid.status()!=='NoError'||p.solid.volume()<=.01)problems.push([p.id,'实体不合法'])
    if(p.parent){
      const direct=kit.parts.get(p.parent).solid
      const gap=p.solid.minGap(direct,4)
      if(gap>.001&&!(p.sites.some(s=>s.type==='pivot')&&gap<.2))problems.push([p.id,'悬空',p.parent,gap.toFixed(4)])
    }
    for(let j=0;j<i;j++){
      const q=all[j]
      if(!nearby(p.solid.boundingBox(),q.solid.boundingBox(),-.00001))continue
      const v=overlap(p.solid,q.solid)
      if(v>1e-6)problems.push([p.id,q.id,'干涉',+v.toFixed(6)])
    }
  }
  return problems
}
if(import.meta.main){
  const kit=gyrfalcon()
  const errors=staticCheck(kit)
  for(const issue of errors)console.log(...issue)
  if(!errors.length){
    const {ordered,hits,missing}=plan(kit)
    if(process.argv.includes('-v'))console.log(hits,ordered.map(p=>p.id).join(' '))
    if(missing.length)console.log('阻塞',missing.map(([id,needs])=>id+' ← '+needs.join(' ')).join('\n'))
  }
  console.log(kit.parts.size,'件',errors.length,'项待查')
}
