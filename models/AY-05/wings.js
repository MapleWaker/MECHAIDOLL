import { box, cyl, group, loft, mesh, poly, ring, sections, mechanism, bindPackTrim } from './kit.js'

// 每行从羽片后缘走向前缘，依次为两点的 XY 和半厚。相邻站位共用折线。
// 横截面随翼展向后扫，前后两面都有脊线、斜切边与薄端面。
const sweep = x => -107 - .583 * Math.max(0, x - 178)
function section([x, y, X, Y, h]) {
  const face = [[0,.28], [.072,.68], [.51,1], [.93,.76], [1,.31]]
  return [...face, ...face.slice().reverse().map(([t,r]) => [t,-r])].map(([t,r]) => {
    const u = x + (X - x) * t
    return [u, y + (Y - y) * t, sweep(u) + h * r]
  })
}

// 面板与白尖在最后一行交界，过渡处收窄出一道分件缝。
const feathers = [
  {
    name: '上翼长翎', color: 'orange', delta: [302,253,-74], tipDelta: [386,306,-127],
    slot: [[268,426],[270,422],[286,431],[283,435]],
    body: [
      [192,370,161,389,13], [237,390,221,435,15], [265,402,254,457,14],
      [282,398,268,466,14], [318,413,296,474,13], [334,431,317,484,13],
      [412,477,443,546,10]
    ],
    tip: [[446,499,462,555,8], [467,532,474,561,5], [477,557,478,562,2]]
  },
  {
    name: '上翼中翎', color: 'orange', delta: [380,144,-68], tipDelta: [454,159,-95],
    slot: [[271,381],[272,377],[289,380],[289,384]],
    body: [
      [193,353,189,363,10], [237,368,222,379,11], [253,366,240,387,13],
      [273,357,265,398,13], [310,358,282,394,13], [327,371,318,408,12],
      [344,376,330,423,12], [409,394,451,448,10]
    ],
    seam: [[202,366],[236,381],[265,394],[282,390],[320,406],[331,422],
      [322,417],[315,414],[282,400],[265,405],[233,391],[198,373]],
    tip: [[440,402,474,452,7], [461,422,481,453,5], [481,447,484,452,2]]
  },
  {
    name: '上翼短翎', color: 'dark', delta: [438,46,-64], tipDelta: [487,41,-92],
    slot: [[266,346],[267,342],[282,344],[282,348]],
    body: [
      [187,341,191,348,9], [239,338,236,364,10], [256,322,252,362,11],
      [289,315,272,353,11], [306,322,309,354,11], [317,320,322,365,11],
      [349,318,396,350,9]
    ],
    seam: [[194,346],[236,361],[252,359],[272,349],[308,351],[325,362],
      [333,361],[330,370],[312,362],[273,360],[253,369],[238,371],[192,355]],
    tip: [[375,316,416,345,7], [401,328,422,344,4], [420,341,422,343,2]]
  },
  {
    name: '下翼长翎', color: 'dark', delta: [400,-58,-79], tipDelta: [480,-101,-132],
    slot: [[267,252],[270,255],[283,243],[280,240]],
    body: [
      [191,314,207,337,14], [223,275,244,306,15], [245,251,286,276,14],
      [248,234,321,242,14], [279,205,350,216,13], [380,132,450,126,10]
    ],
    tip: [[411,105,470,105,8], [447,97,475,100,5], [475,95,478,97,2]]
  },
  {
    name: '下翼中翎', color: 'dark', delta: [313,-146,-75], tipDelta: [367,-223,-117],
    slot: [[224,242],[228,244],[236,230],[232,228]],
    body: [
      [179,318,186,315,10], [184,290,219,274,13], [203,260,240,251,13],
      [200,243,244,232,13], [214,209,273,204,12], [230,201,285,189,12],
      [286,121,347,104,10]
    ],
    seam: [[182,312],[217,271],[236,250],[241,230],[275,200],
      [282,205],[252,236],[249,253],[226,279],[189,319]],
    tip: [[303,98,355,87,8], [340,82,360,79,5], [359,76,362,77,2]]
  },
  {
    name: '下翼短翎', color: 'dark', delta: [216,-206,-62], tipDelta: [235,-271,-85],
    slot: [[187,252],[191,253],[195,238],[191,237]],
    body: [
      [151,316,174,311,12], [161,288,180,289,12], [174,263,199,260,13],
      [168,242,196,242,12], [179,208,210,208,12], [186,202,227,198,11],
      [206,141,247,114,9]
    ],
    seam: [[172,311],[177,289],[195,259],[193,242],[207,206],[226,195],
      [231,202],[217,212],[204,244],[207,261],[187,291],[181,313]],
    tip: [[215,118,251,101,7], [237,101,254,91,4], [251,89,254,89,2]]
  }
]

