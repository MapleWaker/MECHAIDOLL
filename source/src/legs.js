import {part,box,poly,cyl,hull,loft,group,bolt,mesh,sections,T,modules} from './kit.js'

const both = [-1, 1]

export function legs(){
  for (const sign of [1,-1]){
    const leg=sign===1?'legL':'legR',code=modules[leg][0]
    function unit(name, key, [dx,dy,dz], design, origin, rotation) {
      const base = part(leg, name, key, [dx*sign,dy,dz], design)
      const mirrored = group(base)
      mirrored.scale.x = sign
      return group(mirrored,origin,rotation)
    }
    const knee = (...a) => unit(...a,[17.35,36.15,-1.3],[.08,.20,.247])
    const guard = (...a) => unit(...a,[20.88,32.08,9.75],[.035,.29,.241])
    const calf = (...a) => unit(...a,[19.62,27.5,-3.45],[.034,.15,.226])
    const boot = (...a) => unit(...a,[23.66,0,-5.36],[0,.353,0])
    upperLeg(knee,code)
    kneecap(guard,code)
    lowerLeg(calf,code)
    foot(boot,code)
  }
}

function upperLeg(knee,code){
  const thigh = knee('大腿护甲','white',[14,-45,13],{material:'armor',mount:'D01',purpose:'包覆髋轴与膝轴之间的支架'})
  cyl(thigh,[0,18.5,1.2],5.3,13.4,'x','joint',28,.48)
  loft(thigh,[
    [2.8,0,.6,14.4,13.6,2.6],
    [3.55,0,.8,15.2,14.6,2.85],
    [14,0,1.15,16.35,15.8,3.05],
    [17.8,0,1.2,15.2,14.4,2.7],
    [18.6,0,1.2,13.7,13.0,2.1]
  ])
  for (let s of both){
    const cheek=group(thigh)
    cheek.scale.x=s
    hull(cheek,[
      [4.6,.35,-4.85],[4.6,.35,5.25],[6.75,.55,-3.25],[6.75,.55,4.1],
      [4.6,3.55,-6.47],[4.6,3.55,7.95],[7.57,3.55,-3.62],[7.57,3.55,5.22]
    ])
    box(cheek,[7.76,10.5,-1.45],[.19,5.55,.34],.04,[0,0,-.05],'shade')
    bolt(cheek,[7.91,11.25,1.6],.58,'x','steel')
  }
  box(thigh,[0,3.53,-6.26],[8.1,.78,.57],.14,[0,0,0],'shade')
  const pivot = knee('膝关节','joint',[41,-44,4],{material:'steel',mount:code+'01',purpose:'连接大小腿并允许屈膝',curve:'横轴与膝部轴套同心'})
  cyl(pivot,[0,0,0],4.9,8.1,'x',undefined,32,.3)
  cyl(pivot,[0,0,0],4.04,14.2,'x','ink')
  for (let s of both) {
    cyl(pivot,[s*2.42,0,0],5.02,.37,'x','ink')
    cyl(pivot,[s*4.29,0,0],4.22,.87,'x','steel')
    cyl(pivot,[s*6.06,0,0],4.47,2.6,'x',undefined,32,.4)
    cyl(pivot,[s*7.38,0,0],3.32,.33,'x','ink')
    cyl(pivot,[s*7.6,0,0],2.95,.37,'x','dark',28,.13)
  }
  box(pivot,[0,0,5.65],[7.8,5.7,5.5],.68,[.17,0,0])
  box(pivot,[0,-4.18,.03],[7.5,3.9,5.9],.42)
}

