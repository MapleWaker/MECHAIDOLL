import { T, group, box, cyl, ring, poly, hull } from './kit.js'
import { vessel, oval, panel } from './curves.js'

const smooth = T.MathUtils.smoothstep

function bend(node, fn) {
  const position = node.geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, ...fn(position.getX(i), position.getY(i), position.getZ(i)))
  }
  node.geometry.computeVertexNormals()
}

// 髋球藏在腰封下方。大腿向外张开，前缘开槽嵌入护膝。
function thigh(make) {
  const hip = make('髋球与转座','joint',[55,-101,-55])
  oval(hip,[69,436,0],[47,46,52])
  cyl(hip,[74,430,17],19,79,'z','ink',36,2)
  cyl(hip,[74,430,56],15,5,'z','orange',36,1.5)
  const guard = group(make('大腿青钛甲','steel',[215,-106,0]),[117,258,17],[0,.31,.284])
  const plate = vessel(guard,[
    [18,40,39],[20,45,44],[24,46,46],[49,47,51],[92,46,53],
    [143,45,52],[158,42,49],[161,38,44]
  ], undefined, 3.1)
  bend(plate,(x,y,z)=>{
    const arch = 33*smooth(z,16,37)*(1-smooth(Math.abs(x),20,40))
    return [x, y + arch*Math.max(0,(110-y)/92) + 6*smooth(y,125,163)*z/50, z-.2*y]
  })
  const spindle = cyl(guard,[0,78,-16],33,153,'y','dark',28,3)
  spindle.rotation.x = -Math.atan(.2)
}

function knee(make) {
  const at = (name,key,delta) => group(make(name,key,delta), [117,258,17],[0,.32,.23])
  const hinge = at('膝部铰座','joint',[69,-234,-150])
  cyl(hinge,[0,0,0],34,85,'x',undefined,40,3)
  for (const s of [-1,1]) ring(hinge,[30*s,0,0],36,27,7,'x','ink',36)
  const axle = at('膝侧铜轴','orange',[340,-223,-44])
  cyl(axle,[0,0,0],14,104,'x',undefined,32,2)
  for (const s of [-1,1]) {
    cyl(axle,[s*48,0,0],24,15,'x',undefined,40,2.3)
    cyl(axle,[s*55,0,0],18,2,'x','joint',36)
    cyl(axle,[s*56,0,0],15.5,3,'x',undefined,36,1.3)
    ring(axle,[s*58,0,0],11,9,1,'x',undefined,32)
  }

  const frame = at('护膝银框','white',[154,-202,200])
  const face = at('折脊膝甲','shade',[310,-203,252])
  const trim = [[-21,53],[21,53],[41,6],[40,-14],[17,-52],[-17,-52],[-40,-14],[-41,6]]
  const scaled = f => trim.map(([x,y])=>[x*f,y*f])
  poly(frame,scaled(1.11),40,24,3,'ink')
  poly(frame,trim,52,12,2.6)
  // 一整块银甲。倒角仅绕外缘，正中两端共用脊线。
  const facet = (scale, z) => scaled(scale).map(([x,y])=>[x,y,z-.24*Math.abs(x)])
  hull(face,[...facet(.86,56),...facet(.86,69),...facet(.81,71),[0,43,71],[0,-42,71]])
}

// 小腿前板和两侧鼓起的胫甲共用一条纵向轮廓，向踝部收窄后再次外翻。
function shin(make) {
  const at = (name,key,delta) => group(make(name,key,delta),[147,73,-36],[0,.34,0])
  const core = at('胫骨与踝座','joint',[62,-392,-91])
  vessel(core,[[0,37,35],[30,34,34,-4,3],[64,29,29,-11,9],
    [91,31,31,-18,17],[126,37,37,-27,26],[184,32,33,-46,40]])
  const profile = [[0,52,57],[.03,54,59],[.07,52,57],[.26,43,46],[.38,43,47],
    [.57,53,58],[.69,59,61],[.8,59,60],[.95,54,53],[.985,51,50],[1,49,48]]
  function surface(a, v, w) {
    const i = profile.findIndex(row=>row[0]>v)
    const j = i<0 ? profile.length-1 : i
    const [t,rx,rz] = profile[j-1], [t1,rx1,rz1] = profile[j]
    const f = (v-t)/(t1-t), x = Math.sin(a), z = Math.cos(a)
    const low = 18 + 17*z*z + 7*Math.max(z,0)
    const high = 183 - 33*Math.max(z,0)**4
    const width = rx+(rx1-rx)*f-8*(1-w), depth = rz+(rz1-rz)*f-8*(1-w)
    const seat = 12*smooth(v,.64,.9)*Math.max(z,0)**3
    return [-44*v + x*width, low + v*(high-low), 40*v + z*depth - seat]
  }
  const rear = at('胫甲后壳','steel',[315,-369,-130])
  const front = at('胫甲前片','steel',[201,-400,154])
  const seam = v => .62 + .23*Math.sin(Math.PI*v)
  panel(rear,(u,v,w)=>{
    const split = seam(v)+.026
    return surface(split+u*(Math.PI*2-2*split),v,w)
  },40,32)
  panel(front,(u,v,w)=>{
    const a=(2*u-1)*seam(v)
    const [x,y,z]=surface(a,v,w)
    return [x,y,z+4*(1-Math.abs(2*u-1))]
  },24,32)
  for (const s of [-1,1]) {
    panel(rear,(u,v,w)=>surface(s*(seam(v)+.013)+(u-.5)*.08,v,.3+w*.36),2,32,'dark')
    const a = s*seam(.59)
    const pin = group(front,surface(a,.59,1),[0,a,.24])
    box(pin,[0,0,-1],[15,15,5],1.6,undefined,'ink')
    box(pin,[0,0,1],[12,12,6],1.6,undefined,'orange')
    cyl(pin,[0,0,4.1],2.2,1,'z','orange',12)
  }
}

