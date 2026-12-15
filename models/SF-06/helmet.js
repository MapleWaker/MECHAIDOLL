import { T, bind, mesh, group, poly, sections, cyl, ring } from './kit.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// 正视取眉心为横向原点，v 沿 01A 图向下。深度按耳轴、眼槽和后枕的包覆关系确定。
const point = (x,v,z) => [x,696-v,z]
const vec = a => new T.Vector3(...a)
const sample = (n,f) => Array.from({length:n+1},(_,i)=>f(i/n))
const mirror = (p,s) => {
  const half = group(p)
  half.scale.x = s
  return half
}

function trim(p,coords,r,key='joint') {
  const path = new T.CatmullRomCurve3(coords.map(vec))
  mesh(p,new T.TubeGeometry(path,coords.length*2,r,8),undefined,undefined,key)
}

function panel(p,outline,front,d,b,key) {
  const part = poly(p,outline.map(([x,v])=>[x,696-v]),-d/2,d,b,key)
  const pos = part.geometry.attributes.position
  for (let i=0;i<pos.count;i++) {
    const z = front(pos.getX(i),696-pos.getY(i))
    pos.setZ(i,z+pos.getZ(i)+part.position.z)
  }
  part.position.z = 0
  part.geometry.computeVertexNormals()
}

// 横截面从首条棱至次条棱，再沿局部厚度向量做倒角。额翼的根部和末端各自扭转。
function sweep(p,lines,key,smooth=false) {
  const bevel = [[0,-.58],[0,.55],[.18,1],[.76,1],[1,.48],[1,-.55],[.83,-1],[.13,-1]]
  const rails = [0,1,2].map(i=>new T.CatmullRomCurve3(lines.map(line=>vec(line[i]))))
  const highest = Math.min(...lines.map(([top])=>top[1]))
  const rows = sample((lines.length-1)*(smooth?4:1),t=>{
    const [a,b,w] = rails.map(c=>c.getPoint(t))
    if (smooth) a.y = Math.max(a.y,highest)
    return bevel.map(([k,h])=>point(...a.clone().lerp(b,k).addScaledVector(w,h).toArray()))
  })
  const [a,b,c] = rows[0].map(vec)
  if (b.sub(a).cross(c.sub(a)).dot(vec(rows[1][0]).sub(a))>0) rows.forEach(row=>row.reverse())
  mesh(p,toCreasedNormals(sections(rows),smooth ? .54 : .24),undefined,undefined,key)
}

function shell(p,levels) {
  const rows = levels.map(f=>Array.from({length:64},(_,i)=>{
    const a = i*Math.PI/32
    return f(Math.sin(a),Math.cos(a))
  }))
  mesh(p,toCreasedNormals(sections(rows),.56))
}

function skull(head) {
  const liner = head('盔胆与颈座','joint',[0,128,-40])
  bind(liner, 'head', [0,376,0])
  const dome = head('珠白顶盔','white',[0,298,-101])
  const occiput = head('后枕瓦甲','white',[0,146,-255])
  const nape = head('颈后护圈','shade',[0,59,-147])
  const relay = head('后枕光学舱','orange',[0,208,-345])
  const ellipse = (v,x,z,o=-6)=>(s,c)=>point(s*x,v,o+c*z)
  shell(liner,[
    ellipse(156,43,48),ellipse(180,71,68),ellipse(221,87,80),
    ellipse(264,83,79),ellipse(287,74,74),ellipse(306,55,67),
    ellipse(316,40,50),ellipse(326,34,39)
  ])
  function crown(s,c,t) {
    const end = Math.acos((224-(220-9*c-23*c*c))/90)
    const theta = .025 + (end-.025)*t
    return point(88*s*Math.sin(theta),134+90*(1-Math.cos(theta)),-6+94*c*Math.sin(theta))
  }
  shell(dome,[...sample(20,t=>(s,c)=>crown(s,c,t)),ellipse(224,75,69)])
  for (const s of [-1,1]) {
    // 两道分甲线沿盔顶向耳仓外展。
    trim(dome,sample(38,t=>{
      const a = -Math.PI*(.11+.80*t)
      const x = 48+4*Math.abs(Math.cos(a))
      const r = Math.sqrt(1-(x/88)**2)
      return point(s*x,224+90*r*Math.sin(a),-6+94*r*Math.cos(a))
    }),.68,'shade')
  }
  const band = (v,x,z,lift)=>(s,c)=>point(s*x,v-lift*Math.min(0,c)**2,-6+c*(c<0?z:58))
  shell(occiput,[
    band(215,86,91,13),band(220,89,96,13),band(241,92,97,12),
    band(263,89,93,9),band(281,82,85,6),band(296,70,73,6),ellipse(304,56,61)
  ])
  shell(nape,[
    band(288,67,76,6),band(298,68,78,7),band(310,60,72,5),ellipse(315,51,61)
  ])
  for (const [v,x,z,lift] of [[220,89,96,13],[298,68,78,7]]) {
    trim(v===220?occiput:nape,sample(48,t=>{
      const a = Math.PI*(.5+t)
      return band(v,x,z,lift)(Math.sin(a),Math.cos(a))
    }),1.05)
  }
  const rear = group(relay,[0,0,0],[0,Math.PI,0])
  panel(rear,[[-17,185],[17,185],[20,211],[12,232],[0,238],[-12,232],[-20,211]],
    (_,v)=>103+.12*(v-185),19,2.3)
  panel(rear,[[-11,201],[11,201],[9,220],[0,226],[-9,220]],
    (_,v)=>105+.12*(v-185),7,1.7,'joint')
  panel(rear,[[-6,206],[6,206],[5,216],[0,219],[-5,216]],
    (_,v)=>106+.12*(v-185),5,1,'light')
  for (const s of [-1,1]) {
    const vent = group(mirror(occiput,s),[0,0,0],[0,Math.PI,0])
    const edge = (x,v)=>100-.57*(x-31)-.26*(v-244)
    panel(vent,[[26,247],[60,236],[57,253],[31,264]],edge,11,1.9,'joint')
    for (const v of [248,254]) {
      panel(vent,[[32,v],[55,v-8],[54,v-5],[33,v+3]],(x,y)=>edge(x,y)+1.3,4,.6,'shade')
    }
  }
}

