import spec from './machine.json' with { type: 'json' }
import * as T from 'three'
import {ConvexGeometry} from 'three/addons/geometries/ConvexGeometry.js'
import {mechanismRegistry} from './motion/mechanism.js'
import {defaults,materials,surface} from './materials.js'
export {T}
export const mechanical=mechanismRegistry()
export const mechanism=mechanical.mechanism
export const colors={
  white:'#f1f0e8', shade:'#b4bac0', dark:'#424c60', joint:'#282e3b', ink:'#141a23',orange:'#ff7029',light:'#4bffed',steel:'#838e9e',glass:'#0b2128'
}
export const names={white:'瓷白',shade:'银灰',dark:'石墨蓝',joint:'枪灰',ink:'碳黑',orange:'信号橙',light:'薄荷青',steel:'钛灰',glass:'墨青'}
for(const [key,color] of Object.entries(spec.palette||{})){
  if(!Object.hasOwn(colors,key)||!/^#[a-f0-9]{6}$/i.test(color.hex)||!color.name)throw Error('请检查色板 '+key)
  if('material' in color&&!Object.hasOwn(materials,color.material))throw Error('未知材质 '+color.material+' / '+key)
  colors[key]=color.hex.toLowerCase()
  names[key]=color.name
}
export const modules={
 head:['A','头部'],chest:['B','胸部'],pack:['C','背包'],waist:['D','腰部'],armL:['E','左臂'],armR:['F','右臂'],legL:['G','左腿'],legR:['H','右腿']
}
export const root=new T.Group(),parts=[],byMod={}
root.name=spec.id+' '+spec.latin
for(const [id,[key,name]] of Object.entries(modules)){
  let g=byMod[id]=new T.Group()
  g.name=key+' '+name
  root.add(g)
}
for(const [id,value] of Object.entries(spec.partMaterials??{})){
  if(typeof value!=='string'||!Object.hasOwn(materials,value))throw Error(id+' 未知材质 '+value)
}
const fixed=new Map()
export function material(key,id=spec.palette?.[key]?.material??defaults[key]){
  if(!Object.hasOwn(colors,key))throw Error('未知色键 '+key)
  const m=surface(id,colors[key])
  m.name=key
  return m
}
export function part(mod,name,key,vec,options){
  const design=typeof options==='object'&&options!==null?options:{id:options}
  const g=new T.Group()
  const prefix=modules[mod][0]
  g.idCode=design.id??(prefix+String(byMod[mod].children.length+1).padStart(2,'0'))
  if(g.idCode[0]!==prefix||!/^[A-H][0-9]{2}$/.test(g.idCode)||parts.some(p=>p.idCode===g.idCode))throw Error('零件编号无效或重复 '+g.idCode)
  if(!name||/[<>&,\r\n]|^[=+@-]/.test(name))throw Error('请检查零件名称 '+name)
  if(!Array.isArray(vec)||vec.length!==3||!vec.every(Number.isFinite))throw Error('拆解位移无效 '+g.idCode)
  g.name=g.idCode+' '+name
  if(spec.requireDesign&&!design.material)throw Error(g.name+' 缺少主材质')
  g.label=name;g.mod=mod;g.key=key
  g.paint=material(key,design.material??spec.partMaterials?.[g.idCode])
  g.paint.name=g.name
  g.design={material:g.paint.userData.materialId,purpose:design.purpose,mount:design.mount,curve:design.curve}
  g.displace=new T.Vector3(...vec)
  byMod[mod].add(g);parts.push(g)
  return g
}
const zero=[0,0,0]
function attach(p,obj,pos=zero,r=zero){
  obj.position.fromArray(pos);obj.rotation.set(...r)
  p.add(obj)
  return obj
}
export function group(p,pos,r){
  let o=new T.Group()
  o.paint=p.paint
  return attach(p,o,pos,r)
}
// Use the actual hinge mesh, or supply a local point for a hidden pivot.
export function bind(node,role,pivot){
  let p=node
  while(p&&!p.idCode)p=p.parent
  if(!p||p.binding)throw Error('请为每个零件指定一次关节 '+(p?.idCode??role))
  const hinge=pivot?.isObject3D
  if(pivot!==undefined&&!hinge&&(!Array.isArray(pivot)||pivot.length!==3||!pivot.every(Number.isFinite)))
    throw Error(p.idCode+' 的轴心需要一个轴件或三个坐标')
  p.binding={role,point:hinge?new T.Vector3():pivot&&new T.Vector3(...pivot),node:hinge?pivot:node}
  return node
}
// Preserve the two old pack axes when adding an independent mechanism.
export function bindPackTrim(bearing,upper,lower){
  function owner(node){
    while(node&&!node.idCode)node=node.parent
    if(node?.mod!=='pack')throw Error('背包微调需要背包零件')
    return node
  }
  const axis=owner(bearing).idCode
  for(const [section,group] of [[1,upper],[-1,lower]])for(const node of group){
    const p=owner(node)
    if(p.packTrim||p.idCode===axis)throw Error('背包微调重复绑定 '+p.idCode)
    p.packTrim={axis,section}
  }
}
export function mesh(p,geo,pos=zero,r=zero,k){
  let m=p.paint
  if(k){
    const {key,material:id}=typeof k==='string'?{key:k}:k
    const slot=key+'/'+(id??'')
    if(!fixed.has(slot))fixed.set(slot,material(key,id))
    m=fixed.get(slot)
  }
  if(!m)throw new Error('missing paint '+p.name)
  let o=new T.Mesh(geo,m)
  o.castShadow=o.receiveShadow=true
  return attach(p,o,pos,r)
}
const cache=new Map()
function cached(key,fn){if(!cache.has(key))cache.set(key,fn());return cache.get(key)}
function v(a){return new T.Vector3(...a)}
function points(l){return l.map(v)}
function triangleBuffer(a){
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(a,3))
  geom.computeVertexNormals()
  return geom
}
// Clockwise when seen from above, winding the side faces outwards.
export function sections(rows,soft=0){
  let a=[],n=rows[0].length
  for(let j=1;j<rows.length;j++){
    const b=rows[j-1],c=rows[j]
    for(let i=0;i<n;i++){let k=(i+1)%n
      a.push(...b[i],...c[i],...b[k],...c[i],...c[k],...b[k])
    }
  }
  let start=rows[0],end=rows[rows.length-1]
  for(let i=1;i<n-1;i++)a.push(...start[0],...start[i],...start[i+1],...end[0],...end[i+1],...end[i])
  return triangleBuffer(a)
}
function cutrect([y,cx,cz,w,d,c]){
  const x=cx-w/2,X=cx+w/2,z=cz-d/2,Z=cz+d/2
  c=Math.max(.00001,Math.min(c,w/2-.00001,d/2-.00001))
  return [[x+c,y,z],[X-c,y,z],[X,y,z+c],[X,y,Z-c],[X-c,y,Z],[x+c,y,Z],[x,y,Z-c],[x,y,z+c]]
}
export function loft(p,rows,k){return mesh(p,sections(rows.map(cutrect)),zero,zero,k)}
export function hull(p,coords,k){return mesh(p,new ConvexGeometry(points(coords)),zero,zero,k)}
export function box(p,pos,size,b=.3,r=zero,k){
  const [w,h,d]=size
  let e=Math.min(w*.49,h*.49,d*.49,b)
  let g=cached(['box',w,h,d,e].join(),()=>{
    if(e<.001)return new T.BoxGeometry(w,h,d)
    let a=[]
    for(let i of [-1,1])for(let j of [-1,1])for(let l of [-1,1]){
      let x=i*w/2,y=j*h/2,z=l*d/2
      a.push([x-i*e,y-j*e,z],[x,y-j*e,z-l*e],[x-i*e,y,z-l*e])
    }
    return new ConvexGeometry(points(a))
  })
  return mesh(p,g,pos,r,k)
}
export function poly(p,xy,z,d,b=.15,k){
  const vs=xy.map(t=>new T.Vector2(...t))
  b=Math.max(0,Math.min(d*.49,b))
  const shape=new T.Shape(vs)
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:1,curveSegments:1})
  return mesh(p,geo,[0,0,z-d*.5+b],zero,k)
}
const ax={y:zero,x:[0,0,-Math.PI*.5],z:[Math.PI*.5,0,0]}
export function cyl(p,pos,r,l,axis='z',k,n=32,b=.12){
  b=Math.min(b,l*.48,r*.4)
  let geo=cached(['c',r,l,n,b].join(),()=>{
    if(!b)return new T.CylinderGeometry(r,r,l,n)
    let h=l/2
    const g=new T.LatheGeometry([[0,-h],[r-b,-h],[r,-h+b],[r,h-b],[r-b,h],[0,h]].map(t=>new T.Vector2(...t)),n)
    // Machined cylinders have a smooth wall with a crisp highlight on each chamfer
    for(let i=0;i<=n;i++){
      const phi=i*2*Math.PI/n
      for(let j=0;j<6;j++){
        const s=[0,.08,1,1,.08,0][j]
        g.attributes.normal.setXYZ(i*6+j,s*Math.sin(phi),Math.sqrt(1-s*s)*(j<3?-1:1),s*Math.cos(phi))
      }
    }
    return g
  })
  return mesh(p,geo,pos,ax[axis],k)
}
export function ring(p,pos,r,R,l,axis='z',k,n=32){
  const geo=cached(['r',r,R,l,n].join(),()=>{
    let h=l/2
    let path=[[R,-h],[r,-h],[r,h],[R,h],[R,-h]]
    return flatLathe(path,n)
  })
  return mesh(p,geo,pos,ax[axis],k)
}
function flatLathe(path,n){
  let g=new T.LatheGeometry(path.map(t=>new T.Vector2(...t)),n).toNonIndexed()
  g.computeVertexNormals();return g
}
export function bolt(p,pos,r=.6,a='z',k='joint'){
  let g=group(p,pos,ax[a])
  cyl(g,zero,r,.24,'y',k,16,.045)
  box(g,zero,[r*1.52,.28,r*.29],.02,[0,-.72,0],k==='ink'?'steel':'ink')
  return g
}
export function mark(p,str,pos,h,rot=zero,k='dark'){
  const glyphs={
    0:[[-.21,-.5],[.21,-.5],[.32,-.39],[.32,.39],[.21,.5],[-.21,.5],[-.32,.39],[-.32,-.39]],
    1:[[-.28,.32],[-.07,.5],[.11,.5],[.11,-.33],[.27,-.33],[.27,-.5],[-.27,-.5],[-.27,-.33],[-.1,-.33],[-.1,.24],[-.28,.12]],
    7:[[-.31,.5],[.31,.5],[.31,.33],[-.045,-.5],[-.25,-.5],[.097,.32],[-.31,.32]]
  }
  if(!str||[...str].some(c=>!Object.hasOwn(glyphs,c)))throw Error('mark 缺少对应字形')
  let g=group(p,pos,rot)
  g.scale.setScalar(h)
  for(let i=0;i<str.length;i++){
    let x=(i-(str.length-1)*.5)*.76
    const vs=glyphs[str[i]]
    let shape=new T.Shape(vs.map(([u,v])=>new T.Vector2(x+u,v)))
    if(str[i]==='0')shape.holes.push(new T.Path([[-.125,-.32],[-.125,.32],[.125,.32],[.125,-.32]].map(([u,v])=>new T.Vector2(x+u,v))))
    mesh(g,new T.ExtrudeGeometry(shape,{depth:.008,bevelEnabled:false}),zero,zero,k)
  }
  return g
}
