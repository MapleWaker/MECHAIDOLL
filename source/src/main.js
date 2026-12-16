import spec from './machine.json' with { type: 'json' }
import {draft} from './detail.js'
import {T,root,parts,byMod,modules,colors,names} from './kit.js'
import {setup,refs,glb,csv,projectedBox} from './model.js'
import offsets from './layout.json' with { type: 'json' }
import {studio,finishPreview} from './studio.js'
import {materials,paintSurface,loadPaint,savePaint} from './materials.js'
import {motionPlayer} from './motion/player.js'
import {imgs,icons,sheet,concept,styleProfiles,designTemplate,worldProfiles,machineWorld} from './embedded.js'
import {recentMachineKey} from '../templates/navigation.js'
import {mountStylePanel} from '../templates/style-panel.js'
import {en,t,localURL} from '../templates/locale.js'
import {workbenchLanguage} from '../templates/workbench-en.js'
import {term,partText} from '../templates/parts-en.js'
workbenchLanguage(spec)
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const on=(q,f)=>$(q).onclick=f
const canvas=$('#model'),stage=$('#stage'),range=$('#range')
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
const small=()=>matchMedia('(max-width:675px)').matches
const narrow=()=>matchMedia('(max-width:930px),(max-height:585px)').matches
const msg=(str)=>{let t=$('#toast');t.textContent=str;t.classList.add('show');clearTimeout(t.timer);t.timer=setTimeout(()=>t.classList.remove('show'),1900)}
setup(offsets)
// 宽翼机体转身时翼尖会扫过背包后方。按装配态绕竖轴的半径留出空间，
// 避免每帧跟随摆臂、步态或转身改变缩放比例。
const wide=parts.some(p=>Math.abs(p.rest.x)+p.dims.x/2>spec.height/2)
const turnSpan=wide?2*Math.max(...parts.map(p=>Math.hypot(
  Math.abs(p.rest.x)+p.dims.x/2, Math.abs(p.rest.z)+p.dims.z/2
))):0
let st
try{st=studio(canvas)}catch(e){
 const fail=document.createElement('div')
 fail.style='position:absolute;inset:12% 3% 20%;text-align:center'
 fail.innerHTML='<img style="object-fit:contain;width:100%;height:91%" src="'+imgs.iso+'"><p>'+t('当前浏览器无法启动 WebGL 2。请开启硬件加速或换用新版浏览器。','WebGL 2 is unavailable. Enable hardware acceleration or try a newer browser.')+'</p>'
 stage.append(fail)
 throw e
}
const eye=icons.eye,offEye=icons['eye-off']
const frame={iso:[.48,.25],front:[0,0],side:[Math.PI/2,0],back:[Math.PI,0],top:[0,Math.PI/2-.0001]}
const dims=pt=>pt.dims.toArray().map(n=>n.toFixed(2)).join(' × ')+' mm'
const V=T.Vector3
let W=0,H=0,dpr=2,yaw=.48,pitch=.21,zoom=1,amount=0,shiftX=0,shiftY=0
let hidden=new Set(),opened='',current=refs[spec.selection]||parts[0],isolated=false,sync=false,spinning=false
let refreshMini=true,drawID=0,lastSpin=0,lastMove=0,tween=0
let hoverPart=undefined,worldHeight,dockBottom=0,titleBottom=0
let player,workbench,dragJoint,flight
const ray=new T.Raycaster()
const hitList=[]
for(let p of parts)p.children.forEach(c=>hitList.push(c))
function applyVisible(){
 for(let p of parts)p.visible=workbench?true:isolated?p===current:!hidden.has(p)
}
function updateParts(t){
 amount=t
 for(let p of parts)p.position.copy(p.rest).addScaledVector(p.displace,t)
 const str=Math.round(t*100)
 range.value=str
 range.style.setProperty('--value',str+'%')
 $('#percent').value=str+'%'
 $('#assemble').setAttribute('aria-pressed',!workbench&&t<=0)
 $('#explode').setAttribute('aria-pressed',!workbench&&t>0)
}
function viewCenter(){
 let c=new V(0,80+14*amount,0)
 const top=Math.max(23,H*.047,wide&&!isolated?titleBottom:0),bot=dockBottom+Math.max(17,.031*H)
 const fitH=Math.max(100,H-top-bot)
 let span=Math.max((168+217*amount)/fitH,(119+202*amount)/(W*.945))
 if(workbench){
   c.set(0,spec.height*.55+player.shake,0)
   span=spec.height*Math.max(1.225/fitH,1/W)
   if(wide){
     const vertical=spec.height*1.225*Math.cos(pitch)+turnSpan*Math.abs(Math.sin(pitch))
     span=Math.max(span,turnSpan/(W*.93),vertical/fitH)
   }
 }else if(isolated){
   c.copy(current.position)
   let m=Math.max(...current.dims.toArray())
   span=Math.max(m*1.59/fitH,m*1.48/W)
 }else if(spec.framing!=='original'){
   const box=projectedBox(root,yaw,pitch)
   if(box.size.y>0){
     c.copy(box.center)
     span=Math.max(box.size.y*1.08/fitH,box.size.x/(W*.9))
   }else span=spec.height/fitH
 }else if(Math.abs(pitch)>1.17){
   span=Math.max((119+225*amount)/fitH,(119+202*amount)/(W*.91))
 }
 worldHeight=span*H/zoom
 let right=new V(Math.cos(yaw),0,-Math.sin(yaw))
 let up=new V(-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch))

 const moveY=(top-bot)/2+shiftY
 c.addScaledVector(right,-shiftX*span/zoom).addScaledVector(up,moveY*span/zoom)
 st.view(yaw,pitch,worldHeight,c)
}
function resize(){
 if(flight?.active)return
 W=stage.clientWidth;H=stage.clientHeight
 if(!W||!H)return
 if(spec.framing!=='original'){
   const hero=$('.hero')
   hero.style.transformOrigin='top left'
   hero.style.transform='scale('+Math.min(1,W*.255/Math.max(1,hero.offsetWidth))+')'
 }
 if(wide)titleBottom=Math.min(H*.22,$('.hero').getBoundingClientRect().bottom-stage.getBoundingClientRect().top+8)
 dpr=Math.min(2.45,Math.max(1.25,Math.sqrt(3240000/(W*H))))
 if(workbench)dpr=Math.min(dpr,1.6,Math.sqrt(1550000/(W*H)))
 st.size(Math.round(W*dpr),Math.round(H*dpr))
 dockBottom=stage.getBoundingClientRect().bottom-$('#bar').getBoundingClientRect().top
 refreshMini=true
 schedule()
}
const previewFinishes=finishPreview(st,$$('#materials button'))
function mini(){
 const r=st.renderer
 const c=$('#mini'),ct=c.getContext('2d')
 for(let p of parts)p.visible=p===current
 const theta=current.mod==='pack'?Math.PI-.6:current.mod.endsWith('R')?-.62:.62
 const b=projectedBox(current,theta,.285)
 const span=Math.max(b.size.x*c.height/c.width,b.size.y)*1.16
 st.view(theta,.285,span,b.center)
 st.camera.right=span/2*c.width/c.height;st.camera.left=-st.camera.right;st.camera.updateProjectionMatrix()
 r.setViewport(0,0,c.width,c.height)
 r.render(st.scene,st.camera)
 ct.clearRect(0,0,c.width,c.height)
 ct.drawImage(canvas,0,canvas.height-c.height,c.width,c.height,0,0,c.width,c.height)
 previewFinishes(current)
 applyVisible()
 refreshMini=false
}
function screen(point){
 const p=point.clone().project(st.camera)
 return [(p.x+1)*W/2,(1-p.y)*H/2]
}
let axisYaw,axisPitch
function updateAxis(){
 if(axisYaw===yaw&&axisPitch===pitch)return
 axisYaw=yaw;axisPitch=pitch
 const axis=$('#axis'),vecs=[['X',[1,0,0],'#df634f'],['Y',[0,1,0],'#51a584'],['Z',[0,0,1],'#557ad8']]
 const axes=vecs.map(([n,v,c])=>[n,new V(...v).applyQuaternion(st.camera.quaternion.clone().invert()),c]).sort((a,b)=>a[1].z-b[1].z)
 axis.innerHTML=axes.map(([n,q,c])=>'<line x1="0" y1="0" x2="'+q.x*24+'" y2="'+(-q.y*24)+'" stroke="'+c+'" stroke-width="1.6"/><line x1="0" y1="0" x2="'+(-q.x*15)+'" y2="'+q.y*15+'" stroke="#a9b2bf" stroke-width="1" stroke-dasharray="2.2 2.2"/><circle cx="'+q.x*24+'" cy="'+(-q.y*24)+'" r="2.8" fill="'+c+'"/><text x="'+q.x*38+'" y="'+(-q.y*38+3.5)+'" text-anchor="middle" font-size="11" font-family="IBM,monospace" font-weight="600" fill="'+c+'">'+n+'</text>').join('')+'<circle r="3" fill="#5c6677"/>'
}
function updateOverlays(){
 $('.hero').style.opacity=isolated||zoom>1.25||amount>.18&&W<660||W<520&&H>800?0:1
 $('#zoomTag').hidden=Math.abs(zoom-1)<.01
 if(!$('#zoomTag').hidden)$('#zoomTag').textContent=+zoom.toFixed(2)+'×'
 updateAxis()
 const pad=$('#platform'),[x,y]=screen(new V(0,-.4,0)),width=spec.height*.825*H/worldHeight
 Object.assign(pad.style,{left:x+'px',top:y+'px',width:width+'px',height:width*Math.abs(Math.sin(pitch))+'px',opacity:isolated||pitch<.035||!workbench&&hidden.size>0?0:clamp(1-amount*8,0,1)})
 if(workbench)player.ground(screen,H/worldHeight,pitch,yaw)
 $('.shadow').style.transform='rotate('+(-Math.sin(yaw)*.1)+'rad) scaleX('+(Math.cos(yaw)>.05?1:-1)+')'
 updateLeader()
}
function hitAt(x,y){
 ray.setFromCamera({x:x/W*2-1,y:1-2*y/H},st.camera)
 return ray.intersectObjects(hitList.filter(o=>o.parent.visible),false)[0]?.object.parent
}
function updateLeader(){
 const call=$('#callout'),p=hoverPart||current
 call.style.display='none'
 if(workbench||!p.visible||isolated||spinning||gesture||small()||zoom>2.75||amount>0&&!hoverPart)return
 let point=p.position.clone()
 if(spec.pin&&p===refs[spec.selection])point.add(new V(...spec.pin))
 let [x,y]=screen(point)
 if(y<28||y>H-dockBottom-12||x<6||x>W-6)return
 if(hitAt(x,y)!==p){
   const near=[[-.22,.2],[.25,-.2],[-.23,-.19],[.3,.2],[-.35,.04],[.39,0],[0,.27],[0,-.27],[.17,.19],[.4,.25],[-.4,.25]]
   let ok=false
   for(const [a,b] of near){
     const q=screen(p.position.clone().add(new V(a*p.dims.x,b*p.dims.y,0)))
     if(hitAt(...q)===p){[x,y]=q;ok=true;break}
   }
   if(!ok)return
 }
 const labelWidth=58+(en?7.2:12)*partText(p.label).length
 let dir=x>W/2?1:-1
 const space=dir>0?W-x:x
 if(space<labelWidth+35)return
 let dist=Math.min(space-labelWidth-12,Math.max(47,W*.085))
 let q=x+dist*dir,r=y-Math.min(dist*.8,48)
 if(r<40)r=y+42
 const hero=$('.hero')
 if(dir<0&&hero.style.opacity!=='0'){
   const rect=hero.getBoundingClientRect(),base=stage.getBoundingClientRect()
   if(q-labelWidth<rect.right-base.left+10 && r<rect.bottom-base.top+20)return
 }
 if(q>W-145&&r<135)return
 $('#pin').setAttribute('cx',x);$('#pin').setAttribute('cy',y)
 $('#dot').setAttribute('cx',x);$('#dot').setAttribute('cy',y)
 $('#wire').setAttribute('d','M'+x+' '+y+' L'+(q-12*dir)+' '+r+' H'+q)
 $('#label').setAttribute('transform','translate('+(dir>0?q:q-labelWidth)+' '+(r-14.5)+')')
 $('#label rect').setAttribute('width',labelWidth)
 $('#annoId').textContent=p.idCode;$('#annoText').textContent=partText(p.label)
 call.style.display=''
}
let gesture=false,restTimer
function draw(now=performance.now()){
 drawID=0
 if(flight?.active)return
 if(workbench)player.frame(now,yaw)
 else if(refreshMini)mini()
 if(spinning){
   if(lastSpin)yaw=(yaw+Math.min(50,now-lastSpin)*.00048)%(Math.PI*2)
   lastSpin=now
 }
 viewCenter()
 const fast=!!(gesture||spinning||tween||now-lastMove<90||workbench&&player.playing)
 st.draw(fast)
 updateOverlays()
 if(spinning)schedule()
 else if(fast&&!(workbench&&player.playing)){clearTimeout(restTimer);restTimer=setTimeout(schedule,108)}
}
function schedule(){if(!drawID)drawID=requestAnimationFrame(draw)}
function stopSpin(){
 spinning=false;lastSpin=0;$('#spin').classList.remove('active')
}
function finishTween(){cancelAnimationFrame(tween);tween=0}
function setView(key='iso'){
 finishTween();stopSpin();hoverPart=null
 ;[yaw,pitch]=frame[key]
 if(key==='iso'&&amount===0)pitch=.21
 zoom=1;shiftX=shiftY=0;schedule()
}
function go(t){
 leaveMotion()
 if(isolated)toggleSolo()
 finishTween();stopSpin();hoverPart=null
 let start=amount,ang=yaw,el=pitch,z=zoom,x=shiftX,y=shiftY,delta=Math.atan2(Math.sin(.48-yaw),Math.cos(.48-yaw))
 const ts=performance.now()
 function step(now){
  let f=motion()?clamp((now-ts)/650,0,1):1
  let eased=f*f*(3-2*f)
  yaw=ang+delta*eased;pitch=el+((t?.25:.21)-el)*eased
  zoom=z+(1-z)*eased;shiftX=x*(1-eased);shiftY=y*(1-eased)
  updateParts(start+(t-start)*eased)
  tween=f<1?requestAnimationFrame(step):0
  schedule()
 }
 step(ts)
}
function magnify(k,x=W/2,y=(H-dockBottom)/2){
 finishTween()
 let target=clamp(zoom*k,.46,100)
 let ratio=target/zoom
 let cy=(H+Math.max(23,H*.047)-dockBottom-Math.max(17,.031*H))/2
 shiftX=(shiftX+W/2-x)*ratio+x-W/2
 shiftY=(shiftY+cy-y)*ratio+y-cy
 zoom=target
 lastMove=performance.now()
 schedule()
}
function enterMotion(){
 finishTween();stopSpin();closeMenus()
 workbench={amount,isolated,yaw,pitch,zoom,shiftX,shiftY}
 isolated=false;hoverPart=null
 updateParts(0)
 applyVisible()
 $$('.panel').forEach(p=>p.classList.remove('visible'))
 $('#motionOpen').setAttribute('aria-pressed','true')
 document.body.classList.add('in-motion')
 player??=motionPlayer(parts,schedule,save,msg,st)
 openPose()
 resize()
}
function openPose(){
 player.open(motion())
 const view=new URLSearchParams(location.hash.split('?')[1]).get('view')
 setView(Object.hasOwn(frame,view)?view:'iso')
}
function leaveMotion(){
 if(!workbench)return
 player.close();stopSpin()
 dragJoint=null
 for(const p of parts)p.quaternion.identity()
 ;({amount,isolated,yaw,pitch,zoom,shiftX,shiftY}=workbench)
 workbench=null
 applyVisible();updateParts(amount)
 document.body.classList.remove('in-motion')
 $('#motionOpen').setAttribute('aria-pressed','false')
 if(/^#motion(?:\?|$)/.test(location.hash))history.replaceState(null,'',location.href.split('#')[0])
 resize()
}
if(spec.motion){
 $('#motionOpen').hidden=false
 on('#motionOpen',()=>workbench?leaveMotion():enterMotion())
 for(const [button,panel] of [['#showClips','#clips'],['#showJoints','#joints']]){
   on(button,()=>$$('.motion-only.panel').forEach(p=>p.classList.toggle('visible',p.matches(panel)&&!p.classList.contains('visible'))))
 }
}
on('#assemble',()=>go(0))
on('#explode',()=>go(1))
range.oninput=()=>{
 finishTween();stopSpin()
 if(isolated)toggleSolo()
 updateParts(+range.value/100)
 lastMove=performance.now()
 schedule()
}
on('#plus',()=>magnify(1.21))
on('#minus',()=>magnify(1/1.21))
on('#fit',()=>setView())
on('#spin',()=>{finishTween();if(spinning)stopSpin();else {spinning=true;$('#spin').classList.add('active')}schedule()})
const points=new Map()
let startX=0,startY=0,preventTap=false
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{
 e.preventDefault()
 let r=canvas.getBoundingClientRect()
 magnify(Math.exp(-clamp(e.deltaY,-145,145)*.0018),e.clientX-r.left,e.clientY-r.top)
}
canvas.onpointerdown=e=>{
 finishTween();stopSpin();hoverPart=null
 canvas.setPointerCapture(e.pointerId)
 points.set(e.pointerId,[e.clientX,e.clientY])
 startX=e.clientX;startY=e.clientY
 preventTap=points.size>1||e.button>0
 $$('.panel').forEach(p=>p.classList.remove('visible'))
 dragJoint=null
 if(workbench&&!preventTap&&!e.shiftKey){
   const b=canvas.getBoundingClientRect(),part=hitAt(e.clientX-b.left,e.clientY-b.top)
   if(part)dragJoint=player.grab(part)
 }
}
canvas.onpointermove=e=>{
 const x=e.clientX,y=e.clientY,v=points.get(e.pointerId)
 if(!v){
  if(e.pointerType!=='mouse'||spinning)return
  const r=canvas.getBoundingClientRect(),p=hitAt(x-r.left,y-r.top)
  canvas.style.cursor=p?'pointer':'grab'
  if(amount>0&&p!==hoverPart){hoverPart=p;updateLeader()}
  return
 }
 const dx=x-v[0],dy=y-v[1]
 if(!gesture&&Math.hypot(x-startX,y-startY)<4)return
 gesture=preventTap=true
 canvas.style.cursor='grabbing'
 if(points.size>1){
   const other=[...points.entries()].find(([id])=>id!==e.pointerId)[1],r=canvas.getBoundingClientRect()
   magnify(Math.hypot(x-other[0],y-other[1])/Math.max(8,Math.hypot(v[0]-other[0],v[1]-other[1])),(x+other[0])/2-r.left,(y+other[1])/2-r.top)
   shiftX+=dx/2;shiftY+=dy/2
 }else if(dragJoint){
   const k=clamp(worldHeight/H*2,.35,1)
   const displacement=new V(x-startX,startY-y,0).multiplyScalar(worldHeight/H).applyQuaternion(st.camera.quaternion)
   dragJoint((x-startX)*k,(y-startY)*k,displacement)
 }else if(e.shiftKey||e.buttons===2||e.buttons===4){shiftX+=dx;shiftY+=dy}
 else {yaw-=dx*.008;pitch=clamp(pitch+dy*.008,-1.55,1.55)}
 points.set(e.pointerId,[x,y])
 schedule()
}
function endDrag(e){
 if(!points.has(e.pointerId))return
 points.delete(e.pointerId)
 if(points.size)return
 gesture=false;dragJoint=null;canvas.style.cursor='grab'
 if(!workbench&&e.type==='pointerup'&&!preventTap){
   let b=canvas.getBoundingClientRect(),p=hitAt(e.clientX-b.left,e.clientY-b.top)
   if(p)selectPart(p)
 }
 schedule()
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=endDrag
canvas.onpointerleave=()=>{hoverPart=undefined;updateLeader()}
canvas.ondblclick=e=>{let b=canvas.getBoundingClientRect();if(hitAt(e.clientX-b.left,e.clientY-b.top)){if(!workbench)toggleSolo()}else setView()}

const swatches=['#f1f0e8','#b4bac0','#838e9e','#424c60','#282e3b','#141a23',
 '#ef4240','#ff7029','#ffc438','#74bf72','#29b7a5','#4bffed',
 '#4ba7fa','#315ee3','#5546b7','#a171de','#f486a7','#976a4f']
const sets=[
 ['原型',colors],
 ['深海',{white:'#375983',shade:'#a0b2c8',dark:'#172840',orange:'#36c9ea',light:'#faee76',joint:'#202833',steel:'#909fb8',ink:'#141921',glass:'#142735'}],
 ['赤焰',{white:'#cc3532',shade:'#a02c32',dark:'#2a2a32',orange:'#ffc85b',light:'#79f5ff',joint:'#353239',steel:'#867d79',ink:'#16151c',glass:'#1f181d'}],
 ['荒漠',{white:'#d7be96',shade:'#ac9578',dark:'#555244',orange:'#ac6439',light:'#deff9a',joint:'#38342d',steel:'#8f8370',ink:'#221f19',glass:'#191d15'}]
]
const initial=parts.map(p=>[colors[p.key],'factory'])
let state=initial.map(p=>[...p]),undo=[],redo=[],editing=null
const storeKey='mechaidoll_paint_'+spec.id
const paintFile=()=>savePaint(spec.id,parts,state)
const readPaint=data=>loadPaint(spec.id,parts,data)
try{
 const next=readPaint(JSON.parse(localStorage.getItem(storeKey)))
 if(next)state=next
}catch{}
function persist(){
 try{localStorage.setItem(storeKey,JSON.stringify(paintFile()))}catch{}
}
function updatePaint(){
 for(let i=0;i<parts.length;i++){
  const p=parts[i]
  paintSurface(p.paint,p.factory,...state[i])
 }
 refreshMini=true;schedule()
}
function showPaint(){
 let [col,fx]=state[parts.indexOf(current)]
 $('#partName').textContent=partText(current.label)
 $('#partCode').textContent=term(modules[current.mod][1])+' / '+current.idCode
 $('#selected').title=t('外形尺寸（宽 × 高 × 深） ','Size (W × H × D) ')+dims(current)
 const {purpose,mount,material}=current.design
 $('#assembly').hidden=!purpose
 $('#purpose').textContent=partText(purpose)||''
 $('#mount').hidden=!mount
 $('#mount span').textContent=mount?t('安装于 ','Mounted on ')+mount+' '+partText(refs[mount].label):''
 $('#materialName').textContent=t('出厂 · ','Factory · ')+term(materials[material].name)
 const {roughness,metalness}=current.paint
 const response=fx==='factory'?materials[material].response:{matte:'柔和的漫反射',gloss:'明亮的漆面高光',metal:'清晰的金属反射'}[fx]
 $('#surfaceInfo').textContent=term(response)
 $('#surfaceInfo').title=t('粗糙度 ','Roughness ')+roughness+t(' · 金属度 ',' · Metalness ')+metalness
 $('#color').value=col;$('#hex').value=col.toUpperCase()
 $$('#swatches button').forEach(b=>{
   const active=b.dataset.color===col
   b.classList.toggle('chosen',active)
   b.innerHTML=active?icons.check:''
   b.setAttribute('aria-pressed',active)
 })
 $$('#materials button').forEach(b=>{b.classList.toggle('chosen',b.dataset.finish===fx);b.setAttribute('aria-pressed',b.dataset.finish===fx)})
 $$('#kits button').forEach((b,i)=>{b.classList.toggle('chosen',state.every(([c],j)=>c===sets[i][1][parts[j].key]))})
 $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length
 for(let b of $$('.partselect b'))b.style.background=state[parts.indexOf(refs[b.parentNode.dataset.part])][0]
}
function change(next,old=state){
 editing=null
 if(JSON.stringify(old)===JSON.stringify(next)){state=next;updatePaint();showPaint();return}
 undo.push(old);if(undo.length>80)undo.shift();redo=[]
 state=next;persist();updatePaint();showPaint()
}
function travel(back){
 const from=back?undo:redo,to=back?redo:undo
 if(from.length){to.push(state);state=from.pop();editing=null;persist();updatePaint();showPaint()}
}
function mapActive(col,fx,src=state){
 return src.map((v,i)=>parts[i]===current||sync&&parts[i].key===current.key?[col||v[0],fx||v[1]]:v)
}
on('#undo',()=>travel(true));on('#redo',()=>travel(false))
on('#mount',()=>selectPart(refs[current.design.mount]))
on('#sync',()=>{sync=!sync;$('#sync').setAttribute('aria-pressed',sync);msg(sync?t('同步修改原始主色相同的 ','Linked ')+parts.filter(p=>p.key===current.key).length+t(' 组零件',' parts with the same factory color'):t('仅修改当前零件','Editing this part only'))})
on('#reset',()=>{change(state.map((v,i)=>parts[i]===current?[...initial[i]]:v));msg(t('已恢复 '+current.idCode+' 原始涂装','Restored factory paint on '+current.idCode))})
on('#revert',()=>{change(initial.map(a=>[...a]));msg(t('已恢复整机原色','Restored all factory colors'))})
on('#picker',()=>$('#color').click())
$('#swatches').innerHTML=swatches.map(c=>{
 const v=new T.Color(c),k=Object.keys(colors).find(k=>colors[k]===c),title=term(names[k]||'')+' '+c.toUpperCase()
 return '<button data-color="'+c+'" style="--c:'+c+';color:'+(v.r*.26+v.g*.65+v.b*.09>.49?'#232731':'white')+'" title="'+title+'" aria-label="'+title+'"></button>'
}).join('')
$('#kits').innerHTML=sets.map(([name,c])=>'<button title="'+t('整机配色 · ','Palette · ')+term(name)+'"><b style="background:linear-gradient(115deg,'+c.white+' 0 43%,'+c.dark+' 44% 74%,'+c.orange+' 75%)"></b>'+term(name)+'</button>').join('')
$$('#swatches button').forEach(b=>b.onclick=()=>change(mapActive(b.dataset.color)))
$$('#materials button').forEach(b=>b.onclick=()=>change(mapActive(null,b.dataset.finish)))
$$('#kits button').forEach((b,i)=>b.onclick=()=>{change(initial.map((a,j)=>[sets[i][1][parts[j].key],a[1]]));msg(t('已应用「'+sets[i][0]+'」整机配色','Applied the '+term(sets[i][0])+' palette'))})
$('#color').oninput=e=>{
 if(!editing)editing=state
 state=mapActive(e.target.value,null,editing)
 updatePaint();showPaint()
}
$('#color').onchange=e=>change(mapActive(e.target.value),editing||state)
$('#hex').onchange=e=>{
 const raw=e.target.value.trim().replace(/^#/,'').toLowerCase()
 if(/^[0-9a-f]{6}$/.test(raw))change(mapActive('#'+raw))
 else {showPaint();msg(t('请输入 6 位十六进制色值','Enter a six-digit hex color'))}
}
$('#hex').onkeydown=e=>{if(e.key==='Enter')e.target.blur();else if(e.key==='Escape'){showPaint();e.target.blur()}}
const order=['head','chest','armL','armR','waist','legL','legR','pack']
function buildTree(keep=true){
 let tree=$('#tree'),pos=tree.scrollTop
 $('#partsCount').textContent=parts.length
 tree.innerHTML=order.map(k=>{
  let arr=byMod[k].children,open=opened===k,dim=arr.every(p=>hidden.has(p)),m=modules[k]
  return '<div class="mrow '+(open?'open ':'')+(current.mod===k?'selected ':'')+(dim?'dim':'')+'" data-mod="'+k+'"><button class="main" data-expand="'+k+'" aria-expanded="'+open+'">'+icons['chevron-right']+'<img draggable="false" src="'+imgs[k]+'" alt="">'+term(m[1])+'<span class="count">'+arr.length+'</span></button><button class="ic '+(dim?'hidden':'')+'" data-vis="'+k+'" title="'+(dim?t('显示','Show '):t('隐藏','Hide '))+term(m[1])+'">'+(dim?offEye:eye)+'</button></div>'+
   (open?'<div class="items">'+arr.map(p=>'<div class="item '+(current===p?'selected':'')+'"><button data-part="'+p.idCode+'" title="'+dims(p)+'" class="partselect"><b style="background:'+state[parts.indexOf(p)][0]+'"></b><small>'+p.idCode+'</small>'+partText(p.label)+'</button><button class="ic '+(hidden.has(p)?'hidden':'')+'" data-hide="'+p.idCode+'" title="'+(hidden.has(p)?t('显示','Show '):t('隐藏','Hide '))+partText(p.label)+'">'+(hidden.has(p)?offEye:eye)+'</button></div>').join('')+'</div>':'')
 }).join('')
 tree.scrollTop=keep?pos:0
 $('#allVisible').style.color=hidden.size?'var(--hot)':''
}
function selectPart(p,fromList=false){
 current=p;hoverPart=null;hidden.delete(p)
 if(isolated){zoom=1;shiftX=shiftY=0}
 if(!fromList&&opened)opened=p.mod
 applyVisible();buildTree();showPaint()
 if(opened&&!fromList)$('#tree .item.selected')?.scrollIntoView({block:'nearest'})
 refreshMini=true;schedule()
 if(fromList&&narrow())$('.left').classList.remove('visible')
}
function toggleSolo(){
 isolated=!isolated
 if(isolated)hidden.delete(current)
 $('#exitSolo').hidden=!isolated
 $('#solo').title=isolated?t('返回整机','Show model'):t('单独查看当前零件','Isolate part')
 $('#solo').style.color=isolated?'var(--hot)':''
 applyVisible();buildTree();setView(current.mod==='pack'&&isolated?'back':'iso')
 if(narrow())$('.right').classList.remove('visible')
}
on('#solo',toggleSolo);on('#exitSolo',toggleSolo)
$('#tree').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const {expand,vis,part,hide}=b.dataset
 if(expand){
   opened=opened===expand?'':expand
   buildTree(false)
   if(opened)$('#tree').scrollTop=$('.mrow.open').offsetTop-$('#tree').offsetTop-8
 }else if(part)selectPart(refs[part],true)
 else if(vis||hide){
   if(isolated)toggleSolo()
   const arr=vis?byMod[vis].children:[refs[hide]],restore=arr.every(p=>hidden.has(p))
   if(!restore&&parts.every(p=>hidden.has(p)||arr.includes(p)))return msg(t('请保留至少一组可见零件','Keep at least one part visible'))
   for(let p of arr)restore?hidden.delete(p):hidden.add(p)
   if(hidden.has(current))selectPart(parts.find(p=>!hidden.has(p)))
   else {applyVisible();buildTree();schedule()}
 }
}
on('#allVisible',()=>{if(isolated)toggleSolo();hidden.clear();applyVisible();buildTree();schedule();msg(t('已显示全部 '+parts.length+' 组零件','Showing all '+parts.length+' parts'))})
for(let [id,side] of [['#showTree','.left'],['#showPaint','.right']])on(id,()=>{$$('.panel').forEach(p=>p.classList.toggle('visible',p.matches(side)&&!p.classList.contains('visible')))})
$$('.close').forEach(b=>b.onclick=()=>b.closest('aside').classList.remove('visible'))
document.addEventListener('keydown',e=>{
 if($('dialog[open]'))return
 if(workbench){
   if(e.key==='Escape'){closeMenus();leaveMotion();return}
   player.keydown(e)
   if(e.metaKey||e.ctrlKey)return
 }
 if(e.target.matches('input'))return
 if(e.key==='Escape'){
   $$('.panel').forEach(p=>p.classList.remove('visible'))
   closeMenus();if(isolated)toggleSolo()
 }
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();travel(!e.shiftKey)}
 if(e.key==='0')setView()
 if(e.key==='+'||e.key==='=')magnify(1.21)
 if(e.key==='-')magnify(1/1.21)
})
const about=$('#about')
$('#aboutModel').src=imgs.iso
on('#aboutOpen',()=>about.showModal())
on('#aboutClose',()=>about.close())
about.onclick=e=>{if(e.target===about)about.close()}
function closeMenus(){
 $$('.popover').forEach(m=>m.hidden=true)
 $$('#view,#export').forEach(b=>b.setAttribute('aria-expanded','false'))
}
for(let [key,menu] of [['#export','#exportMenu'],['#view','#views']]){
 on(key,e=>{
   e.stopPropagation()
   const b=$(key),m=$(menu),open=m.hidden
   closeMenus()
   if(!open)return
   m.hidden=false;b.setAttribute('aria-expanded','true')
   const r=b.getBoundingClientRect()
   m.style.left=clamp(r.right-m.offsetWidth,10,innerWidth-m.offsetWidth-10)+'px'
   m.style.top=(key==='#view'?r.top-m.offsetHeight-13:r.bottom+9)+'px'
 })
}
document.addEventListener('click',closeMenus)
$$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view))
function save(data,mime,file){
 const blob=data instanceof Blob?data:new Blob([data],{type:mime})
 const url=URL.createObjectURL(blob),link=document.createElement('a')
 link.href=url;link.download=spec.id+'-'+file
 link.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
on('#saveImg',()=>{
 stopSpin();finishTween();lastMove=0
 if(drawID)cancelAnimationFrame(drawID)
 draw()
 canvas.toBlob(b=>save(b,'image/png','View.png'))
})
on('#saveGlb',async()=>{
 try{let result=await glb();save(result,'model/gltf-binary',spec.latin+'.glb');msg(t('已导出全部零件与当前涂装','Exported all parts with the current paint'))}
 catch(e){console.error(e);msg(t('导出失败，请重试','Export failed. Try again.'))}
})
on('#saveParts',()=>save(csv(),'text/csv;charset=utf-8','Parts.csv'))
on('#saveKit',()=>save(JSON.stringify(paintFile(),null,2),'application/json','Paint.json'))
on('#loadKit',()=>$('#import').click())
$('#import').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
   if(file.size>100000)throw Error()
   const info=JSON.parse(await file.text())
   let next=readPaint(info)
   if(!next)throw Error()
   change(next);msg(t('涂装已载入','Paint loaded'))
 }catch{msg(t('请选择 '+spec.id+' 的涂装 JSON 文件','Choose a paint JSON file for '+spec.id))}
 e.target.value=''
}
let sheetMode=true,paperZoom=1,paperX=0,paperY=0,grip
const paper=$('#paper'),img=paper.querySelector('img')
function redrawPaper(){
 if(!img.naturalWidth)return
 const scale=Math.min((paper.clientWidth-24)/img.naturalWidth,(paper.clientHeight-24)/img.naturalHeight)*paperZoom
 const w=img.naturalWidth*scale,h=img.naturalHeight*scale
 const xlim=Math.max(0,(w-paper.clientWidth)/2+15),ylim=Math.max(0,(h-paper.clientHeight)/2+15)
 paperX=clamp(paperX,-xlim,xlim);paperY=clamp(paperY,-ylim,ylim)
 img.style.width=w+'px';img.style.height=h+'px'
 img.style.transform='translate(calc(-50% + '+paperX+'px),calc(-50% + '+paperY+'px))'
 $('#actual').textContent=Math.round(paperZoom*100)+'%'
}
const detailList=$('#detailList')
detailList.innerHTML=parts.map(p=>'<option value="'+p.idCode+'">'+p.idCode+'  '+term(modules[p.mod][1])+' · '+partText(p.label)+'</option>').join('')
detailList.onchange=()=>{selectPart(refs[detailList.value]);setSheet('detail')}
on('#detailBtn',()=>setSheet('detail'))
function setSheet(isSheet){
 const detail=isSheet==='detail'
 detailList.hidden=!detail
 if(detail)detailList.value=current.idCode
 $('#detailBtn').classList.toggle('active',detail)
 $('#blue').classList.toggle('detail',detail)
 sheetMode=isSheet
 $('#sheetBtn').classList.toggle('active',isSheet===true);$('#conceptBtn')?.classList.toggle('active',!isSheet)
 paperZoom=1;paperX=paperY=0
 img.onload=redrawPaper
 if(detail){
   try{img.src=draft(st,current)}finally{applyVisible();resize()}
   img.alt=t(current.name+' 零件详图',current.idCode+' '+partText(current.label)+' · Part details')
   $('#caption').textContent=t('图中显示当前涂装 · 四个视角均来自同一零件 · 尺寸与装配位置以毫米为单位','Four views of the selected part with its current paint · Dimensions and position in mm')
   redrawPaper()
   return
 }
 img.src=isSheet?sheet:concept
 img.alt=spec.id+(isSheet?t(' 建模基准图',' reference drawing'):t(' 原始设定图',' concept art'))
 $('#caption').textContent=isSheet?t('依据三维模型正交投影生成 · 单位 mm · 尺寸取模型外形包围盒，未包含制造公差','Orthographic views of the 3D model · Bounding dimensions in mm, excluding manufacturing tolerances'):t(spec.id+' '+spec.name+' · 原始设定图保留创作时的标注，细节以建模基准图为准',spec.id+' '+spec.latin+' · Original concept with draft markings. See the reference drawing for current details.')
 redrawPaper()
}
on('#blueprints',()=>{leaveMotion();finishTween();stopSpin();$('#blue').showModal();setSheet(true)})
if(!concept)$('#conceptBtn').remove()
on('#sheetBtn',()=>setSheet(true));if(concept)on('#conceptBtn',()=>setSheet(false))
on('#closeSheet',()=>$('#blue').close())
on('#saveSheet',()=>{const a=document.createElement('a');a.href=img.src;a.download=sheetMode==='detail'?spec.id+'-'+current.idCode+'.png':sheetMode?spec.id+'-Reference.png':spec.id+'-Concept.'+spec.concept;a.click()})
function zoomPaper(k,x=0,y=0){
 let n=clamp(k*paperZoom,1,10),r=n/paperZoom
 paperX=(paperX-x)*r+x;paperY=(paperY-y)*r+y;paperZoom=n;redrawPaper()
}
on('#actual',()=>zoomPaper(0));on('#shrink',()=>zoomPaper(1/1.33));on('#enlarge',()=>zoomPaper(1.33))
paper.onwheel=e=>{e.preventDefault();let r=paper.getBoundingClientRect();zoomPaper(Math.exp(-.002*e.deltaY),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)}
paper.onpointerdown=e=>{paper.setPointerCapture(e.pointerId);grip=[e.clientX-paperX,e.clientY-paperY]}
paper.onpointermove=e=>{if(grip){paperX=e.clientX-grip[0];paperY=e.clientY-grip[1];redrawPaper()}}
paper.onpointerup=paper.onpointercancel=()=>grip=null
paper.ondblclick=()=>zoomPaper(paperZoom>1?0:2)
addEventListener('resize',()=>{closeMenus();if($('#blue').open)redrawPaper();resize()})
new ResizeObserver(resize).observe(stage)
applyVisible();buildTree();updatePaint();showPaint();resize()
if(MECHAIDOLL_FLIGHT){
 flight=require('./flight/index.js').training(st,parts,stage,()=>{
   leaveMotion();finishTween();stopSpin();closeMenus()
   $$('.panel').forEach(p=>p.classList.remove('visible'))
 },resize)
}
if(spec.motion){
 const fromLink=()=>{
   if(flight){
     if(location.hash==='#flight'||location.hash==='#battle')return flight.open(location.hash==='#battle')
     flight.close()
   }
   if(/^#motion(?:\?|$)/.test(location.hash))workbench?openPose():enterMotion()
   else if(workbench)leaveMotion()
 }
 addEventListener('hashchange',fromLink)
 fromLink()
}
const hangar=$('#hangar'),design=$('#stylePanel')
const libraryRoute=/^#(?:(hangar|style)|world(?:\/([a-z][a-z0-9-]{1,31}))?)$/
let stylePanel
function reflectLibraryLink(section,id){
 if(libraryRoute.test(location.hash))history.replaceState(null,'','#'+section+(id?'/'+id:''))
}
function openHangar(){
 design.close()
 closeMenus();stopSpin()
 if(workbench)player.pause()
 hangar.showModal()
 reflectLibraryLink('hangar')
}
if(hangar){
 if(location.protocol==='file:')$('#homeOpen').href=localURL('./index.html')
 try{localStorage.setItem(recentMachineKey(location.href),spec.id)}catch{}
 on('#hangarOpen',openHangar)
 on('#hangarClose',()=>hangar.close())
 on('#hangarStyle',()=>openDesign('style'))
 for(const button of $$('#hangarWorld,.bay-world'))button.onclick=()=>openDesign('world',button.dataset.world)
 on('.bay-select[aria-current]',()=>hangar.close())
 hangar.onclick=e=>{if(e.target===hangar)hangar.close()}
}
function openDesign(section,id){
 hangar?.close()
 leaveMotion();closeMenus();finishTween();stopSpin()
 stylePanel??=mountStylePanel(design,{
   spec,styleProfiles,designTemplate,worldProfiles,machineWorld,parts,root,st,projectedBox,resize,
   openHangar,reflectLibraryLink,
   machines:hangar?JSON.parse($('#hangarData').textContent):[]
 })
 stylePanel.open(section,id)
}
on('#styleOpen',()=>openDesign('style'))
on('#worldOpen',()=>openDesign('world'))
function openLibraryLink(){
 const match=libraryRoute.exec(location.hash)
 if(match){
   if(match[1]==='hangar'&&hangar)return openHangar()
   if(match[1]!=='hangar')return openDesign(match[1]||'world',match[2])
 }
 hangar?.close()
 design.close()
}
for(const panel of [hangar,design])panel?.addEventListener('close',()=>{
 if(hangar?.open||design.open)return
 stylePanel?.reset()
 if(libraryRoute.test(location.hash))history.replaceState(null,'',location.href.split('#')[0])
})
addEventListener('hashchange',openLibraryLink)
openLibraryLink()
