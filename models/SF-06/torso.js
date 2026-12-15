import { T, box, cyl, group, loft, mesh, ring } from './kit.js'
import { plate, prow } from './armor.js'

const sides = [[1, '左'], [-1, '右']]

function frame(make) {
  const body = make('胸腔承架', 'joint', [0,42,-15])
  loft(body, [
    [264,0,-2,102,90,14], [274,0,-3,128,102,17], [307,0,0,153,116,20],
    [344,0,0,152,110,18], [365,0,1,137,99,16], [371,0,0,103,92,16]
  ])
  cyl(body, [0,344,0], 21, 152, 'x', 'ink', 28, 2.5)
  for (const [s] of sides) {
    cyl(body, [s*71,344,0], 25, 10, 'x', undefined, 24, 2)
    box(body, [s*50,319,-49], [16,79,17], 4, [0,0,-.08*s], 'ink')
  }

  const neck = make('颈部转轴', 'joint', [0,167,0])
  cyl(neck, [0,375,0], 31, 38, 'y', undefined, 28, 2)
  cyl(neck, [0,378,0], 34, 8, 'y', 'ink', 32, 1.6)
  cyl(neck, [0,384,0], 32, 4, 'y', 'shade', 32, 1)

  const ab = make('腰腹叠甲', 'joint', [0,-86,9])
  loft(ab, [[243,0,0,110,95,18],[253,0,2,126,99,15],[270,0,2,114,99,15],
    [282,0,3,132,108,20],[295,0,4,140,108,16]])
  loft(ab, [[264,0,2,117,102,15],[269,0,2,118,103,16]], 'ink')
  for (const [s] of sides) {
    const p=group(ab)
    p.scale.x=s
    plate(p, [[24,251],[65,254],[58,269],[29,265]], [64,-.3], 11, 2.2)
    plate(p, [[26,270],[60,274],[69,291],[22,287]], [70,-.32], 17, 2.2, 'dark')
  }
  const collar = make('白瓷锁骨甲', 'white', [0,119,92])
  for (const [s] of sides) {
    const p=group(collar)
    p.scale.x=s
    plate(p, [[26,352],[41,379],[51,381],[39,350],[33,345]], [241,-.35,-.45], 49, 2)
    box(p, [43,370,0], [12,15,83], 3, [0,0,-.36])
  }
}

function solarDisc(make) {
  // 日轮中心在 (0,313)。内收的环座嵌在胸骨凹槽中，前方依次为铜环与凸透镜。
  const sternum = make('靛蓝胸骨', 'dark', [0,27,135])
  prow(sternum, [
    [250,18,43,72,4,1],[265,25,44,91,4,3],[291,32,45,100,6,4],
    [320,34,44,106,4,3],[343,32,41,102,6,4],[361,26,37,78,4,3],[365,22,37,73,4,2]
  ])
  plate(sternum,[[-24,287],[24,287],[15,264],[-15,264]],[-9,0,.404],14,1.6,'ink')
  plate(sternum,[[-21,285],[21,285],[14,266],[-14,266]],[-7,0,.404],13,1.6)
  const hood = make('日轮眉檐', 'dark', [0,82,175])
  plate(hood,[[-30,340],[-21,362],[21,362],[30,340],[22,335],[-22,335]],
    [526,0,-1.22],19,2.6)
  const cradle = make('八角光学座', 'ink', [0,-13,157])
  plate(cradle,[[-31,303],[-31,322],[-21,338],[21,338],[31,322],[31,303],[20,286],[-20,286]],
    [111],20,2.2)
  cyl(cradle,[0,313,111],25.5,8,'z','joint',32,1.3)
  cyl(cradle,[0,313,115],22.6,4,'z',undefined,40,1.3)
  const bezel = make('日轮铜环', 'steel', [0,-51,218])
  ring(bezel,[0,313,117],23,18.5,5,'z',undefined,48)
  ring(bezel,[0,313,119],18.6,16.6,4,'z','orange',48)
  const lens = make('日轮聚光镜', 'steel', [0,-114,254])
  const cap = new T.SphereGeometry(16.8,40,16,0,Math.PI*2,0,Math.PI*.5)
  mesh(lens,cap,[0,313,119],[Math.PI/2,0,0]).scale.y=.58
  cyl(lens,[0,313,116],16.8,6,'z',undefined,40,.4)
  lens.paint.emissive = lens.paint.color
  lens.paint.emissiveIntensity = .34
}

function intake(make, s, side) {
  const piece = (name,key,delta) => {
    const p=make(side+name,key,[s*delta[0],delta[1],delta[2]])
    p.scale.x *= s
    return p
  }
  const plane=[115,-.66]
  const flank=piece('胸侧装甲','dark',[111,60,35])
  plate(flank, [[24,291],[38,351],[51,376],[71,374],[76,367],[83,298],[65,284],[28,288]],
    plane,76,4.5)
  plate(flank, [[33,323],[43,353],[71,365],[76,353],[79,331]], [298,-.58,-.54], 29, 2.5)
  plate(flank, [[48,367],[51,376],[70,374],[72,369]], plane, 57,1.4,'joint',1)
  const duct = piece('散热窗框','joint',[161,7,106])
  plate(duct, [[28,289],[29,324],[73,333],[76,301]], plane, 14,2.4,undefined,9)
  plate(duct, [[31,292],[32,322],[70,329],[72,303]], plane, 9,1.6,'ink',10.4)
  const fins = piece('双层铜栅','steel',[191,-38,127])
  for (const h of [0,11]) {
    plate(fins, [[34,297+h],[34,304+h],[68,312+h],[69,305+h]], plane,9,1.15,undefined,15)
  }
}

export function torso(piece) {
  const make=(name,key,delta)=>piece('chest',name,key,delta)
  frame(make)
  solarDisc(make)
  for (const [s, side] of sides) intake(make,s,side)
}
