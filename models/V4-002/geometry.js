import { part, group } from './kit.js'
import { helmet } from './helmet.js'
import { body } from './body.js'
import { pack } from './pack.js'
import { arms } from './arms.js'
import { legs } from './legs.js'

// 原图上盔顶到靴底为 588 px。几何与拆解位移均在这里一次性转为毫米。
export function assemble(spec) {
  const scale = spec.height / 588
  function piece(module, name, key, delta) {
    const node = part(module, name, key, delta.map(n => n * scale))
    const local = group(node)
    local.scale.setScalar(scale)
    return local
  }
  helmet(piece)
  body(piece)
  pack(piece)
  arms(piece)
  legs(piece)
}
