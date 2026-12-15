import { T, group, mesh, cyl, ring } from './kit.js'
import { vessel, oval, bead } from './curves.js'

// 披膊自肩根向臂外伸展。顶脊与前后缘各循一条弧，外端低垂，中段包住肩铰。
function pauldron(shell, trim, lower) {
  const steps = 16, arcs = 24, depth = lower ? 40 : 46
  const points = [], faces = [], rim = []
  const index = (i, j) => i * (arcs + 1) + j
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, v = 1 - u
    const curve = (a, b, c, d) => a*v**3 + 3*b*u*v*v + 3*c*u*u*v + d*u**3
    const x = lower ? curve(104,130,149,166) : curve(90,117,138,157)
    const y = lower ? curve(381,381,360,337) : curve(401,403,395,366)
    const ex = lower ? curve(108,115,128,147) : curve(92,96,115,133)
    const ey = lower ? curve(345,331,325,328) : curve(367,355,346,347)
    for (let j = 0; j <= arcs; j++) {
      const angle = (2*j/arcs - 1)*1.39
      const t = (1 - Math.cos(angle)) / (1 - Math.cos(1.39))
      const z = depth * Math.sin(angle) / Math.sin(1.39)
      points.push(new T.Vector3(x+(ex-x)*t, y+(ey-y)*t, z-26))
      if (i && j) {
        const a = index(i-1, j-1), b = index(i, j-1)
        faces.push(a, a+1, b+1, a, b+1, b)
      }
    }
  }
  for (let i = 0; i < steps; i++) rim.push(points[index(i, 0)])
  for (let j = 0; j < arcs; j++) rim.push(points[index(steps, j)])
  for (let i = steps; i > 0; i--) rim.push(points[index(i, arcs)])
  for (let j = arcs; j > 0; j--) rim.push(points[index(0, j)])

  const shifted = (p, dy) => new T.Vector3(p.x, p.y+dy, p.z)
  const offset = points.length
  points.push(...points.map(p => shifted(p, -5)))
  faces.push(...faces.map(i => i + offset).reverse())
  // 侧壁独立法线，釉面的高光不会在卷边处折返。
  const border = points.length
  for (const p of rim) points.push(p, shifted(p,-5))
  for (let j = 0; j < rim.length; j++) {
    const a = border+2*j, b = border+2*((j+1)%rim.length)
    faces.push(a,b,b+1, a,b+1,a+1)
  }
  const geo = new T.BufferGeometry().setFromPoints(points)
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(shell, geo)
  let path = rim.map(p => shifted(p, -2))
  for (let n = 0; n < 4; n++) {
    path = path.map((p,i) => p.clone().multiplyScalar(.5)
      .addScaledVector(path.at(i-1),.25).addScaledVector(path[(i+1)%path.length],.25))
  }
  const rail = new T.CatmullRomCurve3(path, true)
  mesh(trim, new T.TubeGeometry(rail, 120, lower ? 3.7 : 4.6, 10, true))
}

function upperArm(make) {
  const socket = make('肩窝', 'dark', [88,46,0])
  cyl(socket, [81,345,-26], 34, 35, 'x', 'joint', 32, 2)
  oval(socket, [100,341,-26], [33,34,39])
  const pivot = make('肩铰铜座', 'steel', [101,56,80])
  cyl(pivot, [99,341,-26], 14, 81, 'z', undefined, 36, 1)
  for (const s of [-1,1]) {
    cyl(pivot, [99,341,-26+s*40], 11, 2.2, 'z', 'joint')
    cyl(pivot, [99,341,-26+s*41], 9.5, 2.5, 'z', undefined, 32, 1)
  }
  pauldron(make('上层肩甲','glass',[145,167,-11]), make('上肩甲卷边','white',[218,183,17]), false)
  pauldron(make('下层肩甲','glass',[149,97,-12]), make('下肩甲卷边','white',[223,103,22]), true)

  const elbow = [131,282,-30]
  const sleeve = group(make('上臂瓷套','glass',[192,43,0]), elbow, [0,0,.46])
  const shell = vessel(sleeve, [
    [5,24,26],[5.6,25,27.5],[8,26,28],[37,28,30],[44,28,30],[53,26,28],[58,24,25]
  ], undefined, 2, 64)
  // 前后两道弧口避开肘铰，保留肩侧与内侧的瓷质护耳。
  const attr = shell.geometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i), y = attr.getY(i), z = attr.getZ(i)
    const cut = T.MathUtils.smoothstep(Math.abs(z), 8, 20) * (1-T.MathUtils.smoothstep(Math.abs(x), 10, 19))
    attr.setY(i, y + cut * Math.max(0, 1-(y-5)/32) * 12)
  }
  shell.geometry.computeVertexNormals()
  const joint = group(make('肘铰轴套','dark',[108,-15,-25]), elbow, [0,0,.36])
  cyl(joint, [0,0,0], 19.5, 40, 'x', undefined, 36, 2)
  cyl(joint, [0,0,0], 15, 51, 'x', 'joint')
  const axle = group(make('肘部黄铜转轴','steel',[193,-20,20]), elbow, [0,0,.36])
  cyl(axle, [0,0,0], 20.4, 19, 'x', undefined, 40, 1.4)
  for (const s of [-1,1]) {
    cyl(axle, [s*24,0,0], 16.2, 9, 'x', undefined, 40, 2)
    bead(axle, [s*28,0,0], 12, 1.2, 'x')
  }
}

