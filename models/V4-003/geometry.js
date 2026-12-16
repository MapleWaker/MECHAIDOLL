import { part, group, root } from './kit.js'
import { helmet } from './helmet.js'
import { torso } from './torso.js'
import { wings } from './wings.js'
import { waist } from './waist.js'
import { arms } from './arms.js'
import { legs } from './legs.js'

// 03 版等比稿宽 2800 格。翼尖到鞋底 562 格，头冠比翼尖低约 14 格。
const finish = {
  white: [.43, .09], shade: [.49, .17], dark: [.44, .18], joint: [.38, .43],
  ink: [.52, .14], orange: [.39, .15], steel: [.31, .63], glass: [.23, .14]
}

export function assemble(spec) {
  const scale = spec.height / 562
  function piece(module, label, color, delta) {
    const node = part(module, label, color, delta.map(v => v * scale))
    const local = group(node)
    local.scale.setScalar(scale)
    return local
  }
  helmet(piece)
  torso(piece)
  wings(piece)
  waist(piece)
  arms(piece)
  legs(piece)
  root.traverse(node => {
    if (!node.idCode && !node.isMesh) return
    const material = node.idCode ? node.paint : node.material
    const key = node.key ?? material.name
    if (key === 'light') {
      material.emissive.copy(material.color)
      material.emissiveIntensity = node.mod === 'chest' ? .16 : .72
    }
    if (material.userData.materialId !== spec.palette[key]?.material) return
    if (finish[key]) [material.roughness, material.metalness] = finish[key]
    if (key === 'steel') material.envMapIntensity = 1.65
  })
}