function crest(head) {
  const ridge = head('彗尾高脊','orange',[0,400,0])
  // 单脊顶端向后挑起，根部包住盔顶，前沿收进额心的风口。
  sweep(ridge,[
    [155,101,193,87,23],[128,82,168,63,22],[111,53,149,40,18],
    [91,6,138,2,12],[80,-34,142,-27,7],[98,-49,150,-43,10],
    [134,-70,166,-60,13],[168,-91,189,-76,16],[194,-95,206,-82,16]
  ].map(([v,z,w,d,x])=>[[0,v,z],[0,w,d],[x,0,0]]),undefined,true)
  sweep(ridge,[
    [[-11,128,83],[11,128,83],[0,0,2]],
    [[-12,131,86],[12,131,86],[0,0,2.8]],
    [[-14,151,99],[14,151,99],[0,0,3]],
    [[-15,155,101],[15,155,101],[0,0,3]]
  ])
  const inlet = head('额顶风口','joint',[-98,301,122])
  panel(inlet,[[-11,157],[11,157],[20,189],[-20,189]],
    (_,v)=>102-.28*(v-157),18,2,'ink')
  panel(inlet,[[-9,163],[9,163],[13,181],[-13,181]],
    (_,v)=>103-.28*(v-157),9,1.6)
  const hook = head('赤隼额钩','orange',[0,192,237])
  panel(hook,[[-16,181],[16,181],[22,198],[15,232],[0,257],[-15,232],[-22,198]],
    (_,v)=>95+.13*(v-181),31,2,'joint')
  const rows = [
    [178,12,106,103],[183,15,108,102],[198,23,113,101],[213,18,119,104],
    [226,13,122,106],[239,17,124,107],[253,11,119,109],[264,1,113,112]
  ].map(([v,x,z,e])=>[
    point(0,v,z),point(.72*x,v,z-.45*(z-e)),point(x,v,e),point(.88*x,v,e-12),
    point(-.88*x,v,e-12),point(-x,v,e),point(-.72*x,v,z-.45*(z-e))
  ])
  mesh(hook,toCreasedNormals(sections(rows),.36))
  for (const s of [-1,1]) {
    const wing = mirror(head((s>0?'左':'右')+'绯焰额翼','orange',[s*159,311,151]),s)
    sweep(wing,[
      [[0,208,111],[0,264,111],[0,0,6]],
      [[23,197,100],[21,234,106],[0,0,8]],
      [[41,188,90],[48,213,88],[0,0,8]],
      [[66,161,70],[70,165,69],[0,0,5]],
      [[84,140,55],[85,142,54],[0,0,1.8]]
    ])
  }
}

