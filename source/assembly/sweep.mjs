// Continuous axial travel. Project the two opposing triangle faces onto the
// plane normal to withdrawal. Over their common footprint both axial depths
// are affine, so the first / last meeting occurs at a clipped polygon vertex.
import {axis} from './solid.mjs'

const EPS=2e-5
function faces(mesh,d,away){
  const k=axis(d),u=(k+1)%3,v=(k+2)%3
  const points=mesh.vertProperties,indices=mesh.triVerts
  const list=[]
  for(let j=0;j<indices.length;j+=3){
    const p=indices[j]*3,q=indices[j+1]*3,r=indices[j+2]*3
    let ax=points[p+u],ay=points[p+v],bx=points[q+u],by=points[q+v],cx=points[r+u],cy=points[r+v]
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(det*d[k]*away<1e-7)continue
    const az=points[p+k]*d[k],bz=points[q+k]*d[k],cz=points[r+k]*d[k]
    const dx=((bz-az)*(cy-ay)-(cz-az)*(by-ay))/det
    const dy=((bx-ax)*(cz-az)-(cx-ax)*(bz-az))/det
    list.push({minU:Math.min(ax,bx,cx),maxU:Math.max(ax,bx,cx),minV:Math.min(ay,by,cy),maxV:Math.max(ay,by,cy),
      near:Math.min(az,bz,cz),far:Math.max(az,bz,cz),dx,dy,base:az-ax*dx-ay*dy,
      tri:det>0?[[ax,ay],[bx,by],[cx,cy]]:[[ax,ay],[cx,cy],[bx,by]]})
  }
  return list
}
function footprint(a,b){
  let poly=a
  for(let i=0;i<b.length;i++){
    const [x,y]=b[i],[u,v]=b[(i+1)%b.length],dx=u-x,dy=v-y
    const points=[]
    let [lx,ly]=poly.at(-1),before=dx*(ly-y)-dy*(lx-x)
    for(const point of poly){
      const [px,py]=point,after=dx*(py-y)-dy*(px-x)
      if(before*after<0){
        const t=before/(before-after)
        points.push([lx+t*(px-lx),ly+t*(py-ly)])
      }
      if(after>=0)points.push(point)
      lx=px;ly=py;before=after
    }
    if(points.length<3)return null
    poly=points
  }
  return area2(poly)>1e-7?poly:null
}
function area2(poly){
  let area=0
  for(let j=0;j<poly.length;j++){
    const [x,y]=poly[j],[u,v]=poly[(j+1)%poly.length]
    area+=x*v-y*u
  }
  return area
}

