import { part, group, box, cyl, loft, bolt, bind } from './kit.js'

// 以 100 格高的体块起稿。脚底 Y=0，头顶 Y=100，正面朝 +Z。
// 正视图中画面右边是机体左侧（+X）。尺寸与拆解位移一起换算为毫米。
export function assemble(spec) {
  if (!Number.isFinite(spec.height) || spec.height <= 0) {
    throw new RangeError('spec.height 必须是正数，单位为毫米')
  }
  const scale = spec.height / 100

  // 每次调用新增一个涂装组。数组表示完全拆解时的相对位移。
  // 同一组件按创建顺序编号，保留旧编号时把新零件加在末尾。
  function piece(module, name, color, delta, design) {
    const p = part(module, name, color, delta.map(value => value * scale), design)
    const local = group(p)
    local.scale.setScalar(scale)
    return local
  }

  // bind(零件, 跟随部位, 轴件或局部坐标)。同一部位的轴心只标一次。
  // 头、胸、背、腰会整组跟随。loft 按 [Y, 中心X, 中心Z, 宽, 深, 切角] 起形。
  // 这里的切角盔壳仅占位。按定稿重塑头部，保留决定剪影和高光的弧线。
  const helmet = piece('head', '头盔', 'white', [0, 48, 0],
    {material:'armor', mount:'B02', purpose:'保护头部传感器'})
  loft(helmet, [
    [68, 0, 0, 30, 21, 4],
    [73, 0, 0, 38, 27, 6],
    [91, 0, 0, 40, 28, 6],
    [100, 0, 0, 25, 18, 4]
  ])
  const visor = piece('head', '面罩', 'glass', [0, 24, 5],
    {material:'glass', mount:'A01', purpose:'遮护光学窗口'})
  box(visor, [0, 82, 13], [32, 13, 6], 2.5)
  const lens = piece('head', '光带', 'light', [0, 12, 10],
    {material:'emitter', mount:'A02', purpose:'显示传感器状态'})
  box(lens, [0, 82, 16], [22, 2.5, 1], 0.4)

  // 躯干。box 的前三项是父组、中心位置和宽高深，末项为倒角。
  const torso = piece('chest', '胸腔', 'dark', [0, 6, 0],
    {material:'frame', mount:null, purpose:'支承头颈、肩轴与腰部'})
  loft(torso, [
    [47, 0, 0, 20, 14, 3],
    [56, 0, 0, 30, 20, 4],
    [62, 0, 0, 30, 19, 4],
    [65, 0, 0, 23, 15, 3]
  ])
  const neck = piece('chest', '颈轴', 'joint', [0, 13, 0],
    {material:'steel', mount:'B01', purpose:'支承头部转动', curve:'圆柱面配合颈部轴座'})
  const neckPin = cyl(neck, [0, 66.5, 0], 6, 5, 'y')
  bind(helmet,'head',neckPin)
  const breast = piece('chest', '胸甲', 'white', [-31, 6, 6],
    {material:'armor', mount:'B01', purpose:'遮护胸腔正面'})
  box(breast, [0, 58, 10], [21, 11, 6], 2)
  const pack = piece('pack', '背包', 'dark', [30, 6, -6],
    {material:'frame', mount:'B01', purpose:'支承后置散热组件'})
  box(pack, [0, 56, -12], [20, 18, 9], 1.5)
  // 可动附件先分开固定座和活动件，再从 kit.js 导入 mechanism 声明局部轴、滑轨和父子关系。
  const vents = piece('pack', '散热片', 'steel', [30, -11, -9],
    {material:'steel', mount:'C01', purpose:'为背包散热'})
  box(vents, [0, 54, -16.5], [14, 10, 2], 0.5)
  // 例：mechanism({id:'rearVent',name:'散热片'})({parts:[vents],pivot:[0,59,-16.5],axis:[1,0,0],degrees:45})
  // 指定额外色键可让细节保留本色。
  for (const y of [51.5, 54, 56.5]) {
    box(vents, [0, y, -17.5], [11, 1, 0.5], 0.1, [0, 0, 0], 'ink')
  }
  const waist = piece('waist', '腰甲', 'shade', [0, -8, 0],
    {material:'frame', mount:'B01', purpose:'连接躯干与髋部'})
  bind(waist,'base',[0,47,0])
  box(waist, [0, 42, 0], [26, 11, 17], 2)
  const buckle = piece('waist', '腰扣', 'orange', [0, -19, 4],
    {material:'enamel', mount:'D01', purpose:'遮挡腰部检修口'})
  box(buckle, [0, 42, 9], [9, 7, 3], 1)

  // 对称件只写一次。左右两侧各自拥有材料和拆解方向。
  for (const s of [1, -1]) {
    const arm = s === 1 ? 'armL' : 'armR'
    const leg = s === 1 ? 'legL' : 'legR'
    const a = s === 1 ? 'E' : 'F'
    const g = s === 1 ? 'G' : 'H'
    const ear = piece('head', s === 1 ? '左耳罩' : '右耳罩', 'shade', [s * 15, 48, 0],
      {material:'polymer', mount:'A01', purpose:'封闭头盔侧面'})
    box(ear, [s * 20, 82, 0], [5, 14, 14], 1.6)
    bolt(ear, [s * 22.5, 82, 0], 1.2, 'x')

    const shoulder = piece(arm, '肩甲', 'white', [s * 43, 28, 0],
      {material:'armor', mount:'B01', purpose:'支承上臂并保护肩轴', curve:'肩轴绕胸腔侧座转动'})
    const cap = box(shoulder, [s * 22, 58, 0], [14, 14, 18], 2.5)
    const shoulderPin = cyl(shoulder, [s * 15, 58, 0], 4, 6, 'x', 'joint')
    bind(shoulder,'shaft',shoulderPin)
    const elbow = piece(arm, '上臂与肘轴', 'joint', [s * 36, 12, 0],
      {material:'steel', mount:a+'01', purpose:'连接肩部与前臂', curve:'肘部轴面允许前臂屈伸'})
    bind(elbow,'upper',cap)
    box(elbow, [s * 25, 49, 0], [8, 11, 9], 1)
    const elbowPin = cyl(elbow, [s * 25, 46, 0], 4, 10, 'x')
    const forearm = piece(arm, '前臂', 'orange', [s * 34, 2, 0],
      {material:'enamel', mount:a+'02', purpose:'支承手腕并保护前臂'})
    bind(forearm,'fore',elbowPin)
    box(forearm, [s * 27, 39, 1], [12, 13, 14], 2)
    const hand = piece(arm, '手部', 'joint', [s * 34, -5, 2],
      {material:'polymer', mount:a+'03', purpose:'包覆手掌与指节'})
    bind(hand,'hand',[s*27,33,1.5])
    box(hand, [s * 27, 29, 2], [10, 9, 11], 1.5)

    const thigh = piece(leg, '大腿', 'joint', [s * 10, -27, 0],
      {material:'frame', mount:'D01', purpose:'传递髋部载荷'})
    bind(thigh,'thigh',[s*8,38,0])
    box(thigh, [s * 8, 33, 0], [11, 13, 12], 2)
    const shin = piece(leg, '小腿', 'white', [s * 9, -34, 0],
      {material:'armor', mount:g+'01', purpose:'连接膝部与踝部'})
    bind(shin,'shin',[s*9,26,0])
    box(shin, [s * 9, 20, 0], [15, 16, 16], 2.5)
    const knee = piece(leg, '膝甲', 'shade', [s * 35, -30, 5],
      {material:'armor', mount:g+'02', purpose:'遮护膝部转轴'})
    bind(knee,'guard')
    box(knee, [s * 9, 26, 8], [11, 10, 4], 1.5)
    const foot = piece(leg, '足部', 'dark', [s * 8, -43, 0],
      {material:'rubber', mount:g+'02', purpose:'承重并提供足底摩擦'})
    bind(foot,'foot',[s*10,13,0])
    box(foot, [s * 10, 6.5, 3], [18, 13, 25], 2)
    const toe = piece(leg, '足尖', 'white', [s * 8, -54, 6],
      {material:'armor', mount:g+'04', purpose:'保护前掌边缘'})
    bind(toe,'foot')
    box(toe, [s * 10, 5, 16], [17, 8, 8], 1.5)
  }
}
