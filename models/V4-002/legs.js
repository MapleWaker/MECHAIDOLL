import { box, cyl, loft, group, bolt, mesh, sections } from './kit.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { mirrored, sidePlate, strut } from './plates.js'

const sides = [-1, 1]

// 小腿的横切面用超椭圆过渡。保留两端的硬边，外壁连续。
function fairing(p, profile, key) {
  const rounded = x => Math.sign(x) * Math.abs(x) ** .8
  const rows = profile.map(([y, rx, rz, z]) => Array.from({length: 32}, (_, i) => {
    const a = i * Math.PI / 16
    return [rx * rounded(Math.sin(a)), y, z - rz * rounded(Math.cos(a))]
  }))
  mesh(p, toCreasedNormals(sections(rows), .71), undefined, undefined, key)
}

export function legs(piece) {
  for (const s of [1, -1]) {
    // 脚底所在坐标系只向外旋转。膝和髋则共用一条自踝向上的倾斜轴。
    function footPart(name, color, dx, dy, dz) {
      const p = piece(s > 0 ? 'legL' : 'legR', name, color, [s * dx, dy, dz])
      return group(mirrored(p, s), [97, 0, -14], [0, .301, 0])
    }
    function legPart(...args) {
      return group(footPart(...args), [0, 52, -6], [.077, 0, .248])
    }
    thigh(legPart)
    calf(legPart)
    ankle(footPart)
    boot(footPart)
  }
}

function thigh(unit) {
  const hip = unit('髋部连接轴', 'joint', 5, -112, -28)
  cyl(hip, [0, 192, -3], 21, 50, 'x', undefined, 24, 2)
  cyl(hip, [0, 192, -3], 15, 65, 'x', 'steel', 24, 1.5)
  box(hip, [0, 172, -2], [41, 55, 38], 6)
  const shell = unit('大腿外甲', 'white', 122, -105, 8)
  loft(shell, [
    [137, 0, 0, 52, 46, 9], [148, 0, 2, 62, 62, 11],
    [181, 0, 0, 66, 71, 13], [188, 0, 0, 61, 65, 12]
  ])
  for (const s of sides) {
    sidePlate(shell, [[-27, 178], [-28, 146], [-10, 138], [13, 139],
      [22, 152], [22, 177], [17, 182], [-20, 182]], s * 30, 6, 1.5)
    bolt(shell, [s * 33.05, 166, -17], 1.8, 'x', 'steel')
  }
  box(shell, [0, 154, -29], [35, 11, 7], 1.5, [-.22, 0, 0], 'joint')
  box(shell, [0, 155, -32.1], [28, 6, 2], .5, [-.22, 0, 0], 'steel')

  const joint = unit('膝部铰链', 'joint', 201, -121, -36)
  cyl(joint, [0, 128, 0], 19.5, 67, 'x', undefined, 32, 1.2)
  box(joint, [0, 128, 11], [36, 56, 25], 4)
  for (const s of sides) {
    cyl(joint, [s * 10.5, 128, 0], 20.2, 3.7, 'x', 'ink')
    cyl(joint, [s * 22, 128, 0], 20, 5, 'x', 'steel')
    cyl(joint, [s * 31, 128, 0], 18, 10, 'x', 'ink', 32, 1)
    cyl(joint, [s * 36, 128, 0], 14, 4, 'x', undefined, 32, 1.1)
    cyl(joint, [s * 38, 128, 0], 11.6, 1.5, 'x', 'ink')
    cyl(joint, [s * 39, 128, 0], 10.3, 1.5, 'x', 'steel')
    box(joint, [s * 40, 128, 0], [1.4, 3.4, 20], .45, [.91, 0, 0], 'ink')
  }
}