// Intersect only opposed coplanar facets in the rectangular footprint of each
// locator. A single edge contact has zero area. Other stops on the same part
// cannot compensate for a missing land here.
export function landArea(male,receiver,d,site){
  const {at,w,h,lip}=site
  const k=axis(d),u=(k+1)%3,v=(k+2)%3,depth=d[k]*at[k]
  const [a,b]=(k===2?[w,h]:[h,w]).map(n=>n/2+lip)
  const bounds=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,y])=>[x+at[u],y+at[v]])
  const flat=f=>Math.abs(f.near-depth)<EPS&&Math.abs(f.far-depth)<EPS&&
    f.minU<at[u]+a&&f.maxU>at[u]-a&&f.minV<at[v]+b&&f.maxV>at[v]-b
  const cover=faces(male.getMesh(),d,-1).filter(flat)
  const support=faces(receiver.getMesh(),d,1).filter(flat)
  let total=0
  for(const f of cover){
    const limit=footprint(f.tri,bounds)
    if(!limit)continue
    for(const g of support){
      const common=footprint(limit,g.tri)
      if(common)total+=area2(common)/2
    }
  }
  return total
}
export function firstContact(moving,fixed,travel){
  let first=Infinity
  for(const a of moving){
    for(const b of fixed){
      if(a.minU>=b.maxU-EPS||a.maxU<=b.minU+EPS||a.minV>=b.maxV-EPS||a.maxV<=b.minV+EPS||
        b.near-a.far>=Math.min(first,travel-EPS)||b.far-a.near<=EPS)continue
      const region=footprint(a.tri,b.tri)
      if(!region)continue
      let low=Infinity,high=-Infinity
      for(const [x,y] of region){
        const length=(b.dx-a.dx)*x+(b.dy-a.dy)*y+b.base-a.base
        low=Math.min(low,length)
        high=Math.max(high,length)
      }
      if(high>EPS&&low<travel-EPS)first=Math.min(first,Math.max(0,low))
    }
  }
  return first
}
export function blockers(parts){
  const rows=parts.map(part=>{
    const mesh=part.solid.getMesh()
    const cache=new Map()
    return {part,bounds:part.solid.boundingBox(),get:(d,sign)=>{
      const key=axis(d)*2+(d[axis(d)]*sign<0?1:0)
      // Depth is signed, so the same normal needs a separate entry from the reverse approach.
      const code=key*2+(sign<0?1:0)
      if(!cache.has(code))cache.set(code,faces(mesh,d,sign))
      return cache.get(code)
    }}
  })
  const hits=[]
  for(const row of rows){
    const {id,dir,travel,exit}=row.part
    if(!travel)continue
    const offset=[0,0,0]
    const a=row.bounds
    row.part.path=[]
    for(const d of exit?[dir,exit]:[dir]){
      const k=axis(d),u=offset[(k+1)%3],v=offset[(k+2)%3]
      const limit=d===dir&&exit?travel:Infinity
      const faces=row.get(d,1).map(f=>({...f,tri:f.tri.map(([x,y])=>[x+u,y+v]),base:f.base-u*f.dx-v*f.dy,
        minU:f.minU+u,maxU:f.maxU+u,minV:f.minV+v,maxV:f.maxV+v}))
      let span=exit&&d===dir?travel:exit?4:travel
      for(const other of rows){
        const b=other.bounds
        if(row===other||d.some((s,i)=>s===0&&(a.min[i]+offset[i]>b.max[i]-EPS||a.max[i]+offset[i]<b.min[i]+EPS)))continue
        const depth=d[k]>0?b.max[k]-a.min[k]:a.max[k]-b.min[k]
        if(depth<=EPS)continue
        const at=firstContact(faces,other.get(d,-1),limit)
        if(Number.isFinite(at))hits.push({moving:id,obstruction:other.part.id,segment:row.part.path.length+1,at})
        else if(limit===Infinity)span=Math.max(span,depth+3)
      }
      offset[k]=span*d[k]
      row.part.path.push([...offset])
    }
  }
  return hits
}
export function plan(kit){
  const parts=[...kit.parts.values()].sort((a,b)=>Number(b.kind==='frame')-Number(a.kind==='frame')),hits=blockers(parts)
  const needs=new Map(parts.map(p=>[p.id,new Set(p.requires)]))
  // The bench can hold a loose eye just long enough to insert its pin.
  // Do not let a new beam or shell load an unpinned hinge.
  for(const p of parts){
    const pin=kit.parts.get(p.parent)?.sites.find(s=>s.pin)?.pin
    if(pin&&pin!==p.id)needs.get(p.id).add(pin)
  }
  for(const {moving,obstruction} of hits)needs.get(obstruction).add(moving)
  const ordered=[],done=new Set()
  while(true){
    const next=parts.find(p=>!done.has(p.id)&&[...needs.get(p.id)].every(i=>done.has(i)))
    if(!next)break
    ordered.push(next)
    done.add(next.id)
  }
  const missing=parts.filter(p=>!done.has(p.id)).map(p=>[p.id,[...needs.get(p.id)].filter(i=>!done.has(i))])
  return {ordered,missing,hits,needs}
}