function bracer(make) {
  const cuff = (name, key, delta) => group(make(name, key, delta), [153,214,-12], [-.295,0,.329])
  const vambrace = cuff('钟形护臂','glass',[151,-76,5])
  vessel(vambrace, [
    [0,29,31],[.8,31,33],[3,32,34],[9,32.6,34.7],[16,33,35],
    [25,33.4,35.4],[43,34.1,35.7],[55,34,35],[62,33,34],[65,31,32],[66,27,28]
  ])
  ring(vambrace, [0,0,0], 27, 20, 2.5, 'y', 'joint')
  bead(vambrace, [0,62,0], 31.6, 3.5, 'y', 'white').scale.y = 1.04
  const thin = cuff('腕口细弦纹','shade',[240,-43,20])
  vessel(thin, [[15,32,34],[15.2,33.25,35.25],[17.1,33.38,35.38],[17.3,32,34]])
  const wide = cuff('腕口宽弦纹','shade',[247,-111,23])
  vessel(wide, [[8,32,34],[8.2,32.92,35],[12,33.2,35.2],[12.2,32,34]])
  const wrist = cuff('腕轴','joint',[96,-133,-6])
  cyl(wrist, [0,-5,0], 22, 21, 'y', undefined, 32, 2)
}

function fist(make) {
  const hand = (name, key, delta) => group(make(name,key,delta), [151,187,-4], [-.31,0,.08])
  const palm = hand('掌骨','dark',[156,-149,-10])
  vessel(palm, [[-15,14,20],[-12,19,25],[-7,20,26],[14,20,25],[21,16,21],[23,12,18]], undefined, 3.2, 28)
  const plate = hand('掌背甲','glass',[237,-163,-9])
  vessel(plate, [
    [-16,5,20,22],[-15,7,24,22],[-12,9,27,21],[0,11,29,19],
    [12,11.5,28,17],[21,10,24,15],[25,8,20,14],[27,6,18,14]
  ], undefined, 2.85, 32)

  // 握拳时指列沿掌宽排列，两段指节向掌心弯折，拇指横扣在外。
  const thumb = hand('拇指','dark',[99,-181,63])
  const base = group(thumb, [-16,5,14], [-.16,.4,-.7])
  vessel(base, [[-11,6,7],[-8,9,8],[8,9,8],[11,6,7]],undefined,3,18)
  cyl(thumb,[-22,-4,18],7,13,'z','joint',20,1)
  const tip = group(thumb,[-24,-11,19],[.16,.3,-.06])
  vessel(tip,[[-8,5,5],[-6,7,7],[5,7,7],[7,5,5]],undefined,3,18)
  for (const [i,label] of ['食指','中指','无名指','小指'].entries()) {
    const z = 20 - 13.2*i
    const finger = hand(label, 'dark', [130+39*i,-211,2*z])
    const bend = group(finger, [4,-15+(i===3?3:0),z],[0,0,-.88])
    vessel(bend, [[-13,6,4],[-11,8,6],[7,8,6],[10,6,4]],undefined,3.6,16)
    vessel(bend, [[8,6,4],[9,7,5.4],[12,7,5.4],[13,5,4]],'joint',3.4,16)
    cyl(finger,[-7,-22,z],6,11,'z','joint',16,.8)
    const end = group(finger,[-12,-16,z],[0,0,.54])
    vessel(end,[[-10,5,4],[-8,6.7,5.9],[7,6.7,5.9],[9,5,4]],undefined,3,16)
  }
}

export function arms(piece) {
  for (const s of [1,-1]) {
    function make(name,key,[dx,dy,dz]) {
      const p = piece(s > 0 ? 'armL' : 'armR', name, key, [s*dx,dy,dz])
      const side = group(p)
      side.scale.x = s
      return side
    }
    upperArm(make)
    bracer(make)
    fist(make)
  }
}
