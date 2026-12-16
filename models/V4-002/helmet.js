import { T, mesh, cyl, ring, bolt, box, loft, group, hull } from './kit.js'
import { plate, sidePlate, mirrored, strut } from './plates.js'

// 回转截面，按层调整前后半径和中心。端盖与圆弧分开着色以保留硬边。
function shell(g, rows, key) {
  const path = rows.map(([y, x]) => new T.Vector2(x, y))
  const geo = new T.LatheGeometry(path, 64)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const [, x, z, center] = rows[i % rows.length]
    pos.setZ(i, pos.getZ(i) * z / x + center)
  }
  geo.computeVertexNormals()
  const normal = geo.attributes.normal
  for (let i = 0; i < rows.length; i++) {
    const end = pos.count - rows.length + i
    const n = new T.Vector3().fromBufferAttribute(normal,i)
      .add(new T.Vector3().fromBufferAttribute(normal,end)).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
    normal.setXYZ(end,n.x,n.y,n.z)
  }
  mesh(g, geo, undefined, undefined, key)
  for (const [y,x,z,c] of [rows[0],rows.at(-1)]) {
    const cap = cyl(g, [0,y === rows[0][0] ? y+.5 : y-.5,c], x, 1, 'y', key, 64, 0)
    cap.scale.z = z/x
  }
}

