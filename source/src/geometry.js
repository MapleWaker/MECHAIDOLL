import {T,root,parts} from './kit.js'
import {helmet} from './helmet.js'
import {arms} from './arms.js'
import {legs} from './legs.js'
import {body} from './body.js'
import offsets from './offsets.js'
const bounds=o=>new T.Box3().setFromObject(o,true)

export function assemble(){
 helmet();body();arms();legs()
 root.updateMatrixWorld(true)
 // Fit the sagittal profile to the reference while keeping the same frontal projection.
 for(const p of parts){
   const was=bounds(p).getCenter(new T.Vector3()),id=p.idCode
   if(['A02','A04','A05','A06','A07','A11','A15'].includes(id))p.scale.z=.849
   if(id==='A01'){p.scale.x=1.032;p.scale.z=1.025}
   if(id==='A03')p.scale.z=1.04
   if(id==='C02'||id==='C03'||id==='C04')p.scale.z=.861
   if(['D02','D03','D05','D08'].includes(id))p.position.z=6.2
   if(['D04','D06','D09'].includes(id))p.position.z=3.1
   if(/^[GH](09|10|12|13)$/.test(id))p.scale.z=1.086
   if(id==='B04')p.scale.z=1.052
   p.updateWorldMatrix(true,true)
   if(offsets[id]){
     p.displace.fromArray(offsets[id])
     p.displace.z=+(p.displace.z+was.z-bounds(p).getCenter(new T.Vector3()).z).toFixed(4)
   }
 }
}