function calf(unit) {
  const shin = unit('胫骨主甲', 'white', -19, -177, -4)
  loft(shin, [
    [7, 0, -1, 58, 70, 10], [13, 0, -3, 63, 78, 12],
    [38, 0, 0, 52, 68, 13], [78, 0, 5, 53, 71, 10],
    [102, 0, 12, 49, 49, 10], [111, 0, 12, 38, 41, 9]
  ])
  box(shin, [0, 39, 33.8], [22, 13, 4], 1, [.14, 0, 0], 'steel')
  box(shin, [0, 39, 35], [19, 10, 3], .8, [.14, 0, 0])
  box(shin, [0, 12, -41], [30, 13, 5], 1, [.2, 0, 0])
  box(shin, [0, 10, -43], [16, 3, 3], .8, undefined, 'steel')

  const shell = unit('小腿耐压舱', 'white', 131, -180, -28)
  fairing(shell, [[48, 26, 33, -3], [51, 30, 36, -3], [61, 37, 39, -4],
    [74, 39, 42, -4], [88, 40, 43, -3], [101, 38, 41, -2],
    [110, 37, 39, -2], [113, 34, 35, -1]])
  fairing(shell, [[111, 34, 33, -1], [116, 32, 32, 0]], 'joint')
  fairing(shell, [[114, 34, 34, -1], [117, 32, 33, 0], [120, 26, 29, 0]])
  for (const s of sides) {
    const g = mirrored(shell, s)
    const vent = group(g, [31.4, 70, 23.2], [-.08, .817, -.14])
    box(vent, [0, 0, -2.8], [16, 24, 9], 1.8)
    box(vent, [0, 0, 2.65], [11.8, 19, 2.2], .55, undefined, 'joint')
    box(vent, [0, .1, 3.75], [8.7, 16, .9], .4, undefined, 'ink')
    box(g, [38.9, 74, -7], [2.6, 9, 6], .6, [0, 0, -.11], 'joint')
    bolt(g, [39.3, 91, 5], 1.8, 'x', 'steel')
    // 背面检修盖的嵌线沿小腿外壳弧度分段。
    const seam = [[20, 108, -37], [21, 101, -38.2], [22, 88, -41],
      [22, 74, -41.5], [19, 61, -40], [14, 52, -37]]
    for (let i = 1; i < seam.length; i++) strut(g, seam[i-1], seam[i], .61, 'steel')
  }
  const grille = group(shell, [0, 64, -44], [-.37, 0, 0])
  box(grille, [0, 0, 2.8], [33, 18, 8], 2.8)
  box(grille, [0, 0, -1.4], [25, 11, 2], .6, undefined, 'ink')
  for (const y of [-2, 2]) box(grille, [0, y, -2.4], [21, 1.3, 1.2], .3, undefined, 'joint')

  const knee = unit('膝盖护盾', 'white', 16, -127, 74)
  loft(knee, [
    [64, 0, 42, 17, 13, 4], [70, 0, 42, 30, 23, 6],
    [96, 0, 36, 53, 45, 10], [112, 0, 36, 53, 47, 10],
    [138, 0, 38, 43, 43, 10], [146, 0, 41, 33, 34, 6], [148, 0, 41, 30, 29, 6]
  ])
  box(knee, [0, 140, 59], [12.5, 19, 4], 1.2, [-.10, 0, 0], 'joint')
  box(knee, [0, 147, 50], [12.5, 4, 19], 1.2, undefined, 'joint')
  box(knee, [0, 109, 59.6], [32, 1.25, 1.5], .4, undefined, 'joint')
  for (const s of sides) {
    box(knee, [s * 21.5, 109, 54.5], [14.3, 1.25, 1.4], .3, [0, s * .785, 0], 'joint')
    box(knee, [s * 26.4, 109, 36], [1.4, 1.25, 28], .3, undefined, 'joint')
    bolt(knee, [s * 24.8, 90, 40], 1.6, 'x', 'steel')
  }
  const tab = unit('膝甲锁片', 'joint', 79, -197, 81)
  const clasp = group(tab, [0, 78, 56], [.195, 0, 0])
  box(clasp, [0, 0, -1], [14.5, 30, 6], 1.7)
  box(clasp, [0, 0, 2.4], [10.5, 25, 1.5], .65, undefined, 'steel')
  box(clasp, [0, -13.5, -5], [14, 6, 15], 1.5)
}

