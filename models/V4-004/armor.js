import { T, mesh, sections, poly, group } from './kit.js'

// 在机体自身左侧定义零件与拆解位移，另一侧同步镜像，保留各自的涂装组。
export function mirrored(piece, limb, assemble) {
  for (const sign of [1,-1]) {
    function make(name,key,[dx,dy,dz]) {
      const side = group(piece(limb+(sign>0?'L':'R'),name,key,[sign*dx,dy,dz]))
      side.scale.x = sign
      return side
    }
    assemble(make)
  }
}

// 沿倾斜安装面压出带切边的装甲。多个零件共用一个平面时，offset 决定相对高度。
export function plate(p, outline, plane, depth, bevel, key, offset = 0) {
  const [z, dx = 0, dy = 0] = plane
  const node = poly(p, outline, z + offset - depth / 2, depth, bevel, key)
  node.geometry.applyMatrix4(new T.Matrix4().makeShear(0, dx, 0, dy, 0, 0))
  return node
}

// 各横截面自下而上，以后侧宽度与前侧中央脊线独立控制胸甲侧影。
export function prow(p, rows, key) {
  return mesh(p, sections(rows.map(([y, width, back, front, cut, ridge]) => [
    [-width + cut,y,back], [width - cut,y,back],
    [width,y,back + cut], [width,y,front - cut],
    [width - cut,y,front], [0,y,front + ridge],
    [-width + cut,y,front], [-width,y,front - cut], [-width,y,back + cut]
  ])), undefined, undefined, key)
}
