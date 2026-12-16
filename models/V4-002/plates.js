import { T, cyl, group, poly } from './kit.js'

// 让装甲的前缘随局部斜面变化，保留板厚和倒角。
export function plate(p, outline, surface, depth, bevel = 1, key) {
  const panel = poly(p, outline, 0, depth, bevel, key)
  const attr = panel.geometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const z = surface(attr.getX(i), attr.getY(i))
    attr.setZ(i, attr.getZ(i) + z - depth / 2)
  }
  panel.geometry.computeVertexNormals()
  return panel
}

export function sidePlate(p, zy, x, width, bevel, key) {
  const side = group(p, [x, 0, 0], [0, -Math.PI / 2, 0])
  return poly(side, zy, 0, width, bevel, key)
}

export function mirrored(p, sign) {
  const side = group(p)
  side.scale.x = sign
  return side
}

export function strut(p, a, b, radius, key, facets = 10) {
  const v = new T.Vector3(...b).sub(new T.Vector3(...a))
  const midpoint = a.map((x, i) => (x + b[i]) / 2)
  const rod = cyl(p, midpoint, radius, v.length(), 'y', key, facets, 0)
  rod.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize())
  return rod
}
