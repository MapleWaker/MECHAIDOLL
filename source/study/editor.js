import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

function solid({ shape, w, h, d, bevel }) {
  const r = Math.min(bevel, .49 * Math.min(w, h, d))
  if (shape === 'box') return r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d)

  const face = new T.Shape()
  if (shape === 'cylinder') face.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2)
  else {
    face.moveTo(-w / 2, -h / 2)
    face.lineTo(w / 2, -h / 2)
    face.lineTo(0, h / 2)
    face.closePath()
  }
  // 从内芯向外倒角，再按外包围盒校准，锐角处也保持输入的宽高。
  const geometry = new T.ExtrudeGeometry(face, {
    depth: d - 2 * r, bevelEnabled: r > 0, bevelSize: r, bevelThickness: r,
    bevelSegments: 3, curveSegments: 32
  })
  geometry.center()
  const size = geometry.boundingBox.getSize(new T.Vector3())
  return geometry.scale(w / size.x, h / size.y, 1)
}

export function createEditor(canvas, onChange) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setClearColor(0xeff2f5)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-35, 35, 35, -35, .1, 2000)
  camera.position.set(.5, .32, 1).setLength(600)
  const controls = new OrbitControls(camera, canvas)
  controls.minZoom = .03
  controls.maxZoom = 40
  const key = new T.DirectionalLight(0xfff7ec, 2.05)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = .045
  key.shadow.bias = -.0002
  key.shadow.intensity = .75
  key.shadow.radius = 3
  const rim = new T.DirectionalLight(0xf0f6ff, 1.6)
  rim.position.set(3, 4, -4)
  scene.add(key, key.target, rim, new T.HemisphereLight(0xf3f7ff, 0xcad6f2, 1.65))
  const grid = new T.GridHelper(500, 100, 0x77869c, 0xadb8ca)
  grid.material.transparent = true
  grid.material.opacity = .35
  grid.material.depthWrite = false
  const floor = new T.Mesh(new T.PlaneGeometry(1000, 1000), new T.ShadowMaterial({color: 0x394864, opacity: .16}))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  const model = new T.Group()
  scene.add(grid, floor, model)
  const orange = new T.MeshBasicMaterial({ color: 0xff5b1e, side: T.BackSide, depthWrite: false })
  const bounds = new T.Box3()

  function draw() {
    grid.visible = floor.visible = camera.position.y - controls.target.y > 15
    renderer.render(scene, camera)
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    const unit = 35 / Math.min(w, h)
    Object.assign(camera, { left: -w * unit, right: w * unit, top: h * unit, bottom: -h * unit })
    camera.updateProjectionMatrix()
    draw()
  }
  controls.addEventListener('change', draw)
  new ResizeObserver(resize).observe(canvas)
  resize()

  function set(parts, index) {
    // 参数拖动时复用相同形状的几何，镜像件用相反的 X 与转角。
    let slot = 0
    parts.forEach((p, i) => {
      const key = [p.shape, p.w, p.h, p.d, p.bevel].join()
      for (const side of p.mirror && (p.x || p.angle) ? [1, -1] : [1]) {
        let mesh = model.children[slot++]
        if (!mesh) {
          mesh = new T.Mesh(solid(p), new T.MeshStandardMaterial({ roughness: .55 }))
          mesh.castShadow = mesh.receiveShadow = true
          mesh.add(new T.Mesh(mesh.geometry, orange))
          mesh.userData.shape = key
          model.add(mesh)
        }
        const outline = mesh.children[0]
        if (mesh.userData.shape !== key) {
          mesh.geometry.dispose()
          mesh.geometry = outline.geometry = solid(p)
          mesh.userData.shape = key
        }
        mesh.userData.index = i
        mesh.material.color.set(p.color)
        mesh.position.set(side * p.x, p.y, p.z)
        mesh.rotation.z = side * T.MathUtils.degToRad(p.angle)
        outline.visible = i === index
        outline.scale.set(1 + .4 / p.w, 1 + .4 / p.h, 1 + .4 / p.d)
      }
    })
    while (model.children.length > slot) {
      const mesh = model.children.at(-1)
      mesh.geometry.dispose()
      mesh.material.dispose()
      model.remove(mesh)
    }
    bounds.setFromObject(model, true)
    floor.position.y = grid.position.y = bounds.isEmpty() ? -25 : bounds.min.y - .05
    const r = Math.max(25, bounds.getSize(new T.Vector3()).length() * .75)
    bounds.getCenter(key.target.position)
    key.position.set(-.55, 1, .7).multiplyScalar(r * 2).add(key.target.position)
    Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, far: 5 * r })
    key.shadow.camera.updateProjectionMatrix()
    draw()
  }

  function view(name) {
    const direction = { iso: [.5, .32, 1], front: [0, 0, 1], side: [1, 0, 0], back: [0, 0, -1] }[name]
    if (direction) {
      camera.position.fromArray(direction).setLength(600).add(controls.target)
    } else if (name === 'fit') {
      const offset = camera.position.clone().sub(controls.target)
      bounds.getCenter(controls.target)
      camera.position.copy(controls.target).add(offset)
      const size = bounds.clone().applyMatrix4(camera.matrixWorldInverse).getSize(new T.Vector3())
      // 横向留出旋转空间，纵向为上下方的工具条预留位置。
      const zoom = bounds.isEmpty() ? 1 : Math.min(1.55 * camera.right / size.x, 1.25 * camera.top / size.y)
      camera.zoom = T.MathUtils.clamp(zoom, controls.minZoom, controls.maxZoom)
      camera.updateProjectionMatrix()
    }
    controls.update()
    draw()
  }

  let press
  canvas.addEventListener('pointerdown', event => {
    press = event.isPrimary && event.button === 0 ? event : null
  })
  canvas.addEventListener('pointerup', event => {
    if (!press || press.pointerId !== event.pointerId ||
        Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 4) return
    const rect = canvas.getBoundingClientRect()
    const ray = new T.Raycaster()
    ray.setFromCamera({
      x: 2 * (event.clientX - rect.left) / rect.width - 1,
      y: 1 - 2 * (event.clientY - rect.top) / rect.height
    }, camera)
    const [hit] = ray.intersectObjects(model.children, false)
    if (hit) onChange(hit.object.userData.index)
  })
  return { set, view }
}
