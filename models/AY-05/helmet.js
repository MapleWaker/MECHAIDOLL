import { T, group, mesh, poly, sections } from './kit.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// 以正视中线、图纸纵坐标和向前的深度标点。冠脊及耳鳍的深度取自侧视。
const at = (x, v, z) => [x, 648 - v, z]
const vec = a => new T.Vector3(...a)
const sample = (n, f) => Array.from({length: n+1}, (_, i) => f(i/n))

function seam(g, points, width, key = 'joint') {
  const curve = new T.CatmullRomCurve3(points.map(vec))
  mesh(g, new T.TubeGeometry(curve, points.length*2, width, 6), undefined, undefined, key)
}

// 薄板以可见面为基准向内偏移。侧板在耳舱局部坐标中使用相同方法。
function plate(g, points, front, depth, bevel, key) {
  const obj = poly(g, points.map(([x,v]) => [x,648-v]), -depth/2, depth, bevel, key)
  const pos = obj.geometry.attributes.position
  for (let i=0; i<pos.count; i++) {
    const z = front(pos.getX(i),648-pos.getY(i))
    pos.setZ(i,z+pos.getZ(i)+obj.position.z)
  }
  obj.position.z = 0
  obj.geometry.computeVertexNormals()
}

// 每个截面给出两条棱线的端点和半厚度向量，翼缘和根部厚度分别控制。
function blade(g, stations, key, smooth = false) {
  const shape = [[0,-.53],[0,.53],[.12,1],[.81,1],[1,.52],[1,-.52],[.81,-1],[.12,-1]]
  const curves = [0,1,2].map(i => new T.CatmullRomCurve3(stations.map(row => vec(row[i]))))
  const rows = sample((stations.length-1)*(smooth ? 4 : 1), t => {
    const [a,b,w] = curves.map(curve => curve.getPoint(t))
    return shape.map(([v,h]) => at(...a.clone().lerp(b,v).addScaledVector(w,h).toArray()))
  })
  const [a,b,c] = rows[0].map(vec)
  if (b.sub(a).cross(c.sub(a)).dot(vec(rows[1][0]).sub(a)) > 0) rows.forEach(r => r.reverse())
  mesh(g, toCreasedNormals(sections(rows),smooth ? .48 : .22), undefined, undefined, key)
}

function skull(head) {
  const liner = head('内盔与颈窝','joint',[0,111,-43])
  const dome = head('霜白穹顶','white',[0,286,-85])
  const back = head('后枕弧甲','white',[0,127,-242])
  const rim = head('后颈环甲','white',[67,54,-163])
  const lathe = (g, paths) => {
    const rows = paths.map(f => Array.from({length:64}, (_,i) => {
      const a = Math.PI*i/32
      return f(Math.sin(a),Math.cos(a))
    }))
    mesh(g,toCreasedNormals(sections(rows),.58))
  }
  const oval = (v,x,z,center) => (s,c) => at(x*s,v,z*c+center)
  lathe(liner,[
    oval(164,38,47,5),oval(193,69,58,5),oval(230,82,65,3),
    oval(258,80,66,5),oval(284,72,62,6),oval(310,49,53,6),
    oval(320,37,39,2),oval(325,32,35,2)
  ])
  function cap(s,c,t) {
    const a = (.04 + (Math.acos((236-(227+7*c-23*c*c))/87)-.04)*t)
    return at(86*s*Math.sin(a),149+87*(1-Math.cos(a)),7+89*c*Math.sin(a))
  }
  lathe(dome,[...sample(17,t => (s,c) => cap(s,c,t)),oval(237,71,62,5)])
  for (const side of [-1,1]) {
    // 固定横坐标切出的盔缝从前额沿穹顶一直延伸到后枕。
    const theta = Math.asin(52/86)
    seam(dome,sample(32,t=>{
      const a = theta+.04+(Math.PI-2*theta-.08)*t
      const s = 52/86/Math.sin(a)
      const edge = Math.acos((236-(227+7*Math.cos(a)-23*Math.cos(a)**2))/87)
      return cap(side*Math.sin(a),Math.cos(a),Math.min(1,(Math.asin(s)-.04)/(edge-.04)))
    }),.64,'shade')
    const inset = group(dome)
    inset.scale.x = side
    plate(inset,[[40,178],[46,173],[48,175],[42,181]],
      (x,v)=>55-.98*(x-44)+1.31*(v-177),5,.65,'shade')
  }
  // 后壳向前收在耳舱下，留出眼槽与面罩的安装空间。
  const row = (v,r,z,offset) => (s,c) => {
    const rear = Math.min(0,c)
    return at(s*r,v-offset*rear*rear,5+(c<0 ? z : 42)*c)
  }
  lathe(back,[
    row(223,83,78,28),row(226,89,82,28),row(241,94,82,29),
    row(262,89,81,23),row(275,87,78,20),row(287,78,71,16),
    row(301,59,59,10),oval(303,51,46,2)
  ])
  seam(back,sample(38,t=>{
    const a = Math.PI*(.5+t)
    return row(226,89,82,28)(Math.sin(a),Math.cos(a))
  }),.95)
  lathe(rim,[
    row(296,60,66,17),row(298,63,69,16),row(313,66,71,11),
    row(315,64,69,11),oval(312,46,46,2)
  ])
  for (const s of [-1,1]) {
    const lug = group(back)
    lug.scale.x = s
    const tab = group(lug,[0,0,0],[0,Math.PI,0])
    plate(tab,[[-55,247],[-64,250],[-63,261],[-54,273],[-46,270],[-53,260]],
      (x,v) => 64+.88*(x+52)-.34*(v-258),7,1,'joint')
    plate(tab,[[-56,249],[-62,251],[-61,260],[-54,270],[-49,269],[-55,260]],
      (x,v) => 65+.88*(x+52)-.34*(v-258),5,1,'shade')
  }
}

