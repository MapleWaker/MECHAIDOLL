import spec from './machine.json' with { type: 'json' }
import {T,root,parts,byMod,modules,colors,names} from './kit.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {N8AOPass} from 'n8ao'

export function studio(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.setClearColor(0x000000,0)
  const scale=spec.height/160
  let aspect=1
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-80,80,80,-80,scale,1500*scale)
  scene.add(root)
  const generator=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  scene.environment=generator.fromScene(room,.035).texture
  room.dispose();generator.dispose()
  scene.environmentIntensity=.36
  const fill=new T.HemisphereLight(0xf3f7ff,0xe2ebff,.59)
  scene.add(fill)
  function light(c,i,x,y,z){
    const l=new T.DirectionalLight(c,i)
    l.position.set(x,y,z)
    scene.add(l)
    return l
  }
  const key=light(0xfff7ed,1.59,-4,7,4.5)
  key.position.multiplyScalar(46*scale).y+=80*scale
  key.target.position.y=80*scale
  scene.add(key.target)
  key.castShadow=true
  Object.assign(key.shadow.camera,{top:181*scale,bottom:-181*scale,left:-181*scale,right:181*scale,near:50*scale,far:800*scale})
  key.shadow.normalBias=.19*scale
  key.shadow.bias=-.00024
  key.shadow.radius=4
  key.shadow.intensity=.64
  key.shadow.mapSize.set(2048,2048)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  light(0xdbeaff,.33,5,1,3)
  light(0xfffaf4,.93,2,2,-4)
  light(0xe0e9ff,.3,-3,-2,-3)
  let ao
  try{
    ao=new N8AOPass(scene,camera,800,800)
    ao.renderToScreen=true
    Object.assign(ao.configuration,{aoRadius:8.6*scale,distanceFalloff:1.4,intensity:5.4,aoSamples:20,denoiseRadius:6,denoiseSamples:8,color:new T.Color('#161828'),gammaCorrection:true})
  }catch(e){console.error(e)}
  function size(w,h){
    aspect=w/h
    renderer.setSize(w,h,false)
    if(ao)ao.setSize(w,h)
  }
  function view(yaw,pitch,span,center){
    const vec=new T.Vector3().setFromSphericalCoords(560*scale,Math.PI/2-pitch,yaw)
    camera.position.copy(center).add(vec)
    camera.lookAt(center)
    Object.assign(camera,{left:-span/2*aspect,right:span/2*aspect,bottom:-span/2,top:span/2})
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  function draw(fast=false){
    if(ao&&!fast)ao.render(renderer,null,null,0,false)
    else renderer.render(scene,camera)
  }
  return {scene,camera,renderer,size,view,draw,ao}
}