function kneecap(guard,code){
  const shell = guard('膝甲','white',[64,-35,3],{material:'armor',mount:code+'02',purpose:'从正面遮护膝关节'})
  loft(shell,[
    [-8.9,0,-1.66,4.3,2.7,.82],
    [-8.43,0,-1.25,5.8,3.57,1.18],
    [-1.15,0,.55,12.55,11.5,3.04],
    [1,0,.65,12.62,12,3.03],
    [8.65,0,2.85,9.28,5.32,1.1],
    [9.25,0,2.78,8.26,4.46,.9]
  ])
  box(shell,[0,1.37,-4.52],[6.48,5.95,3.92],.61,[-.28,0,0],'joint')
  const hatch = group(shell,[0,6.75,5.782],[-.148,0,0])
  poly(hatch,[[-1.67,1.15],[1.67,1.15],[1.1,-.89],[.7,-1.21],[-.7,-1.21],[-1.1,-.89]],0,.21,.066,'steel')
  poly(hatch,[[-1.41,1.03],[1.41,1.03],[.94,-.83],[.65,-1.07],[-.65,-1.07],[-.94,-.83]],.095,.18,.035)
  const lens = guard('膝甲嵌板','dark',[54,-40,16],{material:'polymer',mount:code+'03',purpose:'封住膝甲下缘的安装槽'})
  const socket = group(lens,[0,-5.43,2.847],[.678,0,0])
  box(socket,[0,0,-.04],[3.97,7.63,1.47],.41,[0,0,0],'joint')
  box(socket,[0,-.14,.48],[3.68,7.17,1.13],.38)
  box(socket,[0,-.27,1.02],[2.36,4.31,.27],.12,[0,0,0],'ink')
  box(socket,[0,-.27,1.15],[1.81,3.72,.092],.04,[0,0,0],'joint')
}

function lowerLeg(calf,code){
  const shell = calf('小腿外壳','white',[6,-54,-5],{material:'armor',mount:code+'02',purpose:'保护小腿上段并为膝轴留出转动空间'})
  const shoulder=[1.36,0,.24,21.52,17.08,5.25]
  loft(shell,[
    [-7.05,0,.67,11.57,9.04,2.64],
    [-6.66,0,.55,13.18,10.79,3.13],
    [-4.38,0,.16,17.3,13.98,4.09],
    [-1.3,0,.08,20.54,16.53,4.96],
    shoulder
  ])
  // Forked upper edge leaves the knee drum visible from behind.
  for(let s of both){
    const half=group(shell)
    half.scale.x=s
    hull(half,[
      [4.45,1.34,-8.30],[5.51,1.34,-8.30],[10.76,1.34,-3.05],[10.76,1.34,3.53],[5.51,1.34,8.78],[4.45,1.34,8.78],
      [4.45,5.27,-7.53],[5.67,5.27,-7.53],[9.75,5.27,-3.45],[9.75,5.27,3.54],[5.5,5.27,7.79],[4.45,5.27,7.79],
      [4.58,6.65,-6.48],[5.45,6.65,-6.48],[8.69,6.65,-3.24],[8.69,6.65,3.25],[5.34,6.65,6.6],[4.58,6.65,6.6]
    ])
    const vent=group(half,[7.2,-1.61,5.9],[.48,.815,-.53])
    box(vent,[0,0,-.055],[2.18,3.69,.88],.27,[0,0,0],'shade')
    box(vent,[0,0,.25],[1.68,2.59,.43],.23,[0,0,0],'joint')
    box(vent,[0,.05,.52],[1.15,2.15,.14],.065,[0,0,0],'ink')
  }
  box(shell,[0,3.44,5.77],[9.22,4.65,4.52],.55,[.077,0,0])
  const socket=group(shell,[0,-4.21,-7.04],[.443,0,0])
  box(socket,[0,0,0],[4.39,4.82,1.43],.39,[0,0,0],'dark')
  box(socket,[0,0,-.69],[3.04,3.44,.29],.13,[0,0,0],'ink')
  box(socket,[0,0,-.834],[2.43,2.88,.16],.06,[0,0,0],'joint')

  const shin=calf('胫部护甲','white',[24,-60,-3],{material:'armor',mount:code+'05',purpose:'包覆小腿下段并衔接踝座'})
  loft(shin,[
    [-13.28,.15,.14,16.78,18.45,3.87],
    [-12.68,.15,.16,17.7,19.55,4.08],
    [-9.46,0,.6,16.78,18.94,4.21],
    [-3.08,0,1.45,14.53,15.98,3.44],
    [-1.64,0,1.42,12.9,14.53,3.34]
  ])
  box(shin,[0,-12.46,-7.83],[10.05,1.96,2.65],.36,[0,0,0],'joint')
}

