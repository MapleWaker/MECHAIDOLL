import {X,Y,Z,NZ,sides,M,box,bevel,union,cut,cyl,bolt,face,hull,prism} from './solid.mjs'

const dome=(x,y,z)=>M.sphere(1,64).scale([x,y,z]).translate([0,130,-.8])
const mirrored=(pts,s)=>pts.map(([u,v])=>[s*u,v])

function cage(kit){
  const frame=kit.part('A02',kit.parts.get('B01'),Y,{name:'头部拱梁框',seat:'B01 · 颈轴顶面',use:'支承双目、头盔、天线和下颌护甲',finish:'gun',travel:20})
  const chamber=bevel([0,122,0],36.46,19.6,26,2.36)
  frame.put(cut(chamber,bevel([0,122,0],29.5,13.4,33,2.02),bevel([0,121.2,0],27,26,19,1.55)))
  frame.put(bevel([0,110.23,0],15.45,9.72,20.74,1.28))
  frame.bore(bevel([0,111.07,0],9.34,5.46,26,.86),'iron')
  frame.put(bevel([0,114.55,10.84],18.11,4.65,5.29,.47))
  frame.put(bevel([0,129.6,12.27],31.91,3.8,3.2,.42),'iron')
  frame.put(bevel([0,122.03,11],3.81,15.84,3.98,.42),'gun')
  kit.keys(frame,[[-2.35,105.17,0],[2.35,105.17,0]],{w:1.31,h:2,reach:.96,depth:1})
  // Light baffle following the lower rim of each optical pod.
  for(const s of sides){
    frame.put(face(mirrored([[.3,121.79],[13.8,121.68],[12.67,116.71],[7.26,114.82],[.27,116.1]],s),10.8,12.94,.36),'liner')
  }
  // Hollow cross ribs inside the crown. The helmet clears these in vertical travel.
  const vault=cut(dome(18.17,17.31,15.4),dome(15.87,15.01,13.1))
  const ribs=union(box([0,141,-5],46,25,2.41),box([0,141,4],46,25,2.41),box([0,141,-.8],3.47,25,36))
  frame.put(vault.intersect(ribs).intersect(box([0,140.1,0],44,20,40)),'iron')
  for(const s of sides){
    frame.put(bevel([s*18.49,124.56,0],4.94,13.94,14.82,.8),'iron')
    frame.put(cyl([s*20.21,124.51,0],X,6.32,3.08,12),'gun')
    frame.put(bevel([s*21.73,130.12,0],3.6,3.68,5.24,.42),'gun')
    frame.put(bevel([s*14.27,117.44,11.35],5.25,8.6,5,.42),'iron')
  }
  frame.put(bevel([0,144.86,6.35],6.36,4.12,5.86,.36),'iron')
  return frame
}
export function head(kit){
  const frame=cage(kit)
  const eyes=kit.part('A05',frame,Z,{name:'双目传感器',seat:'A02 · 眼梁中央',use:'提供双目光学采集与青色状态指示',finish:'liner',guide:'将联体镜座嵌入眼梁。两枚光学元件随头框保留。'})
  eyes.put(bevel([0,123.14,14.75],29.77,7.62,1.36,.64))
  for(const s of sides){
    eyes.put(face(mirrored([[1.14,125.39],[14.92,128.39],[14.64,120.41],[9.67,116.88],[1.37,119.21]],s),14.22,16.13,.53),'liner')
    eyes.put(face(mirrored([[2.91,122.73],[13.22,126.26],[12.53,121.81],[8.65,118.92],[3.76,120.31]],s),15.83,16.49,.38),'aqua')
  }
  for(const s of sides){
    eyes.put(face(mirrored([[3.75,122.52],[12.19,125.44],[11.91,122.5],[8.41,119.85],[4.51,120.78]],s),16.41,16.61,.14),'lens')
    eyes.put(face(mirrored([[4.3,122.3],[11.88,124.99],[11.63,124.42],[4.5,121.86]],s),16.56,16.72,.06),'spark')
  }
  kit.keys(eyes,[[0,123.45,12.99]],{reach:1.69,w:2.23,h:3.95,depth:1.35})
  const crown=kit.part('A01',frame,Y,{fit:'盔顶四柱',guide:'四个柱脚避开拱梁，自正上方下落，罩住头框。中央留出导流罩的通道。',travel:23})
  const hemi=cut(dome(20.54,20.51,18.62),dome(18.81,18.51,16.87)).intersect(box([0,143.13,-.8],47,22.1,41))
  crown.put(cut(hemi,box([0,149.2,6.35],7.48,9.58,6.78)))
  for(const s of sides){
    for(const t of sides){
      crown.put(bevel([s*16.28,135.84,t*1.55],2.44,7.2,1.83,.24),'ivory')
    }
  }
  // A brow ledge returns to the skull, closing the wedge above the optic.
  for(const s of sides){
    const ledge=hull([[2.86,132.21,16.99],[15.45,132.17,8.23],[18.56,132.16,7.38],[18.31,135.36,9.61],[16.17,135.27,13.62],[8.7,140.13,14.58],[3.18,139.58,16.25],[1.18,132.22,17.41],[15.13,132.19,17.43],[16.04,135.12,16.6]].map(([x,y,z])=>[x*s,y,z]))
    crown.put(cut(ledge,dome(18.81,18.51,16.87)))
    const seam=cyl([s*12.84,136.24,13.76],Z,.38,4.2,12)
    crown.bore(seam,'iron')
  }
  kit.keys(crown,sides.flatMap(s=>sides.map(t=>[s*16.28,131.8,t*1.55])),{w:1.12,h:.89,reach:1.04,lip:.24})
  const duct=kit.part('A10',frame,Y,{guide:'穿过顶壳预留方孔，定位在中间纵梁，进气开口朝前。'}).after(crown)
  duct.put(bevel([0,149.61,6.35],5.46,5.02,5.12,.37),'gun')
  duct.put(cut(hull([[151.73,1.5,5.26],[152.26,2.5,5.12],[152.26,13.21,5.19],[150.74,15.15,5.63],[142.41,16.38,6.7],[142.48,12.11,6.82]]
    .flatMap(([y,z,u])=>[[u,y,z],[-u,y,z]])),dome(20.8,20.78,18.89)))
  duct.bore(bevel([0,146.26,15.43],9.77,4.43,6.3,.49),'liner')
  kit.keys(duct,[[-1.46,146.92,6.35],[1.46,146.92,6.35]],{reach:.8})
  const visor=kit.part('A04',frame,Z,{finish:'smoke',fit:'光窗外缘双榫',guide:'从正面装入烟色光窗。通过两侧的边框止口定位，双目保持独立。'}).after(eyes)
  visor.put(face([[-16.12,127.4],[16.12,127.4],[15.51,120.05],[10.05,116.83],[0,116.27],[-10.05,116.83],[-15.51,120.05]],16.81,17.33,.27))
  for(const s of sides)visor.put(bevel([s*15.65,123.81,15.67],1.09,6.06,3.29,.2),'iron')
  kit.keys(visor,[[-15.76,123.71,13],[15.76,123.71,13]],{w:.84,h:2.04,reach:1.76,depth:1.21,lip:.24})
  const brow=kit.part('A08',frame,Z,{fit:'眉梁双榫'})
  for(const s of sides){
    brow.put(face(mirrored([[-.57,129.57],[14.67,133.01],[19.46,135.76],[18.71,129.13],[3.78,124.5],[-.49,123.1]],s),17.78,21.18,.58))
    brow.put(bevel([s*10.94,130.22,16.26],4.1,2.61,4.26,.32),'ivory')
  }
  for(const s of sides){
    brow.put(hull([[16.15,131.81,18.4],[19.22,131.95,18.52],[18.53,129.22,17.96],[18.62,128.71,10.94],[19.71,130.05,9.49],[19.71,131.83,9.54],[18.62,131.78,10.87],[16.15,128.64,17.94]].map(([x,y,z])=>[s*x,y,z])),'ivory')
    brow.put(bevel([s*7.61,129.89,15.97],11.12,3.44,3.58,.4),'ivory')
  }
  kit.keys(brow,sides.map(s=>[s*10.94,130.12,13.87]),{reach:1.03,w:1.55,h:1.36})
  const crest=kit.part('A09',brow,Z,{fit:'额心方榫'})
  crest.put(cut(hull([[0,122.22,23.63],[-4.66,127.16,21.76],[4.66,127.16,21.76],[-7.53,138.92,18.52],[7.53,138.92,18.52],[0,140.06,21.11],[0,132.46,24.15],[0,135.17,18.22]]),box([0,127.1,18.24],22,10,6.34)))
  crest.put(hull([[-6.48,139.03,18.96],[0,139.91,20.89],[6.48,139.03,18.96],[-4.06,141.89,16.69],[4.06,141.89,16.69],[0,138.36,16.89],[0,135.87,19.98]]),'ivory')
  kit.keys(crest,[[0,127.37,21.18]],{w:2.5,h:1.58,reach:1.03})
  const chin=kit.part('A06',frame,Z,{fit:'下梁双榫'})
  chin.put(face([[-8.21,115.03],[0,117.12],[8.21,115.03],[5.41,108.37],[2.36,105.91],[-2.36,105.91],[-5.41,108.37]],17.78,21.52,.96))
  chin.put(bevel([0,113.9,15.92],11.85,3.93,4.49,.5),'ivory')
  chin.put(face([[-6.93,114.4],[6.93,114.4],[4.3,107.21],[-4.3,107.21]],14.15,18.41,.42),'iron')
  for(const s of sides)for(const y of [114.61,112.47]){
    chin.bore(prism(mirrored([[0,y],[3.07,y-.91],[3.07,y-1.8],[0,y-.89]],s),21.21,2.97),'liner')
  }
  kit.keys(chin,[[-4,114.31,13.485],[4,114.31,13.485]],{w:1.7,h:1.49,reach:.98})
  const jaw=kit.part('A07',chin,Z,{finish:'liner',fit:'下颌方榫'})
  jaw.put(face([[-2.43,110.12],[2.43,110.12],[3.16,106.31],[2.4,104.89],[-2.4,104.89],[-3.16,106.31]],21.68,24.01,.47))
  kit.keys(jaw,[[0,108.41,21.52]],{w:2.15,h:1.24,reach:.75})
  for(const s of sides){
    const out=[s,0,0],n=s>0?15:11
    const cheek=kit.part('A'+n,frame,Z,{guide:'内折面让开光窗，将方榫嵌入侧梁的前槽。'})
    cheek.put(cut(hull([[8.9,113.72,18.2],[8.66,107.74,17.9],[10.84,107.23,16.69],[18.73,116.5,14.18],[18.72,123.71,14.24],[17.01,124.04,15.78],[17.49,119.14,17.25],[10.02,115.26,18.28],[9.51,108.71,14.24],[9.31,114.63,15.43],[14.74,117.25,14.17]]
      .map(([x,y,z])=>[x*s,y,z])),box([s*9.25,125.62,16.5],14.78,17.07,7)))
    cheek.put(bevel([s*13.14,115.66,14.64],3.46,2.74,1.18,.24),'ivory')
    cheek.put(hull([[8.82,107.66,17.4],[9.32,114.79,18.23],[17.82,117.81,15.25],[19.43,121.82,8.52],[19.79,115.04,8.29],[13.38,110.01,7.01],[10.2,108.37,8.13],[9.73,109.9,13.37],[19.6,122.26,14.92],[19.7,115.67,13.12],[16.25,116.82,15.69]].map(([u,v,w])=>[s*u,v,w])).subtract(box([s*8.55,122.14,5.05],19.96,20.8,18.12)))
    cheek.put(bevel([s*9.37,111.36,17.87],.77,6.64,1.1,.21),'ivory')
    cheek.put(bolt([s*19.71,116.6,11.46],out,.55),'steel')
    kit.keys(cheek,[[13.26*s,116.57,13.85]],{w:1.13,h:1.77,reach:1.52})
    const ear=kit.part('A'+(n+1),frame,out,{fit:'耳座双榫'})
    ear.put(cyl([s*24.89,124.53,0],X,7.83,2.23,8))
    ear.put(cyl([s*23.1,124.32,0],X,5.78,2.39,8),'iron')
    ear.bore(box([s*22.3,131.04,0],2.95,6.1,5.67),'iron')
    ear.put(bevel([s*24.63,124.41,5.9],2.44,10.81,3.06,.71))
    ear.put(bolt([s*24.67,120.72,7.44],Z,.39),'steel')
    ear.put(cyl([s*26.16,124.53,0],X,6.29,1.37,8),'steel')
    ear.put(cyl([s*26.80,124.53,0],X,5.72,.91,8),'ivory')
    for(const t of sides)ear.put(bolt([27.255*s,124.53,t*4.33],out,.35),'iron')
    kit.keys(ear,[[21.75*s,124.5,2.73],[21.75*s,124.5,-2.73]],{reach:2.53})
    const aerial=kit.part('A'+(n+2),frame,Y,{finish:'resin',fit:'天线方榫',guide:'天线根部对准耳舱顶面的方孔，向下插至挡肩。'})
    aerial.put(hull([[20.99,132.2,2.14],[23.29,132.2,2.14],[27.83,154.22,.94],[25.77,154.22,.94]]
      .flatMap(([x,y,z])=>[[s*x,y,z],[s*x,y,-z]])))
    aerial.put(bevel([s*22.29,133.21,0],3.09,2.01,4.53,.23),'iron')
    kit.keys(aerial,[[s*22.15,131.96,0]],{w:1.49,h:1.74,reach:.98})
    const tip=kit.part('A'+(n+3),aerial,Y,{finish:'orange',fit:'端帽插榫',travel:6})
    tip.put(hull([[25.81,154.32,.92],[27.87,154.32,.92],[28.68,159.56,.51],[28.32,160,.41],[27.53,160,.41]]
      .flatMap(([x,y,z])=>[[s*x,y,z],[s*x,y,-z]])))
    kit.keys(tip,[[s*26.79,154.22,0]],{w:.94,h:.83,lip:.24,reach:.63,depth:1.06})
  }
  const back=kit.part('A03',frame,NZ,{fit:'后梁双榫'})
  back.put(face([[-17.66,131.4],[17.66,131.4],[16.99,118.04],[7.65,107.91],[-7.65,107.91],[-16.99,118.04]],-13.38,-17.93,1.72))
  for(const s of sides){
    back.put(hull([[18.66,131.44,-8.26],[19.79,131.44,-8.31],[19.81,118.06,-8.35],[15.14,116.32,-16.21],[16.03,130.1,-16.63],[18.68,118.11,-8.31],[19.22,119.3,-14.34],[19.18,130.51,-14.58],[16.08,118.5,-14.31]].map(([x,y,z])=>[x*s,y,z])).subtract(box([s*9.21,122,-5.3],18.69,22,15.88)),'ivory')
  }
  back.bore(box([0,132,-14.82],4.11,4.3,4.02))
  back.put(bevel([0,111.86,-17.47],13.38,5.35,3.01,.63),'gun')
  for(const y of [110.83,112.82])back.bore(bevel([0,y,-18.93],10.58,.96,1.76,.21),'liner')
  for(const s of sides)back.put(bolt([s*12.8,125.87,-17.93],NZ,.68),'steel')
  kit.keys(back,[[-15.69,124,-13],[15.69,124,-13]],{w:1.31,h:2.87,depth:1.6,reach:1.33})
}
