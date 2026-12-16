import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {N8AOPass} from 'n8ao'
import {surface} from '../src/materials.js'
import {palette} from './palette.js'
import {transforms,trajectory} from './kinematics.js'

function material(key){
  const [finish,color]=palette[key]
  const m=surface(finish,color)
  m.name=key
  if(key==='smoke')Object.assign(m,{transparent:true,opacity:.21,depthWrite:false})
  if(key==='aqua')m.emissiveIntensity=1.24
  return m
}
function decode(base64,Type){
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(base64):Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
  return new Type(bytes.buffer)
}
export function geometry(p){
  const src=decode(p.data,Float32Array),n=src.length/6
  const positions=new Float32Array(3*n),normals=new Float32Array(3*n)
  for(let j=0;j<n;j++){
    for(let k=0;k<3;k++){
      positions[j*3+k]=src[j*6+k]
      normals[j*3+k]=src[j*6+3+k]
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(positions,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  g.setIndex(new T.BufferAttribute(decode(p.indices,Uint16Array),1))
  let offset=0
  for(const [k,entry] of p.faces.entries()){
    g.addGroup(offset,entry[1],k)
    offset+=entry[1]
  }
  g.computeBoundingBox()
  return g
}
export function buildMeshes(parts){
  const materials=Object.fromEntries(Object.keys(palette).map(k=>[k,material(k)]))
  return new Map(parts.map(p=>{
    const mesh=new T.Mesh(geometry(p),p.faces.map(([k])=>materials[k]))
    mesh.userData={id:p.id,group:p.group,name:p.name,mount:p.parent,finish:p.finish}
    mesh.name=p.id
    mesh.castShadow=p.finish!=='smoke'
    mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    return [p.id,mesh]
  }))
}
export function rig(canvas,parts,{quality=true}={}){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
  renderer.setClearColor(0x000000,0)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-100,100,100,-100,.3,1300)
  const generator=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  const env=generator.fromScene(room,.025)
  scene.environment=env.texture
  room.dispose();generator.dispose()
  scene.environmentIntensity=.31
  scene.add(new T.HemisphereLight(0xfffbf5,0xe7ecff,.37))
  const addLight=(color,power,x,y,z)=>{
    const l=new T.DirectionalLight(color,power)
    l.position.set(x*50,80+y*50,z*50)
    l.target.position.set(0,80,0)
    scene.add(l,l.target)
    return l
  }
  const key=addLight(0xfff9f2,1.28,-4,7,4.7)
  key.castShadow=quality
  Object.assign(key.shadow.camera,{top:115,bottom:-115,left:-115,right:115,near:235,far:780})
  key.shadow.normalBias=.07
  key.shadow.bias=-.000095
  key.shadow.radius=3
  key.shadow.intensity=.63
  key.shadow.mapSize.set(2048,2048)
  renderer.shadowMap.enabled=quality
  renderer.shadowMap.type=T.PCFShadowMap
  addLight(0xcfe6ff,.43,4,2,4)
  addLight(0xe5eeff,.79,3,3,-5)
  addLight(0xffead8,.28,-3,-2,-4)
  const meshes=buildMeshes(parts)
  scene.add(...meshes.values())
  let ao
  if(quality){
    ao=new N8AOPass(scene,camera,128,128)
    ao.renderToScreen=true
    Object.assign(ao.configuration,{aoRadius:4.22,distanceFalloff:1.31,intensity:5.14,aoSamples:18,denoiseRadius:5,denoiseSamples:8,color:new T.Color('#101a26'),gammaCorrection:true})
  }
  function size(w,h){
    renderer.setSize(w,h,false)
    ao?.setSize(w,h)
  }
  function view(yaw=.43,pitch=.16,span=179,center=[0,79,0]){
    const eye=new T.Vector3().setFromSphericalCoords(550,Math.PI/2-pitch,yaw)
    const target=new T.Vector3(...center)
    camera.position.copy(eye).add(target)
    camera.lookAt(target)
    const right=span*canvas.width/canvas.height/2
    Object.assign(camera,{top:span/2,bottom:-span/2,right,left:-right})
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function place(installed,angles={},focus='',displacement=0,local=null){
    const matrix=transforms(parts,angles),step=local?.at(displacement)
    for(const p of parts){
      const m=meshes.get(p.id)
      m.visible=!installed||installed.has(p.id)
      m.matrix.copy(matrix.get(p.id))
      if(focus===p.id&&displacement)m.matrix.setPosition(...trajectory(local?.main||p,step?.body??displacement))
      if(local?.shaft?.id===p.id)m.matrix.setPosition(...trajectory(local.shaft,step.pin))
      m.matrixWorldNeedsUpdate=true
    }
    scene.updateMatrixWorld(true)
  }
  function draw(fast=false){
    if(ao&&!fast)ao.render(renderer,null,null,0,false)
    else renderer.render(scene,camera)
  }
  return {renderer,camera,scene,meshes,size,view,draw,place,ao}
}
