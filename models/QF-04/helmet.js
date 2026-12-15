import { T, group, mesh, cyl, ring, poly, sections } from './kit.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { vessel, oval, bead, panel, cord, sample } from './curves.js'

// [距眉心中线的横向偏移、正视纵坐标、侧视横坐标]。冠脊与眉翼用同一组截面控制三视图。
const at = (x, v, u) => [x, 1418 - v, 1380 - u]
const vec = a => new T.Vector3(...a)

// 截面两条脊线和半厚度向量沿路径共同变化，侧面留两道磨边。
function ridge(g, stations, smooth = false, key) {
  const bevel = smooth ? .12 : .23
  const profile = [[0,-.55],[0,.55],[bevel,1],[.85,1],[1,.65],[1,-.65],[.85,-1],[bevel,-1]]
  const curves = [0,1,2].map(i => new T.CatmullRomCurve3(stations.map(row => vec(row[i]))))
  const rows = sample((stations.length-1)*(smooth ? 4 : 1), t => {
    const [a,b,w] = curves.map(curve => curve.getPoint(t))
    return profile.map(([v,d]) => at(...a.clone().lerp(b,v).addScaledVector(w,d).toArray()))
  })
  const [a,b,c] = rows[0].map(vec)
  if (b.sub(a).cross(c.sub(a)).dot(vec(rows[1][0]).sub(a)) > 0) rows.forEach(r => r.reverse())
  mesh(g, toCreasedNormals(sections(rows),.57), undefined, undefined, key)
}

// 正面折板。深度由侧视图决定，沿眼窝、鼻梁、下颌各自的斜面退入。
function plate(g, points, side, depth, bevel, key, taper) {
  const shell = poly(g, points.map(([x,v]) => [x,1418-v]), -depth/2, depth, bevel, key)
  const geo = shell.geometry
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const v = 1418-pos.getY(i)
    const u = side(pos.getX(i),v)
    const z = pos.getZ(i)+shell.position.z
    pos.setZ(i,1380-u+z*(taper ? taper(v) : 1))
  }
  shell.position.z = 0
  geo.computeVertexNormals()
}

function shell(head) {
  const liner = head('玄铁盔胆','ink',[0,206,-9])
  vessel(liner,[
    [780,51,69,0,-4],[798,77,86,0,-1],[837,102,103,0,-14],
    [897,111,114,0,-13],[951,112,119,0,-4],[1001,82,92],[1035,37,43]
  ],undefined,2.2,64)

  // 盔壳的前后分缝在耳碟上方交汇，后部向颈窝内收。
  const skull = head('穹顶盔壳','steel',[0,533,-132])
  function dome(t,v,w) {
    const a = 2*Math.PI*t, s = Math.sin(a), c = Math.cos(a)
    const r = Math.cos(v*1.52), y = 1-Math.sin(v*1.52)
    return at((136-10*(1-w))*s*r,365+(143+10*c-11*c*c)*y+10*(1-w),
      1381-(156+6*c-10*(1-w))*c*r)
  }
  panel(skull,dome,80,24)
  for (const s of [-1,1]) {
    cord(skull, sample(40,t => {
      const edge = Math.asin(80/136)
      const a = edge + .5*(1-Math.cos(Math.PI*t))*(Math.PI-2*edge)
      const v = Math.acos(Math.min(1,80/(136*Math.sin(a)))) / 1.52
      const [x,y,z] = dome(a/(2*Math.PI),v,1)
      return [s*x,y,z]
    }),1.35,'joint')
  }
  const nape = head('后枕甲','steel',[0,305,-405])
  function rear(u,v,w) {
    const a = Math.PI*(.5+u), z = Math.cos(a)
    const r = 116+19*Math.sin(v*1.5)-10*(1-w)
    return at(Math.sin(a)*r, (1-v)*(621-37*z*z)+v*(510-21*z*z),
      1381-z*(r+15))
  }
  panel(nape,rear,54,16)
  cord(nape,sample(48,t=>rear(t,.999,1)),1.7,'joint')
  for (const s of [-1,1]) {
    const slot = [.08,.21,.34].map(v=>rear(.5+s*.18,v,1))
    cord(nape,slot,2,'joint')
  }
  const rim = head('后颈卷边','steel',[115,146,-357])
  panel(rim,(u,v,w)=>{
    const a = Math.PI*(.5+u), z = Math.cos(a)
    return at(Math.sin(a)*(101+17*w+4*v),628-25*z*z-25*v,1390-z*(106+22*w-6*v))
  },52,4)
  cord(rim,sample(40,t=>at(117*Math.cos(t*Math.PI),623-25*Math.sin(t*Math.PI)**2,
    1390+128*Math.sin(t*Math.PI))),1.7,'shade')
}

