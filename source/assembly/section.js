import {BufferGeometry,Float32BufferAttribute,Plane,ShapeUtils,Vector2,Vector3} from 'three'

// The section runs down the mating feature, including the entire shaft when
// present. A slide is cut across the track to show the retaining lips.
export function sectionPlane(p,companion){
  const site=p.sites[0]
  if(site?.type==='rail'){
    const k=p.dir.findIndex(n=>n!==0)
    return axisPlane(k,site.at[k]+.00073,p.dir[k])
  }
  const second=companion?.dir||p.exit||[0,0,0]
  const choices=[0,2,1].filter(k=>!p.dir[k]&&!second[k])
  const k=choices[0]??p.dir.findIndex(n=>!n)
  const sign=k===0&&p.center[0]<0?-1:k===2&&p.center[2]<0?-1:1
  // A small offset avoids cutting along a triangulation edge or a mirror seam.
  const cut=(site?.at||p.center)[k]+.00073
  return axisPlane(k,cut,sign)
}
export function axisPlane(k,cut,sign){
  const normal=new Vector3()
  normal.setComponent(k,-sign)
  return {k,cut,sign,plane:new Plane(normal,cut*sign)}
}

function inside([x,y],line){
  let odd=false
  for(let i=0,j=line.length-1;i<line.length;j=i++){
    const a=line[i],b=line[j]
    if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)odd=!odd
  }
  return odd
}

// Reconstruct closed loops from the actual indexed triangles. Sorting the
// endpoints by depth makes both triangles sharing an edge give the same point,
// including when a hard normal or a material boundary has split the vertices.
export function sectionGeometry(geometry,{k,cut,sign}){
  const u=(k+1)%3,v=(k+2)%3
  const a=geometry.attributes.position.array,index=geometry.index.array,points=new Map()
  const neighbour=(i,j)=>{
    if(a[i+k]>a[j+k])[i,j]=[j,i]
    const t=(cut-a[i+k])/(a[j+k]-a[i+k])
    const x=a[i+u]+t*(a[j+u]-a[i+u]),y=a[i+v]+t*(a[j+v]-a[i+v])
    const key=x+','+y
    if(!points.has(key))points.set(key,{pt:new Vector2(x,y),to:[]})
    return points.get(key)
  }
  for(let i=0;i<index.length;i+=3){
    const line=[]
    for(let j=0;j<3;j++){
      const b=3*index[i+j],c=3*index[i+(j+1)%3]
      if((a[b+k]<cut)!==(a[c+k]<cut))line.push(neighbour(b,c))
    }
    if(line.length===2&&line[0]!==line[1]){
      line[0].to.push(line[1])
      line[1].to.push(line[0])
    }
  }
  const loops=[]
  for(const point of points.values()){
    if(point.used)continue
    const poly=[]
    let p=point
    while(p&&!p.used){
      p.used=true
      poly.push(p.pt)
      p=p.to.find(q=>!q.used)
    }
    if(poly.length>=3&&Math.abs(ShapeUtils.area(poly))>1e-10)loops.push(poly)
  }
  const regions=[]
  loops.sort((a,b)=>Math.abs(ShapeUtils.area(b))-Math.abs(ShapeUtils.area(a)))
  for(const poly of loops){
    const parent=regions.findLast(({line})=>inside(poly[0].toArray(),line))
    const item={line:poly,hole:parent?!parent.hole:false,holes:[]}
    if(item.hole)parent.holes.push(poly)
    regions.push(item)
  }
  const xyz=[],uv=[]
  for(const {line,holes,hole} of regions){
    if(hole)continue
    const triangles=ShapeUtils.triangulateShape(line,holes)
    const ring=[line,...holes].flat()
    for(const face of triangles)for(const i of face){
      const vert=[]
      vert[k]=cut-sign*.001
      vert[u]=ring[i].x
      vert[v]=ring[i].y
      xyz.push(...vert)
      uv.push(vert[u],vert[v])
    }
  }
  const out=new BufferGeometry()
  out.setAttribute('position',new Float32BufferAttribute(xyz,3))
  out.setAttribute('uv',new Float32BufferAttribute(uv,2))
  out.computeVertexNormals()
  return out
}

// The bonded friction pads form one watertight surface with the carrier.
// Recover their material boundaries at the axial cut from the same annular
// stations used in fork(). The cut crosses the first facet of each 32-gon.
export function padSection(part,{k,cut,sign}){
  const {brake,at}=part.joint
  if(k!==2||Math.abs(cut-at[2])>.001)throw Error('摩擦垫需要过轴剖面')
  const trim=Math.abs(cut-at[2])*Math.tan(Math.PI/32)
  const points=[],uv=[]
  for(const side of [-1,1])for(const half of [-1,1]){
    const x=at[0]+side*brake.land,u=x+side*brake.thickness
    const y=at[1]+half*(brake.inner-trim),v=at[1]+half*(brake.outer-trim)
    for(const [a,b] of [[x,y],[x,v],[u,v],[u,v],[u,y],[x,y]]){
      points.push(a,b,cut-sign*.00032)
      uv.push(2*a,2*b)
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(points,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  return geometry
}
