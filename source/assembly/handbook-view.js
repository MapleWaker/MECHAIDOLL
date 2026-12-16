import {Box3,Vector3} from 'three'
import {rig} from './render.js'
import {trialProgress} from './sequence.js'
import {crossSections} from './caps.js'
import {fitting,trajectory} from './kinematics.js'

// Draw three views directly from the inspected solids. Only the fitting
// and section are local views. The primary carrier is always identified.
export function catalogue(parts){
  const index=new Map(parts.map(p=>[p.id,p]))
  const paper=document.createElement('canvas')
  const r=rig(document.createElement('canvas'),parts)
  const sections=crossSections(r.meshes,r.renderer)
  const ctx=paper.getContext('2d')
  let W=544,H=440
  paper.width=W;paper.height=H
  r.size(W,H)
  function shot(yaw,pitch,center,span){
    if(!center){
      const bounds=new Box3(),pt=new Vector3()
      r.view(yaw,pitch,160,[0,0,0])
      for(const mesh of r.meshes.values())if(mesh.visible){
        const m=r.camera.matrixWorldInverse.clone().multiply(mesh.matrixWorld)
        const attr=mesh.geometry.attributes.position
        for(let j=0;j<attr.count;j++)bounds.expandByPoint(pt.fromBufferAttribute(attr,j).applyMatrix4(m))
      }
      const s=bounds.getSize(new Vector3())
      center=bounds.getCenter(new Vector3()).applyMatrix4(r.camera.matrixWorld).toArray()
      span=Math.max(s.y,s.x*H/W)*1.13
    }
    r.view(yaw,pitch,span,center)
    r.draw()
    ctx.fillStyle='#ffffff'
    ctx.fillRect(0,0,W,H)
    ctx.drawImage(r.renderer.domElement,0,0)
    const pixels=ctx.getImageData(0,0,W,H).data
    let ink=0
    for(let j=0;j<pixels.length;j+=4)if(Math.min(pixels[j],pixels[j+1],pixels[j+2])<222)ink++
    if(ink<200)throw Error('图册视图缺少可见实体')
    return xyz=>{
      const p=new Vector3(...xyz).project(r.camera)
      return [(p.x+1)*W/2,(1-p.y)*H/2]
    }
  }
  function arrow(at,delta,project,colour){
    const [x,y]=project(at),[u,v]=project(at.map((n,i)=>n+delta[i]))
    if(Math.hypot(x-u,y-v)<9)return
    const theta=Math.atan2(y-v,x-u)
    for(const width of [8,3.8]){
      ctx.beginPath()
      ctx.strokeStyle=width>4?'#ffffffdf':colour
      ctx.lineCap='round';ctx.lineWidth=width
      ctx.setLineDash([10,8])
      ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke()
      ctx.beginPath()
      ctx.setLineDash([])
      for(const d of [-.48,.48]){
        ctx.moveTo(x,y)
        ctx.lineTo(x-15*Math.cos(theta+d),y-15*Math.sin(theta+d))
      }
      ctx.stroke()
    }
  }
  const capture=()=>paper.toDataURL('image/jpeg',.965).split(',')[1]
  return id=>{
    if(id==='cover'){
      W=paper.width=1080;H=paper.height=1610
      r.size(W,H)
      sections.update(null)
      const render=(ids,yaw,pitch)=>{r.place(ids);shot(yaw,pitch);return capture()}
      return [render(new Set(parts.filter(p=>p.kind==='frame').map(p=>p.id)),.32,.13),
        render(null,.39,.16),render(new Set(trialProgress(parts).installed),.49,.21)]
    }
    const p=index.get(id),local=fitting(p,index)
    const [a,b,c]=p.dir,s=p.center[0]<0?-1:1
    const pin=p.id.endsWith('.P')
    sections.update(null)
    r.place(new Set([id]))
    if(!p.parent)shot(.54,.23)
    else if(pin)shot(a*.6+(c?1.02:0),.36)
    else shot(a?-a*1.22:(c>0?Math.PI:0)+s*.41,b?-b*1.03:.31)
    const back=capture()
    const t=local.shaft?.89:.79
    const step=local.at(t)
    r.place(local.ids,{},id,p.parent?t:0,local)
    const project=shot(a?a*.55:s*(c<0?2.11:1.06),b?b*.43:.35)
    if(p.parent){
      const d=trajectory(local.main,step.body)
      for(const site of p.sites)arrow(site.at,d,project,'#e9460b')
      if(local.shaft)arrow(local.shaft.sites[0].at,trajectory(local.shaft,step.pin),project,'#008477')
    }
    const pair=capture()
    if(!p.parent){
      r.place(new Set(parts.filter(p=>p.kind==='frame').map(p=>p.id)))
      shot(.32,.12)
    }else{
      r.place(local.ids,{},id,0,local)
      const {k,sign}=sections.update(p,local)
      const site=p.sites[0]
      const span=site.half?site.half*2.95:site.type==='journal'?17:
        site.type==='rail'?8.2:site.type==='flange'?17.8:site.type==='hex'?7.2:Math.max(6.8,site.depth*4)
      const view=k===0?[sign*1.548,.012]:k===1?[.01,sign*1.545]:[sign<0?Math.PI-.015:.015,.018]
      const dual=site.type==='rail'&&p.sites.length===2
      const origin=dual?site.at.map((v,i)=>(v+p.sites[1].at[i])/2):site.at
      shot(...view,origin,dual?10.1:span)
    }
    return [back,pair,capture()]
  }
}
