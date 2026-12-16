import { T, group, mesh, box, cyl, bind, hull, loft } from './kit.js'
import { mirrored, plate } from './armor.js'

function shoulder(make) {
  const axle = make('肩轴套筒','joint',[89,42,-117])
  bind(axle,'shaft',[74,344,0])
  cyl(axle,[88,344,0],19,49,'x',undefined,24,2)
  for (const x of [78,91]) cyl(axle,[x,344,0],21,5,'x','ink',24,1)
  const joint = make('肩球与耳轴','joint',[135,75,-7])
  const shoulderBall = mesh(joint,new T.SphereGeometry(31,20,12),[116,337,-5])
  bind(joint,'upper',shoulderBall)
  cyl(joint,[134,337,-5],21,31,'x','ink',24,2)
  cyl(joint,[148,337,-5],16,8,'x',undefined,10,2)

  const base = make('双翼肩座','joint',[123,182,-83])
  bind(base,'shield')
  // 肩座仅包住肩球上缘，屈肘抓取时给前臂护瓦留出空间。
  loft(base,[
    [345,123,-8,66,62,11],
    [352,124,-8,68,78,12],[376,129,-11,82,77,13],[392,134,-9,80,69,9],
    [405,155,-9,52,57,7],[411,172,-12,24,41,4]
  ])
  const vent = group(base,[135,369,-48],[0,Math.PI,-.32])
  box(vent,[0,0,0],[51,36,13],4)
  box(vent,[0,0,6],[42,25,5],2,undefined,'ink')
  for(const y of [-7,0,7]) box(vent,[0,y,9],[36,3.5,3],.9,[.23,0,0],'shade')

  // 三片白甲在正面的公共斜面相接，绯红嵌条顺折线翻过肩顶。
  const slope = [98,-.118,-.112]
  const inset = (path,x,y) => path.map(([a,b])=>[a*.96+x*.04,b*.96+y*.04])
  const crown = make('肩峰上甲','white',[199,200,73])
  bind(crown,'shield')
  // 收低肩甲靠近颊甲的一端，让转头时耳舱能从上方掠过。
  const taper=(x,y)=>y-18*Math.max(0,1-(x-80)/57)*Math.max(0,Math.min(1,(y-351)/34))
  const cap = [[92,373],[98,394],[150,412],[162,407],[155,388],
    [138,380],[128,364],[97,351],[96,369]].map(([x,y])=>[x,taper(x,y)])
  plate(crown,inset(cap,113,381),slope,38,3,'joint',-2)
  plate(crown,cap,slope,27,3)
  hull(crown,[[98,394,36],[100,393,-29],[92,372,-30],[149,411,29],
    [149,411,-33],[162,407,25],[162,407,-30],[152,370,-32],[117,364,23]].map(([x,y,z])=>[x,taper(x,y),z]))
  plate(crown,[[94,375],[98,391],[103,389],[98,374]].map(([x,y])=>[x,taper(x,y)]),slope,5,.8,'ink',.7)
  const crest = make('赤凰折线嵌条','orange',[248,147,144])
  bind(crest,'shield')
  const flame = [[150,412],[164,414],[172,410],[162,380],[134,360],[128,364],
    [137,381],[154,389],[160,406]]
  plate(crest,inset(flame,152,385),slope,33,1.2,'ink',-2)
  plate(crest,flame,slope,17,1.6)
  hull(crest,[[150,412,29],[150,412,-31],[164,414,27],[164,414,-34],
    [172,410,24],[172,410,-29],[162,401,-31],[161,401,23]])
  const fin = make('肩外展片','white',[306,182,0])
  bind(fin,'shield')
  const tip = [[165,414],[186,420],[194,417],[179,369],[155,349],[134,360],[162,380],[172,410]]
  plate(fin,tip,slope,38,2.4)
  hull(fin,[[165,414,-32],[186,420,-23],[194,417,-20],[177,367,-36],
    [155,350,-30],[186,420,25],[194,417,26],[179,369,29],[155,349,29],[166,407,22]])
  // 前护板固定在肩根，抬手时与肩峰错开，让腕箍从外侧经过。
  const lip = [90,-.118,-.112]
  const lower = make('肩前护板','white',[212,69,163])
  bind(lower,'shaft')
  const outline = [[97,351],[128,364],[154,349],[145,335],[101,320],[88,327]]
  plate(lower,inset(outline,114,337),lip,35,2.1,'ink',-1)
  plate(lower,outline,lip,23,3.1)
  plate(lower,[[98,350],[128,363],[152,349],[151,347.5],[128,361.5],[97.5,348.5]],lip,4,.24,'joint',-.65)
  plate(lower,[[100,336.2],[104,334.2],[108,340.2],[104,342.2]],lip,4,.8,'shade',.8)
}

