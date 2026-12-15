import { group, cyl, ring } from './kit.js'
import { bead, oval, vessel } from './curves.js'

export function mirror(piece) {
  // 后视时沿本地 +Z 逐层装配。镜面朝后，八枚外乳、八枚小乳共用两道同心圆。
  const make = (name, key, delta) =>
    group(piece('pack',name,key,delta),[0,326,-80],[0,Math.PI,0])
  const hub = make('镜架','joint',[146,-50,-102])
  cyl(hub,[0,0,-1],47,23,'z',undefined,64,3)
  cyl(hub,[0,0,7],51,6,'z','steel',64,1)
  const disk = make('古镜背盘','steel',[242,23,-142])
  cyl(disk,[0,0,17],65,16,'z',undefined,80,2.4)
  ring(disk,[0,0,25],61,59,1,'z','joint',80)
  const edge = make('镜缘','steel',[370,42,-164])
  ring(edge,[0,0,24],65.3,60.5,4,'z',undefined,80)
  bead(edge,[0,0,26],63,2.1)
  const field = make('内区弦纹','steel',[235,-102,-184])
  for (const r of [17,36]) {
    ring(field,[0,0,25.3],r+2.2,r-2.2,1.8,'z','joint',60)
    bead(field,[0,0,26],r,1.65)
  }
  for (const [i, radius] of [47,26].entries()) {
    const bosses = make(i?'内圈小乳钉':'八方镜乳','steel',[i?337:376,i?-159:-72,-204])
    for (let j=0; j<8; j++) {
      const a = j*Math.PI/4, r = i ? 3.8 : 6.8
      const x = radius*Math.sin(a), y = radius*Math.cos(a)
      cyl(bosses,[x,y,25.5],r+.45,1.6,'z','joint',24)
      oval(bosses,[x,y,25.6],[r,r,r*.9])
    }
  }
  const jade = make('碧玉镜钮','light',[321,-215,-238])
  jade.paint.emissiveIntensity = .015
  jade.paint.roughness = .23
  const cab = group(jade,[0,0,0],[Math.PI/2,0,0])
  vessel(cab,[[25,14],[26,16],[29,16],[33,15],[36,12],[38,8],[39,3],[39.1,1]])
  bead(jade,[0,0,26.8],16.3,1.4,'z','steel')
}
