import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {rig} from './render.js'
import {crossSections} from './caps.js'
import {camSection,camState,skirtFor} from './cam.js'
import {trajectory,fitting} from './kinematics.js'
import {t} from '../templates/locale.js'
import {label} from './labels.js'

const vec=p=>new T.Vector3(...p)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function viewer(container,parts,callbacks){
  const get=s=>container.querySelector(s)
  const stage=get('.r-stage'),canvas=get('#r-model'),mini=get('#r-mini')
  const {scene,camera,renderer,meshes,place,draw,size}=rig(canvas,parts)
  const sections=crossSections(meshes,renderer)
  const controls=new OrbitControls(camera,canvas)
  controls.enableDamping=false
  controls.rotateSpeed=.8
  controls.zoomSpeed=1.05
  controls.minZoom=.16;controls.maxZoom=8
  controls.minPolarAngle=.05;controls.maxPolarAngle=Math.PI-.05
  renderer.localClippingEnabled=true
  const ray=new T.Raycaster()
  const index=new Map(parts.map(p=>[p.id,p]))
  const marker=new T.Group()
  marker.renderOrder=5
  scene.add(marker)
  const wire=new T.LineDashedMaterial({color:0xff671f,dashSize:.85,gapSize:.47,depthTest:false,transparent:true,opacity:.9})
  const dot=new T.MeshBasicMaterial({color:0xff661c,depthTest:false,transparent:true,opacity:.92})
  const orb=new T.SphereGeometry(.41,12,8)
  const ghostMaterial=new T.MeshBasicMaterial({color:0xe96227,transparent:true,opacity:.18,depthWrite:false})
  const ghost=new T.Mesh(new T.BufferGeometry(),ghostMaterial)
  ghost.visible=false
  scene.add(ghost)
  let W=0,H=0,mode='assemble',current,local=null,selected,selectedPart,amount=0,showDock=false
  let centre=[0,80,0],span=178,fitWidth=120,timer,request=0,lastMove=0,snapping=false
  let miniYaw=.67,miniPitch=.28,miniDirty=true,tap,drag,angles={}
  let installState=null,section=false,follower=null,sampleView=false
  const zoom=()=>Math.min(W/fitWidth,H/span)
  function position(yaw,pitch){
    const m=vec(centre)
    controls.target.copy(m)
    camera.position.setFromSphericalCoords(550,Math.PI/2-pitch,yaw).add(m)
    camera.zoom=1
    camera.lookAt(m)
    controls.update()
    projection()
  }
  function projection(){
    if(!W||!H)return
    const h=H/zoom()/2,w=W/zoom()/2
    Object.assign(camera,{left:-w,right:w,top:h,bottom:-h})
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    schedule()
  }
  function resize(){
    W=stage.clientWidth;H=stage.clientHeight
    if(!W||!H)return
    const ratio=Math.min(2.25,Math.max(1.2,Math.sqrt(2360000/(W*H))))
    size(Math.round(W*ratio),Math.round(H*ratio))
    miniDirty=true
    projection()
  }
  function schedule(fast=false){
    if(fast)lastMove=performance.now()
    if(!request)request=requestAnimationFrame(render)
  }
  function project(pt){
    const v=pt.clone().project(camera)
    return [(v.x+1)*W/2,(1-v.y)*H/2]
  }
  const labels=get('.r-leader')
  const anchors=get('#r-anchors')
  let targets=[]
  const siteButtons=new Map()
  function mountingPoints(fast){
    anchors.hidden=fast||snapping||!targets.length
    if(anchors.hidden)return
    const towards=camera.getWorldDirection(new T.Vector3()).negate()
    const surfaces=[...meshes.values()].filter(m=>m.visible)
    const used=[]
    for(const b of siteButtons.values())b.hidden=true
    for(const p of targets){
      const axis=vec(p.dir)
      if(axis.dot(towards)<.07)continue
      for(const s of p.sites){
        const point=vec(s.at)
        if(s.type==='pin')point.addScaledVector(axis,s.half)
        const [x,y]=project(point)
        if(x<13||x>W-13||y<15||y>H-15||used.some(([u,v])=>Math.hypot(x-u,y-v)<19))continue
        ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},camera)
        const first=ray.intersectObjects(surfaces,false)[0]
        if(first&&first.distance<ray.ray.origin.distanceTo(point)-1.7)continue
        if(!siteButtons.has(p.id)){
          const b=document.createElement('button')
          b.dataset.pick=p.id
          b.dataset.label=p.id+'  '+label(p.name)
          b.setAttribute('aria-label',t('选取 '+b.dataset.label+' 的安装位','Select mount for '+b.dataset.label))
          anchors.append(b)
          siteButtons.set(p.id,b)
        }
        const b=siteButtons.get(p.id)
        b.hidden=false
        b.style.left=x+'px';b.style.top=y+'px'
        b.style.setProperty('--label-x',clamp(x,94,W-94)-x+'px')
        used.push([x,y])
        break
      }
    }
  }
  const overlay=get('#r-support')
  let supportData=null
  function displaySupport(){
    const b=supportData
    if(!b||mode!=='exercise'){overlay.setAttribute('hidden','');return}
    overlay.removeAttribute('hidden')
    overlay.setAttribute('viewBox','0 0 '+W+' '+H)
    const [x,,z]=b.centre
    const dot=project(vec(b.centre)),foot=project(vec([x,b.lowest,z]))
    const points=b.support.map(([a,c])=>project(vec([a,b.lowest,c])))
    overlay.classList.toggle('warn',!(b.tip>0))
    overlay.querySelector('polygon').setAttribute('points',points.map(v=>v.join(',')).join(' '))
    overlay.querySelector('path').setAttribute('d','M'+dot.join(' ')+' L'+foot.join(' '))
    ;[dot,foot].forEach(([x,y],i)=>{
      const circle=overlay.querySelectorAll('circle')[i]
      circle.setAttribute('cx',x)
      circle.setAttribute('cy',y)
    })
  }
  function updateLabels(){
    labels.hidden=true
    const base=get('.r-base')
    const [u,v]=project(new T.Vector3(0,-.4,1))
    const raise=(camera.position.y-controls.target.y)/camera.position.distanceTo(controls.target)
    const scale=camera.zoom*zoom()
    base.hidden=mode==='inspect'||Boolean(follower)||raise<=0||!installState?.has('G09')||!installState?.has('H09')||mode==='exercise'&&Math.abs(angles['G02.T']||angles['H02.T']||angles.G07||angles.H07||0)>1
    if(!base.hidden)Object.assign(base.style,{left:u+'px',top:v+'px',width:121*scale+'px',height:121*scale*raise+'px'})
    const pin=get('#r-contact')
    pin.hidden=!follower
    if(follower){
      const state=camState(selectedPart.id,angles[selectedPart.id]||0,angles[follower.panel]||0)
      const [cx,cy]=project(vec(state.point))
      pin.hidden=cx<6||cy<6||cx>W-6||cy>H-6
      pin.style.left=cx+'px';pin.style.top=cy+'px'
      pin.classList.toggle('on',state.engaged)
    }
    if(section||mode==='exercise'||!selectedPart||!selected.visible||snapping||W<370||camera.zoom>2.6)return
    const mid=vec(selectedPart.center).applyMatrix4(selected.matrixWorld)
    let [x,y]=project(mid)
    if(y>H-26||y<29||x<10||x>W-10)return
    const right=x>W*.55||mode==='inspect'&&x>W/2
    const side=right?1:-1,space=right?W-x:x
    if(space<117||mode==='inspect'&&W<520)return
    const dx=side*Math.min(114,space-105)
    const dy=y<H*.4?42:-42
    const tx=x+dx,ty=clamp(y+dy,51,H-30)
    if(tx<154&&ty<95||tx>W-152&&ty<62)return
    // Do not point through opaque armour at a hidden internal part.
    if(mode==='assemble'&&amount===0){
      const hit=hitAt(x,y)
      if(hit!==selectedPart.id)return
    }
    labels.hidden=false
    get('.r-leader svg').setAttribute('viewBox','0 0 '+W+' '+H)
    get('.r-leader path').setAttribute('d','M'+x+' '+y+' L'+(tx-14*side)+' '+ty+' H'+tx)
    get('.r-leader circle').setAttribute('cx',x)
    get('.r-leader circle').setAttribute('cy',y)
    const tag=get('.r-leader b')
    tag.textContent=selectedPart.id
    tag.style.left=(right?tx:tx-tag.offsetWidth)+'px'
    tag.style.top=ty+'px'
  }
  const thumbScene=new T.Scene()
  thumbScene.environment=scene.environment;thumbScene.environmentIntensity=.38
  for(const l of scene.children.filter(o=>o.isLight)){
    const a=l.clone()
    if(a.target){a.position.sub(a.target.position);a.target.position.setScalar(0)}
    a.castShadow=false
    thumbScene.add(a)
  }
  const thumb=new T.Mesh(),preview=new T.OrthographicCamera(-1,1,1,-1,.1,520)
  thumbScene.add(thumb)
  function drawMini(){
    if(!selected||!mini.getBoundingClientRect().width)return
    const width=Math.min(560,canvas.width),height=Math.min(canvas.height,Math.floor(width*.55))
    mini.width=width;mini.height=height
    thumb.material=selected.material
    thumb.geometry=selected.geometry
    thumb.position.copy(vec(selectedPart.center)).negate()
    preview.position.setFromSphericalCoords(235,Math.PI/2-miniPitch,miniYaw)
    preview.lookAt(0,0,0)
    preview.updateMatrixWorld();thumb.updateMatrixWorld()
    const m=new T.Matrix4().multiplyMatrices(preview.matrixWorldInverse,thumb.matrixWorld)
    const box=thumb.geometry.boundingBox.clone().applyMatrix4(m),s=box.getSize(new T.Vector3())
    const h=Math.max(s.y,s.x*height/width)*.55
    preview.left=-h*width/height;preview.right=-preview.left
    preview.bottom=-h;preview.top=h;preview.updateProjectionMatrix()
    renderer.setViewport(0,0,width,height)
    const previous=renderer.clippingPlanes
    renderer.clippingPlanes=[]
    renderer.render(thumbScene,preview)
    renderer.clippingPlanes=previous
    mini.getContext('2d').drawImage(canvas,0,canvas.height-height,width,height,0,0,width,height)
    renderer.setViewport(0,0,canvas.width,canvas.height)
    miniDirty=false
  }
  function render(){
    request=0
    const fast=performance.now()-lastMove<125
    if(miniDirty)drawMini()
    draw(fast)
    updateLabels()
    displaySupport()
    mountingPoints(fast)
    clearTimeout(timer)
    if(fast)timer=setTimeout(()=>schedule(),142)
  }
  function hitAt(x,y){
    ray.setFromCamera({x:x/W*2-1,y:1-2*y/H},camera)
    const visible=[...meshes.values()].filter(m=>m.visible)
    return ray.intersectObjects(visible,false).find(h=>!section||section.plane.distanceToPoint(h.point)>=0)?.object.userData.id
  }
  function updatePath(){
    for(const m of marker.children)if(m.isLine)m.geometry.dispose()
    marker.clear()
    ghost.visible=showDock&&!section&&amount>.025&&!local
    if(!showDock||section||amount<.005)return
    ghost.geometry=selected.geometry
    const guide=(part,position)=>{
      const d=vec(trajectory(part,position))
      for(const {at} of part.sites){
        const path=[vec(at)]
        if(part.exit&&Math.abs(d.dot(vec(part.exit)))>.001)path.push(vec(at).add(vec(part.path[0])))
        path.push(vec(at).add(d))
        const line=new T.Line(new T.BufferGeometry().setFromPoints(path),wire)
        line.computeLineDistances();line.renderOrder=5
        const dotA=new T.Mesh(orb,dot)
        dotA.position.copy(path[0]);dotA.renderOrder=6
        marker.add(line,dotA)
      }
    }
    if(local){
      const {body,pin}=local.at(amount)
      if(body)guide(local.main,body)
      if(pin)guide(local.shaft,pin)
    }else guide(selectedPart,amount)
  }
  function set({part,sample=false,targets:available=[],mode:next,installed,pose={},t=0,guide=false,fast=false,reset=false,clip=false}){
    const changed=part!==selectedPart,switched=mode!==next||sample!==sampleView
    sampleView=sample
    mode=next
    targets=available
    selectedPart=part;selected=meshes.get(part.id)
    if(changed||switched){
      const side=part.center[0]<-1?-1:1
      miniYaw=(part.dir[0]?part.dir[0]*1.14:side*.64+(part.dir[2]<0?Math.PI:0))
      miniPitch=.28
      if(mode==='inspect'&&part.parent){
        miniYaw=part.dir[2]?side*.27+(part.dir[2]>0?Math.PI:0):miniYaw+Math.PI
        miniPitch=part.dir[1]?-part.dir[1]*.89:.32
      }
      miniDirty=true
      local=mode==='inspect'?fitting(part,index):null
    }
    angles=pose;amount=t;installState=installed
    showDock=guide
    follower=clip&&mode==='exercise'&&skirtFor(part.id)?camSection(part.id):null
    current=new Set(follower?.ids||local?.ids||installed)
    if(guide||t>0)current.add(part.id)
    place(current,pose,part.id,t,local)
    const wasCut=Boolean(section)
    section=sections.update(clip&&(local||follower)?part:null,follower||local)
    updatePath()
    if(reset||switched||changed&&(local||follower)||Boolean(section)!==wasCut)fit()
    schedule(fast)
  }
  function fit(name='iso'){
    const d=selectedPart.dir,s=selectedPart.center[0]<-1?-1:1
    const a=d[0]?d[0]*.67:s*(d[2]<0?2.04:1.11)
    let iso=local?[a,d[1]?d[1]*.46:.33]:[.41,.163]
    if(local){
      const b=new T.Box3()
      for(const id of local.ids)b.union(meshes.get(id).geometry.boundingBox)
      for(const p of [local.main,local.shaft].filter(Boolean)){
        b.union(meshes.get(p.id).geometry.boundingBox.clone().translate(vec(p.path[0])))
      }
      const dims=b.getSize(new T.Vector3())
      centre=b.getCenter(new T.Vector3()).toArray()
      fitWidth=Math.hypot(dims.x,dims.z)*1.095
      span=Math.max(dims.y*1.33,fitWidth*.77)
      if(section){
        const {k,sign}=section
        centre=selectedPart.sites[0]?.at||selectedPart.center
        fitWidth=selectedPart.sites.length?Math.max(19,Math.min(37,(selectedPart.sites[0]?.half||3)*6)):fitWidth
        span=fitWidth*.92
        const rail=selectedPart.sites[0]?.type==='rail'
        if(rail){
          if(selectedPart.sites.length===2)centre=centre.map((v,i)=>(v+selectedPart.sites[1].at[i])/2)
          fitWidth=selectedPart.sites.length===2?15.5:11.5
          span=fitWidth*.79
        }
        iso=k===0?[sign*1.39,.1]:k===1?[.08,sign*(rail?1.51:1.33)]:[sign<0?Math.PI-.14:.14,rail?.055:.12]
      }
    }else if(follower){
      centre=[follower.cut,55,8.6]
      fitWidth=47;span=53
      iso=[follower.sign*Math.PI/2,0]
    }else if(sampleView){
      centre=[10,74,1];fitWidth=85;span=84
    }else{
      centre=[0,80,1]
      fitWidth=121
      span=mode==='exercise'?186:175
    }
    const preset={front:[0,0],back:[Math.PI,0],side:[(follower?.sign||1)*Math.PI/2,0],top:[0,1.566],iso}
    position(...(preset[name]||iso))
  }
  function detailZoom(){
    const mid=vec(selectedPart.center).applyMatrix4(selected.matrixWorld)
    camera.position.add(mid.clone().sub(controls.target))
    controls.target.copy(mid)
    camera.zoom=clamp(Math.min(W,H)/(zoom()*Math.max(32,...selectedPart.metric.size.map(n=>n*1.8))),1,6)
    controls.update();projection()
  }
  const xy=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||snapping)return
    if(tap){tap=null;return}
    const [x,y]=xy(e)
    const id=hitAt(x,y)
    if(id&&(id===selectedPart.id||id===local?.shaft?.id)&&showDock&&amount>0){
      controls.enabled=false
      canvas.setPointerCapture(e.pointerId)
      drag={x,y,t:amount,id:e.pointerId,shaft:id===local?.shaft?.id}
      return
    }
    tap={x,y,id,pointer:e.pointerId}
  },true)
  canvas.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const [x,y]=xy(e)
    const p=drag.shaft?local.shaft:local?.main||selectedPart,m=vec(p.center)
    const offset=value=>vec(trajectory(p,local?local.at(value)[drag.shaft?'pin':'body']:value))
    const start=project(m.clone().add(offset(drag.t)))
    let distance=Infinity,t=drag.t
    const first=local?.shaft&&!drag.shaft?38:0,last=drag.shaft?38:100
    for(let i=first;i<=last;i++){
      const [u,v]=project(m.clone().add(offset(i/100)))
      const delta=Math.hypot(u-start[0]-x+drag.x,v-start[1]-y+drag.y)
      if(delta<distance){distance=delta;t=i/100}
    }
    callbacks.drag(t,false)
  })
  canvas.addEventListener('pointerup',e=>{
    if(drag&&drag.id===e.pointerId){
      controls.enabled=true
      drag=null
      callbacks.drag(amount,true)
    }else if(tap&&tap.pointer===e.pointerId){
      const [x,y]=xy(e)
      if(tap.id&&Math.hypot(tap.x-x,tap.y-y)<5&&mode!=='inspect'&&!follower)callbacks.pick(tap.id)
    }
    tap=null
  })
  canvas.addEventListener('pointercancel',()=>{controls.enabled=true;tap=drag=null})
  canvas.addEventListener('dblclick',()=>{if(selected?.visible)detailZoom()})
  let grab
  mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);grab=[e.clientX,e.clientY]}
  mini.onpointermove=e=>{
    if(!grab)return
    miniYaw-=(e.clientX-grab[0])*.017
    miniPitch=clamp(miniPitch+(e.clientY-grab[1])*.017,-1.53,1.53)
    grab=[e.clientX,e.clientY];miniDirty=true;schedule(true)
  }
  mini.onlostpointercapture=()=>{grab=null}
  controls.addEventListener('change',()=>schedule(true))
  controls.addEventListener('start',()=>{snapping=true})
  controls.addEventListener('end',()=>{snapping=false;schedule()})
  new ResizeObserver(resize).observe(stage)
  new ResizeObserver(()=>{miniDirty=true;schedule()}).observe(mini)
  resize()
  return {set,fit,detailZoom,meshes,support(value){supportData=value},flip(){miniYaw+=Math.PI;miniDirty=true;schedule()},magnify(f){camera.zoom=clamp(camera.zoom*f,.16,8);projection()}}
}
