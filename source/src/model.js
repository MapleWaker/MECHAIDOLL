import spec from './machine.json' with { type: 'json' }
import {T,root,parts,byMod,modules,colors,names,mechanical} from './kit.js'
import {assemble} from './geometry.js'
import {factorySurface,materials} from './materials.js'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
export const refs={}
function checkDesign(){
 for(const id of Object.keys(spec.partMaterials??{}))if(!refs[id])throw Error('材质指定了不存在的零件 '+id)
 const filled=v=>typeof v==='string'&&v.trim().length>0
 for(const p of parts){
   const {mount,purpose,curve}=p.design
   if(!spec.requireDesign&&mount===undefined&&purpose===undefined)continue
   if(!filled(purpose))throw Error(p.name+' 缺少用途')
   if(mount!==null&&(!filled(mount)||!Object.hasOwn(refs,mount)))throw Error(p.name+' 安装件不存在 '+mount)
   if(curve!==undefined&&!filled(curve))throw Error(p.name+' 请说明曲面的造型或功能依据')
 }
 if(!spec.requireDesign)return
 const checked=new Set()
 for(const p of parts){
   const chain=new Set()
   for(let node=p;node&&!checked.has(node);node=refs[node.design.mount]){
     if(chain.has(node))throw Error(node.name+' 安装关系成环')
     chain.add(node)
   }
   for(const node of chain)checked.add(node)
 }
 if(parts.filter(p=>p.design.mount===null).length!==1)throw Error('请指定一个主承架，安装件设为 null')
}
const bounds=o=>new T.Box3().setFromObject(o,true)
const extents=o=>{let b=bounds(o);return {min:b.min.toArray(),max:b.max.toArray()}}
export function setup(offsets={}){
 assemble(spec)
 for(const p of parts)refs[p.idCode]=p
 checkDesign()
 root.updateMatrixWorld(true)
 if(mechanical.controls.length&&!spec.motion)throw Error('机械关节需要先启用机体动作 motion')
 mechanical.resolve(root,parts)
 // Resolve cross-part references before consolidating any of the meshes.
 for(const p of parts)if(p.binding){
   p.binding.point?.applyMatrix4(p.binding.node.matrixWorld)
   delete p.binding.node
 }
 for(let p of parts){
   if(offsets[p.idCode])p.displace.fromArray(offsets[p.idCode])
   p.rest=bounds(p).getCenter(new T.Vector3())
   p.dims=bounds(p).getSize(new T.Vector3())

   // Consolidate each material, unmirror triangle winding and set a local pivot.
   const buckets=new Map()
   p.traverse(o=>{
    if(!o.isMesh)return
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
    geo.deleteAttribute('uv')
    geo.applyMatrix4(o.matrixWorld)
    geo.translate(-p.rest.x,-p.rest.y,-p.rest.z)
    if(o.matrixWorld.determinant()<0){
      for(let key of ['position','normal']){
       let a=geo.attributes[key],tmp=new T.Vector3()
       for(let j=0;j<a.count;j+=3){
        tmp.fromBufferAttribute(a,j)
        a.setXYZ(j,a.getX(j+1),a.getY(j+1),a.getZ(j+1))
        a.setXYZ(j+1,tmp.x,tmp.y,tmp.z)
       }
      }
    }
    let bone=o
    while(bone!==p&&bone.digit===undefined)bone=bone.parent
    const digit=bone.digit
    if(!buckets.has(o.material))buckets.set(o.material,new Map())
    const islands=buckets.get(o.material)
    if(!islands.has(digit))islands.set(digit,[])
    islands.get(digit).push(geo)
   })
   if(!buckets.has(p.paint))throw Error(p.name+' 缺少可涂装的主色网格')
   p.clear()
   p.scale.set(1,1,1);p.rotation.set(0,0,0);p.position.copy(p.rest)
   for(let [mat,islands] of buckets)for(const [digit,geos] of islands){
     const g=mergeVertices(mergeGeometries(geos),.00001)
     const ix=g.index.array,faces=[]
     for(let i=0;i<ix.length;i+=3){
       const a=ix[i],b=ix[i+1],c=ix[i+2]
       if(a!==b&&a!==c&&b!==c)faces.push(a,b,c)
     }
     g.setIndex(faces)
     let m=new T.Mesh(g,mat)
     if(digit!==undefined)m.digit=digit
     m.name=p.idCode+(mat===p.paint?' · 主色':' · '+names[mat.name])
     m.castShadow=m.receiveShadow=true
     p.add(m)
   }
   p.paint.userData.materialId=p.design.material
   p.paint.userData.finish='factory'
   p.factory=factorySurface(p.paint)
   for(const mat of buckets.keys()){
     if(!Object.hasOwn(materials,mat.userData.materialId))throw Error(p.name+' 网格材质未定义 '+mat.name)
     if(![mat.roughness,mat.metalness,mat.opacity].every(n=>Number.isFinite(n)&&n>=0&&n<=1)
        ||![mat.envMapIntensity,mat.emissiveIntensity].every(n=>Number.isFinite(n)&&n>=0))throw Error(p.name+' 材质参数无效 '+mat.name)
   }
   p.updateWorldMatrix(true,true);bounds(p).getSize(p.dims)
   p.userData={id:p.idCode,name:p.label,design:p.design,assembledCenterMM:p.rest.toArray(),sizeMM:p.dims.toArray(),explodeMM:p.displace.toArray()}
 }
 root.updateMatrixWorld(true)
}
export function measurements(){
 return {...extents(root),modules:Object.keys(byMod).map(k=>({id:k,name:modules[k][1],...extents(byMod[k])})),parts:parts.map(p=>({id:p.idCode,name:p.label,...extents(p),key:p.key,design:p.design,displace:p.displace.toArray()})),colors:Object.entries(colors).map(([k,hex])=>({key:k,name:names[k],hex}))}
}
export function csv(){
 const f=a=>a.toArray().map(x=>x.toFixed(4))
 return '\ufeff'+['编号,分组,名称,宽度X(mm),高度Y(mm),深度Z(mm),中心X(mm),中心Y(mm),中心Z(mm),原色,原色HEX,涂装HEX,拆解位移X(mm),拆解位移Y(mm),拆解位移Z(mm)',...parts.map(p=>[p.idCode,modules[p.mod][1],p.label,...f(p.dims),...f(p.rest),names[p.key],colors[p.key],'#'+p.paint.color.getHexString(),...f(p.displace)].join(','))].join('\r\n')
}
export function exportModel(){
 const out=root.clone(true)
 out.scale.setScalar(.001)
 const materials=new Map()
 out.traverse(o=>{
   o.visible=true
   if(!o.isMesh)return
   if(!materials.has(o.material))materials.set(o.material,o.material.clone())
   o.material=materials.get(o.material)
 })
 return out
}
export async function glb(){
 const out=exportModel()
 // A static GLB still has one mesh per paint material. Flatten the moving
 // finger islands at their current angles without altering the live model.
 for(const mod of out.children)for(const p of mod.children){
   const buckets=new Map()
   for(const m of p.children){
     if(!buckets.has(m.material))buckets.set(m.material,[])
     buckets.get(m.material).push(m)
   }
   for(const meshes of buckets.values()){
     if(meshes.length<2)continue
     const first=meshes[0]
     first.geometry=mergeGeometries(meshes.map(m=>{
       m.updateMatrix()
       return m.geometry.clone().applyMatrix4(m.matrix)
     }))
     first.position.setScalar(0)
     first.quaternion.identity()
     p.remove(...meshes.slice(1))
   }
 }
 return await new GLTFExporter().parseAsync(out,{binary:true,onlyVisible:false,trs:true})
}
export function projectedBox(o,yaw,pitch){
 o.updateWorldMatrix(true,true)
 const q=new T.Quaternion().setFromEuler(new T.Euler(-pitch,yaw,0,'YXZ')).invert()
 const mat=new T.Matrix4().makeRotationFromQuaternion(q)
 let b=new T.Box3(),m=new T.Matrix4(),a=new T.Vector3()
 o.traverseVisible(child=>{
   if(!child.isMesh)return
   const pos=child.geometry.attributes.position
   m.multiplyMatrices(mat,child.matrixWorld)
   for(let i=0;i<pos.count;i++)b.expandByPoint(a.fromBufferAttribute(pos,i).applyMatrix4(m))
 })
 const center=b.getCenter(new T.Vector3()).applyQuaternion(q.invert())
 const size=b.getSize(new T.Vector3())
 return {center,size}
}
