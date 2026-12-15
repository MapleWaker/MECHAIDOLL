import { T, group, box, cyl, ring, poly, mesh, bolt, loft } from './kit.js'
import { mirrored, plate, sidePlate, strut } from './plates.js'

// 肩部编号和斜面的贴合在局部坐标里完成。右肩反射后字形仍须正读。
const glyphs = {
  D: [[[0,0],[9,0],[13,4],[13,13],[9,17],[0,17]], [[3.5,3.2],[3.5,13.8],[7.8,13.8],[9.5,12],[9.5,5],[7.8,3.2]]],
  S: [[[0,2.6],[2.6,0],[10.4,0],[13,2.6],[13,8],[10.7,10.2],[3.5,10.2],[3.5,13.8],[9.5,13.8],[9.5,12.2],[13,12.2],[13,14.4],[10.4,17],[2.6,17],[0,14.4],[0,9],[2.3,6.8],[9.5,6.8],[9.5,3.2],[3.5,3.2],[3.5,4.8],[0,4.8]]],
  0: [[[0,3],[3,0],[10,0],[13,3],[13,14],[10,17],[3,17],[0,14]], [[3.5,4],[3.5,13],[4.3,13.8],[8.7,13.8],[9.5,13],[9.5,4],[8.7,3.2],[4.3,3.2]]],
  2: [[[0,0],[13,0],[13,3.3],[4.2,3.3],[13,10.1],[13,14.4],[10.4,17],[2.6,17],[0,14.4],[0,11],[3.5,11],[3.5,13.8],[9.5,13.8],[9.5,11.5],[0,4.1]]]
}

function shoulderMark(panel, sign) {
  const stamp = group(panel, [113,402,face(113,402)+0.34], [-0.15,0.225,0.22])
  stamp.scale.x = sign
  const characters = sign === 1 ? 'DS' : '02'
  const points = path => path.map(([x,y]) => new T.Vector2(x,y))
  for (const [i, char] of [...characters].entries()) {
    const [outside,hole] = glyphs[char]
    const shape = new T.Shape(points(outside))
    if (hole) shape.holes.push(new T.Path(points(hole)))
    mesh(stamp, new T.ExtrudeGeometry(shape, {depth:0.2,bevelEnabled:false}), [15.4*i-14.2,-8.5,0], undefined, 'joint')
  }
}

const face = (x,y) => 38 - 0.23*(x-80) - 0.15*(y-410)

