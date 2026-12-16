import spec from './machine.json' with { type: 'json' }
import {T,parts,modules} from './kit.js'
import {projectedBox} from './model.js'
import {materials} from './materials.js'

import {en,t} from '../templates/locale.js'
import {term,partText} from '../templates/parts-en.js'

export function draft(st,p){
 const cv=document.createElement('canvas')
 cv.width=3400;cv.height=2320
 const g=cv.getContext('2d')
 g.scale(2,2)
 const ink='#1b2024',paper='#f9faf7',faint='#c3cdce',mid='#5c6973',orange='#f85421'
 const type=(x,y,str,size=18,color=ink,bold=600,align='left',font='Arial, "PingFang SC", sans-serif')=>{
  g.fillStyle=color;g.textAlign=align;g.font=bold+' '+size+'px '+font;g.fillText(str,x,y)
 }
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const line=(x,y,u,v,c,w=1)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 const fmt=x=>(Math.abs(x)<.0005?0:x).toFixed(3)
 const dot=(x,y)=>{g.fillStyle=orange;g.beginPath();g.arc(x,y,3.1,0,Math.PI*2);g.fill()}
 function measure(x,y,len,value,vertical=false){
   g.save();g.translate(x,y)
   if(vertical)g.rotate(-Math.PI/2)
   line(-len/2,0,len/2,0,ink,1.2)
   for(let end of [-len/2,len/2]){line(end,-7,end,10,ink);dot(end,0)}
   type(0,-9,fmt(value),18,ink,600,'center','IBM,monospace')
   g.restore()
 }
 rect(0,0,1700,1160,paper)
 // Reserve the gap before the slash even for a ten-character ID full of wide letters.
 g.fillStyle=ink;g.font='800 '+Math.min(49,215/spec.id.length)+'px Arial'
 g.fillText(spec.id,38,73,156)
 type(202,73,'/',49,orange,800);type(237,73,p.idCode,49,ink,800)
 type(393,70,term(modules[p.mod][1])+' · '+partText(p.label),en?24:29)
 type(1645,47,spec.latin+'   /   COMPONENT DETAIL',17,mid,600,'right')
 type(1645,77,t('零件详图     ·     单位 mm','Dimensions in mm'),18,ink,600,'right')
 const center=p.rest.toArray(),size=p.dims.toArray()
 type(39,112,t('外形尺寸  W × H × D     ','Size  W × H × D     ')+size.map(fmt).join('  ×  '),18,mid)
 type(764,112,t('装配中心  X, Y, Z     ','Center  X, Y, Z     ')+center.map(fmt).join(' ,  '),18,mid)
 rect(1490,93,37,21,'#'+p.paint.color.getHexString())
 type(1645,111,'#'+p.paint.color.getHexString().toUpperCase(),18,ink,600,'right','IBM,monospace')
 rect(36,135,1628,933,'#f5f7f5')
 for(let x=50;x<=1660;x+=25)line(x,135,x,1068,'#e3e9e8',.7)
 for(let y=150;y<=1062;y+=25)line(36,y,1664,y,'#e3e9e8',.7)
 line(36,135,1664,135,ink,2);line(36,1068,1664,1068,ink,2)
 line(850,135,850,1068,faint,1.3);line(36,601,1664,601,faint,1.3)
 const scale=Math.min(640/Math.max(...size),313/Math.max(size[1],size[2]))
 const cam=[[0,0,'正视图','FRONT',0,1],[Math.PI/2,0,'侧视图','SIDE',2,1],[0,Math.PI/2,'俯视图','TOP',0,2],[p.mod==='pack'?3*Math.PI/4:p.mod.endsWith('R')?-Math.PI/4:Math.PI/4,Math.asin(1/Math.sqrt(3)),'立体图','ISOMETRIC']]
 for(let pt of parts)pt.visible=pt===p
 const w=696,h=344
 st.size(w*2,h*2)
 for(let [i,[yaw,pitch,cn,english,xi,yi]] of cam.entries()){
   const ox=36+(i%2)*814,oy=135+Math.floor(i/2)*466
   const midX=ox+422,midY=oy+265
   type(ox+22,oy+34,'0'+(i+1),17,orange,600,'left','IBM,monospace')
   type(ox+61,oy+34,t(cn,english),19)
   if(!en)type(ox+138,oy+34,english,16,mid)
   const box=projectedBox(p,yaw,pitch)
   let factor=i===3?Math.min(640/box.size.x,319/box.size.y):scale
   st.view(yaw,pitch,h/factor,box.center)
   st.draw()
   g.drawImage(st.renderer.domElement,midX-w/2,midY-h/2,w,h)
   if(i===3)continue
   const dx=size[xi]*factor,dy=size[yi]*factor
   for(let s of [-1,1]){
    const x=midX+s*dx/2,y=midY+s*dy/2
    line(x,oy+76,x,midY-dy/2-4,'#9daaad')
    line(ox+66,y,midX-dx/2-5,y,'#9daaad')
   }
   measure(midX,oy+76,dx,size[xi])
   measure(ox+66,midY,dy,size[yi],true)
 }
 const {material,purpose,mount,curve}=p.design
 const finish={factory:'原厂',matte:'哑光',gloss:'亮光',metal:'金属'}[p.paint.userData.finish]
 const assembly=purpose?'     /     '+(mount?t('安装于 ','Mounted on ')+mount:t('主承架','Main frame'))+' · '+partText(purpose):''
 g.save()
 g.beginPath();g.rect(36,1070,1270,90);g.clip()
 type(38,1104,term(materials[material].name)+' · '+term(finish)+t('     /     粗糙度 ','     /     Roughness ')+p.paint.roughness+t('     金属度 ','     Metalness ')+p.paint.metalness+assembly,en?15:17,ink)
 type(38,1136,t('三视图同尺度，尺寸和中心取装配态外形包围盒。','Orthographic views to scale. Size and center use assembled bounds.')+(curve?t('     曲面依据　','     Curve · ')+partText(curve):''),16,mid,500)
 g.restore()
 type(1647,1119,t('+X 向右      +Y 向上      +Z 向前','+X right     +Y up     +Z forward'),17,mid,600,'right')
 return cv.toDataURL('image/png')
}
