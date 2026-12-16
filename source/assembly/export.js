import {Group,Vector3,Quaternion,AnimationClip,VectorKeyframeTrack,QuaternionKeyframeTrack,InterpolateDiscrete} from 'three'
import {gesture} from './kinematics.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {STLExporter} from 'three/addons/exporters/STLExporter.js'
import {materials} from '../src/materials.js'
import {palette,substrate} from './palette.js'
import {approach,fitText} from './sequence.js'

const credit='V4-001 GYRFALCON from MECHAIDOLL © 2026 vv4k3r. R03 experimental assembly. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/'
export function table(parts){
  const rows=[['装配序号','实体编号','涂装组','名称','所属层','直接承接件','接口','方向','用途','装配方法','配合设计值','基材','主表面','宽 X (mm)','高 Y (mm)','深 Z (mm)','体积 (mm³)','质量估算 (g)','装前需要','拔出路径 (mm)','轴心 (mm)','轴向','行程 (°)','接口中心 (mm)','估算体密度 (g/cm³)','STL 复装平移 XYZ (mm)','随件摩擦垫（内半径 外半径 压紧厚度 mm）','假设摩擦系数','各定位榫台肩贴合面积 (mm²)']]
  for(const p of parts)rows.push([p.index+1,p.id,p.group,p.name,p.kind==='frame'?'骨架':'外装',p.parent||'基准',p.seat,approach(p),p.use,p.guide||p.fit,
    fitText(p),substrate(p.finish),p.finish==='smoke'?'光学抛光':materials[palette[p.finish][0]].name,...p.metric.size,p.metric.volume,p.metric.mass.toFixed(3),p.requires.join(' '),JSON.stringify(p.path||[]),p.joint?.at.join(' ')||'',p.joint?.axis.join(' ')||'',p.joint?[p.joint.min,p.joint.max].join('…'):'',p.sites.map(s=>s.at.join(' ')).join(' / '),palette[p.finish][2],p.metric.origin.map(v=>Number(v.toFixed(6))).join(' '),
    p.joint?.brake?[p.joint.brake.inner,p.joint.brake.outer,p.joint.brake.thickness].join(' '):'',p.joint?.brake?.mu??'',p.sites.filter(s=>s.type==='key').map(s=>s.landMM2).join(' / ')])
  return '\ufeff'+rows.map(row=>row.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}
const nodeName=id=>'Mount_'+id.replaceAll('.','_')

// Keep the centre of the true journal at each node origin. The assembly and
// articulation clips both use the same parent graph, pivots and paths as the UI.
export function exchange(parts,meshes){
  const root=new Group()
  root.name='V4-001 R03'
  root.userData={credit,units:'metre',assemblyVersion:1}
  root.scale.setScalar(.001)
  const groups=new Map(),buildTracks=[],motionTracks=[]
  const frameTime=Array.from({length:121},(_,i)=>i/20)
  for(const p of parts){
    const parent=groups.get(p.parent)
    const pivot=new Vector3(...(p.joint?.at??p.sites[0]?.at??p.center))
    const node=new Group()
    node.name=nodeName(p.id)
    node.position.copy(pivot)
    if(parent)node.position.sub(parent.pivot)
    groups.set(p.id,{node,pivot})
    ;(parent?.node??root).add(node)
    const mesh=meshes.get(p.id).clone(false)
    mesh.matrixAutoUpdate=true
    mesh.position.copy(pivot).negate()
    mesh.visible=true
    mesh.updateMatrix()
    node.userData={part:p.id,step:p.index+1,requires:p.requires,withdrawalMM:p.path||[],jointMM:p.joint,seat:p.seat,fit:p.fit,sites:p.sites}
    node.add(mesh)
    if(p.parent){
      const start=.32*p.index
      const path=[...p.path].reverse().concat([[0,0,0]])
      const times=path.map((_,i)=>start+i*.30/(path.length-1))
      const values=path.flatMap(point=>point.map((x,k)=>x+node.position.getComponent(k)))
      buildTracks.push(new VectorKeyframeTrack(node.name+'.position',times,values),
        new VectorKeyframeTrack(node.name+'.scale',[0,start],[0,0,0,1,1,1],InterpolateDiscrete))
    }
    if(p.joint){
      const axis=new Vector3(...p.joint.axis)
      const angles=frameTime.map(t=>gesture(t/6)[p.id]||0)
      if(angles.some(Boolean)){
        const values=angles.flatMap(q=>new Quaternion().setFromAxisAngle(axis,q*Math.PI/180).toArray())
        motionTracks.push(new QuaternionKeyframeTrack(node.name+'.quaternion',frameTime,values))
      }
    }
  }
  root.updateMatrixWorld(true)
  const animations=[new AnimationClip('Joint study',-1,motionTracks),new AnimationClip('Assembly',-1,buildTracks)]
  return {root,animations}
}
export async function model(parts,meshes){
  const {root,animations}=exchange(parts,meshes)
  return new GLTFExporter().parseAsync(root,{binary:true,animations})
}
export function single(mesh){
  const body=mesh.clone(false)
  body.matrix.makeTranslation(...body.geometry.boundingBox.min.toArray().map(n=>-n))
  body.updateMatrixWorld(true)
  const data=new STLExporter().parse(body,{binary:true})
  new Uint8Array(data.buffer,0,80).set(new TextEncoder().encode('V4-001 R03 '+mesh.name+' | vv4k3r | CC BY 4.0 | mm | prototype'))
  return data.buffer
}
export function download(name,data,type){
  const url=URL.createObjectURL(new Blob([data],{type}))
  const a=document.createElement('a')
  a.href=url;a.download='V4-001-R03-'+name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