// Each horizontal sole section has an independent toe, waist and heel width.
function section([y,back,xb,mid,xm,tip,xt,cut]){
  return [
    [-xb+cut,y,back],[xb-cut,y,back],[xb,y,back+cut],
    [xm,y,mid],[xt,y,tip-cut],[xt-cut,y,tip],
    [-xt+cut,y,tip],[-xt,y,tip-cut],[-xm,y,mid],[-xb,y,back+cut]
  ]
}
function foot(boot,code){
  const axis = boot('踝关节','joint',[38,-75,-2],{material:'steel',mount:code+'06',purpose:'连接足部底座并允许脚掌俯仰',curve:'踝轴从两侧轴承孔穿过'})
  cyl(axis,[0,11.6,0],4.98,19.8,'x',undefined,32,.48)
  cyl(axis,[0,11.6,0],3.75,23.57,'x','steel')
  for (let s of both){
    cyl(axis,[s*3.18,11.6,0],5.08,.44,'x','ink')
    cyl(axis,[s*8.27,11.6,0],5.15,.95,'x','ink')
  }
  box(axis,[0,8.66,1.08],[15.95,12.78,13.35],1.82)
  box(axis,[0,12.8,0],[9.36,10.25,7.72],.84)
  box(axis,[0,3.19,1.45],[16.01,3.47,13.46],.53,[0,0,0],'ink')

  const heel=boot('后跟','dark',[5,-80,-10],{material:'polymer',mount:code+'07',purpose:'支撑脚跟并承托后侧防滑垫'})
  loft(heel,[
    [.32,0,-5.14,17.63,9.17,1.95],
    [1.26,0,-5.27,19.82,11.23,2.62],
    [1.97,0,-5.25,19.76,11.38,2.62],
    [6.05,0,-5.22,18.01,9.18,1.98],
    [6.39,0,-5.22,17.38,8.68,1.94]
  ])
  box(heel,[0,1.06,-10.44],[7.94,1.23,.93],.24,[0,0,0],'joint')
  const sole=boot('前掌底座','dark',[34,-84,6],{material:'polymer',mount:code+'07',purpose:'分散前掌着地压力并承托防滑条'})
  mesh(sole,sections([
    [.32,5.42,8.93,11.39,10.76,29.28,9.36,3.52],
    [1.14,4.35,9.85,11.32,11.43,31.39,10.18,3.88],
    [1.71,3.95,10.03,11.18,11.56,31.56,10.26,3.86],
    [5.69,1.28,10.23,10.2,10.55,27.31,9.21,3.42],
    [6.1,1.16,9.89,10.04,10.22,26.84,9.04,3.32]
  ].map(section)))
  box(sole,[0,1.91,31.21],[6.19,.39,.2],.055,[0,0,0],'joint')
  for(const s of both)box(sole,[3.01*s,1.58,31.37],[.27,.76,.31],.06,[0,0,0],'joint')

  // Recessed tread channels and a split heel pad, with the treads seated at y=0.
  const tread={key:'joint',material:'rubber'}
  for (let s of both){
    const pad=group(sole)
    pad.scale.x=s
    for (const [z,w] of [[8.7,7],[13.36,8.05],[18.02,7.63],[22.68,6.97],[27,4.86]]){
      box(pad,[w*.5+.65,.3,z],[w,.6,3.53],.23,[0,-.096,0],tread)
    }
    box(heel,[s*4.08,.31,-5.07],[6.89,.62,6.86],.29,[0,0,0],tread)
  }

  const upper=boot('脚背甲','white',[66,-72,-1],{material:'armor',mount:code+'09',purpose:'覆盖前掌上方的接缝'})
  loft(upper,[
    [5.59,0,15.59,17.65,20.1,3.74],
    [6.19,0,15.48,17.73,19.75,3.78],
    [11.87,0,10.56,15.2,13.64,3.37],
    [13.9,0,9.42,13.48,10.84,3.23]
  ])
  box(upper,[0,11.97,16.91],[5.99,.56,4.5],.24,[.625,0,0],'joint')
  const trim=boot('后跟护甲','white',[5,-71,-15],{material:'armor',mount:code+'08',purpose:'包住后跟上缘并保护踝座后侧'})
  loft(trim,[
    [6.01,0,-5.36,16.62,7.84,2],
    [6.74,0,-5.27,16.67,8.43,2],
    [9.26,0,-5.14,15.52,7.51,1.6]
  ])
  for(const s of both)box(trim,[s*5.77,9.53,-6.89],[3.61,2.13,3.28],.59)
  const band=boot('足尖标识','orange',[59,-78,11],{material:'enamel',mount:code+'10',purpose:'标示足尖朝向'})
  box(band,[0,6.73,24.62],[6.04,2.87,.6],.24,[-.953,0,0])

  const bridge=boot('踝部护板','white',[66,-41,13],{material:'armor',mount:code+'07',purpose:'遮护踝轴前侧与脚背间隙'})
  ankleShield(bridge)
  const caps=boot('踝轴盖','white',[59,-62,-11],{material:'armor',mount:code+'07',purpose:'遮盖两侧踝轴端面',curve:'圆盖与踝轴端部同心贴合'})
  cyl(caps,[0,11.6,0],1.39,22.61,'x','steel',20)
  for(const s of both){
    const x=s*11.32
    cyl(caps,[x,11.6,0],4.88,2.91,'x',undefined,40,.38)
    cyl(caps,[x+s*1.43,11.6,0],3.48,.34,'x','steel',36,.11)
    cyl(caps,[x+s*1.65,11.6,0],3.20,.32,'x','joint',36,.095)
    box(caps,[x+s*1.78,11.6,0],[.29,.94,5.96],.13,[.765,0,0],'shade')
  }
}