function crest(head) {
  const crown = head('苍蓝高冠','orange',[0,393,39])
  // 顶点高度依正视图；侧图的低冠轮廓用于确定前倾和后缩的幅度。
  blade(crown,[
    [160,110,194,99,24],[145,91,188,77,26],[120,48,165,43,21],
    [101,9,152,10,13],[113,-24,160,-14,17],[133,-43,171,-31,20],
    [165,-68,194,-54,25],[186,-80,211,-70,22],[209,-82,217,-72,19]
  ].map(([v,z,w,d,r])=>[[0,v,z],[0,w,d],[r,0,0]]),undefined,true)
  const intake = head('冠前风口','joint',[-82,305,138])
  plate(intake,[[-15,165],[15,165],[21,188],[-21,188]],(_,v)=>111-.29*(v-165),13,1.8,'ink')
  plate(intake,[[-11,170],[11,170],[15,183],[-15,183]],(_,v)=>112-.29*(v-165),7,1.4)
  const tail = group(crown,[0,0,0],[0,Math.PI,0])
  plate(tail,[[-14,173],[14,173],[18,211],[-18,211]],(_,v)=>80+.21*(v-173),13,1.8,'dark')
  plate(tail,[[-10,178],[10,178],[13,206],[-13,206]],(_,v)=>81+.21*(v-173),9,1.8,'ink')
  const nose = head('折锋额甲','orange',[0,239,238])
  plate(nose,[[-17,181],[17,181],[29,206],[17,229],[-17,229],[-29,206]],
    (_,v)=>98+.12*(v-181),32,2,'dark')
  const rows = [
    [183,14,109,102],[187,18,112,103],[204,29,122,102],
    [217,25,128,104],[233,20,136,109],[256,11,126,112],[269,1.5,118,117]
  ].map(([v,w,z,edge]) => [
    at(0,v,z),at(.73*w,v,edge+.51*(z-edge)),at(w,v,edge),
    at(.83*w,v,edge-17),at(-.83*w,v,edge-17),at(-w,v,edge),
    at(-.73*w,v,edge+.51*(z-edge))
  ])
  mesh(nose,toCreasedNormals(sections(rows),.27))
}

