import { Matrix4, Vector3 } from 'three'

// Displacements belong to the finalized part pivots, in the same units as p.rest.
// Read local transforms directly so a partly exploded or hidden scene is untouched.
function vertices(part) {
  const points = [], v = new Vector3()
  function visit(node, parent) {
    const local = node === part || node.matrixAutoUpdate
      ? new Matrix4().compose(node === part ? part.rest : node.position, node.quaternion, node.scale)
      : node.matrix
    const transform = new Matrix4().multiplyMatrices(parent, local)
    if (node.isMesh) {
      const pos = node.geometry.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(transform)
        if (![v.x, v.y, v.z].every(Number.isFinite)) throw new Error('Invalid vertex in ' + part.idCode)
        points.push(v.clone())
      }
    }
    for (const child of node.children) visit(child, transform)
  }
  visit(part, new Matrix4())
  if (!points.length) throw new Error('No mesh vertices in ' + part.idCode)
  return points
}

function hull(points) {
  const turn = (a, b, c) => (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x)
  function chain(order) {
    const out = []
    for (const p of order) {
      while (out.length > 1 && turn(out.at(-2), out.at(-1), p) <= 0) out.pop()
      out.push(p)
    }
    out.pop()
    return out
  }
  if (points.length < 2) return points
  points.sort((a,b) => a.x-b.x || a.y-b.y)
  return chain(points).concat(chain(points.reverse()))
}

function interval(points, x, y) {
  let lo = Infinity, hi = -Infinity
  for (const p of points) {
    const d = p.x*x + p.y*y
    lo = Math.min(lo, d)
    hi = Math.max(hi, d)
  }
  return [lo, hi]
}

// Store the two separation inequalities for each edge normal in world coordinates.
// During the solve, translation changes only the relative dot product.
function constraints(a, b, right, up) {
  const axes = []
  function add(x, y) {
    const len = Math.hypot(x,y)
    if (!len) return
    x /= len
    y /= len
    const [amin, amax] = interval(a, x, y)
    const [bmin, bmax] = interval(b, x, y)
    const axis = right.clone().multiplyScalar(x).addScaledVector(up,y)
    axes.push({axis, lo: bmin-amax, hi: bmax-amin})
  }
  for (const polygon of [a,b]) {
    let prev = polygon.at(-1)
    for (const p of polygon) {
      add(p.y-prev.y, prev.x-p.x)
      prev = p
    }
    if (polygon.length <= 2) { add(1,0); add(0,1) }
  }
  return axes
}

function project(points, yaw, pitch) {
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  const up = new Vector3(-Math.sin(yaw)*Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw)*Math.sin(pitch))
  const shapes = points.map(list => hull(list.map(v => ({x:v.dot(right), y:v.dot(up)}))))
  const pairs = []
  for (let i = 0; i < shapes.length; i++) {
    for (let j = i+1; j < shapes.length; j++) {
      pairs.push({i, j, axes:constraints(shapes[i], shapes[j], right, up)})
    }
  }
  return {yaw, pitch, right, up, shapes, pairs}
}

function prepare(parts, yaw, pitch, gap) {
  if (![yaw,pitch,gap].every(Number.isFinite) || gap < 0) throw new RangeError('Expected finite angles and a nonnegative gap')
  const sorted = [...parts].sort((a,b) => a.idCode < b.idCode ? -1 : a.idCode > b.idCode ? 1 : 0)
  const ids = sorted.map(p => p.idCode)
  if (new Set(ids).size !== ids.length || ids.some(id => !id || typeof id !== 'string')) throw new Error('Each part needs a unique idCode')
  const offsets = sorted.map(p => p.displace.clone())
  if (offsets.some(v => !v.toArray().every(Number.isFinite))) throw new Error('Invalid seed displacement')
  const points = sorted.map(vertices)
  return {sorted, ids, offsets, views:[project(points, yaw, pitch), project(points, 0, 0)]}
}

function separation({i,j,axes}, offsets, normal) {
  const a = offsets[i], b = offsets[j]
  const x = a.x-b.x, y = a.y-b.y, z = a.z-b.z
  let best = -Infinity
  for (const {axis,lo,hi} of axes) {
    const d = axis.x*x + axis.y*y + axis.z*z
    const distance = Math.max(d-hi, lo-d)
    if (distance > best) {
      best = distance
      if (normal) normal.copy(axis).multiplyScalar(d-hi >= lo-d ? 1 : -1)
    }
  }
  return best
}

/**
 * Measure projected convex-hull separation at full explosion, in model units.
 * Pairs closer than gap are reported. minGap is null with fewer than two parts.
 * Centers are screen-plane coordinates measured from the projected world origin.
 */
export function checkLayout(parts, {yaw=.48, pitch=.25, gap=0}={}) {
  const {ids,offsets,views} = prepare(parts, yaw, pitch, gap)
  return {views:views.map(({yaw,pitch,right,up,shapes,pairs}) => {
    const overlaps = []
    let minGap = Infinity
    for (const pair of pairs) {
      const d = separation(pair,offsets)
      if (d < gap) overlaps.push([ids[pair.i],ids[pair.j]])
      minGap = Math.min(minGap,d)
    }
    let x0=Infinity, y0=Infinity, x1=-Infinity, y1=-Infinity
    for (let i=0; i<shapes.length; i++) {
      const dx=offsets[i].dot(right), dy=offsets[i].dot(up)
      for (const p of shapes[i]) {
        x0=Math.min(x0,p.x+dx); x1=Math.max(x1,p.x+dx)
        y0=Math.min(y0,p.y+dy); y1=Math.max(y1,p.y+dy)
      }
    }
    if (!shapes.length) x0=y0=x1=y1=0
    return {yaw,pitch,minGap:pairs.length ? minGap : null,overlaps,
      width:x1-x0, height:y1-y0, center:[(x0+x1)/2,(y0+y1)/2]}
  })}
}