function shoulder(make, sign) {
  const pivot = make('肩部旋转轴','joint',[178,132,0])
  cyl(pivot,[90,394,-15],29,57,'x',undefined,28,2)
  for (const x of [73,84,97]) cyl(pivot,[x,394,-15],33,6,'x',x === 84 ? 'steel' : 'ink',28,1)
  cyl(pivot,[94,394,-15],36,9,'x',undefined,28,1)
  box(pivot,[102,401,-14],[30,74,59],8)
  for (const y of [404,414,424]) box(pivot,[98,y,16],[28,5,7],1,undefined,'dark')

  const rail = make('肩顶导流罩','shade',[234,199,-19])
  sidePlate(rail,[[28,416],[24,440],[7,457],[-32,457],[-51,438],[-48,417]],101,25,2,'joint')
  sidePlate(rail,[[22,433],[16,452],[3,466],[-31,466],[-50,453],[-57,428],[-47,431],[-39,448],[-28,454],[0,454],[13,440]],99,24,1.7)
  for (const z of [-8,-18]) box(rail,[99,466,z],[12,0.65,3],0.3,undefined,'dark')
  bolt(rail,[99,459,9.75],2.1,'z','steel').rotation.x = Math.PI/2 - 0.74

  const shoulder = make('潜航肩甲','white',[254,98,-12])
  const panel = [[81,416],[92,431],[145,443],[162,422],[148,380],[94,361],[82,371]]
  plate(shoulder,[[85,416],[95,438],[141,454],[156,437],[152,390],[99,361],[86,372]],(x,y)=>face(x,y)-10,62,3.4)
  plate(shoulder,panel,(x,y)=>face(x,y)-7.1,5,1.4,'joint')
  for (const x of [106,130]) {
    const cap = group(shoulder,[x,441+0.34*(x-100),-17],[0,0,0.33])
    box(cap,[0,-1,0],[23.5,9,51],2.1)
    bolt(cap,[0,3.5,-14],2,'y','steel')
  }

  const mask = make('编号装甲与探照灯','white',[323,132,35])
  plate(mask,panel,face,8,1.6)
  const groove = (points,radius=0.46) => {
    const path = points.map(([x,y])=>[x,y,face(x,y)])
    path.slice(1).forEach((point,i)=>strut(mask,path[i],point,radius,'joint',6))
  }
  groove([[82,398],[90,400],[91,412],[134,417],[140,415],[159,421]])
  groove([[131,385],[135,391],[143,394]])
  groove([[134,384],[138,390],[143,392]],0.7)
  shoulderMark(mask,sign)
  const fixture = (x,y) => group(mask,[x,y,face(x,y)],[-0.15,0.225,0])
  const lamp = fixture(140,428)
  cyl(lamp,[0,0,0],8,3,'z','ink',24,0.75)
  ring(lamp,[0,0,2],7.5,6.1,2,'z','steel',24)
  cyl(lamp,[0,0,1.7],6.2,1.65,'z','glass',24,0.35)
  cyl(lamp,[0,0,2.3],4.6,0.9,'z','light',24,0.32)
  const latch = fixture(99,379)
  cyl(latch,[0,0,0],4.8,1.6,'z','joint',12,0.25)
  bolt(latch,[0,0,0.8],3.4,'z','steel')

  const outer = make('外肩声呐座','shade',[392,84,-22])
  poly(outer,[[139,435],[144,456],[154,459],[179,427],[176,398],[168,395],[145,409]],-21,45,2.7)
  sidePlate(outer,[[1,420],[-3,453],[-11,459],[-40,459],[-48,451],[-51,423],[-46,414],[-39,407],[-9,407]],161,17,2.4)
  box(outer,[172,414,-23],[16,26,37],4,undefined,'joint')
  cyl(outer,[180,414,-23],12,5,'x','ink',20,0.6)
  cyl(outer,[182,414,-23],9.2,4,'x','steel',20,0.5)
  cyl(outer,[184,414,-23],7.2,2,'x','glass',20,0.4)
  cyl(outer,[185,414,-23],5.8,1.5,'x','light',20,0.6)
  for (const z of [-36,-12]) bolt(outer,[169.5,450,z],1.65,'x','dark')

  const fin = make('折叠稳定鳍','shade',[355,28,-38])
  cyl(fin,[157,398,-22],11,24,'z','joint',16,1)
  poly(fin,[[148,411],[165,407],[179,378],[188,352],[181,346],[155,377],[147,397]],-24,30,2.1)
  poly(fin,[[151,398],[169,382],[177,364],[158,383]],-24,31,0.7,'dark')
  const blade = group(fin,[179,378,-24],[0,0,Math.atan(9/26)])
  for (const z of [-9,9]) box(blade,[0,-13,z],[1.5,13,2],0.3,undefined,'dark')
}

function elbow(make) {
  const bicep = group(make('上臂伸缩套','white',[210,40,6]),[119,355,-18],[0.12,0,0.27])
  box(bicep,[0,0,0],[42,40,45],5)
  box(bicep,[0,0,0],[42.5,3,45.6],1,undefined,'steel')
  box(bicep,[0,-19,0],[32,8,34],3,undefined,'joint')
  for (const x of [-18,18]) box(bicep,[x,-4,0],[6,34,46],1.3)

  const joint = make('肘部铰链','joint',[270,8,16])
  const carrier = group(joint,[125,324,-23],[0.12,0,0.27])
  box(carrier,[0,5,0],[27,42,27],4)
  for (const x of [-7,7]) box(carrier,[x,5,14],[9,32,8],1.3,undefined,'ink')
  for (const y of [-5,6]) box(carrier,[0,y,18],[22,7,6],1.35)
  cyl(joint,[125,330,-24],17,48,'x',undefined,24,1.5)
  for (const s of [-1,1]) {
    cyl(joint,[125+s*23,330,-24],15,6,'x','steel',24,1)
    cyl(joint,[125+s*26,330,-24],11.5,3,'x','ink',24,0.5)
    bolt(joint,[125+s*27.6,330,-24],9.5,'x','joint')
  }
}

