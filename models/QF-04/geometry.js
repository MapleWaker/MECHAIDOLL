import { part, group, root } from './kit.js'
import { helmet } from './helmet.js'
import { torso } from './torso.js'
import { waist } from './waist.js'
import { arms } from './arms.js'
import { legs } from './legs.js'

// 粗糙度、金属度。边条和铆钉也保留对应材质，换色时不影响邻片。
const finishes = {
  steel: [.36, .72], white: [.26, .58], shade: [.33, .55],
  orange: [.31, .63], joint: [.4, .42], dark: [.37, .37], ink: [.47, .18],
  glass: [.19, .1]
}

export function assemble(spec) {
  const scale = spec.height / (spec.calibration.baseline - spec.calibration.top)
  function piece(module, name, key, displacement) {
    const node = part(module, name, key, displacement.map(v => v * scale))
    const local = group(node)
    local.scale.setScalar(scale)
    return local
  }
  helmet(piece)
  torso(piece)
  waist(piece)
  arms(piece)
  legs(piece)
  root.traverse(node => {
    if (!node.idCode && !node.isMesh) return
    const mat = node.idCode ? node.paint : node.material
    const key = node.key || mat.name
    if (finishes[key]) [mat.roughness, mat.metalness] = finishes[key]
    if (key === 'steel') mat.envMapIntensity = 2.26
  })
}
