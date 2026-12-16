import { T, group, mesh, sections, loft, box, cyl, ring, poly, bind } from './kit.js'
import { mirrored } from './armor.js'

function thigh(make) {
  const core = make('髋球与内连杆','joint',[62,-113,-89])
  const hip = mesh(core,new T.SphereGeometry(23,22,14),[54,180,0])
  bind(core,'thigh',hip)
  const rod = group(core,[78,133,3],[-.0568,0,.4721])
  cyl(rod,[0,26.43,0],18,52.86,'y',undefined,24,2.2)
  const armor = group(make('大腿偏角甲','white',[141,-102,40]),[78,133,3],[-.03,.22,.475])
  bind(armor,'thigh')
  // 膝后开口，深屈膝时给跨踝甲留出通道。
  loft(armor,[
    [7,0,19,34,19,6],[15,0,16,52,34,9],[29,0,9,55,54,12],[37,0,0,55,72,12],
    [48,0,-1,52,69,12],[58,0,-2,45,59,9]
  ])
}

function knee(make) {
  const pivot = group(make('分段膝轴','joint',[64,-187,-91]),[78,133,3],[0,.22,.20])
  bind(pivot,'guard')
  const kneePin = cyl(pivot,[0,0,0],20,50,'x','ink',20,1.6)
  for (const x of [-17,0,17]) cyl(pivot,[x,0,0],22,15,'x',undefined,14,2)
  for (const s of [-1,1]) cyl(pivot,[s*24,0,0],14,5,'x',undefined,18,1)
  const shield = make('斜脊膝甲','white',[116,-175,120])
  bind(shield,'guard')
  // 四道纵折面从膝顶收至前端。靠内的一面切得更深，外侧露出膝轴。
  const rows = [
    // 内沿 X, Y, Z；外沿 X, Y, Z；主折线 X, Y, Z
    [72,105,46,103,99,44,86,94,54],
    [58,132,40,109,116,50,77,124,72],
    [63,156,44,94,164,54,70,161,71],
    [66,160,44,92,168,47,73,163,63]
  ]
  mesh(shield,sections(rows.map(([x,y,z,X,Y,Z,a,b,c])=>[
    [x+6,y,19],[X-5,Y,17],[X,Y,28],[X,Y,Z-4],[X-3,Y,Z],
    [a+2,b,c],[a-1,b,c-1],[x,y,z],[x,y,30]
  ])))
  const top = group(shield,[83,157,66],[.21,.48,.25])
  poly(top,[[-7,3],[7,3],[5,-5],[0,-7],[-5,-5]],-1,8,.8,'shade')
  poly(top,[[-5,2],[5,2],[4,-4],[0,-5],[-4,-4]],2.5,2.5,.6)
  const socket = group(make('膝前锁块','joint',[229,-198,142]),[96,104,57],[.45,.36,.17])
  bind(socket,'guard')
  box(socket,[0,0,0],[15,29,15],2)
  box(socket,[0,-1,7],[9,18,3],1,undefined,'ink')
  return kneePin
}

function shin(make,kneePin) {
  const core = make('胫骨与膝后托','joint',[68,-274,-88])
  bind(core,'shin',kneePin)
  loft(core,[
    [46,97,-16,49,49,10],[75,92,-12,49,53,12],[102,85,-5,52,59,10],
    [111,82,0,53,64,10],[126,79,2,48,53,9]
  ])
  const support = group(core,[82,103,-33],[.24,0,.18])
  box(support,[0,0,0],[46,23,12],3,undefined,'shade')
  box(support,[0,-2,-6],[19,7,3],.9)
  for (const s of [-1,1]) {
    const p = group(make(s===1?'胫外侧护瓣':'胫内侧护瓣','white',
      [s>0 ? 248:124,-258,-12]),[80,111,-4],[0,.16,.16])
    bind(p,'shin')
    const pod = group(p)
    pod.scale.x = s
    // 收浅内侧护瓣并前移，屈膝时避开髋部。
    if(s < 0) {
      pod.scale.z = .67
      pod.position.z = 10
    }
    // 八边形截面在后侧鼓起，下方收窄，与足背拱带错开。
    loft(pod,[
      [-28,26,-8,6,9,2],[-23,28,-7,13,32,5],[-13,31,-4,21,54,8],
      [0,32,0,24,67,10],[12,31,-1,22,66,10],[20,30,-2,18,62,8],
      [25,26,-3,14,50,6],[27,25,-3,10,39,4]
    ])
    const port = group(pod,[37,-8,23],[0,.64,-.16])
    poly(port,[[-11,6],[5,7],[8,-6],[1,-9]],2,6,1,'joint')
    poly(port,[[-7,4],[3,5],[6,-4],[1,-6]],5,2,.5,'ink')
  }
  const front = make('胫前导流甲','white',[201,-279,104])
  bind(front,'shin')
  loft(front,[
    [44,97,-13,66,72,12],[61,95,-10,68,75,14],[80,91,-7,66,74,12],
    [96,86,2,57,72,10],[110,82,8,47,55,9]
  ])
}