function forearm(make) {
  const mount = (name,color,delta)=>group(make(name,color,delta),[141,288,-9],[-0.29,0,0.26])
  const guard = mount('前臂抗压护板','white',[224,-43,4])
  loft(guard,[[-23,0,0,55,60,8],[-17,0,0,56,62,7],[9,0,0,53,61,6],[12,0,0,52,60,6],[30,0,0,50,53,7],[33,0,0,45,48,6]])
  for (const s of [-1,1]) {
    box(guard,[s*21,30,0],[9,27,41],3)
    box(guard,[0,9,s*30.45],[41,1,1],0.25,undefined,'joint')
    for (const x of [-13,13]) {
      box(guard,[x,-5,s*30.9],[1,26,1.15],0.15,[-s*0.02,0,0],'joint')
      bolt(guard,[x+2*s,4,s*30.8],1.2,'z','steel')
    }
  }
  box(guard,[0,11,-29.2],[22,37,4.5],1.8,[0.135,0,0])
  box(guard,[0,-10,-30.6],[11,7,2],0.5,undefined,'ink')
  sidePlate(guard,[[-21,-19],[-25,3],[-18,33],[-9,40],[10,40],[23,27],[26,-16]],24,8,1.8)
  box(guard,[28,0,0],[3,29,14],1.2,undefined,'steel')
  box(guard,[29.4,0,0],[2,25,11],0.6,undefined,'ink')
  for (const y of [-7,0,7]) box(guard,[30.5,y,0],[1,4.6,10],0.4,undefined,'joint')
  bolt(guard,[28,20,0],2,'x','steel')

  const cuff = mount('潜水腕箍','shade',[308,-69,8])
  box(cuff,[0,-19,0],[55,5,61],1.5,undefined,'dark')
  box(cuff,[0,-29,0],[58,21,65],4.5)
  box(cuff,[0,-39,0],[53,7,56],2,undefined,'dark')
  for (const x of [-21,21]) bolt(cuff,[x,-29,32.5],2.2,'z','dark')
  box(cuff,[0,-29,-32.55],[13,6,1],0.4,undefined,'dark')
}

function fist(make) {
  const hand = (name,color,delta)=>group(make(name,color,delta),[148,229,10],[-0.24,0,0.15])
  const palm = hand('手掌与腕轴','joint',[218,-129,0])
  cyl(palm,[0,19,0],16,24,'y',undefined,20,1.5)
  cyl(palm,[0,18,0],19,5,'y','ink',20,1)
  box(palm,[7,4,0],[18,31,38],4)
  box(palm,[-2,10,0],[21,13,36],3)

  const glove = hand('手背甲','white',[340,-115,-1])
  sidePlate(glove,[[-22,-13],[-22,14],[-16,20],[15,20],[22,15],[22,-13],[17,-17],[-15,-17]],14,13,2.5)
  box(glove,[20.5,11,0],[1.2,11,21],0.5,undefined,'steel')
  box(glove,[21.1,11,0],[1,9.5,19],0.4)
  for (const z of [-15,15]) bolt(glove,[20.6,-10,z],1.55,'x','steel')

  const fingers = hand('四指关节组','joint',[295,-191,13])
  for (let i=0;i<4;i++) {
    const finger = group(fingers,[0,i===0?1.3:0,i*9.4-14.1])
    finger.digit=4-i
    box(finger,[9,-14,0],[12,14,9],1.6,[0,0,-0.28])
    box(finger,[0,-20,0],[15,10,9],1.6,[0,0,0.19])
    box(finger,[-9,-16,0],[10,12,9],1.7,[0,0,-0.72])
    for (const [x,y] of [[6,-18],[-5,-19]]) {
      cyl(finger,[x,y,0],3.7,9.3,'z','ink',12,0.5)
      cyl(finger,[x,y,0],2.2,9.5,'z','steel',12,0.4)
    }
  }
  const thumb = hand('对握拇指','joint',[189,-187,22])
  box(thumb,[-9,8,13],[16,14,13],2.2,[0,0,0.72])
  box(thumb,[-18,0,14],[11,15,12],1.9,[0,0,-0.25])
  box(thumb,[-17,-9,14],[10,10,12],1.8,[0,0,0.43])
  cyl(thumb,[-16,4,14],4.5,13,'z','ink',12,0.6)
  bolt(thumb,[-16,4,20.5],2.7,'z','steel')
}

export function arms(piece) {
  for (const sign of [1,-1]) {
    const module = sign === 1 ? 'armL' : 'armR'
    const make = (name,key,[x,y,z]) => mirrored(piece(module,name,key,[sign*x,y,z]),sign)
    shoulder(make,sign)
    elbow(make)
    forearm(make)
    fist(make)
  }
}