function crest(head) {
  const plume = head('凌云冠脊','steel',[0,730,-40])
  ridge(plume,[
    [408,1226,435,1254,33],[375,1250,405,1281,34],[346,1278,379,1326,34],
    [321,1315,353,1348,33],[301,1356,325,1386,31],[286,1408,308,1430,29],
    [272,1474,294,1490,25],[262,1509,302,1512,22],[247,1538,287,1537,19],
    [231,1553,266,1553,16],[224,1560,230,1564,12]
  ].map(([v,u,b,a,x])=>[[0,v,u],[0,b,a],[x,0,0]]),true)
  const support = head('承冠脊骨','dark',[130,581,-143])
  ridge(support,[
    [[0,370,1329],[0,391,1406],[22,0,0]],
    [[0,335,1361],[0,353,1420],[22,0,0]],
    [[0,308,1417],[0,321,1449],[19,0,0]],
    [[0,295,1464],[0,303,1487],[14,0,0]],
    [[0,291,1496],[0,298,1509],[12,0,0]]
  ],true)
  const saddle = head('冠脊铜座','orange',[190,481,-63])
  vessel(saddle,[[1035,37,52,0,-5],[1042,39,53,0,-5],[1063,34,46,0,-5],[1067,31,43,0,-5]],undefined,4,48)
  for (const s of [-1,1]) cyl(saddle,at(s*36,360,1359),4,4,'x','joint')
  const band = head('冠前铜箍','orange',[-104,575,176])
  const jewel = head('眉心玄晶','dark',[-77,447,269])
  for (const s of [-1,1]) {
    const g = group(band)
    g.scale.x = s
    plate(g,[[0,405],[24,405],[31,409],[38,434],[35,454],[29,455],[20,427],[0,427]],
      (x,v)=>1214+.12*(v-405)+.25*x,32,2)
  }
  plate(jewel,[[-26,418],[26,418],[32,462],[0,484],[-32,462]],(_,v)=>1226-.36*(v-418),27,2,'ink')
  plate(jewel,[[-19,426],[19,426],[25,460],[0,478],[-25,460]],(_,v)=>1222-.36*(v-418),10,6)
}