// For one part and a trial line, intersect the forbidden intervals from all edge
// normals of each hull pair. The union across pairs and views must be avoided.
function escape(index, line, pairs, offsets, target) {
  const intervals = []
  for (const {i,j,axes} of pairs) {
    if (index !== i && index !== j) continue
    const delta = offsets[i].clone().sub(offsets[j])
    let start=-Infinity, end=Infinity
    for (const {axis,lo,hi} of axes) {
      const d = axis.dot(delta), rate = axis.dot(line)*(index === i ? 1 : -1)
      const a=lo-target-d, b=hi+target-d
      if (Math.abs(rate) < 1e-12) {
        if (a >= 0 || b <= 0) { start=Infinity; break }
        continue
      }
      start = Math.max(start, (rate > 0 ? a : b)/rate)
      end = Math.min(end, (rate > 0 ? b : a)/rate)
      if (start >= end) break
    }
    if (start < end) intervals.push([start,end])
  }
  intervals.sort((a,b) => a[0]-b[0])
  let lower=Infinity, upper=-Infinity
  for (const [a,b] of intervals) {
    if (a >= upper) {
      if (lower < 0 && upper > 0) break
      lower=a
    }
    upper=Math.max(upper,b)
  }
  return lower < 0 && upper > 0 ? (upper < -lower ? upper : lower) : 0
}

/**
 * Return absolute post-setup displacements relative to each part's rest pivot.
 * Apply with p.displace.fromArray(result[p.idCode]). Valid seeds are preserved.
 * Only the requested camera and the front view are constrained.
 */
export function layout(parts, {yaw=.48, pitch=.25, gap=2.5}={}) {
  const {sorted,ids,offsets,views} = prepare(parts, yaw, pitch, gap)
  const pairs = views.flatMap(v => v.pairs)
  const result = () => Object.fromEntries(ids.map((id,i) => [id, offsets[i].toArray()]))
  const clear = () => pairs.every(p => separation(p,offsets) >= gap)
  if (clear()) return result()

  const normal = new Vector3(), seed = offsets.map(v => v.clone())
  const scale = Math.max(gap, ...views[0].shapes.map(p => {
    const [lo,hi] = interval(p,1,0)
    return hi-lo
  }))
  const target = gap + Math.max(scale*1e-6, gap*.01, 1e-8)
  // Break exact symmetry for concentric shells or identical copies. Without
  // this nudge all equal-width boxes can choose the same separation axis.
  const coincident = new Map()
  for (let i=0; i<sorted.length; i++) {
    const key = sorted[i].rest.clone().add(seed[i]).toArray().join(',')
    if (!coincident.has(key)) coincident.set(key, [])
    coincident.get(key).push(i)
  }
  for (const indices of coincident.values()) {
    if (indices.length < 3) continue
    indices.forEach((i,k) => {
      const angle = k*Math.PI*(3-Math.sqrt(5)), radius = Math.sqrt(k)*target*.04
      offsets[i].x += radius*Math.cos(angle)
      offsets[i].y += radius*Math.sin(angle)
    })
  }
  // Alternating order prevents one view from consistently overruling the other.
  // Release the seed attraction after the initial spreading phase.
  for (let pass=0; pass<100; pass++) {
    if (pass < 40) offsets.forEach((v,i) => v.lerp(seed[i], .12*(1-pass/40)**2))
    for (let j=0; j<pairs.length; j++) {
      const pair = pairs[pass%2 ? pairs.length-1-j : j]
      const miss = target-separation(pair, offsets, normal)
      if (miss <= 0) continue
      offsets[pair.i].addScaledVector(normal, miss*.51)
      offsets[pair.j].addScaledVector(normal, -miss*.51)
    }
    if (clear()) return result()
  }

  // Resolve tightly packed clusters one part at a time. A line common to both
  // projection planes always gives a finite escape, even for a top/side camera.
  const {right,up} = views[0]
  const shared = right.clone().cross(up).cross(new Vector3(0,0,1))
  const directions = [right,up,right.clone().add(up),right.clone().sub(up),views[1].right,views[1].up,shared]
    .filter(v => v.lengthSq() > 1e-16).map(v => v.clone().normalize())
  for (let i=0; i<ids.length; i++) {
    if (!pairs.some(p => (p.i===i || p.j===i) && separation(p,offsets)<gap)) continue
    let best = Infinity, direction
    for (const line of directions) {
      const step = escape(i,line,pairs,offsets,target)
      if (Math.abs(step) < Math.abs(best)) { best=step; direction=line }
    }
    if (!direction) throw new Error('Unable to separate part '+ids[i])
    offsets[i].addScaledVector(direction,best)
  }
  if (!clear()) throw new Error('Unable to resolve projected spacing at the current model scale')
  return result()
}