function face(head) {
  const visor = head('深槽视窗','ink',[0,116,115])
  const jaw = head('双折面罩','white',[0,50,248])
  const chin = head('下颌护块','dark',[0,9,157])
  const trim = head('前额衬甲','white',[0,185,130])
  for (const s of [-1,1]) {
    function mirror(g) {
      const p = group(g)
      p.scale.x = s
      return p
    }
    const label = s > 0 ? '左' : '右'
    const brow = mirror(head(label+'掠风眉甲','orange',[s*158,231,171]))
    plate(mirror(trim),[[0,196],[27,206],[47,195],[65,213],[60,231],[0,247]],
      x=>110-.68*x,31,1.5)
    blade(brow,[
      [[3,222,111],[0,269,110],[0,0,7]],
      [[20,225,104],[17,255,105],[0,0,9]],
      [[44,215,86],[49,241,75],[1,0,12]],
      [[60,201,63],[70,233,48],[3,0,11]],
      [[63,206,52],[71,230,37],[3,0,8]]
    ])
    const glass = mirror(visor)
    const plane = x => 96-.84*x
    plate(glass,[[0,226],[60,212],[66,228],[62,262],[44,289],[33,312],[12,324],[0,324]],
      x=>plane(x)-4,43,1.6,'joint')
    plate(glass,[[0,245],[58,224],[59,261],[32,285],[0,276]],plane,21,1.8)
    const eye = mirror(head(label+'青光镜片','light',[s*103,122,267]))
    eye.paint.emissiveIntensity = 1.45
    plate(eye,[[14,265],[20,256],[47,244],[51,253],[43,262],[33,269]],
      x=>plane(x)+2.8,7,1.1)
    const mask = mirror(jaw)
    const faceZ = (x,v) => 103-.93*x-.28*(v-276)
    plate(mask,[[0,269],[32,279],[28,305],[15,317],[0,323]],faceZ,24,1.3)
    plate(mask,[[14,315],[28,304],[33,279],[39,277],[35,307],[15,320]],
      (x,v)=>faceZ(x,v)-2,16,1,'shade')
    for(const v of [279,286]) {
      plate(mask,[[0,v],[9,v+3],[9,v+5.8],[0,v+3]],
        (x,y)=>faceZ(x,y)+.96,3,.32,'ink')
    }
    plate(mirror(chin),[[0,301],[5,301],[11,319],[6,332],[0,332]],
      (x,v)=>99-.83*x-.13*Math.abs(v-316),23,1.3)
    const cheek = mirror(head(label+'折线护颊','white',[s*179,44,154]))
    blade(cheek,[
      [[63,226,43],[75,219,1],[8,0,3]],
      [[63,262,43],[79,247,-1],[8,0,3]],
      [[47,282,68],[76,279,2],[7,0,3]],
      [[43,314,68],[66,308,30],[6,0,3]],
      [[42,322,64],[51,319,48],[5,0,2]]
    ])
    blade(cheek,[
      [[59,231,44],[67,232,44],[0,0,2]],
      [[58,260,45],[68,262,45],[0,0,2]],
      [[41,280,70],[50,282,70],[0,0,2]],
      [[37,321,66],[46,319,66],[0,0,2]]
    ])
  }
}

function ears(head) {
  for (const s of [-1,1]) {
    const half = (name,key,v) => {
      const g = group(head((s>0?'左':'右')+name,key,[s*v[0],v[1],v[2]]))
      g.scale.x = s
      return g
    }
    const ear = half('耳舱','white',[246,112,1])
    const side = group(ear,[0,0,0],[0,Math.PI/2,0])
    plate(side,[[-34,232],[-7,212],[7,211],[16,220],[18,246],[41,241],[31,274],
      [-7,294],[-32,301],[-27,261],[-26,239]],(x,v)=>92+.09*x-.225*(v-256),18,2)
    const slot = half('耳舱格栅','ink',[339,138,68])
    plate(slot,[[70,234],[85,238],[85,269],[77,292],[66,296],[69,266]],
      x=>43-.65*(x-71),27,1.6)
    blade(ear,[
      [[83,230,36],[95,232,26],[0,0,4]],
      [[84,262,35],[94,261,25],[0,0,4]],
      [[77,286,37],[88,283,25],[0,0,4]],
      [[69,298,38],[80,293,26],[0,0,3]]
    ])
    blade(ear,[
      [[68,212,9],[84,212,9],[0,0,9]],
      [[68,229,34],[94,232,26],[0,0,7]],
      [[70,235,40],[85,239,35],[0,0,4]]
    ])
    const bridge = half('耳侧斜扣','white',[269,67,116])
    blade(bridge,[
      [[59,282,50],[59,289,48],[0,0,2]],
      [[74,264,42],[79,278,39],[0,0,7]],
      [[89,263,34],[89,269,36],[0,0,4]]
    ])
    const main = half('上冠羽','white',[175,348,1])
    blade(main,[
      [[66,240,61],[78,232,24],[7,0,0]],
      [[72,187,47],[84,190,14],[7,0,0]],
      [[92,128,-3],[96,131,-14],[3,0,0]],
      [[96,114,-13],[97,117,-16],[1,0,0]]
    ])
    const rear = half('后冠羽','white',[237,234,-124])
    blade(rear,[
      [[75,214,-5],[87,249,-14],[7,0,0]],
      [[90,204,-36],[98,241,-42],[6,0,0]],
      [[111,174,-89],[113,187,-91],[2,0,0]],
      [[112,170,-92],[113,173,-93],[1,0,0]]
    ])
  }
}

export function helmet(piece) {
  const head = (name,key,delta) => piece('head',name,key,delta)
  skull(head)
  crest(head)
  face(head)
  ears(head)
}