function boot(make) {
  const shoe = (name,key,delta) => group(make(name,key,delta),[147,0,-36],[0,.38,0])
  const ankle = shoe('踝部横转轴','joint',[90,-502,-35])
  cyl(ankle,[0,73,0],32,92,'x',undefined,40,3)
  for (const x of [-24,-9,9,24]) cyl(ankle,[x,73,0],34,10,'x','ink',36,1.5)
  vessel(ankle,[[9,42,42,0,8],[16,46,52,0,9],[38,48,61,0,13],[69,42,43]],undefined,3.6)
  const cap = shoe('踝轴铜盖','orange',[349,-514,7])
  cyl(cap,[0,73,0],14,101,'x')
  for (const s of [-1,1]) {
    cyl(cap,[s*48,73,0],24,13,'x',undefined,40,2)
    cyl(cap,[s*55,73,0],19,2,'x','joint',40)
    cyl(cap,[s*56,73,0],17,4,'x',undefined,40,1)
    ring(cap,[s*58,73,0],14,11,2,'x',undefined,36)
  }
  const heel = shoe('靴后跟','steel',[286,-607,-166])
  vessel(heel,[[0,44,25,0,-29],[3,49,28,0,-29],[14,51,29,0,-29],[16,51,30,0,-29]],'joint',4.2)
  vessel(heel,[[15,51,30,0,-29],[18,52,31,0,-29],[32,50,29,0,-29],
    [66,42,21,0,-28],[71,40,19,0,-28],[73,37,16,0,-28]],undefined,4)

  // 沿鞋长逐截面收尖，鞋底和银边共用同一条翘曲线，前掌与后跟同高着地。
  const sole = shoe('前掌足底','dark',[135,-742,48])
  const trim = shoe('翘尖银边','white',[290,-731,218])
  const toe = [[23,39],[27,46],[35,49],[95,54],[126,55],[140,54],
    [148,53],[155,51],[162,49],[168,45],[174,39],[179,32],[181,26],[182,24]]
  const lift = z => 14*Math.max(0,(z-146)/35)**2
  function soleLayer(p, low, high, lip) {
    const along = group(p,[0,0,0],[Math.PI/2,0,0])
    const sections = toe.map(([z,rx])=>{
      const flare = 1+1.45*smooth(z,137,179)
      const bevel = z===182 ? 2 : 0
      return [z+lip,rx+lip,(high-low)*flare/2-bevel,0,-lift(z)-(high+low)*flare/2]
    })
    const rim = vessel(along,sections,undefined,7,48)
    bend(rim,(x,z,h)=>[x,z-(.16*h+.012*Math.max(0,Math.abs(x)-25)**2)*smooth(z,151,181),h])
  }
  soleLayer(sole,0,11,0)
  soleLayer(trim,9,17,1)
  const vamp = shoe('前掌覆甲','steel',[106,-611,244])
  const upper = group(vamp,[0,17,0],[Math.PI/2,0,0])
  const shape = vessel(upper,[
    [18,39,47],[27,44,56],[44,46,64],[59,47,62],[79,48,51],
    [105,50,35],[127,50,27],[145,48,24],[159,43,26],[169,35,28],
    [174,31,27],[177,28,24],[180,23,15],[181,20,9]
  ],undefined,3.3,40)
  bend(shape,(x,z,h)=>[x,z,(h>0?.15*h:h)-lift(z)])
  const strap = shoe('足背压甲','steel',[331,-608,184])
  const arch = (u,v,w) => {
    const t = 2*u-1
    return [t*(47+6*w), 49+28*v - 25*Math.abs(t)**2.7 + 14*w, 108-54*v-14*t*t]
  }
  panel(strap,arch,28,8)
  panel(strap,(u,v,w)=>arch(u,.95+.05*v, .92+.1*w),28,2,'shade')
  for (const s of [-1,1]) cyl(strap,[51*s,51,56],5,6,'x','orange',20,.8)
}

export function legs(piece) {
  for (const s of [1,-1]) {
    function make(name,key,[dx,dy,dz]) {
      const side = group(piece(s>0?'legL':'legR',name,key,[s*dx,dy,dz]))
      side.scale.x = s
      return side
    }
    thigh(make)
    knee(make)
    shin(make)
    boot(make)
  }
}
