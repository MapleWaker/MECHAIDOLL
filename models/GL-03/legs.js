import { group, cyl, ring } from './kit.js'
import { vessel, bead, oval } from './curves.js'

// 放样后让同一个标高的各点随方位起伏，封底与侧壁共用变形。
function shape(node, project) {
  const pos = node.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(i, ...project(pos.getX(i), pos.getY(i), pos.getZ(i)))
  }
  node.geometry.computeVertexNormals()
}

function thigh(unit) {
  const hip = unit('髋部球座', 'joint', -19, -74, -22)
  oval(hip, [50, 194, -4], [31, 28, 29])
  cyl(hip, [48, 195, -4], 18, 68, 'x', 'steel', 32, 1.8)
  const shell = unit('大腿弧甲', 'glass', 116, -65, -10)
  // 后口抬起，露出横向铜轴与轴承。
  const outer = vessel(shell, [
    [123, 28, 31, 65, -5], [124, 31, 34, 65, -5],
    [127, 33, 36, 64, -5], [135, 35, 39, 62, -5],
    [148, 39, 44, 58, -5], [164, 40, 45, 57, -4],
    [177, 39, 43, 55, -4], [187, 36, 38, 53, -4],
    [194, 30, 33, 52, -4], [196, 26, 29, 52, -4]
  ])
  shape(outer, (x, y, z) => {
    const pocket = 19 * Math.max(0, -(z + 5) / 36) ** 2 + (x - 65) * .16
    return [x, y + pocket * (Math.max(0, (192 - y) / 69) ** 1.6), z]
  })
}

function knee(unit) {
  const hub = (name, key, ...delta) =>
    group(unit(name, key, ...delta), [64.5, 124, -7], [.065, .32, .16])
  const axle = hub('膝部横轴', 'steel', 217, -86, -38)
  cyl(axle, [0, 0, 0], 15, 69, 'x', undefined, 36, 1)
  cyl(axle, [0, 0, 0], 23, 21, 'x', undefined, 36, 1.4)
  const seat = hub('膝部双轴承', 'dark', 54, -120, -76)
  for (const s of [-1, 1]) {
    ring(seat, [s * 15.5, 0, 0], 24, 15, 10, 'x')
    ring(seat, [s * 20.8, 0, 0], 21, 15, 2, 'x', 'joint')
    const cap = hub(s > 0 ? '膝轴外盖' : '膝轴内盖', 'steel', s > 0 ? 224 : -26, -143, -23)
    cyl(cap, [s * 33, 0, 0], 16.5, 7, 'x', undefined, 40, 1.3)
    cyl(cap, [s * 36.6, 0, 0], 13.3, .9, 'x', 'ink')
    cyl(cap, [s * 37, 0, 0], 12.2, 2.4, 'x', undefined, 36, 1.1)
    bead(cap, [s * 37.8, 0, 0], 10.8, .6, 'x')
  }
  // 用前突的瓷片包住承托圈，膝盖的长轴沿腿部倾斜。
  const cover = (name, key, ...delta) => group(hub(name, key, ...delta), [0, 0, 0], [Math.PI / 2, 0, 0])
  const rim = cover('护膝包边', 'white', 74, -167, 102)
  vessel(rim, [[12, 19, 19], [23, 25, 25], [28, 26, 26.5], [32, 26, 27], [35, 25, 26.5], [36, 24, 26]], undefined, 2.25)
  const cap = cover('护膝瓷面', 'glass', 173, -128, 135)
  vessel(cap, [
    [33, 23, 25], [35, 24.5, 25.5], [37, 24.4, 25.3], [40, 23, 25, 0, -1],
    [44, 20.5, 23, 0, -2], [48, 16, 19, 0, -3], [51, 9, 12, 0, -4],
    [52, 5, 7, 0, -4], [52.4, 1.5, 2, 0, -4]
  ], undefined, 2.25)
}