function feather(add, data) {
  const blade = add(data.name, data.color, data.delta)
  const tip = add(data.name + '白尖', 'white', data.tipDelta)
  const end = data.body.at(-1)
  const before = end.map((v,i) => v + (data.body.at(-2)[i] - v) * .013)
  const after = end.map((v,i) => v + (data.tip[0][i] - v) * .032)
  mesh(blade, sections([...data.body.slice(0,-1), before].map(section)))
  mesh(blade, sections([before, after].map(section)), undefined, undefined, 'joint')
  mesh(tip, sections([after, ...data.tip].map(section)))
  // 相邻羽片的折面在接缝前收边，以窄暗衬隔开上下层。
  if (data.seam) skin(blade, data.seam, 0, 8, 1, 'ink')
  for (const s of [1,-1]) skin(blade, data.slot, 12*s, 8, 1, 'joint')
  return [blade,tip]
}

// 两侧翼根的罩甲与加强筋沿后掠面铺设，背侧也有独立的折边。
function skin(p, points, offset, depth, bevel, key) {
  const o = poly(p, points, offset, depth, bevel, key)
  const pos = o.geometry.attributes.position
  for (let i = 0; i < pos.count; ++i) {
    // 导流罩与窄衬保持平面，跨过翼轴时不能在同一个三角面内改变后掠角。
    pos.setZ(i, pos.getZ(i) - 107 - .583 * (pos.getX(i) - 178))
  }
  o.geometry.computeVertexNormals()
}

function covers(add) {
  const upper = add('上翼导流罩','orange',[204,152,-94])
  const lower = add('下翼导流罩','orange',[264,-51,-82])
  skin(upper, [[138,380],[187,436],[297,486],[285,449],[226,410],
    [215,369],[187,345],[154,345]], 0, 33, 2, 'joint')
  skin(lower, [[189,306],[210,329],[258,314],[332,238],
    [303,236],[251,278],[224,277]], 0, 33, 2, 'joint')
  for (const sign of [1,-1]) {
    const plate = (p, polygon, d, h, b, key) => skin(p, polygon, sign*d, h, b, key)
    plate(upper, [[138,380],[187,436],[297,486],[284,451],[226,414],
      [214,371],[187,349],[153,349]], 17, 10, 3)
    plate(upper, [[148,389],[186,434],[294,482],[283,454],[223,414],
      [217,409],[196,409],[183,391]], 22, 6, 2)
    plate(upper, [[197,427],[201,426],[203,415],[199,416]], 25, 2, .7, 'dark')
    plate(lower, [[193,308],[213,325],[257,313],[332,240],
      [305,240],[252,281],[225,281]], 18, 9, 2.8)
    plate(lower, [[249,302],[252,303],[256,294],[253,293]], 22, 2, .5, 'dark')
  }
  return [upper,lower]
}

