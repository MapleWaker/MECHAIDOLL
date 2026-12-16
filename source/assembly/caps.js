import {CanvasTexture,DoubleSide,Mesh,MeshBasicMaterial,RepeatWrapping,SRGBColorSpace} from 'three'
import {sectionGeometry,sectionPlane,axisPlane,padSection} from './section.js'

function hatch(base,stripe,reverse){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=base;ctx.fillRect(0,0,96,96)
  ctx.beginPath()
  for(let i=-1;i<3;i++){
    ctx.moveTo(0,96*i)
    ctx.lineTo(96,96*(i+(reverse?-1:1)))
  }
  ctx.strokeStyle=stripe;ctx.lineWidth=4;ctx.stroke()
  const map=new CanvasTexture(canvas)
  map.wrapS=map.wrapT=RepeatWrapping
  map.colorSpace=SRGBColorSpace
  map.repeat.set(.82,.82)
  return new MeshBasicMaterial({map,side:DoubleSide,toneMapped:false})
}
export function crossSections(meshes,renderer){
  const carrier=hatch('#667886','#42586a',false)
  const armour=hatch('#ffac70','#cf642c',true)
  const steel=hatch('#f8f4eb','#90857a',false)
  const pad=hatch('#92d8ca','#2d9787',true)
  const friction=hatch('#3bdec1','#136b60',true)
  friction.polygonOffset=true;friction.polygonOffsetFactor=-1;friction.polygonOffsetUnits=-2
  const caps=[]
  let subject,plane
  function reset(){
    renderer.clippingPlanes=[]
    for(const mesh of caps){mesh.removeFromParent();mesh.geometry.dispose()}
    caps.length=0
    subject=plane=null
  }
  function update(p,local){
    const track=p?.sites[0]?.type==='rail'
    const key=track?p.id+'-'+meshes.get(p.id).matrixWorld.elements.slice(12,15).join('/'):
      local?.panel?'cam-'+local.panel:p
    if(key===subject)return plane
    reset()
    if(p){
      plane=local.panel?axisPlane(0,local.cut,local.sign):sectionPlane(p,local.shaft)
      subject=key
      renderer.clippingPlanes=[plane.plane]
      for(const id of local.ids){
        const mesh=meshes.get(id)
        // A rail moves through its transverse cut. Slice in the moving
        // solid's coordinates and let the mesh carry the cap back to world.
        const section=track?{...plane,cut:plane.cut-mesh.matrixWorld.elements[12+plane.k]}:plane
        const geometry=sectionGeometry(mesh.geometry,section)
        if(!geometry.attributes.position.count){geometry.dispose();continue}
        const hat=new Mesh(geometry,id.endsWith('.P')?steel:id===local.pad?pad:id===(local.panel||p.id)?armour:carrier)
        mesh.add(hat)
        caps.push(hat)
      }
      if(p.joint?.brake&&!local.panel){
        const band=new Mesh(padSection(p,plane),friction)
        meshes.get(p.parent).add(band)
        caps.push(band)
      }
    }
    return plane
  }
  return {update}
}
