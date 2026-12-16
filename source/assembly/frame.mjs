import {X,Y,Z,NY,NX,cut,union,hull,cyl,ring,bevel,box,bolt,rake,sides} from './solid.mjs'

import {hipStation,mirror} from './cam.js'
const paw=.115,shaft=1.34,cheek=4.9,eye=2.42
const bore=shaft+paw
const brake={inner:1.84,outer:2.76,land:eye,thickness:.48,faces:2,mu:.25}
// The gap inside each fork is free all the way to the end of its slot.
// The web above the pivot also ties the two cheeks back into one printable body.
function fork(part,x,y,r=3.6){
  const centre=[x,y,0]
  for(const s of sides){
    const u=x+s*(eye+.14+cheek)/2
    const shape=union(cyl([u,y,0],X,r,cheek-eye-.14),
      box([u,y+2.7,0],cheek-eye-.14,5.4,r*1.64))
    part.put(cut(shape,cyl(centre,X,bore,12)),'gun')
    // Bonded friction pads are shown under compression. They bear on the
    // flat sides of the eye independently of radial pin clearance.
    const pad=ring([x+s*(eye+brake.thickness/2),y,0],X,brake.outer,brake.inner,brake.thickness)
    part.bore(pad,'iron').put(pad,'rubber')
  }
  part.put(bevel([x,y+4.74,0],9.8,1.5,5.42,.24),'iron')
}
function bearing(part,x,y){
  part.put(ring([x,y,0],X,3.12,bore,2*eye),'steel')
  part.put(bevel([x,y-3.37,0],4.8,3.08,4.6,.26),'iron')
}
// Both axes remain horizontal in the A stance. The yokes are joined by a taper,
// with an open window and two broad side lands for the detachable cover.
function link(kit,id,parent,s,top,bottom,name,limits,sign,wide){
  const [x,y]=top,[u,v]=bottom,m=(x+u)/2,mid=(y+v)/2
  const p=kit.part(id,parent,NY,{name,seat:parent.id+' · 叉耳',use:'连接上下两道轴线，承载外甲',finish:'gun',
    fit:'中眼入叉',travel:12,guide:'将中眼从下方推入叉口。对齐圆孔，另装带肩轴销。'})
  p.pivot([x,y,0],[sign,0,0],...limits).joint.brake=brake
  bearing(p,x,y)
  fork(p,u,v)
  const h=y-v-8.8,w=wide?9.2:7.8
  const lean=id.endsWith('.U')?-s*.184:0
  const middle=rake(bevel([m,mid+.28,0],w,h,5.6,.4),mid+.28,lean)
  const strut=hull([[x,y-3.7,2.24],[x,y-3.7,-2.24],[u,v+4.8,2.25],[u,v+4.8,-2.25]]
    .flatMap(([a,b,c])=>[[a+2.36,b,c],[a-2.36,b,c]]))
  p.put(union(strut,middle),'gun')
  p.bore(rake(bevel([m,mid+.28,0],w-5.1,h-2.48,9,.48),mid+.28,lean),'iron')
  kit.pin(p,[x,y,0],[s,0,0],shaft,cheek,{gap:paw})
  return p
}