function face(head) {
  const brow = head('双弧眉甲','white',[0,220,139])
  const visor = head('深嵌眼眶','ink',[0,105,141])
  const mask = head('折面呼吸罩','white',[0,59,277])
  const chin = head('赤玉颏甲','orange',[0,8,171])
  for (const s of [-1,1]) {
    const side = s>0?'左':'右'
    const half = (name,key,d)=>mirror(head(side+name,key,[s*d[0],d[1],d[2]]),s)
    const bridge = mirror(brow,s)
    panel(bridge,[[0,181],[30,193],[56,173],[70,174],[84,202],[73,226],[26,246],[0,262]],
      (x,v)=>110-.47*x+.08*(v-222)-.59*Math.max(0,195-v),65,2.4)
    const pivot = half('额侧轴扣','joint',[238,245,120])
    const hub = group(pivot,point(65,198,77.5),[0,.44,0])
    cyl(hub,[0,0,0],9.6,6,'z','shade',32,1.2)
    cyl(hub,[0,0,3.3],7.8,3.5,'z',undefined,32,1)
    ring(hub,[0,0,5.1],5.5,4.1,1.2,'z','ink',32)
    cyl(hub,[0,0,5.5],3.1,1.1,'z','dark',24,.35)
    const socket = mirror(visor,s)
    const plane = x=>97-.32*x
    panel(socket,[[0,231],[62,216],[70,221],[67,261],[43,279],[38,311],[17,325],[0,325]],
      x=>plane(x)-5,50,1.6,'joint')
    panel(socket,[[0,247],[62,222],[62,254],[36,275],[0,268]],plane,22,1.6)
    const eye = half('薄荷光眼','light',[111,127,241])
    eye.paint.emissiveIntensity = 1.65
    panel(eye,[[14,259],[20,251],[53,238],[52,245],[46,254],[36,263]],
      x=>plane(x)+2.5,7,1.2)
    const jaw = mirror(mask,s)
    const slope = (x,v)=>105-.53*x-.17*(v-265)
    panel(jaw,[[0,265],[36,275],[32,301],[13,316],[0,318]],slope,25,1.6)
    panel(jaw,[[36,275],[41,275],[37,301],[16,320],[14,318],[31,298]],
      (x,v)=>slope(x,v)-1.7,16,1,'shade')
    for (const v of [273,280]) {
      panel(jaw,[[0,v],[11,v+3.5],[11,v+6.5],[0,v+3.2]],(x,y)=>slope(x,y)+1.1,3,.35,'ink')
    }
    const cheek = half('导流颊甲','white',[175,45,148])
    sweep(cheek,[
      [[67,222,70],[77,217,26],[6,0,2]],
      [[66,257,71],[81,253,22],[6,0,2]],
      [[49,277,83],[78,280,21],[9,0,1]],
      [[45,313,76],[61,304,33],[7,0,2]],
      [[41,322,70],[51,319,45],[5,0,1]]
    ])
    panel(cheek,[[62,229],[72,227],[72,256],[58,277],[53,313],[40,319],[45,276],[61,256]],
      (x,v)=>105-.43*x-.17*(v-252),18,1.3)
    const duct = half('面甲侧导口','ink',[219,16,212])
    const edge = (x,v)=>108-.43*x-.17*(v-252)
    panel(duct,[[46,277],[56,275],[51,312],[41,315]],edge,11,1.1,'shade')
    panel(duct,[[47,280],[54,278],[49,310],[43,312]],(x,v)=>edge(x,v)+1,5,.66)
  }
  const rows = [[297,6,102],[301,8,103],[312,13,104],[320,13,103],[331,7,99]]
  mesh(chin,toCreasedNormals(sections(rows.map(([v,w,z])=>[
    point(-.45*w,v,z),point(.45*w,v,z),point(w,v,z-3),point(w*.85,v,79),
    point(-w*.85,v,79),point(-w,v,z-3)
  ])),.31))
}

function ears(head) {
  for (const s of [-1,1]) {
    const half = (name,key,d)=>mirror(head((s>0?'左':'右')+name,key,[s*d[0],d[1],d[2]]),s)
    const ear = half('棱面耳仓','white',[275,146,0])
    const side = group(ear,[0,0,0],[0,Math.PI/2,0])
    panel(side,[[-51,231],[-30,209],[-2,203],[38,215],[53,243],[45,264],
      [7,287],[-29,299],[-47,282]],(_,v)=>100-.24*(v-243)-.40*Math.max(0,v-267),25,2.5)
    const turn = half('耳翼转盘','shade',[371,185,-58])
    const axle = group(turn,point(101,244,-8),[0,0,-.16])
    cyl(axle,[0,0,0],31,7,'x','joint',48,2)
    cyl(axle,[3,0,0],28,6,'x',undefined,48,1.5)
    ring(axle,[6,0,0],22,19,1.7,'x','joint',48)
    cyl(axle,[6,0,0],18,3,'x','white',48,1.2)
    cyl(axle,[8,0,0],6,2,'x','joint',32,.6)
    const grille = half('耳仓双窗','ink',[293,74,132])
    const plane = x=>66-.56*(x-76)
    panel(grille,[[72,229],[89,236],[87,279],[69,296],[62,280]],plane,22,2)
    panel(ear,[[69,218],[83,204],[98,217],[103,243],[93,264],[87,262],[87,237],[72,231]],
      x=>plane(x)+4,28,1.8)
    panel(ear,[[86,235],[96,233],[100,250],[92,282],[69,299],[69,296],[85,283]],
      x=>plane(x)+3,26,1.4)
    sweep(ear,[
      [[63,275,78],[64,280,74],[0,0,2]],
      [[77,257,71],[80,271,68],[0,0,6]],
      [[89,257,61],[91,262,59],[0,0,4]]
    ])
    const fin = half('白彗耳鳍','white',[246,331,-105])
    sweep(fin,[
      [[86,218,8],[97,246,-39],[7,0,0]],
      [[88,199,-2],[106,216,-55],[6,0,0]],
      [[118,141,-52],[125,146,-74],[3,0,0]],
      [[124,128,-66],[125,131,-71],[1,0,0]]
    ])
  }
}

export function helmet(piece) {
  const head = (name,key,d)=>piece('head',name,key,d)
  skull(head)
  crest(head)
  face(head)
  ears(head)
}