// Sweep the folded foot guard across its width with a raised central ridge.
function ankleShield(bridge){
  const profile=[
    [.49,10.24],[7.71,11.24],[15.42,14.58],[19.74,14.69],
    [20.32,15.22],[17.31,20.39],[16.86,20.74],
    [12.59,20.77],[1.64,16.03],[.25,15.37],[-.41,14.61],[-.36,10.78]
  ]
  const shape=profile.map(([z,y])=>new T.Vector2(z,y))
  const faces=T.ShapeUtils.triangulateShape(shape,[])
  const rows=[]
  for(const [x,drop,back] of [[-10.92,3.14,1.64],[-10.58,2.83,1.42],[-6.25,.1,.1],[-5.87,0,0],[5.87,0,0],[6.25,.1,.1],[10.58,2.83,1.42],[10.92,3.14,1.64]]){
    rows.push(profile.map(([z,y],i)=>{
      const edge=Math.abs(x)>10.8
      return [x-.087*z, y-drop+x*.005*z+(edge?(i<4||i>10?.24:-.24):0),z*(1-back*.049)]
    }))
  }
  const points=[]
  let start=rows[0],end=rows.at(-1)
  for(const [a,b,c] of faces)points.push(...start[a],...start[b],...start[c],...end[a],...end[c],...end[b])
  for(let i=1;i<rows.length;i++){
    const p=rows[i-1],q=rows[i]
    for(let j=0;j<p.length;j++){
      let k=(j+1)%p.length
      points.push(...p[j],...q[j],...p[k],...q[j],...q[k],...p[k])
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geom.computeVertexNormals()
  mesh(bridge,geom)
}
