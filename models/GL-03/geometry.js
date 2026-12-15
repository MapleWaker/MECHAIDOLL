import { T, part, group } from './kit.js'
import { helmet } from './helmet.js'
import { body } from './body.js'
import { mirror } from './mirror.js'
import { arms } from './arms.js'
import { legs } from './legs.js'

export function assemble(spec) {
  const scale = spec.height / (spec.calibration.baseline - spec.calibration.top)
  function piece(module, name, key, delta) {
    const node = part(module, name, key, delta.map(v => v * scale))
    if (key === 'steel') node.paint.envMapIntensity = 2.26
    if (key === 'glass') {
      node.paint.roughness = .245
      node.paint.metalness = .08
    }
    if (key === 'orange' || key === 'ink') {
      node.paint = new T.MeshPhysicalMaterial({
        name: node.name, color: node.paint.color, metalness: key === 'ink' ? .34 : .07,
        roughness: key === 'ink' ? .22 : .5, clearcoat: 1, clearcoatRoughness: key === 'ink' ? .12 : .32
      })
    }
    const local = group(node)
    local.scale.setScalar(scale)
    return local
  }
  helmet(piece)
  body(piece)
  mirror(piece)
  arms(piece)
  legs(piece)
}
