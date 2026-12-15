import {T,root,parts,byMod,modules,colors,names} from './kit.js'
import {setup,measurements,csv,glb,projectedBox} from './model.js'
import {studio} from './studio.js'
import {frontPoints} from '../templates/style-preview.js'
import overrides from './layout.json' with { type: 'json' }
setup(overrides)
let s=studio(document.querySelector('canvas'))
window.studio=s
window.info=measurements()
window.csv=csv()
window.glb=async()=>{
 const result=await glb()
 return new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result)
   reader.onerror=()=>reject(reader.error)
   reader.readAsDataURL(new Blob([result]))
 })
}
window.shot=([mod,sz,a,b,margin=1.05,ex=0,ratio=1])=>{
 for(let [k,m] of Object.entries(byMod))m.visible=!mod||mod===k
 for(let p of parts)p.position.copy(p.rest).addScaledVector(p.displace,ex)
 let {size,center}=projectedBox(root,a,b)
 const width=Math.round(sz*ratio),span=Math.max(size.x/ratio,size.y)*margin
 s.size(width,sz)
 s.view(a,b,span,center)
 if(!mod&&!a&&!b&&!ex)window.info.front=frontPoints(parts,center,width,sz,sz/span)
 s.draw()
 return s.renderer.domElement.toDataURL()
}
