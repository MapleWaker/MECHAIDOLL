import { T, group, mesh, sections, box, cyl, ring, loft, hull, poly } from './kit.js'

function thigh(make) {
  const hip = make('髋球与股轴','joint',[36,-88,-71])
  mesh(hip,new T.SphereGeometry(20,20,12),[41,169,0])
  const shaft = group(hip,[64,117,1],[0,0,.417])
  cyl(shaft,[0,27,0],16,56,'y',undefined,20,1.5)
  const armor = group(make('大腿斜甲','white',[126,-90,28]),[64,117,1],[0,.21,.40])
  loft(armor,[
    [2,0,-1,29,35,6],[7,0,-1,42,51,9],[20,0,0,49,60,9],
    [47,0,0,48,61,10],[55,0,-1,42,55,9],[58,0,-2,38,49,8]
  ])
  box(armor,[0,7,-23],[29,24,16],3,undefined,'joint')
  box(armor,[0,14,-30],[33,9,5],1.5)
}

function knee(make) {
  const hinge = group(make('膝转子','joint',[57,-165,-87]),[64,117,1],[0,.22,.15])
  cyl(hinge,[0,0,0],17.5,43,'x','ink',20,1.4)
  for (const x of [-14,0,14]) cyl(hinge,[x,0,0],19,13,'x',undefined,14,1.5)
  for (const s of [-1,1]) cyl(hinge,[s*21,0,0],12.5,5,'x',undefined,18,1)

  // 上窄下收的膝盾从正面折向外侧。后缘让出屈膝空间，前缘保留俯视切面。
  const guard = make('折脊膝盾','white',[96,-156,113])
  hull(guard,[
    [53,132,62],[77,139,46],[64,137,33],[86,118,19],[81,101,15],
    [92,99,32],[94,87,35],[85,80,48],[75,76,47],[60,87,53],
    [49,100,48],[49,101,29],[53,125,16],[62,102,62],[87,110,49]
  ])
  hull(guard,[
    [49,103,33],[54,136,42],[77,141,44],[80,138,46],[54,133,64],
    [67,135,60],[78,138,53],[92,111,47],[92,90,36],[83,82,47],
    [62,103,63],[50,103,45],[57,95,48],[62,87,29]
  ])
  box(guard,[68,131,58],[10,8,3],1,[.24,.35,.23],'shade')
  box(guard,[68.2,131.5,59.3],[8,6,2],.8,[.24,.35,.23])
  const insert = group(make('膝盾下嵌块','joint',[198,-170,108]),[79,88,53],[.64,.35,.16])
  box(insert,[0,0,0],[14,27,12],1.7)
  box(insert,[0,0,6],[8,15,2],.8,undefined,'ink')
}

function shin(make) {
  const spine = make('胫骨与膝窝','joint',[38,-231,-70])
  loft(spine,[
    [40,83,-20,42,37,9],[73,77,-13,44,48,11],[88,71,-6,46,52,9],
    [95,69,-3,47,55,8],[109,66,0,40,46,7]
  ])
  const rear = group(spine,[67,91,-28],[.27,0,.23])
  box(rear,[0,0,0],[43,22,11],3,undefined,'shade')
  box(rear,[0,-2,-5],[14,6,3],.7)
  box(rear,[0,-2,-6],[12,4,2],.6,undefined,'shade')

  // 左右两瓣独立包住后膝，向内收的下尖与胫甲分开，保留分色缝。
  for (const s of [-1,1]) {
    const pod = group(make(s>0?'外侧胫甲':'内侧胫甲','white',
      [s>0?240:127,-227,-10]),[69,97,-6],[0,.16,.19])
    const side = group(pod)
    side.scale.x = s
    loft(side,[
      [-28,23,-6,5,7,1],[-23,24,-5,10,28,4],[-12,26,-4,17,51,7],
      [0,27,0,20,60,8],[8,26,-1,19,59,8],[16,24,-2,16,52,6],
      [21,21,-3,10,42,4],[22,20,-3,7,34,3]
    ])
    const inset = group(side,[32,-7,21],[0,.84,-.18])
    poly(inset,[[-9,5],[5,6],[7,-6],[1,-8]],1,4,1,'joint')
    poly(inset,[[-6,3],[3,4],[5,-4],[1,-6]],3,2,.5,'ink')
  }
  const shell = make('胫前护板','white',[180,-256,87])
  loft(shell,[
    [40,83,-18,57,59,13],[53,80,-14,61,66,12],[68,78,-10,58,67,10],
    [80,74,-2,54,64,9],[89,71,6,48,58,10],[97,68,9,43,46,8]
  ])
}