export function helmet(piece) {
  const head = (...args) => piece('head', ...args)
  const dome = head('耐压盔顶','white',[0,295,0])
  const profile = [[502,67,70,0],[505,68,72,0],[515,66,71,0],[528,61,67,0],
    [540,54,59,0],[550,44,51,0],[560,30,38,0],[566,14,26,0],[567,6,20,0]]
  shell(dome, profile)
  const spine = head('纵向导流脊','white',[0,405,-6])
  sidePlate(spine, [[-72,545],[-55,563],[-29,580],[-6,587],[12,588],[35,586],
    [58,579],[88,557],[78,528],[53,528],[32,550],[0,558],[-40,546],[-65,525]],0,39,3)
  for (const [z,y,a] of [[55,579,.52],[-15,584,-.26]]) {
    box(spine,[0,y,z],[38.6,1.5,1.2],.25,[a,0,0],'steel')
  }
  const sensor = head('主测深镜','orange',[-80,322,70])
  const scope = group(sensor,[0,545,83],[.36,0,0])
  box(scope,[0,0,-1],[31,28,13],3,undefined,'joint')
  box(scope,[0,0,5],[25,23,4],2,undefined,'ink')
  box(scope,[0,0,7],[19,17,3],1.4)
  cyl(scope,[0,0,8.5],6.9,1.8,'z','steel')
  cyl(scope,[0,0,9.7],5.8,1.4)
  box(spine,[0,539,-67],[31,21,8],2,[-.34,0,0],'joint')
  box(spine,[0,539,-71],[23,14,5],1.3,[-.34,0,0],'steel')

  const core = head('密封内胆','joint',[0,160,0])
  shell(core, [[424,34,39,0],[431,49,49,1],[449,60,59,1],
    [470,65,63,1],[500,65,65,0],[514,59,60,0]])
  const nape = head('后颈护壳','white',[0,80,-150])
  shell(nape, [[434,38,40,-22],[441,51,46,-23],[458,61,48,-23],[491,64,49,-23],[506,61,46,-22]])
  const band = head('后脑围甲','white',[145,235,-100])
  shell(band, [[466,65,49,-25],[470,71,51,-25],[487,74,52,-25],[505,71,49,-25],[511,65,47,-25]])
  box(band,[0,488,-76.4],[1.25,41,1.5],.3,undefined,'steel')
  const visor = head('光学暗窗','glass',[-165,165,25])
  // 分别塑出两侧斜面，保证从侧面仍能看见内凹光学窗。
  const eyes = head('双目光学阵列','light',[-157,224,60])
  const brow = head('眉部防撞甲','white',[0,230,62])
  const bridge = head('额心护块','orange',[74,253,77])
  loft(bridge,[[486,0,98,3,10,1],[498,0,90,36,30,5],[531,0,83,24,19,3],[533,0,82,22,15,3]])
  box(bridge,[0,522,77],[21,17,31],2)
  box(bridge,[0,527,93],[6,5,1],.4,undefined,'dark')
  const mask = head('分流面甲','white',[-63,125,85])
  const jaw = head('下颌护舷','shade',[52,109,90])
  loft(jaw,[[413,0,73,18,19,3],[428,0,79,27,22,5],[444,0,80,13,20,3]])
  for (const s of [1,-1]) {
    const side = s>0 ? '左' : '右'
    const top = mirrored(dome,s)
    // 沿盔顶真实横截面逐段求相交点，避免侧面接缝沉入弧面。
    const arcPoints = []
    for (let i=2;i<5;i++) {
      const [y0,x0,z0] = profile[i], [y1,x1,z1] = profile[i+1]
      for(let n=0;n<10;n++) {
        const t = 1 - (1-n/10)**2
        const radius = x0 + (x1-x0)*t
        const z = (z0+(z1-z0)*t)*Math.sqrt(1-(44/radius)**2)
        arcPoints.push([44,y0+(y1-y0)*t,z])
      }
    }
    const seam = [...arcPoints,[44,550,0],...arcPoints.reverse().map(([x,y,z])=>[x,y,-z])]
    for (let i=1;i<seam.length;i++) strut(top,seam[i-1],seam[i],.49,'steel',6)
    const face = (x,y) => 85 - .39*x + .035*(y-480)
    plate(mirrored(visor,s), [[-.1,504],[51,507],[48,474],[29,459],[0,469]], face,28,1.2)
    const lens = mirrored(eyes,s)
    plate(lens,[[7,486],[43,496],[42,483],[28,474],[10,478]],(x,y)=>face(x,y)+2,4,1,'ink')
    plate(lens,[[11,484],[40,492],[39,484],[27,475],[13,478]],(x,y)=>face(x,y)+3,3,.6)
    // 眉甲向两侧收回，前缘压低到目镜上方。
    const ridge = mirrored(brow,s)
    const arc = (x,y) => 97 - .52*x - .34*(y-498)
    plate(ridge,[[-.4,484],[36,492],[60,498],[51,513],[29,520],[0,522]],arc,32,1.2)
    bolt(ridge,[45,507,arc(45,507)],1.8,'z','steel')
    const cheek = mirrored(mask,s)
    const slope = (x,y) => 88 - .44*x + .08*(y-449)
    plate(cheek,[[-.4,472],[28,466],[32,458],[28,438],[12,423],[0,426]],slope,26,1.1)
    for (const y of [464,457,450]) {
      plate(cheek,[[0,y],[8.5,y-3.6],[8.5,y-6.2],[0,y-2.8]],(x,h)=>slope(x,h)+.75,1.6,.22,'ink')
    }
    const guard = mirrored(head(side+'颊甲','white',[s*108,86,39]),s)
    hull(guard,[[32,425,60],[51,426,42],[62,443,17],[62,498,31],[48,493,58],
      [32,463,67],[32,430,67],[55,478,54],[36,431,-10],[58,444,-9],[34,492,2]])
    plate(guard,[[34,426],[51,426],[56,434],[55,477],[47,477],[34,463]],
      x=>83-.49*x,10,1.1)
    plate(guard,[[37,430],[44,431],[45,458],[38,458]],x=>84-.49*x,2,.5,'joint')
    box(guard,[56,456,18],[7,18,30],1.2,[.32,0,0],'steel')
    const earBase = mirrored(head(side+'声呐底座','white',[s*205,114,-15]),s)
    sidePlate(earBase,[[38,483],[15,503],[-11,511],[-66,525],[-78,506],
      [-79,476],[-44,465],[-12,448],[17,446]],61,21,3)
    for (const y of [488,461]) {
      box(earBase,[63,y,36],[9,21,6],1,undefined,'joint')
      for (let i=-2;i<=2;i++) box(earBase,[63,y+i*3.5,39.2],[7,1,1],.1,undefined,'ink')
    }
    const ear = mirrored(head(side+'圆阵声呐','shade',[s*224,178,14]),s)
    cyl(ear,[72,485,-12],28,7,'x','joint',48,1.2)
    cyl(ear,[76,485,-12],26,8,'x',undefined,48,1.4)
    cyl(ear,[80,485,-12],22.5,2,'x',undefined,48,.6)
    ring(ear,[80,485,-12],23.5,22.6,1,'x','dark',48)
    for (const i of [-1,1]) {
      box(ear,[81,485+11*i,-12-13*i],[1.6,4,9],.55,[.68,0,0],'dark')
      bolt(ear,[81.7,485+11*i,-12-13*i],1.5,'x','steel')
    }
    const probe = mirrored(head(side+'测距探头','steel',[s*142,308,35]),s)
    const mount = group(probe,[51,524,45],[0,.77,0])
    cyl(mount,[0,0,-4],9,13,'z',undefined,28,.9)
    cyl(mount,[0,0,3],7.5,3,'z','ink')
    cyl(mount,[0,0,5],4.7,2,'z','glass')
    cyl(mount,[-1.5,2,6],1,.5,'z','steel',10)
    strut(mirrored(band,s),[34,470,-70],[46,470,-65],1.5,'joint')
  }
}
