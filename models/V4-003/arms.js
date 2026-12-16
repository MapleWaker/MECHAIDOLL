import { T, group, box, cyl, poly, loft, hull, mesh } from './kit.js'

// 以同一倾面承托相互咬合的三片肩甲。封边、内槽一起沿翼根方向后收。
function shoulder(make) {
  const axle = make('肩根伸缩轴', 'joint', [90,35,-100])
  cyl(axle,[79,295,0],16,42,'x',undefined,24,2)
  for (const x of [69,81]) cyl(axle,[x,295,0],18,5,'x','ink',24,1)
  const socket = make('肩球与转架', 'joint', [192,12,-70])
  mesh(socket,new T.SphereGeometry(27,20,12),[104,298,-4])
  box(socket,[111,294,-5],[46,33,39],7,[0,0,.23])
  cyl(socket,[121,298,-8],20,36,'x','ink',24,2)
  cyl(socket,[135,298,-8],16,10,'x',undefined,10,2)

  const frame = make('浮动肩架', 'joint', [120,108,-52])
  loft(frame,[
    [269,94,-4,20,57,6],[277,103,-5,58,69,9],[306,112,-6,80,75,12],
    [327,112,-7,83,72,9],[340,123,-6,64,58,8],[350,142,-10,36,41,5]
  ])
  box(frame,[87,300,-37],[22,48,7],3,[0,0,.02])
  box(frame,[82,297,-40],[13,27,5],1.8,undefined,'ink')
  cyl(frame,[82,297,-42],5,9,'z','shade',16,.7)

  // 每片的轮廓按正视图确定，统一曲折的横截面让侧视还能看见顶脊和根部。
  function face(p, outline, surface, depth, bevel, key) {
    const m = poly(p,outline,0,depth,bevel,key)
    const pos = m.geometry.attributes.position
    for (let i=0; i<pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i)
      const sweep = .065*(x-80) + .03*(y-300) + .05*Math.max(0,x-125)
      pos.setZ(i,pos.getZ(i)+surface-depth/2-sweep)
    }
    m.geometry.computeVertexNormals()
  }
  const shell = make('飞肩上盖', 'white', [227,147,28])
  hull(shell,[
    [85,333,28],[82,329,-27],[111,342,24],[107,343,-34],
    [115,350,16],[117,350,-38],[156,354,9],[155,354,-37],
    [165,352,5],[165,351,-34],[148,315,-43],[126,319,22],
    [94,310,25],[92,312,-38]
  ])
  const inner = [[73,321],[81,335],[109,340],[128,322],[119,318],[111,304],[76,295]]
  face(shell,inner,41,23,2,'ink')
  face(shell,inner,45,13,3)
  face(shell,[[107,337],[115,349],[156,354],[144,327],[128,322]],40,15,2.4)
  const rail = make('肩前折线护边', 'white', [194,74,130])
  const trim = [[76,293],[113,303],[120,317],[144,325],[156,355],[169,355],
    [156,311],[139,302],[130,284],[87,271],[76,278]]
  const lining = trim.map(([x,y])=>[x-.11*Math.max(0,x-125),y-.08*Math.max(0,y-325)])
  face(rail,lining,41,15,1.8,'joint')
  face(rail,trim,44,14,2.3)
  hull(rail,[[169,353,24],[162,354,6],[157,351,-10],[144,307,-6],
    [156,311,26],[143,315,33],[157,352,33]])
  for (const [x,y,a] of [[91,286,-.57],[121,294,.66]]) {
    box(rail,[x,y,44-.065*(x-80)-.03*(y-300)],[3,6,1.8],.5,[.03,.065,a],'shade')
  }
  const vent = make('肩侧百叶窗', 'joint', [280,52,-28])
  const flank = group(vent,[155,325,-15])
  // 局部面朝外，窄端朝上，窗下给肩球留出摆动缺口。
  flank.rotation.set(0,Math.PI/2,-.30,'ZYX')
  const outer = [[-31,-15],[-25,20],[-20,27],[19,27],[24,22],[29,-20],
    [24,-30],[20,-30],[18,-16],[-18,-16],[-23,-29],[-29,-24]]
  poly(flank,outer,0,8,1.7,'white')
  poly(flank,[[-23,-11],[-18,17],[-14,21],[15,21],[18,18],[22,-8],[17,-15],[-19,-15]],4,7,2)
  poly(flank,[[-16,-6],[-12,13],[12,13],[15,-6],[12,-9],[-13,-9]],8,4,1.3,'ink')
  for (const y of [-5,0,5,10]) box(flank,[0,y,10],[22-y*.32,2.3,2.8],.5,[.18,0,0])
}