// 沿鞋长给出横截面 [前伸量，半宽，底高，顶高，倒角]，底面始终保持真实平面。
function tread(parent,rows,key) {
  const path = rows.map(([z,r,b,h,c])=>[
    [-r+c,b,z],[-r,b+c,z],[-r,h-c,z],[-r+c,h,z],
    [r-c,h,z],[r,h-c,z],[r,b+c,z],[r-c,b,z]
  ])
  mesh(parent, sections(path), undefined, undefined, key)
}

// 横跨脚背的拱带。外端略抬高，两侧在纵深上后掠，转接到踝轴侧翼。
function arch(strap) {
  const crown = [
    [-37,-13,-15],[-34,-9,-13],[-24,-2,-5],[-20,0,-3],
    [0,3,0],[20,5,-4],[24,4,-6],[34,-5,-15],[37,-9,-17]
  ]
  function wrap(profile,span,key) {
    mesh(strap,sections(crown.map(([x,dy,dz])=>
      profile.map(([y,z])=>[x*span,y+dy,z+dz])
    )),undefined,undefined,key)
  }
  wrap([[46,43],[45,73],[48,75],[52,68],[53,42]],.88,'joint')
  wrap([[48,39],[47,76],[49,79],[52,79],[65,66],[66,62],[65,49],[61,39]],1.02)
}

function boot(make) {
  // 足尖外展，踝轴在小腿中心线后侧，足底由前掌和鞋跟共同支撑。
  const shoe = (name,key,delta) => group(make(name,key,delta),[83,0,-20],[0,.285,0])
  const joint = shoe('踝部关节','joint',[80,-312,-52])
  cyl(joint,[0,41,0],14,69,'x',undefined,32,1.6)
  cyl(joint,[0,41,0],17,42,'x','ink',24,1.5)
  const strap = shoe('跨踝足背甲','white',[252,-328,88])
  for (const s of [-1,1]) {
    const face = group(strap,[32*s,0,0],[0,-Math.PI/2,0])
    const band = [[-34,53],[-24,65],[-8,53],[8,54],[43,56],[52,55],[63,42],
      [60,35],[47,34],[16,29],[-5,27],[-13,34]]
    poly(face,band,0,10,1.8)
    cyl(strap,[s*34,41,0],17.5,13,'x',undefined,12,1.6)
  }
  arch(strap)
  const cover = shoe('踝轴铜盖','steel',[337,-331,-13])
  for (const s of [-1,1]) {
    cyl(cover,[40*s,41,0],13,2,'x','ink',28,.75)
    cyl(cover,[41*s,41,0],11.8,3,'x',undefined,28,1.1)
    ring(cover,[42.5*s,41,0],11.6,10.3,1,'x',undefined,28)
    box(cover,[42.6*s,41,0],[1.1,3.5,20],.4,[.77,0,0],'joint')
    box(cover,[43.1*s,41,0],[1,1.8,19],.4,[.77,0,0])
  }
  const body = shoe('靴内支架','joint',[205,-365,-66])
  loft(body,[
    [5,0,9,53,68,7],[16,0,6,58,76,8],[37,0,3,53,66,9],[47,0,5,48,56,7]
  ])
  const heel = shoe('靴后跟','dark',[298,-421,-142])
  tread(heel,[[-36,28,4,14,2],[-31,34,0,25,3],[-27,35,0,29,3],
    [-6,34,0,23,3],[0,29,4,17,2]])
  const sole = shoe('前掌鞋底','ink',[83,-463,61])
  tread(sole,[[2,27,0,6,1],[12,30,0,7,1.3],[87,35,0,7,1.6],[108,34,0,7,1.6],
    [116,29,1,6,1],[118,26,3,5,.8]])
  const toe = shoe('钴蓝趾甲','orange',[191,-465,140])
  tread(toe,[[-2,24,15,24,2],[15,31,3,33,4],[35,33,3,24,3],
    [66,35,3,20,3],[100,35,3,22,3],[104,34,3,21,2],[119,27,4,8,1.5]])
  const lip = group(toe,[0,10.8,116],[-.856,0,0])
  poly(lip,[[-18,-3],[18,-3],[15,3],[-15,3]],0,1.4,.35,'ink')
  poly(lip,[[-16,-2],[16,-2],[14,2],[-14,2]],.65,1,.3,'dark')
  const vamp = shoe('足背斜甲','white',[293,-398,103])
  tread(vamp,[[16,24,20,30,2],[29,27,19,42,4],[49,29,18,47,5],
    [67,30,18,41,4],[91,31,20,28,3],[99,28,20,22,.8]])
  box(vamp,[0,43,68],[25,5,14],1.3,[.33,0,0],'joint')
}

export function legs(piece) {
  for (const s of [1,-1]) {
    function make(name,key,[dx,dy,dz]) {
      const leg = group(piece(s>0?'legL':'legR',name,key,[s*dx,dy,dz]))
      leg.scale.x = s
      return leg
    }
    thigh(make)
    knee(make)
    shin(make)
    boot(make)
  }
}