// 局部 +Z 指向靴尖，沿纵向逐截面控制收尖、起翘和倒角。
function bootLayer(parent,rows,key) {
  mesh(parent,sections(rows.map(([z,r,base,top,c])=>[
    [-r+c,base,z],[-r,base+c,z],[-r,top-c,z],[-r+c,top,z],
    [r-c,top,z],[r,top-c,z],[r,base+c,z],[r-c,base,z]
  ])),undefined,undefined,key)
}

function ankle(shoe) {
  const joint = shoe('踝部转架','joint',[91,-344,-68])
  const anklePin = cyl(joint,[0,46,0],17,80,'x',undefined,30,2)
  bind(joint,'foot',anklePin)
  cyl(joint,[0,46,0],20,44,'x','ink',24,2)
  const arch = shoe('足背跨踝甲','white',[263,-373,88])
  bind(arch,'foot')
  // 外侧前高后低，内侧收向轴心。黑色内衬在下缘露出一条折线。
  const curve = [
    [-42,-17,-18],[-38,-14,-15],[-26,-3,-6],[-20,0,-3],
    [1,4,0],[22,8,-4],[27,8,-6],[38,-4,-17],[42,-10,-20]
  ]
  function bridge(profile,scale,key) {
    mesh(arch,sections(curve.map(([x,dy,dz])=>
      profile.map(([y,z])=>[x*scale,y+dy,z+dz])
    )),undefined,undefined,key)
  }
  bridge([[52,49],[51,83],[54,86],[60,78],[60,49]],.91,'ink')
  bridge([[55,44],[54,86],[57,90],[61,90],[76,74],[78,70],[77,53],[71,44]],1)
  for (const s of [-1,1]) {
    const side = group(arch,[36*s,0,0],[0,-Math.PI/2,0])
    poly(side,[[-37,60],[-27,74],[-11,62],[8,61],[46,65],[63,64],[71,48],
      [67,42],[51,41],[21,31],[-5,28],[-16,37]],0,11,2.4)
    cyl(arch,[38*s,46,0],19,14,'x',undefined,16,2)
  }
  const disc = shoe('踝轴钛环','shade',[369,-357,-14])
  bind(disc,'foot')
  for (const s of [-1,1]) {
    cyl(disc,[45*s,46,0],14.6,3,'x','ink',28,.9)
    ring(disc,[46.2*s,46,0],14.8,11.2,3.2,'x',undefined,28)
    cyl(disc,[46.4*s,46,0],10,2,'x','joint',28,.8)
    box(disc,[47.3*s,46,0],[1,3,17],.4,[.73,0,0],'ink')
  }
}

function boot(make) {
  const shoe = (name,key,delta) => group(make(name,key,delta),[97,0,-16],[0,.297,0])
  ankle(shoe)
  const brace = shoe('靴内支座','joint',[232,-402,-69])
  bind(brace,'foot')
  loft(brace,[
    [6,0,10,60,76,8],[19,0,7,65,86,9],[42,0,3,59,74,10],[52,0,5,55,63,8]
  ])
  const heel = shoe('赤甲后跟','orange',[324,-451,-139])
  bind(heel,'foot')
  bootLayer(heel,[[-41,31,7,15,2],[-36,36,5,28,4],[-30,38,5,32,4],
    [-6,36,4,26,3],[1,31,5,20,3]])
  bootLayer(heel,[[-40,30,2,8,2],[-33,37,0,7,1.4],[-6,36,0,6,1.6],[-3,34,1,5,1]],{key:'ink',material:'rubber'})
  const sole = shoe('防滑前掌','ink',[91,-507,72])
  bind(sole,'foot')
  bootLayer(sole,[[2,29,0,6,1],[13,34,0,8,2],[99,38,0,7,1.6],
    [120,36,0,7,1.5],[130,31,1,7,1],[133,29,3,6,.7]])
  const toe = shoe('绯红靴尖','orange',[223,-514,145])
  bind(toe,'foot')
  bootLayer(toe,[[-2,28,17,26,2],[17,35,5,38,5],[39,38,4,29,4],
    [75,39,4,23,3],[112,39,4,28,4],[117,37,4,27,3],[134,30,5,10,1.6]])
  const upper = shoe('珠白足背斜甲','white',[318,-435,113])
  bind(upper,'foot')
  bootLayer(upper,[[18,26,23,34,2],[32,30,21,46,5],[55,33,21,53,6],
    [75,33,20,47,5],[104,34,23,33,3],[112,31,24,27,1]])
  box(upper,[0,50,78],[28,6,16],1.4,[.39,0,0],'ink')
  box(upper,[0,51,78],[21,5,11],1,[.39,0,0],'joint')
}

export function legs(piece) {
  mirrored(piece,'leg',make=>{
    thigh(make)
    const kneePin = knee(make)
    shin(make,kneePin)
    boot(make)
  })
}