function hub(add) {
  const support = add('翼梁','joint',[165,31,-135])
  poly(support, [[42,262],[70,262],[106,275],[133,310],[170,334],[155,364],
    [105,355],[84,329],[46,326]], -81, 34, 5)
  poly(support, [[60,274],[95,285],[124,323],[158,346],[148,360],[111,350],
    [89,323],[60,318]], -98, 12, 3)
  poly(support, [[83,305],[113,322],[117,317],[88,300]], -104, 3, 1, 'ink')
  box(support,[62,292,-83],[24,35,44],4,undefined,'ink')
  box(support,[62,292,-89],[17,23,37],3)
  const core = add('分翼轴座','joint',[240,48,-99])
  skin(core, [[145,339],[177,386],[235,404],[238,392],[222,349],[211,315],
    [185,285],[157,280],[144,311]], 0, 29, 5)
  const pin = cyl(core,[178,340,-107],31,78,'z','ink',44,2.5)
  const rim = add('翼轴金环','steel',[269,0,-132])
  const cap = add('翼轴锁盘','steel',[322,3,-148])
  cyl(cap,[178,340,-107],15,86,'z','joint',40,2)
  for (const sign of [1,-1]) {
    const pivot = d => [178,340,-107+sign*(18+d)]
    cyl(rim,pivot(22),27,8,'z',undefined,48,2.5)
    cyl(rim,pivot(26),19,3,'z','joint',44,1)
    ring(rim,pivot(26),20.5,19,2,'z',undefined,44)
    cyl(cap,pivot(29),16.5,6,'z',undefined,44,1.6)
    box(cap,pivot(32),[30,4,1.5],.5,[0,0,.77],'joint')
  }
  return {core,rim,cap,pin}
}

export function wings(piece) {
  const articulate = mechanism({id:'wings',name:'羽翼收展',rest:100,stow:0,labels:['收翼','半展','全展']})
  const back = (name,key,d) => piece('pack', name, key, d)
  const core = back('背包基座','joint',[139,49,-96])
  loft(core, [
    [222,0,-68,57,22,6],[240,0,-70,107,39,7],[258,0,-72,118,45,9],
    [315,0,-68,112,39,8],[330,0,-64,94,33,5]
  ])
  const spine = back('背脊主甲','dark',[242,82,-144])
  poly(spine,[[-27,333],[27,333],[25,285],[21,238],[15,223],[-15,223],
    [-21,238],[-25,285]], -94, 30, 5)
  poly(spine,[[-18,331],[18,331],[14,314],[-14,314]],-109,6,1.5)
  poly(spine,[[-11,311],[11,311],[9,302],[-9,302]],-109,5,1,'joint')
  const light = back('背脊航灯','light',[322,88,-163])
  box(light,[0,255,-108],[34,54,14],4,undefined,'joint')
  box(light,[0,255,-115],[22,46,5],2,undefined,'ink')
  box(light,[0,255,-118],[12,35,4],1.8)
  for (const [s, side] of [[1,'左'],[-1,'右']]) {
    const add = (name,key,[x,y,z]) => {
      const p = group(back(side+name,key,[s*x,y,z]))
      p.scale.x = s
      return p
    }
    const vent = add('背包风栅','dark',[130,-46,-116])
    poly(vent,[[19,327],[51,326],[58,317],[58,254],[43,230],[25,230],
      [21,253]], -86, 30, 4)
    poly(vent,[[22,270],[51,285],[53,320],[24,321]], -102, 8, 2)
    for (const y of [282,302]) box(vent,[39,y,-106],[11,3,2],.7,[0,0,.23],'joint')
    const slot = group(vent,[38,244,-96],[0,0,.39])
    box(slot,[0,0,0],[33,26,23],4,undefined,'joint')
    box(slot,[0,0,-11],[28,19,5],2,undefined,'ink')
    for (const y of [-5,3]) box(slot,[0,y,-13],[23,4,5],1,[-.32,0,0],'joint')
    const {core,rim,cap,pin} = hub(add)
    const [upper,lower] = covers(add)
    const blades = feathers.map(f=>feather(add,f))
    bindPackTrim(core,[upper,...blades.slice(0,3).flat()],[lower,...blades.slice(3).flat()])
    const root = articulate({parts:[core,rim,cap,upper,lower],pivot:pin,axis:[0,1,0],degrees:-36})
    // 羽尖与羽身共用一个局部轴，按羽列交错后掠。
    blades.forEach((parts,i)=>articulate({parts,parent:root,pivot:pin,axis:[0,1,0],
      degrees:-[4,6,8,9,6,4][i],phase:[5*i,75+5*i]}))
  }
}
