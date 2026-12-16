// Physical datums shared by the two thigh covers, pelvis and front panels.
// The cap is a fixed low-friction shoe. Both hinges turn about parallel -X axes.
export const hipStation=[12.1,62,0],skirtStation=[11.3,68.4,10.38]
export const backFace=12.62
export const shoe={center:[11.3,54.56,9.26],radius:2.8,width:2.1,facets:128}
export const mirror=(xyz,sign)=>[xyz[0]*sign,xyz[1],xyz[2]]
export const skirtFor=id=>id==='G02.T'?'D05':id==='H02.T'?'D08':null
const rad=Math.PI/180
const [,hy,hz]=hipStation,[,sy,sz]=skirtStation
const dy=shoe.center[1]-hy,dz=shoe.center[2]-hz
const offset=backFace-sz-shoe.radius

// In the skirt coordinate system the support of the shoe in the local +Z
// direction is B cos(p) - A sin(p) + radius. Equality puts it on the back
// plane. A negative solution means the panel is still against its stop.
export function contact(q){
  const c=Math.cos(q),s=Math.sin(q)
  const A=sy-hy-dy*c-dz*s,B=hz-sz-dy*s+dz*c
  const alpha=Math.atan2(B,A)-Math.asin(offset/Math.hypot(A,B))
  const slope=alpha>0?((-dy*c-dz*s)*Math.cos(alpha)-(dy*s-dz*c)*Math.sin(alpha))/
    (A*Math.cos(alpha)+B*Math.sin(alpha)):0
  return {A,B,min:Math.max(0,alpha),slope}
}
export function lift(deg){
  return contact(deg*rad).min/rad
}
export function camState(id,deg,panel=lift(deg)){
  const sign=id==='G02.T'?1:-1
  const {A,B,slope,min}=contact(deg*rad)
  const s=Math.sin(panel*rad),c=Math.cos(panel*rad)
  const gap=offset+A*s-B*c
  const center=[shoe.center[0]*sign,sy-A,sz+B]
  const point=[center[0],center[1]+s*shoe.radius,center[2]+c*shoe.radius]
  return {center,point,gap:Math.abs(gap)<1e-8?0:gap,panel,min:min/rad,slope,engaged:gap<1e-6}
}
export function onset(){
  // Solve gap(q,0)=0 on the rising quadrant.
  return (Math.asin((backFace-hz-shoe.radius)/Math.hypot(dy,dz))-Math.atan2(dz,-dy))/rad
}

export function camSection(id){
  const panel=skirtFor(id),leg=id[0],sign=leg==='G'?1:-1
  if(!panel)throw Error('没有前裙接触副 '+id)
  const pad=leg+'01',knee=leg+'03'
  const ids=new Set(['D01',panel,panel+'.P',id,id+'.P',pad,leg+'02',leg+'02.P',knee])
  return {panel,pad,knee,ids,sign:-sign,cut:sign*(shoe.center[0]+.00073)}
}
