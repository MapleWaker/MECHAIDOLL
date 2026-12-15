import { T, group, mesh, box, cyl } from './kit.js'
import { vessel, oval, panel, bead } from './curves.js'

// 局部 +Y 顺着骨架，+X 对准护甲外侧。两侧手腕分别对齐握拳与结诀的姿势。
function frame(parent, start, end, outside = [1,0,0]) {
  const node = group(parent, start)
  const y = new T.Vector3(...end).sub(new T.Vector3(...start)).normalize()
  const z = new T.Vector3(...outside).cross(y).normalize()
  const x = y.clone().cross(z)
  node.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
  return node
}

const layers = [
  // 每截面为 [离中轴距离，云头下缘，拱顶，半深]。前后两翼收向同一条上翘脊线。
  [[136,707,781,87],[141,695,782,90],[154,686,781,93],[171,683,778,95],
   [188,689,781,92],[199,700,784,89],[208,717,786,85],[232,726,787,80],
   [252,738,788,70],[269,756,790,56],[281,778,795,36],[287,794,797,18]],
  [[171,705,742,78],[189,696,745,81],[216,690,750,82],[243,688,752,79],
   [269,692,750,73],[290,704,746,63],[309,720,742,50],[325,737,740,27]],
  [[188,684,706,62],[207,663,710,63],[220,658,707,63],[235,654,700,61],
   [249,636,685,59],[264,639,669,51],[281,648,655,42]]
]

function cloud(shell, rim, rows) {
  const path = new T.CatmullRomCurve3(rows.map(([x,y,h])=>new T.Vector3(x,y,h)))
  const radius = new T.CatmullRomCurve3(rows.map(([x,,,r])=>new T.Vector3(x,r,0)))
  function surface(u,v,d) {
    const {x,y,z:h} = path.getPoint(v)
    const a = (2*u-1)*1.41
    const height = (1-Math.cos(a))/(1-Math.cos(1.41))
    const depth = radius.getPoint(v).y * Math.sin(a)/Math.sin(1.41)
    const root = rows===layers[0] ? 7 * height * (1-v)**4 : 0
    return [x-root, h+(y-h)*height+d, depth-34]
  }
  // 霜银倒边与深色内衬都包住整片曲面，背面和仰视可见层厚。
  const n = rows.length*2
  panel(shell, (u,v,w)=>surface(u,v,-10+8*w), 18,n,'joint')
  panel(rim, (u,v,w)=>surface(u,v,-4+5*w), 18,n)
  panel(shell, (u,v,w)=>surface(.027+.946*u,.065+.887*v,4*w), 18,n)
  if (rows===layers[0]) {
    panel(rim,(u,v,w)=>surface(u,v*.064, 7*w),18,2)
    // 如意形云钩浅刻随拱面弯转。
    for (const front of [true,false]) {
      panel(shell,(u,v,w)=>{
        const a = (front?v:1-v)*2.45
        const r = .048*(1-.38*v) + .008*u
        const t = .933 - .6*r*Math.sin(a)
        return surface(front?t:1-t, .415+r*Math.cos(a), 3+1.8*w)
      },2,12,'dark')
    }
  }
}

function shoulder(make) {
  const socket = make('肩窝','joint',[165,90,-70])
  cyl(socket,[143,678,0],47,65,'x',undefined,36,3)
  oval(socket,[172,678,-10],[50,51,57],'ink')
  // 肩窝上方的鞍座承托两层云肩，外侧短座接垂甲。
  vessel(socket,[[691,31,42,171,-18],[719,32,53,174,-27],[743,27,52,174,-31],
    [763,24,46,171,-34],[774,18,27,170,-34]],undefined,2.6,24)
  box(socket,[202,715,-34],[39,55,61],7,undefined,'dark')
  const axle = make('肩铰铜座','orange',[195,110,92])
  cyl(axle,[167,673,-13],31,127,'z',undefined,32,3)
  for (const side of [-1,1]) {
    const z = -13+side*64
    cyl(axle,[167,673,z],25,5,'z','joint')
    cyl(axle,[167,673,z+side*2],21,7,'z',undefined,36,2)
    bead(axle,[167,673,z+side*3],25,2.7)
  }
  cloud(make('如意云肩','steel',[275,360,0]), make('上肩银边','white',[471,397,20]), layers[0])
  cloud(make('飞檐肩翼','steel',[283,219,-12]), make('下肩银边','white',[476,227,25]), layers[1])
  cloud(make('肩下垂甲','steel',[380,107,47]), make('垂甲银口','white',[510,85,63]), layers[2])
}

