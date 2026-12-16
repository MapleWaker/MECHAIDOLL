import spec from './machine.json' with { type: 'json' }
import {T,root,parts,byMod,modules,colors,names} from './kit.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {N8AOPass} from 'n8ao'
import {paintSurface} from './materials.js'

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
  scene.environmentIntensity=.275
  const fill=new T.HemisphereLight(0xf3f7ff,0xe2ebff,.34)
  scene.add(fill)
  function light(c,i,x,y,z){
    const l=new T.DirectionalLight(c,i)
    l.position.set(x,y,z)
    scene.add(l)
    return l
  }
  const key=light(0xfff9f1,1.32,-4,7,4.5)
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
  light(0xdbeaff,.29,5,1,3)
  light(0xdce9ff,.73,2,2,-4)
  light(0xe0e9ff,.14,-3,-2,-3)
  let ao
  try{
    ao=new N8AOPass(scene,camera,800,800)
    ao.renderToScreen=true
    Object.assign(ao.configuration,{aoRadius:8.6*scale,distanceFalloff:1.4,intensity:4.4,aoSamples:20,denoiseRadius:6,denoiseSamples:8,color:new T.Color('#161828'),gammaCorrection:true})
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

// One small render for all finish options, using the bench's lights and HDR environment.
export function finishPreview({scene,renderer},buttons){
  const stage=new T.Scene(),n=buttons.length
  stage.environment=scene.environment
  stage.environmentIntensity=scene.environmentIntensity
  for(const light of scene.children.filter(node=>node.isLight)){
    const copy=light.clone()
    if(copy.target){
      copy.position.sub(copy.target.position)
      copy.target.position.setScalar(0)
    }
    copy.castShadow=false
    stage.add(copy)
  }
  const camera=new T.OrthographicCamera(-n,n,1,-1,.1,10)
  camera.position.z=4
  const ball=new T.SphereGeometry(.95,48,32)
  const samples=buttons.map((button,i)=>{
    const mesh=new T.Mesh(ball,null)
    mesh.position.x=i*2+1-n
    stage.add(mesh)
    return {mesh,finish:button.dataset.finish,canvas:button.querySelector('canvas')}
  })
  return part=>{
    for(const {mesh,finish} of samples){
      if(mesh.material?.type!==part.paint.type){
        mesh.material?.dispose()
        mesh.material=part.paint.clone()
      }else mesh.material.copy(part.paint)
      paintSurface(mesh.material,part.factory,part.paint.color,finish)
    }
    const source=renderer.domElement,size=Math.min(samples[0].canvas.width,Math.floor(source.width/n),source.height)
    renderer.setViewport(0,0,n*size,size)
    renderer.render(stage,camera)
    for(const [i,{canvas}] of samples.entries()){
      const ctx=canvas.getContext('2d')
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(source,i*size,source.height-size,size,size,0,0,canvas.width,canvas.height)
    }
    renderer.setViewport(0,0,source.width,source.height)
  }
}