function arm(make) {
  const upper = make('上臂瓷白护套', 'white', [109,-11,38])
  const link = group(upper,[117,240,-6],[.035,0,.23])
  loft(link,[
    [5,0,0,29,31,6],[9,0,0,37,40,6],[16,0,0,39,43,7],
    [40,0,0,39,43,7],[45,0,0,33,36,6]
  ])
  box(link,[0,11,18],[25,15,9],2,undefined,'ink')
  const elbow = group(make('肘部三节转子', 'joint', [254,0,42]),[117,240,-6],[0,0,.26])
  cyl(elbow,[0,0,0],15,29,'x','ink',22,1)
  for (const x of [-9,0,9]) cyl(elbow,[x,0,0],16,8,'x',undefined,12,1)
  for (const s of [-1,1]) cyl(elbow,[s*14,0,0],11,3,'x','shade',24,1)

  // 手腕到肘轴的连线是护臂局部 Y 轴，同时让腕口和蓝色飞翼保持同一斜度。
  function cuff(name,key,delta) {
    return group(make(name,key,delta),[133,182,1],[-.12,0,.27])
  }
  const bracer = cuff('小臂分叉护甲','white',[148,-68,65])
  loft(bracer,[
    [3,0,0,41,42,6],[22,1,0,49,53,6],[43,0,1,46,48,5],
    [47,0,1,41,40,4]
  ])
  for (const s of [-1,1]) box(bracer,[17*s,46,1],[11,24,37],3.7)
  box(bracer,[0,42,2],[25,9,40],2.7,undefined,'joint')
  const band = cuff('钴蓝腕箍','orange',[219,-89,48])
  loft(band,[
    [-4,0,0,42,46,5],[-1,0,0,49,53,6],[5,0,0,49,54,5]
  ],'ink')
  loft(band,[
    [0,0,0,45,52,6],[3,0,0,49,57,6],[16,0,0,49,57,6],[20,0,0,46,54,5]
  ])
  const vane = cuff('臂侧导流翼','orange',[306,-70,-9])
  const side = group(vane,[21,0,0],[0,Math.PI/2,0])
  const blade = [[-18,26],[-10,66],[-4,68],[18,67],[25,34],[19,1],[-13,-5]]
  poly(side,blade,3,7,1.4,'white')
  hull(side,[[-20,25,3],[-10,66,0],[-4,68,0],[18,67,2],[24,31,6],[18,22,16],
    [-8,24,16],[-19,23,7],[-12,62,4],[16,64,6]],'white')
  hull(side,[[-27,-1,1],[-22,21,1],[-9,31,16],[17,30,16],[24,24,5],[20,-6,7],
    [14,-13,5],[-12,-12,4],[-8,0,19],[14,0,19]])
  box(side,[3,25,16.3],[13,8,1.6],.6,[.08,0,0],'dark')
}

function fist(make) {
  const hand = (name,key,delta) => group(make(name,key,delta),[133,182,1],[-.31,0,-.02])
  const palm = hand('腕球与掌骨','joint',[121,-152,-17])
  cyl(palm,[0,-3,0],15,19,'y',undefined,24,2)
  cyl(palm,[0,-8,0],17,9,'y','ink',24,1.4)
  box(palm,[1,-19,0],[28,26,38],5)
  const cover = hand('手背盾甲','white',[238,-164,28])
  loft(cover,[[-37,17,0,9,32,3],[-34,15,0,17,38,4],[-22,15,0,18,43,5],
    [-8,14,1,16,38,4],[-4,13,1,13,32,4]])

  // 横向指节向掌心回折。每根手指各自保留关节缝，拇指从掌前压住食指。
  function digit(p,points,w) {
    for (let i=1; i<points.length; i++) {
      const [x,y,z] = points[i-1], [X,Y,Z] = points[i]
      const length = Math.hypot(X-x,Y-y,Z-z)
      cyl(p,[x,y,z],w*.48,w*.91,'z','ink',12,.55)
      const segment = box(p,[(X+x)/2,(Y+y)/2,(Z+z)/2],[length+.8,w,w],1.65)
      segment.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(X-x,Y-y,Z-z).normalize())
    }
  }
  digit(hand('拇指','joint',[80,-204,88]),[[-4,-13,16],[-14,-20,21],[-19,-30,20],[-18,-39,18]],10.7)
  for (const [i,name] of ['食指','中指','无名指','小指'].entries()) {
    const p = hand(name,'joint',[136+52*i,-231,72-i*40])
    const y = [-43,-46,-45,-40][i], z = 14.5-i*9.8
    digit(p,[[12,-29,z],[5,y,z],[-10,y+5,z],[-13,-26,z]],9.3)
  }
}

export function arms(piece) {
  for (const s of [1,-1]) {
    function make(name,key,[dx,dy,dz]) {
      const arm = group(piece(s>0?'armL':'armR',name,key,[s*dx,dy,dz]))
      arm.scale.x = s
      return arm
    }
    shoulder(make)
    arm(make)
    fist(make)
  }
}