function face(head) {
  const brow = head('凌锋眉甲','steel',[0,387,385])
  const forehead = head('前额护甲','steel',[-230,379,177])
  const visor = head('双目护框','joint',[-90,178,326])
  const mask = head('霜银面罩','white',[90,76,454])
  const chin = head('束颏甲','shade',[30,6,353])
  for (const s of [-1,1]) {
    const pair = p => {
      const g = group(p)
      g.scale.x = s
      return g
    }
    const side = s===1 ? '左' : '右'
    const half = pair(forehead)
    panel(half,(u,v,w)=>{
      const x = u*(103-27*v)
      return at(x,535-41*u+v*(-120+43*u+20*u*u),
        1202+26*v+(78-45*v)*(.16*u+.84*u*u)+19*(1-w))
    },28,12)
    ridge(pair(brow),[
      [[0,531,1204],[0,575,1219],[0,0,16]],
      [[27,516,1212],[28,558,1231],[-4,0,15]],
      [[42,490,1223],[48,546,1245],[-6,0,15]],
      [[92,469,1260],[102,516,1288],[-7,0,14]],
      [[117,439,1297],[119,504,1302],[-9,0,11]],
      [[157,379,1383],[164,387,1391],[-4,0,5]]
    ])
    const frame = pair(visor)
    plate(frame,[[0,541],[95,494],[112,525],[102,570],[70,602],[55,641],[14,668],[0,665]],
      (x,v)=>1237+.84*x+.32*(v-571),76,2.8,undefined,v=>Math.min(1,(689-v)/79))
    plate(frame,[[7,560],[83,520],[96,523],[89,561],[65,582],[19,582],[7,588]],
      x=>1222+.84*x,24,3,'ink')
    const socket = pair(head(side+'眼眶','dark',[s*205,155,396]))
    plate(socket,[[15,570],[29,551],[84,529],[78,553],[61,571],[54,574],[18,575]],
      x=>1218+.84*x,18,2.2)
    const lens = pair(head(side+'冰蓝光眼','light',[s*264,237,428]))
    lens.paint.emissiveIntensity = 2.25
    plate(lens,[[27,569],[32,560],[39,555],[75,540],[73,547],[66,558],[57,566],[50,568]],
      x=>1214+.84*x,9,2.9)
    const jaw = pair(mask)
    plate(jaw,[[0,593],[23,580],[61,582],[45,640],[20,660],[6,647],[0,647]],
      (x,v)=>1222+.81*x+.32*(v-597),52,2.7,undefined,v=>Math.min(1,(678-v)/53))
    plate(pair(chin),[[0,645],[7,645],[22,659],[20,669],[3,682],[0,682]],
      (x,v)=>1243+.84*x+.18*(v-645),53,1.55,undefined,v=>(686-v)/41)
    const cheek = pair(head(side+'护颊甲','steel',[s*327,115,151]))
    ridge(cheek,[
      [[108,497,1317],[120,487,1403],[11,-1,-4]],
      [[105,562,1313],[122,551,1426],[11,-1,-4]],
      [[87,591,1287],[114,608,1392],[10,-1,-4]],
      [[65,661,1292],[77,649,1320],[6,0,-2]]
    ])
    ridge(cheek,[
      [[102,516,1313],[108,516,1311],[0,1,2]],
      [[100,561,1310],[108,562,1309],[0,1,2]],
      [[80,589,1284],[87,592,1283],[0,1,2]],
      [[61,660,1291],[68,660,1289],[0,1,2]]
    ],false,'white')
    const tab = group(cheek,[121,0,0],[0,Math.PI/2,0])
    plate(tab,[[-53,594],[-11,561],[4,583],[-43,611],[-50,609]],
      (x,v)=>1380-.27*(x+53)+.38*(v-594),14,3,'joint')
    const ear = pair(head(side+'耳碟','steel',[s*507,191,0]))
    cyl(ear,at(128,536,1407),69,34,'x','joint',64,5)
    cyl(ear,at(140,536,1407),65.5,32,'x',undefined,64,6)
    ring(ear,at(156,539,1409),44,38,5,'x','ink',64)
    bead(ear,at(156,539,1409),42.5,2,'x')
    const cover = pair(head(side+'耳芯','steel',[s*627,200,14]))
    cyl(cover,at(157,539,1409),37,6,'x',undefined,64,1.8)
    oval(cover,at(159.5,539,1409),[3.8,35.4,35.4])
    const wing = pair(head(side+'后掠耳翼','steel',[s*585,387,-177]))
    ridge(wing,[
      [[137,467,1426],[143,519,1472],[12,-2,-3]],
      [[155,443,1487],[157,480,1519],[10,-2,-2]],
      [[183,403,1567],[186,425,1584],[7,-2,-2]],
      [[188,395,1587],[188,400,1592],[4,-1,-2]]
    ])
  }
}

export function helmet(piece) {
  const head = (name,key,delta) => piece('head',name,key,delta)
  shell(head)
  crest(head)
  face(head)
}