export function skeleton(kit){
  const chest=kit.part('B02',null,Y,{name:'胸腔主架',seat:'装配基准',use:'连接颈、双肩、脊柱与背包',fit:'主梁',finish:'gun',travel:0,guide:'以胸腔主架为基准，从中央承力结构向四肢装配。'})
  chest.put(bevel([0,93,0],37,15.5,12,.9))
  for(const s of sides){
    chest.bore(bevel([s*11.5,93,0],8.6,9.3,16,1.26),'iron')
    chest.put(bolt([s*16.93,98.2,6],Z,.72),'steel')
    chest.put(bolt([s*16.93,87.75,6],Z,.61),'steel')
  }
  chest.bore(bevel([0,93,0],8.2,11.8,16,.78),'iron')
  chest.put(bevel([0,81.8,0],12.8,10,9.4,.62),'iron')
  chest.bore(bevel([0,81.9,0],6.6,5.8,12,.5))

  chest.put(cyl([0,77.2,0],Y,7.4,1.6,48),'steel')
  chest.put(cyl([0,75.8,0],Y,6.2,1.4,48),'liner')
  // Flush magnetic thrust rings locate the two vertical journals axially.
  chest.bore(cyl([0,78,0],Y,3.11,7,40),'iron')
  // Front baffle leaves the journal bore and both side attachments clear.
  chest.put(bevel([0,81.96,3.84],7.28,6.17,1.05,.25),'liner')
  for(const v of [79.92,81.29,82.66,84.03])chest.put(bevel([0,v,4.38],6.45,.71,.51,.15),'gun')
  const thrust=(y,d,r)=>{
    const pos=[0,y+.18*d,0]
    chest.bore(ring(pos,Y,r+1.82,r+.44,.36,48),'liner')
    chest.put(ring(pos,Y,r+1.82,r+.44,.36,48),'magnet')
  }
  thrust(75.1,1,3)
  const hip=kit.part('D01',chest,NY,{name:'骨盆横梁',seat:'B02 · 腰部轴套',use:'支承双髋、六个裙甲铰座与中央护甲',finish:'gun',fit:'腰轴承台',guide:'腰轴沿脊柱中心向上插入，使止推环贴住轴套端面的磁环。'})
  hip.put(bevel([0,69.7,0],35.8,7.2,13.2,.85))
  hip.put(cyl([0,74.13,0],Y,7.2,1.94,48),'steel')
  hip.put(cyl([0,76.54,0],Y,3,3.6,40),'iron')
  hip.pivot([0,75.1,0],Y,-12,12)
  hip.sites.push({type:'journal',at:[0,75.1,0],r:3,depth:3.24,side:.11})
  const neck=kit.part('B01',chest,Y,{name:'颈部转轴',seat:'B02 · 颈轴孔',use:'头框绕纵轴旋转',fit:'颈轴承台',finish:'steel',guide:'下落至止推肩贴合颈座磁环，绕纵轴回转。'})
  chest.put(cyl([0,101.17,0],Y,6.45,1.56,48),'iron')
  chest.bore(cyl([0,100.4,0],Y,2.61,4.3,40),'liner')
  thrust(101.95,-1,2.5)
  neck.put(cyl([0,100.87,0],Y,2.5,3.64,40))
  neck.put(cyl([0,102.95,0],Y,5.45,2,48))
  neck.put(cyl([0,104.51,0],Y,5.1,1.32,48),'gun')
  neck.pivot([0,101.95,0],Y,-30,30)
  neck.sites.push({type:'journal',at:[0,101.95,0],r:2.5,depth:2.9,side:.11})
  for(const s of sides){
    const a=s>0?'E':'F',l=s>0?'G':'H',side=s>0?'左':'右',out=[s,0,0]
    const shoulder=kit.part(a+'01',chest,out,{name:side+'肩部转轴',seat:'B02 · '+side+'肩梁端',use:'侧接胸梁，向上支承肩托，向下连接上臂',finish:'gun',travel:16})
    shoulder.put(bevel([s*21.5,96,0],5.5,8.4,8,.46))
    shoulder.put(cyl([s*25.5,97,0],X,3.28,5.5,40),'steel')
    shoulder.put(cyl([s*24.62,97,0],X,3.74,1.15,40),'liner')
    fork(shoulder,s*32,98)
    shoulder.bore(cyl([s*32,98,0],X,bore,12))
    kit.keys(shoulder,[[s*18.5,96,2],[s*18.5,96,-2]],{reach:.97,w:1.72,h:3.1,depth:1.77})
    const carrier=kit.part(a+'02',shoulder,Y,{name:side+'门形肩托',seat:shoulder.id+' · 叉座上沿',use:'支承肩甲及顶盖，独立于摆臂',finish:'gun'})
    carrier.put(bevel([s*32,105.25,0],16,3,14,.48))
    for(const t of sides){
      carrier.put(bevel([s*32+t*6.65,101.28,0],3.2,9,13.5,.4))
      carrier.bore(bevel([s*32+t*6.65,98.45,0],5.2,7.8,8.2,.24),'iron')
      carrier.put(bevel([s*32+t*3.25,107.29,0],1.9,1.3,12,.16),'amber')
      carrier.put(bevel([s*32+t*3.25,107.67,0],2.46,.54,12,.07),'steel')
    }
    kit.keys(carrier,[[s*32-3.1,103.49,0],[s*32+3.1,103.49,0]],{reach:.77,depth:1.18,w:1.5,h:2.5})
    const upper=link(kit,a+'01.U',shoulder,s,[s*32,98],[s*36,79],side+'上臂开孔梁',[0,45],-1,false)
    // Clear the shoulder fork first, then leave to the side instead of
    // extending the path down past the feet of an already seated model.
    upper.exit=out
    const fore=link(kit,a+'07',upper,s,[s*36,79],[s*40,60],side+'肘轴与前臂梁',[0,80],-1,false)
    const hand=kit.part(a+'11',fore,NY,{name:side+'掌架',seat:fore.id+' · 腕叉',use:'握持指节，支承手背甲',fit:'腕部轴眼',finish:'gun'})
    bearing(hand,s*40,60)
    hand.put(bevel([s*40,53.1,0],8.6,5.85,8,.7))
    hand.pivot([s*40,60,0],NX,-12,18).joint.brake=brake
    kit.pin(hand,[s*40,60,0],out,shaft,cheek,{gap:paw})
    const fingers=kit.part(a+'12',hand,Z,{name:side+'指节组件',seat:hand.id+' · 指根定位孔',use:'收拢指节并保护掌心',finish:'iron'})
    fingers.put(bevel([s*40,52.5,4.63],7.94,5.18,.92,.28))
    for(let j=-1.5;j<=1.5;j++){
      const x=s*40+j*2
      fingers.put(bevel([x,52,5.56],1.88,5.6,2.25,.3),j===-1.5?'gun':'iron')
      fingers.put(bevel([x,49.06,4],1.88,1.9,4.1,.31),'liner')
    }
    fingers.put(bevel([s*36.35,54.08,5.94],2.4,3.65,2.78,.36),'gun')
    kit.keys(fingers,[[s*38,53.5,4],[s*42,53.5,4]],{reach:.54})
    const [legX,legY]=mirror(hipStation,s),kneeX=s*16.2,ankleX=s*20.3
    fork(hip,legX,legY)
    const femur=link(kit,l+'02.T',hip,s,[legX,legY],[kneeX,40.5],side+'大腿承力梁',[0,40],-1,true)
    const hipPin=kit.parts.get(femur.id+'.P')
    hipPin.travel=10.55
    hipPin.exit=Z
    femur.exit=Z
    const shin=link(kit,l+'02',femur,s,[kneeX,40.5],[ankleX,17],side+'膝轴与胫梁',[0,65],1,true)
    const ankle=kit.part(l+'07',shin,NY,{name:side+'踝部叉座',seat:shin.id+' · 踝轴孔',use:'将胫梁的载荷传到足梁',finish:'steel',fit:'踝部轴眼'})
    bearing(ankle,ankleX,17)
    ankle.put(bevel([ankleX,12.22,0],8.4,1.84,6.2,.35),'gun')
    ankle.pivot([ankleX,17,0],X,-12,12).joint.brake=brake
    kit.pin(ankle,[ankleX,17,0],out,shaft,cheek,{gap:paw,socket:.65})
    const foot=kit.part(l+'09',ankle,NY,{name:side+'足梁与前掌',seat:ankle.id+' · 双榫底面',use:'足底双梁将踝座与前后承重点连接',finish:'gun'})
    foot.put(bevel([ankleX,9.76,0],13.8,2.7,9,.45))
    for(const t of sides){
      foot.put(bevel([ankleX+t*5.1,6.42,1.9],3.4,5.2,22,.48),'iron')
    }
    foot.put(bevel([ankleX,2.57,10.1],19.7,3.14,14.1,.8))
    foot.put(bevel([ankleX,.73,10.1],19.25,1.46,13.7,.42),'rubber')
    for(let z=5;z<17;z+=2.7)foot.bore(box([ankleX,.06,z],21,.56,.63),'rubber')
    kit.keys(foot,[[ankleX-2.4,11.3,0],[ankleX+2.4,11.3,0]],{reach:.77,w:1.8,h:2.2,depth:1.5})
    const heel=kit.part(l+'08',foot,NY,{name:side+'后跟基座',seat:foot.id+' · 后掌双梁',use:'后方接地承托',finish:'gun'})
    heel.put(bevel([ankleX,2.38,-5.75],16.4,2.64,12.9,.61))
    heel.put(bevel([ankleX,.73,-5.75],16.16,1.46,12.45,.34),'rubber')
    for(let z=-10.3;z<0;z+=2.65)heel.bore(box([ankleX,.06,z],17,.55,.65),'rubber')
    kit.keys(heel,[[ankleX-5.1,3.82,-6.4],[ankleX+5.1,3.82,-6.4]],{reach:.7,w:1.7,h:2.6})
  }
}