function bracer(make) {
  const upper = group(make('上臂导向甲','white',[162,7,40]),[134,282,-6],[.02,0,.314])
  bind(upper,'upper')
  loft(upper,[[7,0,0,34,35,6],[12,0,0,43,45,7],[24,0,0,45,47,8],
    [46,0,0,44,46,7],[53,0,0,36,41,6]])
  box(upper,[0,10,2],[32,16,42],4,undefined,'ink')
  const elbow = group(make('三节肘轴','joint',[224,-11,-51]),[134,282,-6],[0,0,.29])
  bind(elbow,'upper')
  const elbowPin = cyl(elbow,[0,0,0],17,34,'x','ink',24,2)
  for (const x of [-11,0,11]) cyl(elbow,[x,0,0],18.7,9.8,'x',undefined,12,1)
  for (const s of [-1,1]) cyl(elbow,[s*17,0,0],12,4,'x','shade',24,1)

  const at = (name,key,delta) => group(make(name,key,delta),[154,215,4],[-.149,0,.29])
  const guard = at('前臂护瓦','white',[132,-69,86])
  bind(guard,'fore',elbowPin)
  loft(guard,[
    [11,0,0,44,51,8],[26,0,0,51,60,8],[49,-1,0,49,58,8],[55,-1,0,43,52,7]
  ])
  box(guard,[-20,56,0],[12,21,46],4)
  box(guard,[0,50,0],[27,10,51],2,undefined,'ink')
  const side = at('臂侧折脊甲','white',[279,-57,43])
  bind(side,'fore')
  loft(side,[[13,22,-1,15,45,5],[30,23,-1,18,54,6],[49,24,-1,18,50,6],
    [70,23,-1,14,41,5],[79,21,-1,11,34,4],[82,20,-1,8,28,3]])
  box(side,[18,39,25],[1.5,24,9],.6,[.094,0,0],'joint')
  const cuff = at('绯红腕箍','orange',[224,-117,-4])
  bind(cuff,'fore')
  loft(cuff,[[-7,0,0,49,49,6],[-3,0,0,54,55,7],[5,0,0,55,56,7]],'ink')
  loft(cuff,[[-5,1,0,54,57,7],[0,1,0,61,65,8],[18,1,0,62,65,8],
    [22,1,0,57,60,7]])
}

// 四指向掌心内扣，拇指独立从前方回收。指节间的深色销固定在对应指骨上。
function finger(p,pts,width) {
  bind(p,'hand')
  for (let i=1; i<pts.length; i++) {
    const a = new T.Vector3(...pts[i-1]), b = new T.Vector3(...pts[i])
    const direction = b.clone().sub(a)
    cyl(p,pts[i-1],width*.46,width*.92,'z','ink',12,.7)
    const segment = box(p,a.lerp(b,.5).toArray(),[direction.length()+1,width,width],2)
    segment.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),direction.normalize())
  }
}

function fist(make) {
  const hand = (name,key,delta) => group(make(name,key,delta),[154,215,4],[-.25,0,-.02])
  const palm = hand('掌骨与腕球','joint',[146,-173,-20])
  bind(palm,'hand',palm)
  cyl(palm,[0,-5,0],17,20,'y',undefined,24,2)
  cyl(palm,[0,-8,0],20,8,'y','ink',24,1)
  box(palm,[1,-24,0],[33,32,44],5.5)
  const shell = hand('掌背外甲','white',[252,-174,54])
  bind(shell,'hand')
  loft(shell,[[-41,21,0,9,36,4],[-38,19,0,18,42,5],[-25,19,0,21,48,7],
    [-12,18,0,18,45,5],[-4,15,0,14,37,5]])
  finger(hand('拇指','joint',[95,-224,97]),
    [[-3,-13,19],[-11,-21,23],[-14,-32,22],[-13,-41,20]],12.3)
  for (const [i,name] of ['食指','中指','无名指','小指'].entries()) {
    const p = hand(name,'joint',[160+61*i,-271,72-i*43])
    const z = 16.5-i*11, y = [-48,-50,-49,-45][i]
    finger(p,[[14,-34,z],[5,y,z],[-11,y+6,z],[-14,-29,z]],10.6)
  }
}

export function arms(piece) {
  mirrored(piece,'arm',make=>{
    shoulder(make)
    bracer(make)
    fist(make)
  })
}
