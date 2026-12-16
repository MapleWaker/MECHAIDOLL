import {X,Z,NZ,sides,box,cut,union,cyl,bevel,bolt,face,hull} from './solid.mjs'

import {skirtStation,backFace} from './cam.js'

// Six independent skirts. A single central eye enters the clevis in the
// front and side. The rear has the opposite arrangement.
function apron(kit,hip,s,front){
  const z=front?1:-1,x=s*skirtStation[0],y=skirtStation[1],pivot=[x,y,z*skirtStation[2]],dir=[0,0,z]
  const id=front?(s>0?'D05':'D08'):(s>0?'D06':'D09')
  const moving=kit.part(id,hip,dir,{fit:front?'单耳入叉':'叉耳合轴',travel:13,
    guide:front?'将甲板背面的单耳插入髋梁双耳之间，再从外侧穿入独立短销。':'将后裙的两只叉耳套在后梁单耳外，留出横向穿销通道。'})
  const loop=(part,x0,w,n)=>{
    const pos=[x0,y,pivot[2]]
    const plate=union(cyl(pos,X,1.86,w,28),box([x0,y,z*(skirtStation[2]+(n>0?1.65:-2.23))],w,3.12,n>0?3.3:4.46))
    part.put(cut(plate,cyl(pos,X,.91,7,32)),'iron')
  }
  for(const t of sides)loop(front?hip:moving,x+t*2.63,1.64,front?-1:1)
  loop(front?moving:hip,x,3.36,front?1:-1)
  const pts=(front?[[4.84,69.7],[15.7,70.3],[20.05,57.9],[7.72,52.94],[4.82,54.77]]:
    [[5,69.85],[15.55,70.15],[19.54,58.3],[16.15,54.65],[5,56.15]]).map(([a,b])=>[a*s,b])
  moving.put(face(pts,z*backFace,z*15.54,.88,s*.14,-.56))
  if(front){
    // Closed stop pads on the stationary cheeks take the weight of the panel.
    for(const t of sides){
      const u=x+t*2.63
      hip.put(bevel([u,66.34,10.53],1.5,1.42,3.24,.13),'iron')
      hip.put(bevel([u,66.23,backFace-.32],1.36,1.09,.64,.07),'rubber')
    }
    moving.put(face([[5.75*s,69.03],[15.39*s,69.57],[16.45*s,65.85],[7.34*s,64.15]],15.27,16.32,.32),'ivory')
    for(const [u,v] of [[7.35,67.99],[14.42,68.34]])moving.put(bolt([s*u,v,16.32],Z,.55),'steel')
  }else{
    for(const u of [7.3,14.4])moving.put(bolt([s*u,67.78,-15.54],NZ,.57),'steel')
    moving.bore(bevel([s*10.8,59.2,-15.53],8,.5,.5,.1),'shade')
  }
  moving.pivot(pivot,[-z,0,0],0,front?55:33)
  kit.pin(moving,pivot,[s,0,0],.82,3.45,{gap:.09,reverse:!front})
}
export function skirts(kit){
  const hip=kit.parts.get('D01')
  hip.put(bevel([0,68.2,7.9],7.7,8.55,4.3,.44),'iron')
  const centre=kit.part('D02',hip,Z,{seat:'D01 中央前梁双槽',guide:'沿正面双槽对正。压紧定位肩，中央腰扣单独安装。'})
  centre.put(face([[-4.22,70.28],[4.22,70.28],[3.76,52.47],[-3.76,52.47]],10.45,15.03,.62))
  centre.put(bevel([0,52.92,13.48],6.3,6.51,4.15,.64),'liner')
  kit.keys(centre,[[-2.1,67.5,10.05],[2.1,67.5,10.05]],{depth:1.9,reach:.96,w:1.65,h:2.85})
  const buckle=kit.part('D03',centre,Z,{finish:'orange',travel:7})
  buckle.put(face([[-3.42,69.4],[3.42,69.4],[2.62,65.31],[-2.62,65.31]],15.16,16.49,.33))
  buckle.bore(face([[-2.5,69.22],[2.5,69.22],[1.04,67.97],[-1.04,67.97]],16.25,16.9,.09),'amber')
  kit.keys(buckle,[[-1.55,67.53,15.03],[1.55,67.53,15.03]],{depth:1.18,h:1.48,reach:.51})
  hip.put(bevel([0,69,-8.4],7.6,7.1,5.5,.4),'iron')
  const back=kit.part('D04',hip,NZ)
  back.put(face([[-4.35,71.5],[4.35,71.5],[3.58,55.97],[-3.58,55.97]],-11.52,-14.46,.75))
  back.bore(bevel([0,66.5,-14.51],5.84,3.2,2.1,.32),'liner')
  back.put(bevel([0,66.5,-13.77],4.2,.82,.78,.12),'steel')
  kit.keys(back,[[-2,69,-11.15],[2,69,-11.15]],{depth:1.65,h:2.1,reach:.85})
  for(const s of sides){
    apron(kit,hip,s,true)
    apron(kit,hip,s,false)
    const x=20.56*s,y=68.68,pivot=[x,y,0],dir=[s,0,0]
    const panel=kit.part(s>0?'D07':'D10',hip,dir,{fit:'纵向耳座',guide:'从髋侧送入单耳。穿前后向短销，检查外翻空间。'})
    const lug=(part,z,w,to)=>{
      const pos=[x,y,z]
      const body=union(cyl(pos,Z,1.92,w,28),box([x+to*s*1.9,y,z],3.8,3.08,w))
      part.put(cut(body,cyl(pos,Z,.91,9)),'iron')
    }
    for(const t of sides)lug(hip,t*2.63,1.64,-1)
    lug(panel,0,3.36,1)
    const shape=hull([[22.84,70.32,4.4],[24.8,70.16,4.35],[28.24,60.2,5.8],[26.76,56.62,5.37],[23.43,59.8,6.55],[22.84,67.6,6.64]]
      .flatMap(([u,v,z])=>[[u*s,v,z],[u*s,v,-z]]))
    panel.put(shape)
    panel.put(bevel([s*23.73,63.8,0],2.25,10.5,10.37,.65),'shade')
    for(const sign of sides){
      const pts=[[22.86,69.93,4.51],[23.98,69.56,5.14],[22.41,68.57,9.95],[21.72,66.76,10.31],
        [21.95,58.01,9.46],[25.83,57.06,5.84],[26.76,60.19,4.25],[22.52,59.11,8.19]]
      panel.put(hull(pts.map(([u,v,w])=>[u*s,v,w*sign])),'ivory')
    }
    panel.put(bolt([s*24.15,67,6.31],Z,.51),'steel')
    panel.travel=4.14
    panel.exit=Z
    panel.pivot(pivot,[0,0,s],0,35)
    kit.pin(panel,pivot,Z,.82,3.45,{gap:.09,name:'纵销'})
  }
}
