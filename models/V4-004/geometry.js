import { part, group, root } from './kit.js'
import { helmet } from './helmet.js'
import { torso } from './torso.js'
import { wings } from './wings.js'
import { waist } from './waist.js'
import { arms } from './arms.js'
import { legs } from './legs.js'

// 01A 正视稿从红翼尖到鞋底共 640 格。装配坐标、拆解初始位移与关节共用此比例。
const finish = {
  white: [.42,.09], shade: [.44,.24], dark: [.39,.20], joint: [.39,.38],
  ink: [.47,.18], orange: [.39], steel: [.29,.36], glass: [.19,.09], light: [.28,.08]
}

export function assemble(spec) {
  const scale = spec.height / 640
  function piece(mod, name, key, delta) {
    const carrier = part(mod, name, key, delta.map(x => x * scale))
    const local = group(carrier)
    local.scale.setScalar(scale)
    return local
  }
  helmet(piece)
  torso(piece)
  wings(piece)
  waist(piece)
  arms(piece)
  legs(piece)

  root.traverse(obj => {
    if (!obj.isMesh && !obj.idCode) return
    const m = obj.idCode ? obj.paint : obj.material
    const key = obj.key ?? m.name
    if (!finish[key] || m.userData.materialId !== spec.palette[key]?.material) return
    const [roughness, metalness] = finish[key]
    m.roughness = roughness
    if (metalness != null) m.metalness = metalness
    if (key === 'light') m.emissiveIntensity = .76
    if (key === 'glass') {
      m.transparent = true
      m.opacity = .84
      m.envMapIntensity = .65
    }
    if (key === 'steel') m.envMapIntensity = 1.25
  })
}
