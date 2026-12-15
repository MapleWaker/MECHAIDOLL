import { T, mesh } from './kit.js'

// 从下向上按 [高度, 横向半径, 纵深半径, 中心 X, 中心 Z] 放样。
// 圆周接缝共享顶点，端盖另设法线，让金属倒角和端面分开反光。
export function vessel(p, rows, key, exponent = 2, n = 48) {
  const coords = [], indices = []
  const curve = a => Math.sign(a) * Math.pow(Math.abs(a), 2 / exponent)
  for (const [y, rx, rz = rx, x = 0, z = 0] of rows) {
    for (let i = 0; i < n; i++) {
      const a = 2 * Math.PI * i / n
      coords.push(x + rx * curve(Math.sin(a)), y, z + rz * curve(Math.cos(a)))
    }
  }
  for (let j = 0; j < rows.length - 1; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + (i + 1) % n
      indices.push(a, b, a + n, b, b + n, a + n)
    }
  }
  for (const row of [0, rows.length - 1]) {
    const start = coords.length / 3
    coords.push(...coords.slice(3 * n * row, 3 * n * (row + 1)))
    const [y, , , x = 0, z = 0] = rows[row]
    coords.push(x, y, z)
    for (let i = 0; i < n; i++) {
      const a = start + i, b = start + (i + 1) % n
      indices.push(start + n, row ? a : b, row ? b : a)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return mesh(p, g, undefined, undefined, key)
}

export function oval(p, pos, radii, key) {
  const ball = mesh(p, new T.SphereGeometry(1, 36, 20), pos, undefined, key)
  ball.scale.fromArray(radii)
  return ball
}

export function bead(p, pos, radius, tube, axis = 'z', key) {
  const angles = { x: [0, Math.PI/2, 0], y: [Math.PI/2, 0, 0], z: [0, 0, 0] }
  return mesh(p, new T.TorusGeometry(radius, tube, 10, 56), pos, angles[axis], key)
}

// 片甲沿周向 u、高度 v、内外表面 w 定位。六面各自平滑，厚度方向保留折边。
export function panel(p, point, nu, nv, key) {
  const a = [], index = []
  function grid(width, height, xyz) {
    const offset = a.length / 3
    for (let j = 0; j <= height; j++) {
      for (let i = 0; i <= width; i++) {
        a.push(...point(...xyz(i / width, j / height)))
        if (i && j) {
          const k = offset + (width + 1) * j + i
          index.push(k-width-2, k-width-1, k-1, k-1, k-width-1, k)
        }
      }
    }
  }
  grid(nu, nv, (u,v) => [u,v,1])
  grid(nu, nv, (u,v) => [1-u,v,0])
  grid(1, nv, (w,v) => [0,v,w])
  grid(1, nv, (w,v) => [1,v,1-w])
  grid(nu, 1, (u,w) => [u,0,w])
  grid(nu, 1, (u,w) => [u,1,1-w])
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return mesh(p, geo, undefined, undefined, key)
}

export function cord(p, points, radius, key, closed = false) {
  const path = new T.CatmullRomCurve3(points.map(pt => new T.Vector3(...pt)), closed)
  return mesh(p, new T.TubeGeometry(path, points.length * 3, radius, 10, closed), undefined, undefined, key)
}

export function sample(count, fn) {
  return Array.from({ length: count + 1 }, (_, i) => fn(i / count))
}