function shin(unit) {
  const core = unit('胫骨与踝座', 'joint', -28, -214, -38)
  cyl(core, [73, 79, -13], 22, 60, 'y')
  cyl(core, [73, 73, -13], 25, 11, 'y', 'steel')
  oval(core, [77, 48, -15], [35, 26, 40])
  const shell = unit('云口胫甲', 'glass', 117, -228, -9)
  const body = vessel(shell, [
    [29, 39, 44, 78, -15], [30, 41.5, 46.5, 78, -15],
    [32, 42.5, 47.5, 78, -15], [36, 42.5, 47.5, 78, -15],
    [44, 41, 46, 77, -15], [54, 39.5, 44, 75, -15],
    [63, 39.5, 43, 73, -15], [76, 42, 45, 71, -15],
    [86, 42, 45, 70, -15], [97, 40, 43, 69, -14],
    [107, 37, 40, 67, -13], [112, 34, 36, 66, -12],
    [114, 31, 33, 66, -12], [114.6, 27, 29, 66, -12]
  ])
  shape(body, (x, y, z) => {
    const side = (x - 78) / 42
    const front = .94 * (z + 15) / 47 + .33 * side
    const lip = (front > 0 ? 22 : 15) * front ** 2 + 4 * side
    const offset = (x - 66) / 34
    const notch = 5 * offset + 6 * offset ** 2 + .11 * (z + 12)
    return [x, y + lip * Math.max(0, (72 - y) / 43) + notch * Math.max(0, (y - 76) / 39) ** 2, z]
  })
}

function boot(unit) {
  const shoe = (name, key, ...delta) => group(unit(name, key, ...delta), [83, 0, 0], [0, .26, 0])
  // 沿足长分为后跟、足背与前掌。弧形接缝的顶端向靴尖倾斜。
  function upper(p, rows, key) {
    const crown = vessel(group(p, [0, 11, 0], [Math.PI / 2, 0, 0]), rows, key)
    shape(crown, (x, z, h) => {
      const lean = Math.min(1, Math.max(0, (z + 42) / 19), Math.max(0, (48 - z) / 28))
      return [x, z - Math.min(h, 0) * .34 * lean, h > 0 ? .08 * h : h]
    })
  }
  upper(shoe('靴后跟', 'glass', 227, -251, -91), [
    [-62, 4, 3], [-61, 10, 9], [-58, 18, 16], [-53, 25, 22],
    [-46, 32, 28], [-35, 34, 33], [-27, 34.5, 36], [-26, 33.5, 35]
  ])
  const vamp = shoe('足背覆甲', 'glass', 32, -305, -26)
  upper(vamp, [
    [-26.2, 33.5, 35], [-25, 34.5, 36], [-15, 36, 39], [-7, 38, 39],
    [4, 40, 36], [14, 41.5, 29], [16, 41.4, 27.8], [16.9, 40.2, 26.5]
  ])
  upper(vamp, [[15.4, 41, 27], [16, 41.6, 28], [17.4, 41.6, 27.7], [18, 41, 26.5]], 'white')
  upper(shoe('前掌圆头甲', 'glass', 120, -306, 90), [
    [16.7, 40.2, 26.5], [17.6, 41.5, 27], [22, 41.5, 26], [31, 40, 24],
    [42, 37, 21], [51, 31, 18], [58, 23, 14], [63, 14, 9], [65, 4, 3]
  ])
  const sole = shoe('圈足靴底', 'white', 65, -397, 42)
  const base = vessel(sole, [
    [0, 39, 62], [1, 42, 65], [2.4, 43.5, 66.7],
    [8.5, 43.5, 66.7], [10.2, 43, 66.4], [11, 42.5, 66]
  ], undefined, 2.54, 64)
  shape(base, (x, y, z) => {
    const arch = 3 * Math.max(0, 1 - Math.abs(z + 23) / 11)
    return [x * (z < 0 ? 1 + z * .0018 : 1), y + arch * (1 - y / 11), z]
  })
}

export function legs(piece) {
  for (const s of [1, -1]) {
    function unit(name, key, dx, dy, dz) {
      const p = group(piece(s > 0 ? 'legL' : 'legR', name, key, [s * dx, dy, dz]))
      p.scale.x = s
      return p
    }
    thigh(unit)
    knee(unit)
    shin(unit)
    boot(unit)
  }
}
