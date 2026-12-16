import {canonicalStyleId,defaultStyle} from './profiles.mjs'
import {presetFinishMatches} from './catalog-en.js'
import {t} from './locale.js'

// Preview finishes are local to the workbench. They never enter the paint or style JSON.
const finishes={
  aureon:    {shell:'#e1e8f2', trim:'#9daebf',dark:'#303944',joint:'#403f41',orange:'#d6b375',roughness:.45,metalness:.12,
    eclipse: {shell:'#222835', trim:'#353d4d',dark:'#141a25',joint:'#978262',orange:'#ffe3a2',roughness:.61,metalness:.27}},
  cangxiang: {shell:'#354744', trim:'#233330',dark:'#171d1e',joint:'#967452',orange:'#b83625',roughness:.42,metalness:.74},
  facet:     {shell:'#dadfe5', trim:'#78889d',dark:'#374459',joint:'#222c3c',orange:'#ff6822',roughness:.54,metalness:.09},
  streamline:{shell:'#b4deeb', trim:'#367799',dark:'#164362',joint:'#152e45',orange:'#20c6bf',roughness:.29,metalness:.25},
  glaze:     {shell:'#eeeae0', trim:'#356491',dark:'#224d52',joint:'#bd9554',orange:'#d3a85d',roughness:.16,metalness:.08},
  qingfeng:  {shell:'#659e90', trim:'#c3d4d5',dark:'#1e4646',joint:'#243438',orange:'#b98a52',roughness:.33,metalness:.72}
}

// Scale from the assembled mesh, never from a previous preview or hand-placed marks.
export function previewSettings(profile,original,{spec,styleProfiles},key=profile.id,eclipse=false){
  if(!original?.p||(!eclipse&&key===canonicalStyleId(spec.style||defaultStyle)))return null
  const {head,shoulders,stance}=profile.ranges
  // A fork can keep a preset's finish even after its ID and proportions change.
  const preset=styleProfiles.find(p=>Object.hasOwn(finishes,p.id)&&(p.id===key||presetFinishMatches(p,profile.finish)))
  const base=preset&&finishes[preset.id]
  const finish=eclipse&&base?.eclipse || base
  if(!finish&&!head&&!shoulders&&!stance)return null
  const p=original.p
  const span=(i,axis)=>p[i+1][axis]-p[i][axis]
  const middle=range=>(range[0]+range[1])/2
  // Limit deformation for extreme imported ranges. Report the actual result below.
  const limit=v=>Math.min(1.18,Math.max(.84,v))
  const chin=(p[1][1]-p[3][1])/span(0,1)
  const helmet=span(2,1)/span(0,1)
  const target=head?middle(head):helmet
  // Pivot at the chin. Scaling the helmet also changes the full height, including aerials.
  const headY=head?limit(target*chin/Math.max(.001,helmet-target*(1-chin))):1
  const ratio=shoulders?middle(shoulders)*span(4,0)/span(6,0):1
  const arm=limit(Math.sqrt(ratio))
  const headX=limit(arm/ratio)
  const leg=stance?limit(arm*middle(stance)*span(6,0)/span(8,0)):1
  return {finish,arm,headX,headY,leg,pivot:chin*spec.height}
}

function stylePart(part,source,settings,shell,materials){
  const {arm,headX,headY,leg,pivot,finish}=settings
  const {mod,key}=source
  const x=mod==='head'?headX:mod.startsWith('arm')?arm:mod.startsWith('leg')?leg:1
  part.position.x*=x
  part.scale.x*=x
  if(mod==='head'&&headY!==1){
    part.position.y=pivot+(part.position.y-pivot)*headY
    part.scale.y*=headY
  }
  if(!finish)return
  const role=key===shell?'shell':key==='shade'||key==='white'||key==='steel'?'trim':key
  const material=source.design.material
  if(!finish[role]||['rubber','glass','emitter','crystal','jade','fiber'].includes(material))return
  // Two pieces of the same color may be a painted shell and an exposed bearing.
  const slot=role+'/'+material
  if(!materials.has(slot)){
    const paint=source.paint.clone()
    paint.color.set(finish[role])
    if(['armor','ceramic'].includes(material)||role==='shell'){
      paint.roughness=finish.roughness
      paint.metalness=finish.metalness
      paint.envMapIntensity=finish.metalness>.5?2.26:1
    }
    materials.set(slot,paint)
  }
  for(const mesh of part.children)if(mesh.material===source.paint)mesh.material=materials.get(slot)
}

// Share immutable geometries but keep preview transforms and finishes off the live parts.
export function captureFront({parts,root,st,spec,projectedBox,resize},settings){
  const subject=root.clone(false),materials=new Map(),visible=root.visible
  // Machines use different paint keys for their main armor. Identify it by frontal area.
  const area=p=>p.dims.x*p.dims.y
  const shell=parts.filter(p=>['armor','ceramic','steel'].includes(p.design.material)).sort((a,b)=>area(b)-area(a))[0]?.key
  try{
    for(const source of parts){
      const part=source.clone()
      part.mod=source.mod;part.label=source.label
      part.position.copy(source.rest);part.visible=true
      if(settings)stylePart(part,source,settings,shell,materials)
      subject.add(part)
    }
    root.visible=false
    st.scene.add(subject)
    const {size,center}=projectedBox(subject,0,0)
    const h=1200,w=Math.max(900,Math.round(h*size.x/size.y))
    const span=size.y*1.1,k=h/span
    st.size(w,h);st.view(0,0,span,center);st.draw()
    const src=st.renderer.domElement.toDataURL()
    const p=frontPoints(subject.children,center,w,h,k)
    return {name:spec.id+' '+t(spec.name,spec.latin),src,p,auto:!!p}
  }finally{
    st.scene.remove(subject)
    root.visible=visible
    for(const material of materials.values())material.dispose()
    resize()
  }
}

// Use the same ten mesh extrema for hangar projections and live paint previews.
export function frontPoints(parts,center,w,h,k){
  const groups=[[],[],[],[],[]]
  for(const p of parts){
    const matches=[0]
    if(p.mod==='head'&&!/天线|触须|颈圈|通讯杆/.test(p.label))matches.push(1,2)
    if(p.mod.startsWith('arm')&&p.label.includes('肩'))matches.push(3)
    if(p.mod.startsWith('leg')&&/足|脚|靴|鞋|前掌|后跟|履带/.test(p.label))matches.push(4)
    for(const mesh of p.children){
      const pos=mesh.geometry.getAttribute('position')
      const v=center.clone()
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).sub(center)
        const x=w/2+k*v.x,y=h/2-k*v.y
        for(const j of matches){
          const g=groups[j],value=j<2?y:x
          if(!g[0]||value<g[0][j<2?1:0])g[0]=[x,y]
          if(!g[1]||value>g[1][j<2?1:0])g[1]=[x,y]
        }
      }
    }
  }
  const auto=groups.every((g,j)=>g.length===2&&g[1][j<2?1:0]>g[0][j<2?1:0])
  return auto?groups.flat():null
}