function upper(make, elbow) {
  const cap = frame(make('上臂连杆','dark',[177,4,0]),elbow,[170,678,-7])
  vessel(cap,[[14,32,34],[19,38,39],[72,42,41],[85,41,40],[93,36,34]],undefined,4,24)
  box(cap,[0,74,38],[37,25,9],4,undefined,'joint')
  box(cap,[0,76,42],[25,16,4],1.6,undefined,'ink')
  const joint = frame(make('肘部转子','joint',[292,-26,-27]),elbow,[170,678,-7])
  cyl(joint,[0,0,0],24,43,'x',undefined,20,2.2)
  cyl(joint,[0,0,0],26,23,'x','ink',18,1.5)
  cyl(joint,[0,0,0],27,16,'x',undefined,14,2)
  const bolt = frame(make('肘部铜套','orange',[402,-44,30]),elbow,[170,678,-7])
  for (const side of [-1,1]) {
    cyl(bolt,[side*30,0,0],20,19,'x',undefined,32,2.5)
    cyl(bolt,[side*40,0,0],16,4,'x',undefined,32,1.5)
    bead(bolt,[side*42,0,0],13,1.4,'x')
  }
}

function bracer(make, elbow, wrist, raised) {
  const length = new T.Vector3(...elbow).distanceTo(new T.Vector3(...wrist))
  const cuff = (name,key,delta) => frame(make(name,key,delta),wrist,elbow,raised?[.84,-.22,.74]:[1,0,0])
  const inner = cuff('护腕内筒','steel',[308,-166,36])
  const h = length-21
  vessel(inner,[
    [2,35,37],[8,37,38],[27,37,39],[47,41,43],[h*.67,48,49],
    [h-14,49,50],[h-4,47,48],[h,40,41]
  ],undefined,2.35,36)
  cyl(inner,[0,h,0],30,12,'y','joint',32,2)
  const collar = cuff('腕箍','steel',[169,-168,-42])
  cyl(collar,[0,5,0],41,16,'y',undefined,44,3)
  cyl(collar,[0,-5,0],33,11,'y','ink',32,2.5)
  cyl(collar,[0,-12,0],28,14,'y','joint',32,1.5)
  bead(collar,[0,12,0],39,1.8,'y','dark')

  const outer = cuff('流云臂甲','steel',[453,-166,70])
  const rim = cuff('臂甲霜银边','white',[584,-176,122])
  function point(u,v,w) {
    const a = (1-2*u)*(1.08-.23*v+.14*Math.sin(Math.PI*v))
    const end = length+17-43*Math.abs(2*u-1)**1.62
    const t = Math.sin(Math.PI*v)
    const r = 44+12*t*t+5*v+w
    return [Math.cos(a)*r, end*v-4, Math.sin(a)*(r+4)]
  }
  panel(outer,(u,v,w)=>point(u,v,-13+8*w),12,12,'joint')
  panel(rim,(u,v,w)=>point(u,v,-6+8*w),16,16)
  panel(outer,(u,v,w)=>point(.079+.842*u,.065+.86*v,5*w),16,16)
  for(const u of [.16,.84]) oval(outer,point(u,.133,5),[2.8,2.8,2.8],'shade')
}

