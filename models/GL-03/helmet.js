import { group, cyl, ring } from './kit.js'
import { vessel, oval, bead, panel, cord, sample } from './curves.js'

export function helmet(piece) {
  const head = (name, color, delta) => piece('head', name, color, delta)
  const crown = head('覆盏盔顶','glass',[0,460,0])
  vessel(crown, [
    [505,92], [508,94], [512,93], [516,90], [521,87], [530,83],
    [540,77], [548,69], [555,58], [561,44], [565,28], [566,17], [566.2,7]
  ], undefined, 2, 80)
  const brim = head('卷沿盔檐','glass',[0,320,0])
  vessel(brim, [
    [490,94], [490.5,111], [492,118], [494,120.8], [497,121],
    [500,120], [503,115], [508,103], [511,97], [514,93], [515,89]
  ], undefined, 2, 96)
  bead(brim,[0,491.5,0],111,1.45,'y','white')
  const seat = head('黄铜宝顶座','steel',[0,525,0])
  vessel(seat, [
    [565,24], [566,26], [568,26.5], [570,24], [572,17], [574,13],
    [577,11], [579,11], [581,13.7], [583,14], [585,13]
  ])
  bead(seat,[0,578,0],11.8,1,'y')
  bead(seat,[0,583,0],13.3,1.25,'y')
  oval(head('朱砂顶珠','orange',[0,574,0]),[0,595.5,0],[16.5,16.5,16.5])

  // 下颌最低点位于正前方，沿颈圈向后抬升，给披膊和后颈留出空间。
  const face = head('素瓷面甲','glass',[0,186,44])
  const base = vessel(face, [
    [384,46,47,0,18], [385,51,51,0,16], [392,57,59,0,12], [405,64,68,0,8],
    [425,72,77,0,4], [442,78,81,0,1], [465,79,82], [485,78,81], [500,74,78]
  ], undefined, 2.15, 72)
  const pos = base.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    pos.setY(i, y + (65-pos.getZ(i))*.245*Math.max(0,(495-y)/111))
  }
  base.geometry.computeVertexNormals()
  for (const s of [-1,1]) {
    cord(face, sample(8, t => {
      const x = 31 + 23*t
      return [s*x,453,82*Math.pow(1-(x/79)**2.15,1/2.15)]
    }), .85, 'joint')
  }

  // 两片颊甲在颧位折入，再向内收至颏侧。耳盘压住与后脑壳的纵缝。
  function shell(u, v, w, rear) {
    const t = Math.max(0, Math.min(1, (v-.29)/.23))
    const edge = .68 + .2*t*t*(3-2*t)
    const side = 1.65
    const angle = rear ? side+.008 + u*(2*Math.PI-2*side-.016) : edge + (side-edge)*u
    const z = Math.cos(angle)
    const bottom = 401 - 16*z + (rear ? 4 : 0)
    const y = bottom + (498-bottom)*v
    const radius = 71 + 15*Math.sin(v*2.15) - 9*(1-w)
    return [radius*Math.sin(angle), y, radius*z]
  }
  const nape = head('护颈盔壳','glass',[188,255,-140])
  panel(nape,(u,v,w)=>shell(u,v,w,true),48,16)
  cord(nape, sample(28,u=>shell(u,.027,.82,true)),3,'white')
  for (const s of [1,-1]) {
    const side = s === 1 ? '左' : '右'
    const cheek = group(head(side+'弧颊甲','glass',[s*226,212,25]))
    cheek.scale.x = s
    panel(cheek,(u,v,w)=>shell(u,v,w,false),18,24)
    const edge = [
      ...sample(20,t=>shell(.025,1-.84*t,.84,false)),
      ...sample(5,t=>shell(.18-.155*Math.cos(t*Math.PI/2),.16-.125*Math.sin(t*Math.PI/2),.84,false)).slice(1),
      ...sample(9,t=>shell(.18+.81*t,.035,.84,false)).slice(1)
    ]
    cord(cheek,edge,3,'white')
    const socket = head(side+'耳盘','steel',[s*313,230,-25])
    cyl(socket,[s*86,455,-8],28.2,16,'x',undefined,56,2)
    bead(socket,[s*93,455,-8],23.5,2.3,'x')
    cyl(socket,[s*94,455,-8],21,2,'x','joint',48)
    oval(head(side+'耳鼓','steel',[s*370,229,-24]),[s*94,455,-8],[6.5,19.7,19.7])
  }

  const window = head('月洞窗铜框','steel',[-152,126,160])
  ring(window,[0,453,75],38.5,30,12,'z',undefined,72)
  bead(window,[0,453,81],36.4,2.5)
  bead(window,[0,453,81.5],32.2,1.1)
  const socket = head('镜筒','joint',[-92,202,138])
  cyl(socket,[0,453,72],39.2,10,'z',undefined,72,1)
  ring(socket,[0,453,80.5],31.5,28.6,4,'z',undefined,72)
  const lens = head('墨青镜片','ink',[128,119,133])
  oval(lens,[0,453,80],[30.5,30.5,10])
  bead(lens,[0,453,82.1],29.3,1,'z','dark')
  const iris = head('碧光单目','light',[117,186,200])
  oval(iris,[14.5,460.5,88.2],[5.5,5.5,2.5])
  bead(iris,[14.5,460.5,87.8],6.4,.95,'z','dark')
}