function ankle(unit) {
  const axle = unit('踝关节', 'joint', 14, -224, -14)
  cyl(axle, [0, 52, -6], 22, 61, 'x', undefined, 32, 2)
  box(axle, [0, 46, -3], [44, 39, 54], 6)
  const band = unit('踝部护环', 'white', 149, -222, 21)
  for (const s of sides) {
    sidePlate(band, [[-11, 64], [4, 69], [45, 82], [50, 80],
      [56, 59], [9, 39], [-7, 38], [-18, 47]], s * 33.5, 10, 2)
    cyl(band, [s * 39, 52, -6], 18.2, 11, 'x', undefined, 32, 1.7)
  }
  const front = group(band, [0, 70, 52], [-.37, 0, .093])
  box(front, [0, 0, 0], [76, 24, 16], 2)
  box(front, [0, 0, 8.35], [42, 22, 2], .9)
  for (const s of sides) {
    box(front, [s * 21.6, 0, 8], [1, 22, .9], .3, undefined, 'steel')
    for (const y of [-7, 7]) bolt(front, [s * 17.5, y, 9.4], 1.4, 'z', 'steel')
  }
  const bearings = unit('踝轴与端盖', 'steel', 219, -214, 2)
  cyl(bearings, [0, 52, -6], 12, 88, 'x', 'ink')
  for (const s of sides) {
    cyl(bearings, [s * 44.5, 52, -6], 13.2, 2, 'x', 'joint')
    cyl(bearings, [s * 45.5, 52, -6], 11.4, 2, 'x', undefined, 32, .75)
    box(bearings, [s * 46.5, 52, -6], [1.5, 4, 22], .45, [.83, 0, 0], 'ink')
  }
}

function boot(unit) {
  const sole = unit('压载靴底', 'dark', 0, -388, 0)
  loft(sole, [
    [.65, 0, 47, 78, 117, 13], [3, 0, 47, 85, 124, 16], [7, 0, 45, 86, 128, 16],
    [12, 0, 35, 83, 124, 14]
  ])
  loft(sole, [[.65, 0, -35, 63, 31, 8], [4, 0, -35, 73, 36, 9], [14, 0, -34, 65, 32, 7]])
  box(sole, [0, 14, -11], [65, 13, 66], 5)
  for (const z of [0, 23, 46, 69, 92, -38]) {
    box(sole, [0, 1, z], [56, 2, 8], .45, undefined, {key:'ink', material:'rubber'})
  }

  const heel = unit('后跟压载块', 'shade', 188, -300, -53)
  loft(heel, [
    [4, 0, -36, 75, 37, 9], [8, 0, -36, 76, 38, 9],
    [30, 0, -34, 73, 34, 9], [33, 0, -33, 69, 32, 8]
  ])
  box(heel, [0, 10, -54.5], [43, 9, 3], .8, undefined, 'joint')
  for (const s of sides) box(heel, [s * 16, 10, -56], [3, 8, 2], .65, undefined, 'ink')

  const instep = unit('脚背护甲', 'white', 15, -283, 21)
  loft(instep, [
    [24, 0, 25, 67, 121, 15], [29, 0, 24, 70, 121, 15], [37, 0, 14, 70, 119, 15],
    [55, 0, 9, 62, 80, 13], [60, 0, 9, 58, 71, 11]
  ])
  box(instep, [0, 46, -34], [43, 22, 27], 4, undefined, 'joint')
  box(instep, [0, 34, -41], [58, 8, 14], 2)
  box(instep, [0, 51, 56], [30, 23, 7], 2.2, [-.92, 0, 0], 'joint')
  box(instep, [0, 51, 58], [24, 18, 5], 1.6, [-.92, 0, 0], 'ink')

  const toe = unit('靴尖护板', 'shade', 137, -353, 61)
  loft(toe, [
    [4, 0, 47, 87, 125, 17], [7, 0, 47, 90, 127, 17],
    [22, 0, 35, 83, 120, 16], [28, 0, 27, 75, 117, 15]
  ])
  for (const s of sides) {
    const tread = group(toe, [s * 17, 10, 107.5], [-.80, 0, 0])
    box(tread, [0, 0, 0], [8.3, 13.5, 2.5], .85, undefined, 'dark')
    box(tread, [0, .3, 1.1], [5.7, 11, 1.2], .5)
    box(toe, [s * 43.7, 12, 15], [2.7, 3.2, 12], .7, [0, 0, s * .21], 'steel')
  }
}