// 指骨绕独立指节转动。深色节轴与套甲归入同一根手指的涂装组。
function digit(p, points, radius) {
  for(let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i]
    const length = new T.Vector3(...a).distanceTo(new T.Vector3(...b))
    const r = radius*(1-.046*i)
    const joint = frame(p,a,b,Math.abs(a[0]-b[0])>length*.92?[0,1,0]:[1,0,0])
    mesh(joint,new T.SphereGeometry(r*.92,12,8),undefined,undefined,'joint')
    const last = i===points.length-1
    vessel(joint,[
      [1,r*.74],[3,r],[length-4,r*.99],
      [length-1,r*.85],[length+(last?2:0),r*(last ? .53 : .68)]
    ],undefined,2.9,12)
  }
}

function fist(make) {
  const palm = make('掌骨','dark',[231,-273,-25])
  vessel(palm,[[383,16,24,253,20],[396,23,36,256,15],[425,24,37,258,9],[448,20,30,261,4]],undefined,3.2,24)
  const guard = make('掌背甲','steel',[386,-286,-23])
  const tile = group(guard,[276,414,10],[-.32,-.28,.12])
  function shield(u,v,d) {
    const z = (1-2*u)*(38-4*v)
    return [15+d-.004*z*z,-29+60*v,z]
  }
  panel(tile,(u,v,w)=>shield(u,v,-14+12*w),12,5,'white')
  panel(tile,(u,v,w)=>shield(.09+.82*u,.11+.78*v,-5+8*w),12,5)
  const thumb = make('拇指','dark',[122,-326,68])
  digit(thumb,[[249,428,42],[229,420,48],[216,400,46],[222,378,44]],11.7)
  for(const [i,name] of ['食指','中指','无名指','小指'].entries()) {
    const p = make(name,'dark',[197+65*i,-375,79-38*i])
    const z = 50-19*i, y=367+(i===3?6:0)
    digit(p,[[276,394,z-6],[262,y,z],[242,y+4,z],[235,392,z]],10.2)
  }
}

function salute(make) {
  const palm = make('诀手掌骨','dark',[144,-181,185])
  vessel(palm,[[596,23,22,151,176],[606,29,22,143,179],[645,36,20,125,185],[674,35,18,116,185],[686,27,16,114,185]],undefined,3.3,28)
  const rear = make('诀手背甲','steel',[101,-75,142])
  const plate = group(rear,[147,635,173],[0,-.5,-.43])
  box(plate,[0,0,0],[21,74,46],6,undefined,'white')
  box(plate,[8,0,0],[11,60,34],4)

  digit(make('食指','dark',[74,133,182]),[[103,670,187],[95,703,189],[90,734,190],[85,759,190]],10.4)
  digit(make('中指','dark',[160,156,198]),[[124,670,189],[113,703,193],[104,735,193],[99,761,191]],10.7)
  digit(make('无名指','dark',[200,33,144]),[[131,673,194],[125,679,213],[103,678,217],[94,662,211]],10.7)
  digit(make('小指','dark',[267,93,166]),[[143,653,191],[134,658,212],[109,658,217],[102,645,212]],10.3)
  digit(make('拇指','dark',[61,36,228]),[[102,638,190],[84,638,198],[73,660,203],[88,676,214]],11.3)
}

export function arms(piece) {
  for (const s of [1,-1]) {
    function make(name, key, [dx,dy,dz]) {
      const p = piece(s>0 ? 'armL':'armR', name, key, [s*dx,dy,dz])
      const side = group(p)
      side.scale.x = s
      return side
    }
    const raised = s < 0
    const elbow = raised ? [235,548,51] : [220,573,-42]
    const wrist = raised ? [150,613,143] : [261,451,0]
    shoulder(make)
    upper(make,elbow)
    bracer(make,elbow,wrist,raised)
    if (raised) salute((name,key,delta) => group(make(name,key,delta),[0,0,-32]))
    else fist(make)
  }
}
