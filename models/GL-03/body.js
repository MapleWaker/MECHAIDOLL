import { group, cyl, poly } from './kit.js'
import { vessel, bead, cord, panel, sample } from './curves.js'

function breast(piece) {
  const make = (name, key, delta) => piece('chest',name,key,delta)
  const core = make('胸腔内胆','joint',[0,0,0])
  vessel(core,[[269,62,51],[289,68,60],[335,68,62],[362,62,51],[374,50,43]],undefined,2.3)
  const neck = make('颈部转台','joint',[0,88,-40])
  cyl(neck,[0,396,0],51,68,'y',undefined,56,2)
  for (const y of [377,389,405]) cyl(neck,[0,y,0],53,5,'y','dark',56,1.6)

  // 让胸甲下摆沿正面拱起，侧面在肩窝处内收。
  const breast = make('覆盂胸甲','glass',[-216,46,160])
  function surface(u, v, w) {
    const recess = Math.min(1, v*2.1)
    const a = (2*u-1)*(Math.PI/2-.32*recess*recess*(3-2*recess))
    const x = Math.sin(a), z = Math.cos(a)
    const width = 82 + 7*Math.sin(Math.PI*v) - 5*v - 6*Math.exp(-(((v-.69)/.23)**2))
    const depth = 82 + 10*Math.sin(Math.PI*v) - 17*v
    const hem = 271 + 26*z**4
    return [x*(width-8*(1-w)), hem + v*(388-25*z*z-hem), z*(depth-8*(1-w))]
  }
  panel(breast,surface,60,24)
  const seal = group(make('朱砂胸印','orange',[-84,25,212]),[0,332.5,84],[-.18,0,0])
  seal.paint.clearcoat = .28
  cyl(seal,[0,0,0],19.8,8,'z',undefined,64,1.5)
  cyl(seal,[0,0,-3],21.7,6,'z','joint',64,1)
  bead(seal,[0,0,2.5],19.2,1.8,'z','steel')
  const relief = group(make('三峰山纹','steel',[-99,-28,234]),[0,332.5,84],[-.18,0,0])
  relief.paint.roughness = .44
  poly(relief,[[-15,-7],[-9,6],[-6,1],[0,13],[6,1],[9,6],[15,-7]],5.1,3,.55)
  const trim = make('胸甲云边','white',[-260,2,172])
  cord(trim,sample(40,u=>surface(u,.025,.78)),5)
  for (const s of [0,1]) {
    cord(trim,sample(24,t=>surface(s,.025+.947*t,.76)),3.4)
  }

  const back = make('脊背护甲','glass',[146,88,-130])
  panel(back,(u,v,w)=>{
    const a = Math.PI*(.5+u), z = Math.cos(a)
    const r = 82 + 6*Math.sin(Math.PI*v)-6*v - 8*Math.exp(-(((v-.68)/.2)**2))
    return [Math.sin(a)*(r-9*(1-w)),271+v*(386+16*z*z-271), z*(80+11*Math.sin(Math.PI*v)-13*v-8*(1-w))]
  },44,22)
  cord(back,sample(30,t=>[82*Math.cos(t*Math.PI),273,-79*Math.sin(Math.PI*t)]),4.6,'white')
  const collar = make('弧领','white',[0,125,-90])
  const lip = vessel(collar,[[371,63,56],[375,74,65],[381,75,65],[388,71,62],[390,64,56],[391,56,53]])
  const pos = lip.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i,pos.getY(i) - .365*pos.getZ(i))
  lip.geometry.computeVertexNormals()
  cord(collar,sample(30,t=>{
    const a = Math.PI*(t-.5)
    return [75*Math.sin(a),385-22*Math.cos(a),66*Math.cos(a)]
  }),4)
}

function skirt(piece) {
  const make = (name, key, delta) => piece('waist',name,key,delta)
  const stomach = make('束腰内甲','dark',[0,-69,0])
  vessel(stomach,[[219,66,55],[232,72,62],[269,74,69],[292,71,68],[312,62,57]],undefined,2.35)
  cord(stomach,[[-51,284,53],[-35,264,63],[0,261,68],[35,264,63],[51,284,53]],1.5)
  const pelvis = make('骨盆护座','joint',[0,-141,-16])
  vessel(pelvis,[[164,20,31],[172,42,43],[190,64,54],[214,72,56],[230,72,56]],undefined,2.2)

  // 腰带和裙片各自环抱髋部。后两片比前片短，侧片向两腿外侧逐层展开。
  const belt = make('环身玉带','white',[0,-68,113])
  const band = vessel(belt,[[229,79,71],[231,83,74],[234,84,76],[245,82,74],[248,80,71],[249,77,66]],undefined,2.4)
  const pos = band.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i)
    pos.setY(i,pos.getY(i) + 5 - (z > 0 ? 14 : 3)*(z/73)**2)
  }
  band.geometry.computeVertexNormals()
  for (const rear of [false,true]) {
    const end = rear ? '后' : '前', f = rear ? -1 : 1
    for (const high of [true,false]) {
      const apron = group(make(end+(high?'上':'下')+'裙甲','glass',
        [f*(high?82:94),high?-106:-175,f*170]),[0,0,0],[0,rear?Math.PI:0,0])
      const span = high ? (rear?47:40) : (rear?40:30)
      const lo = (high?196:167) + (rear?11:0), hi = (high?222:201) + (rear?11:0)
      const plate = (u,v,w) => {
        const t = 2*u-1
        const x = (span - (high?0:4)*(1-v) - 3*(1-v)**3)*t
        const y = lo+(hi-lo)*v + (rear?4:9)*t**4*(1-v)
        const z = (high?70:65) + 7*(1-v)-12*t*t-8*(1-w) - (rear?8:0)
        return [x,y,z]
      }
      panel(apron,plate,28,12)
      cord(apron,sample(18,t=>plate(t,.025,.75)),3,'white')
      for (const i of [0,1]) cord(apron,sample(8,t=>plate(i,t,.75)),2.4,'white')
    }
  }
  for (const s of [1,-1]) {
    const name = s===1 ? '左' : '右'
    for (const high of [true,false]) {
      const side = group(make(name+(high?'上':'下')+'摆甲','glass',[s*(high?171:209),high?-119:-176,7]))
      side.scale.x = s
      const wedge = (u,v,w) => {
        const a = .54+2.06*u
        const outer = (high?101:106) - 18*v - 9*(1-w)
        return [outer*Math.sin(a), (high?199:177)+36*v+6*Math.sin(a), (outer-14)*Math.cos(a)]
      }
      panel(side,wedge,34,8)
      cord(side,sample(24,t=>wedge(t,.025,.78)),3.3,'white')
      for (const i of [0,1]) cord(side,sample(8,t=>wedge(i,t,.78)),2.5,'white')
    }
  }
}

export function body(piece) {
  breast(piece)
  skirt(piece)
}
