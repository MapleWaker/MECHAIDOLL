import {X,Y,Z,NZ,sides,cyl,ring,cut,union,box,bevel,face,bolt,around} from './solid.mjs'

export function torso(kit){
  const chest=kit.parts.get('B02')
  const collar=kit.part('B03',chest,Z,{fit:'开口领圈',guide:'U 形领圈的开口朝后。沿颈座两侧水平送入，避开颈轴。'})
  collar.put(cut(bevel([0,102.04,0],20,2.18,16,.63),cyl([0,102,0],Y,6.86,6,48),box([0,102,-4.99],13.72,6,10)))
  collar.put(face([[-9.25,102.86],[9.25,102.86],[6.07,98.32],[-6.07,98.32]],7.53,9.55,.48))
  for(const s of sides)collar.put(bevel([s*7.51,100.25,7.64],1.15,2.88,2.28,.18))
  kit.keys(collar,[[7.51,99.71,6],[-7.51,99.71,6]],{reach:1.16,w:.79,h:.81,lip:.24})
  const bridge=kit.part('B04',chest,Z)
  bridge.put(face([[-6.72,97.88],[6.72,97.88],[5.53,91.26],[4.8,90.2],[-4.8,90.2],[-5.53,91.26]],6.3,11.7,.84,0,-.04))
  bridge.put(face([[-5.56,93.2],[5.56,93.2],[4.14,90.7],[-4.14,90.7]],11.23,12.07,.23),'shade')
  bridge.bore(bevel([0,90.65,11.54],7.46,2.32,3.96,.3),'iron')
  kit.keys(bridge,[[-5.45,95.62,6],[5.45,95.62,6]],{w:1.26,h:1.85,reach:.85})
  const abdomen=kit.part('B05',chest,Z,{finish:'blue',travel:10})
  abdomen.put(face([[-12.3,83.35],[12.3,83.35],[10.69,78.42],[-10.69,78.42]],5.36,9.65,.6))
  abdomen.bore(bevel([0,82,8.5],10.9,6.61,9,.5),'iron')
  for(const s of sides)abdomen.put(bevel([s*8.23,82,4.34],3.15,3.58,5.25,.4),'gun')
  kit.keys(abdomen,[[-5.31,82,4.7],[5.31,82,4.7]],{w:1.15,h:2.1,lip:.24,reach:2.58})
  chest.put(bevel([0,87.29,7.48],9.68,5.03,5.32,.63),'liner')
  chest.put(bevel([0,86.91,10.62],7.33,4.15,1.57,.41),'gun')
  chest.put(cyl([0,86.79,11.35],Z,1.58,.38,12),'steel')
  chest.put(cyl([0,86.79,11.58],Z,.79,.28,8),'amber')
  const door=kit.part('B06',chest,Z,{finish:'orange',fit:'检修口铰座',guide:'下耳对齐两侧轴孔后穿入短销。合盖时上缘贴住两侧缓冲圈，磁吸件保持闭合。'})
  const pin=[0,82,11.75]
  for(const s of sides){
    const p=[3.15*s,82,11.75]
    const bracket=union(cyl(p,X,1.34,1.72),box([3.15*s,82,9.13],1.72,2.47,5.24),box([3.62*s,82,5.4],1.27,2.47,3.4))
    chest.put(cut(bracket,cyl(pin,X,.716,11)),'iron')
  }
  door.put(cut(union(cyl(pin,X,1.35,4.27),box([0,82.8,12.54],4.27,2.4,2.22)),cyl(pin,X,.716,10)),'steel')
  door.put(face([[-4.23,90.07],[4.23,90.07],[5.02,87.34],[2.08,82.61],[-2.08,82.61],[-5.02,87.34]],13.26,16.33,.77))
  door.put(bevel([0,89.43,14],5.83,.65,3.04,.13),'amber')
  door.pivot(pin,X,0,64)
  // Two magnetic seats hold the closed door. The soft rim sets the stop,
  // leaving an air gap between the pole and the embedded steel keeper.
  door.joint.catch={at:[],gap:.2,radius:.55,stop:.9}
  for(const s of sides){
    const x=3.02*s,y=88.04
    const seat=door.joint.catch
    seat.at.push([x,y,13.26])
    chest.put(cyl([x,y,11.17],Z,.9,3.46),'gun')
    chest.put(cyl([x,y,12.98],Z,seat.radius,.16),'magnet')
    chest.put(ring([x,y,13.08],Z,seat.stop,.61,.36),'rubber')
    const keeper=cyl([x,y,13.46],Z,.57,.4)
    door.bore(keeper,'liner').put(keeper,'steel')
  }
  kit.pin(door,pin,X,.636,4.01,{gap:.08})
  for(const s of sides){
    const lid=kit.part(s>0?'B09':'B07',chest,Z,{finish:'blue'})
    lid.put(face([[6.96,97.96],[10.55,100.91],[17.33,101.45],[20.35,97.6],[19.29,86.25],[16.74,82.83],[7.1,84.42]].map(([u,v])=>[s*u,v]),6.4,13,.89))
    const tilt=angle=>[0,0,angle*s]
    const c=[s*13.12,91.13,12.6]
    const rot=b=>around(b,tilt(9),c)
    lid.bore(rot(bevel([s*13.12,91.13,10.49],10.12,7.92,10,.53)),'iron')
    lid.put(bolt([s*14.42,98.52,13],Z,.95),'steel')
    lid.put(bolt([s*8.72,85.59,13],Z,.37),'steel')
    kit.keys(lid,[[s*11.5,99.15,6],[s*11.5,86.76,6]],{w:1.72,h:1.1,reach:1.2})
    const vent=kit.part(s>0?'B10':'B08',lid,Z,{finish:'nickel',fit:'风道止口',guide:'让格栅筒身穿入斜置风口，两侧弹性条贴住风道，推至法兰靠肩。'})
    const body=union(bevel([s*13.12,91.13,11.1],9.86,7.66,4.3,.48),bevel([s*13.12,91.13,13.43],11.1,8.88,.86,.34))
    vent.put(rot(cut(body,bevel([s*13.12,91.13,11.4],8.7,6.36,9,.28))))
    for(const j of [-1,0,1]){
      const p=[s*13.12,91.13+j*1.96,12.6]
      vent.put(rot(around(bevel(p,9.23,.8,2.1,.12),[-21,0,0],p)),'orange')
    }
    for(const t of sides)vent.put(rot(bevel([c[0]+t*4.89,c[1],10.19],.34,4.77,.74,.08)),'rubber')
    vent.sites.push({type:'flange',at:[c[0],c[1],13],w:9.86,h:7.66,depth:4.05,side:.13,roll:9*s,pad:2.81})
  }
  pack(kit,chest)
}
function pack(kit,chest){
  const pack=kit.part('C01',chest,NZ,{name:'背包承载框',seat:'B02 · 胸架后梁',use:'收纳后部散热舱与检修口',finish:'gun',travel:15})
  pack.put(bevel([0,90.62,-10.64],32,17.63,8.54,.77))
  for(const s of sides){
    for(let j=0;j<3;j++)pack.bore(bevel([11.71*s,99.46,-8.82-j*1.56],5.21,2.4,.86,.2),'liner')
    pack.put(bolt([16*s,96.52,-10.22],[s,0,0],.79),'steel')
  }
  pack.bore(bevel([0,91,-13.48],12.64,13.58,7,.63),'iron')
  for(const s of sides){
    pack.bore(bevel([s*11.68,89.39,-13.5],6.54,10.66,10,.58),'iron')
    pack.put(bevel([s*5.26,91,-10.62],1.63,12.8,3.12,.24),'steel')
    pack.put(bevel([s*3.15,91,-10.36],1.57,11.5,2.5,.2),'orange')
  }
  kit.keys(pack,[[-11.4,99,-6],[11.4,99,-6],[-10.3,86.72,-6],[10.3,86.72,-6]],{reach:1.26,w:2,h:1.14})
  const door=kit.part('C02',pack,NZ)
  door.put(bevel([0,90.91,-16.54],16,17.12,2.96,.92))
  door.bore(bevel([0,91,-17.65],10.43,2.3,2.2,.3),'iron')
  door.put(bevel([0,91,-16.96],7.96,1.23,1.1,.15),'amber')
  for(const s of sides)for(const t of sides)door.put(bolt([s*5.72,90.9+6.33*t,-18.02],NZ,.61),'steel')
  kit.keys(door,[[0,98.51,-14.91],[0,83.29,-14.91]],{w:2.2,h:.88,reach:.86})
  for(const s of sides){
    const duct=kit.part(s>0?'C03':'C04',pack,NZ,{finish:'gun',fit:'方形法兰',guide:'从背面把导风筒送入独立开口，两侧弹性条夹持筒身，四边法兰贴住密封面。'})
    const p=[s*11.68,89.39,-14.91]
    const tube=union(bevel([p[0],p[1],-14.43],6.24,10.36,7,.46),bevel([s*12.03,p[1],-16.95],7.57,13,4.08,.61))
    duct.put(cut(tube,bevel([p[0],p[1],-15],5.44,9.46,13,.3)))
    for(const i of [-1.5,-.5,.5,1.5]){
      const pos=[p[0],p[1]+i*2.2,-17.08]
      duct.put(around(bevel(pos,5.73,.75,3.8,.13),[16,0,0],pos),'iron')
    }
    for(const t of sides)duct.put(bevel([p[0]+t*3.1,p[1],-12.56],.34,7.02,.7,.08),'rubber')
    duct.sites.push({type:'flange',at:p,w:6.24,h:10.36,depth:3.98,side:.15,roll:0,pad:2.35})
  }
}
