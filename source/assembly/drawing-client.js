import {Box3,Vector3} from 'three'
import {rig} from './render.js'
import {trialProgress} from './sequence.js'
import {crossSections} from './caps.js'
import {camSection,camState,skirtFor,onset,lift,shoe} from './cam.js'
import {jointAngles} from './kinematics.js'
import {fitting,trajectory} from './kinematics.js'

const ink='#1e2936',quiet='#556578',orange='#e44e0e',line='#bcc5c8',paper='#f7f7f4'
const V=p=>new Vector3(...p)
const make=()=>document.createElement('canvas')

// Render technical views directly from the same vertex and material buffers
// used in the workbench. No illustration or silhouette is substituted.
export function sheets(pkg){
  const canvas=make(),r=rig(canvas,pkg.parts),cuts=crossSections(r.meshes,r.renderer)
  const out=make(),ctx=out.getContext('2d')
  const lookup=new Map(pkg.parts.map(p=>[p.id,p]))
  const W=3000,H=1860
  out.width=W;out.height=H
  function rect(x,y,w,h,c){
    ctx.fillStyle=c;ctx.fillRect(x,y,w,h)
  }
  function stroke(x,y,u,v,c=line,width=2,dashed=false){
    ctx.beginPath()
    ctx.setLineDash(dashed?[12,9]:[])
    ctx.strokeStyle=c;ctx.lineWidth=width
    ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
    ctx.setLineDash([])
  }
  function words(t,x,y,size=32,color=ink,weight=500,align='left',mono=false){
    ctx.fillStyle=color
    ctx.font=weight+' '+size+'px '+(mono?'"Menlo",monospace':'"PingFang SC","Microsoft YaHei",sans-serif')
    ctx.textAlign=align;ctx.textBaseline='middle'
    ctx.fillText(t,x,y)
  }
  function header(title,n,meta){
    rect(0,0,W,H,paper)
    rect(70,56,16,89,orange)
    words('V4-001',124,101,66,ink,750,'left',true)
    words('R03',394,101,66,orange,750,'left',true)
    words('白隼　'+title,560,101,62,ink,700)
    words(meta,W-76,103,34,quiet,550,'right')
    stroke(70,194,W-70,194,ink,3)
    stroke(70,H-119,W-70,H-119,ink,3)
    words('V4-001 GYRFALCON  /  vv4k3r  /  CC BY 4.0',76,H-61,26,quiet,500,'left',true)
    words('MECHAIDOLL　·　R03 实验改稿　　尺寸单位 mm　　装配间隙为设计值，实物待验证',W/2+124,H-61,26,quiet,500,'center')
    words('0'+n+' / 04',W-74,H-61,32,ink,700,'right',true)
  }
  function view(x,y,w,h,{yaw=.54,pitch=.2,span,center,ids,part,amount=0,clip=false,hip,angle=0}={}){
    const local=part&&fitting(part,lookup)
    const cam=hip&&camSection(hip)
    cuts.update(hip?lookup.get(hip):clip?part:null,cam||local)
    r.place(cam?.ids||ids||local?.ids||null,hip?jointAngles(hip,angle):{},part?.id,amount,local)
    r.size(Math.round(w*1.45),Math.round(h*1.45))
    r.scene.updateMatrixWorld(true)
    if(!span){
      r.view(yaw,pitch,160,[0,0,0])
      const camera=r.camera,box=new Box3()
      for(const mesh of r.meshes.values())if(mesh.visible){
        const m=camera.matrixWorldInverse.clone().multiply(mesh.matrixWorld)
        const v=mesh.geometry.attributes.position
        const pt=new Vector3()
        for(let i=0;i<v.count;i++)box.expandByPoint(pt.fromBufferAttribute(v,i).applyMatrix4(m))
      }
      const size=box.getSize(new Vector3())
      span=Math.max(size.x*h/w,size.y)*1.12
      center=box.getCenter(new Vector3()).applyMatrix4(camera.matrixWorld).toArray()
    }
    r.view(yaw,pitch,span,center)
    r.draw()
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(canvas,x-w/2,y-h/2,w,h)
    return xyz=>{
      const p=V(xyz).project(r.camera)
      return [x+p.x*w/2,y-p.y*h/2]
    }
  }
  function dimension(x,y,u,v,label){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(Math.atan2(v-y,u-x))
    const length=Math.hypot(u-x,v-y)
    stroke(0,0,length,0,quiet,2)
    for(const a of [0,length]){
      stroke(a,-14,a,14,quiet)
      stroke(a-8,8,a+8,-8,quiet,3)
    }
    rect(length/2-80,-23,160,46,paper)
    words(label,length/2,2,34,ink,600,'center',true)
    ctx.restore()
  }
  function overview(){
    const n=pkg.parts.length
    header('骨架与装配三视图',1,n+' 件　 /　'+pkg.parts.filter(p=>p.joint).length+' 处转轴　 /　同一比例')
    const bottom=1424,scale=6.54,height=pkg.size[1]*scale,cy=bottom-height/2
    for(const y of [0,17,40.5,62,79,98,124.5,160]){
      const v=bottom-y*scale
      stroke(78,v,W-78,v,y===0?'#a3b1bc':'#d9dedf',2,y!==0)
    }
    const frame=new Set(pkg.parts.slice(0,pkg.count).map(p=>p.id))
    const views=[
      [413,0,'承力骨架',pkg.count+' 件　·　先锁轴销再挂甲',frame],
      [1210,0,'正视',n-pkg.count+' 件外装　·　含 '+pkg.parts.filter(p=>p.kind==='shell'&&p.id.endsWith('.P')).length+' 根独立销'],
      [1851,Math.PI/2,'左侧视','背包、关节、踝甲的前后层次'],
      [2515,Math.PI,'背视','检修板、后壳与后跟独立安装']
    ]
    for(const [j,[x,yaw,title,caption,ids]] of views.entries()){
      words('0'+(j+1),x-131,271,32,orange,700,'right',true)
      words(title,x-100,271,43,ink,680)
      words(caption,x,1614,30,quiet,500,'center')
      view(x,cy,730,1120,{yaw,pitch:0,span:1120/scale,center:[0,80,0],ids})
    }
    const b=new Box3()
    for(const mesh of r.meshes.values())b.union(mesh.geometry.boundingBox)
    const width=pkg.size[0],depth=pkg.size[2]
    dimension(800,bottom,800,bottom-height,pkg.size[1].toFixed(2))
    dimension(1210+b.min.x*scale,1500,1210+b.max.x*scale,1500,width.toFixed(2))
    dimension(1851-b.max.z*scale,1500,1851-b.min.z*scale,1500,depth.toFixed(2))
    words('B02  →  '+pkg.count+' / '+n,413,1505,31,quiet,550,'center',true)
    words('C01   +   C02   +   C03   +   C04',2515,1505,27,quiet,550,'center',true)
    return out.toDataURL()
  }
  function detail(){
    header('上臂与前裙装配',2,'E06　/　D05　　　　　左侧示例　·　右侧镜像')
    const columns=[860,1680,2520]
    const stage=['分件背面','对位及装入方向','就位剖面']
    for(const [j,x] of columns.entries()){
      words('0'+(j+1),x-196,270,33,orange,700,'left',true)
      words(stage[j],x-116,270,40,ink,650)
    }
    for(const x of [450,1240,2114])stroke(x,233,x,1660,'#d8dddf')
    stroke(71,996,W-71,996)
    const label=(text,target,dx,dy)=>{
      const [x,y]=target
      stroke(x,y,x+dx,y+dy,orange,3)
      const length=ctx.measureText(text).width+26
      const u=x+dx-length/2,v=y+dy-22
      rect(u,v,length,45,ink)
      words(text,x+dx,y+dy+2,25,'white',620,'center',true)
      ctx.beginPath()
      ctx.arc(x,y,7,0,Math.PI*2)
      ctx.fillStyle=orange;ctx.fill()
    }
    function row(id,y){
      const arm=id==='E06',p=lookup.get(id),s=p.sites[0],pin=lookup.get(s.pin)
      words(id,74,y-168,68,ink,700,'left',true)
      words(p.name,74,y-80,46,ink,700)
      words('承接件',76,y+57,29,quiet,550)
      words(p.parent,76,y+119,38,ink,700,'left',true)
      words(lookup.get(p.parent).name,76,y+180,30,quiet,550)
      const orientation=arm?Math.PI+.35:Math.PI+.62
      view(columns[0],y,720,493,{yaw:orientation,pitch:.29,ids:new Set([p.id])})
      const amount=arm ? .87 : .82
      const project=view(columns[1],y,837,489,{yaw:arm?1.27:.88,pitch:arm ? .26 : .42,part:p,amount})
      const local=fitting(p,lookup),at=local.at(amount)
      const guide=(site,length,color)=>{
        const [x,y]=project(site)
        const [u,v]=project(site.map((q,i)=>q+length[i]))
        stroke(u,v,x,y,'#ffffffaa',7,true)
        stroke(u,v,x,y,color,3,true)
        const angle=Math.atan2(y-v,x-u)
        for(const sign of [1,-1])stroke(x,y,x-18*Math.cos(angle+sign*.44),y-18*Math.sin(angle+sign*.44),color,5)
      }
      for(const site of p.sites)guide(site.at,trajectory(local.main,at.body),orange)
      if(pin)guide(s.at,trajectory(local.shaft,at.pin),'#107b7c')
      const projectCut=view(columns[2],y,721,494,{part:p,amount:0,clip:true,
        yaw:arm?1.546:.013,pitch:arm ? .025 : 1.546,center:s.at,span:arm?12.79:12.2})
      ctx.font='600 25px Menlo'
      if(arm){
        label('E06',projectCut([s.at[0],s.at[1]-1,4.5]),-90,97)
        label('E01.U',projectCut([s.at[0],s.at[1]+1,0]),110,-107)
      }else{
        label('D05.P',projectCut([11.3,s.at[1],10.38]),151,-84)
        label('D05',projectCut([11.3,s.at[1],12.71]),-112,93)
      }
      const desc=arm?
        ['双榫与侧壁一体成形','两榫沿前后方向推入上臂梁','榫深 '+s.depth+'　·　单边隙 '+s.side+'　·　底隙 '+s.end]:
        ['背面单耳随甲板转动','先送入单耳，再从外侧穿横销','销径 '+(s.r*2)+'　·　孔径 '+((s.r+s.side)*2).toFixed(2)+'　·　径向隙 '+s.side]
      for(const [i,t] of desc.entries())words(t,columns[i],y+302,31,quiet,550,'center')
    }
    row('E06',610);row('D05',1334)
    return out.toDataURL()
  }
  function follower(){
    const hip='G02.T',cam=camSection(hip),max=lookup.get(hip).joint.max
    const panel=skirtFor(hip),contact=onset(),gap=camState(hip,0).gap
    header('前裙随动剖面',3,'G01　/　'+panel+'　　　　　机体左侧　·　由内向外看')
    const disk=(x,y,r,c)=>{
      ctx.beginPath()
      ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=c;ctx.fill()
    }
    const bar=1314
    for(const x of [1020,1980])stroke(x,241,x,bar-42,'#d1d8df')
    for(const [j,angle] of [0,contact,max].entries()){
      const x=540+960*j
      const {point,panel:opened}=camState(hip,angle)
      words('0'+(j+1),x-163,282,34,orange,700,'left',true)
      words(['止挡闭合','滑靴接触','前裙抬起'][j],x-83,282,44,ink,660)
      const project=view(x,749,921,775,{yaw:cam.sign*Math.PI/2,pitch:0,span:42.5,center:[cam.cut,55,7.7],hip,angle})
      const [u,v]=project(point)
      const tx=u+130,ty=v+(j===2?-112:-65)
      stroke(u,v,tx,ty,'#ffffff',8)
      stroke(u,v,tx,ty,orange,3)
      disk(u,v,13,'white');disk(u,v,9,j===0?'#00806f':orange)
      rect(tx-84,ty-23,168,48,ink)
      words(j===0?gap.toFixed(2)+' mm':'接触点',tx,ty+1,27,'white',650,'center')
      words('抬髋 '+Number(angle.toFixed(2))+'°　 /　前裙 '+Number(opened.toFixed(2))+'°',x,1204,38,ink,600,'center')
    }
    stroke(71,bar,W-71,bar)
    words('前裙角度',107,1384,33,ink,670)
    words('滑靴半径 '+shoe.radius.toFixed(2)+' mm',1432,1384,29,quiet,550,'right')
    const px=x=>190+29.6*x,py=y=>1628-9.7*y
    for(const y of [0,10,20]){
      words(y+'°',162,py(y),26,quiet,550,'right',true)
      stroke(px(0),py(y),px(max),py(y),line,2,y>0)
    }
    for(const x of [0,10,20,30,40]){
      words(x+'°',px(x),1676,27,quiet,550,'center',true)
      stroke(px(x),py(0),px(x),py(20),line,1.5,true)
    }
    for(let x=.25;x<=max;x+=.25)stroke(px(x-.25),py(lift(x-.25)),px(x),py(lift(x)),orange,6)
    for(const x of [contact,max])disk(px(x),py(lift(x)),9,orange)
    words('抬髋',1506,1676,29,quiet,600,'right')
    stroke(1563,1364,1563,1699,'#d1d8df')
    const key=(code,label,y,color)=>{
      rect(1641,y-22,15,44,color)
      words(code,1685,y,33,ink,660,'left',true)
      words(label,1885,y,32,quiet,530)
    }
    key('D01','骨盆横梁的止挡限定闭合位置。',1410,'#667886')
    key('G01','大腿甲前端的滑靴沿前裙内侧滑动。',1513,'#2b9b8a')
    key('D05','前裙绕独立横销转动，松手后靠自重回落。',1616,orange)
    return out.toDataURL()
  }
  function trial(){
    const list=trialProgress(pkg.parts).installed.map(id=>lookup.get(id))
    const frame=list.filter(p=>p.kind==='frame')
    header('上臂与前裙试合组',4,'B02　→　E06　/　D05　　　　'+list.length+' 件　·　可续装整机')
    for(const x of [960,1940])stroke(x,241,x,1674,'#d1d8df')
    const subhead=(x,n,t)=>{
      words('0'+n,x-214,282,34,orange,700,'left',true)
      words(t,x-138,282,43,ink,670)
    }
    subhead(499,1,'按序取件')
    subhead(1450,2,'先穿销固定骨架')
    subhead(2430,3,'再装甲板与前裙')
    for(const [i,p] of list.entries()){
      const x=220+(i%3)*285,y=478+Math.floor(i/3)*300
      const pin=p.id.endsWith('.P')
      view(x,y,221,183,{ids:new Set([p.id]),yaw:pin?.68:p.id==='E06'?3.51:.61,pitch:.27})
      words(String(i+1).padStart(2,'0'),x-100,y+126,24,quiet,600,'left',true)
      words(p.id,x-42,y+125,33,p.kind==='frame'?ink:orange,700,'left',true)
    }
    const label=(project,id,at,dx,dy)=>{
      const [x,y]=project(at)
      const a=x+dx,b=y+dy
      stroke(x,y,a,b,'#fff',7)
      stroke(x,y,a,b,orange,3)
      const width=id.length*19+24
      rect(a-width/2,b-24,width,48,ink)
      words(id,a,b+1,28,'white',630,'center',true)
      ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,y,10,0,2*Math.PI);ctx.fill()
      ctx.fillStyle=orange;ctx.beginPath();ctx.arc(x,y,6,0,2*Math.PI);ctx.fill()
    }
    const drawGroup=(items,x)=>view(x,911,949,1116,{ids:new Set(items.map(p=>p.id)),yaw:.45,pitch:.22,center:[11,74,2],span:86})
    const open=drawGroup(frame,1450),closed=drawGroup(list,2430)
    label(open,'B02',[0,98.3,6],-68,-100)
    label(open,'E01.U',lookup.get('E06').sites[0].at,80,106)
    label(open,'D01',[0,70.21,10],-79,91)
    label(open,'G02.T',lookup.get('G01').sites[0].at,118,99)
    label(closed,'E06',[34,88.83,6.44],88,116)
    label(closed,'D05',[11.3,61.5,15.54],-148,112)
    label(closed,'D05.P',[15.37,68.4,10.38],151,-66)
    label(closed,'G01',[20.71,50.59,2],99,87)
    words('分件单独缩放　·　按机体左侧取件',503,1617,30,quiet,540,'center')
    words(frame.length+' 件　·　上臂梁与大腿梁各穿一销',1450,1617,30,quiet,540,'center')
    words('前裙单耳入叉，最后穿入 D05.P',2437,1617,30,quiet,540,'center')
    return out.toDataURL()
  }
  return {overview,detail,follower,trial}
}
