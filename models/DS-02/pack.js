import { box, ring, group, cyl, bolt, poly, hull, mechanism } from './kit.js'
import { mirrored, sidePlate, strut } from './plates.js'

const tau = Math.PI * 2

export function pack(piece) {
  const vector = mechanism({id:'vector',name:'推进器转向',flight:80,labels:['平推','半偏','下偏']})
  const nozzle = mechanism({id:'nozzle',name:'喷口瓣甲',flight:100})
  const rear = (...args) => piece('pack', ...args)
  const rack = rear('潜航背架','joint',[0,170,-169])
  sidePlate(rack,[[-53,317],[-74,317],[-104,345],[-99,389],[-82,418],[-52,418]],0,115,5)
  box(rack,[0,384,-62],[133,55,29],6,undefined,'dark')
  const relay = rear('深度控制舱','joint',[0,290,-140])
  box(relay,[0,392,-98],[42,55,23],5)
  box(relay,[0,410,-110],[28,14,4],1.4,undefined,'steel')
  box(relay,[0,410,-112],[24,11,4],1.4,undefined,'ink')
  box(relay,[0,351,-101],[26,39,13],2)
  box(relay,[0,352,-108],[12,17,2],.5,undefined,'ink')
  for (const s of [1,-1]) {
    const label = s>0?'左':'右'
    const pod = (name,k,dx,dy,dz) =>
      mirrored(rear(label+name,k,[s*dx,dy,dz]),s)
    const duct = pod('冷却舱','joint',80,243,-138)
    box(duct,[37,343,-88],[38,43,30],4,[.58,0,0])
    box(duct,[37,339,-103],[28,26,4],2,[.58,0,0],undefined,'ink')
    for (const y of [327,335,343]) box(duct,[37,y,-105-(y-339)*.65],[25,6,4],1,[.52,0,0])
    const link = pod('矢量支架','joint',128,193,-106)
    cyl(link,[37,393,-95],17,26,'z','ink')
    cyl(link,[37,393,-109],13,5,'z','steel')
    bolt(link,[37,393,-112],10,'z','joint')
    sidePlate(link,[[-67,370],[-78,359],[-103,369],[-118,390],
      [-94,430],[-77,427],[-64,392]],58,26,4)
    strut(link,[41,389,-95],[76,408,-114],13)
    strut(link,[40,400,-90],[71,434,-120],6,'steel')
    cyl(link,[68,390,-83],15,18,'x','ink')
    bolt(link,[78,390,-83],9,'x','steel')

    // 各涵道都沿 −Z 排列，从进水端至后喷口始终保持贯通。
    const unit = (name,k,dx,dy,dz) => group(pod(name,k,dx,dy,dz),[111,422,-146])
    const cradle = unit('推进器转台','steel',67,263,-93)
    ring(cradle,[0,0,38],34,18,26,'z',undefined,48)
    ring(cradle,[0,0,51],31,19,4,'z','joint',48)
    ring(cradle,[0,0,52],24,20,4,'z','ink',48)
    const pin = cyl(cradle,[-31,-2,34],15,19,'x','joint')
    bolt(cradle,[-42,-2,34],9,'x','steel')
    const channel = unit('中空涵道','dark',-22,320,-85)
    ring(channel,[0,0,13],37,17,53,'z',undefined,56)
    ring(channel,[0,0,27],39,31,8,'z','joint',48)
    ring(channel,[0,0,-24],39,29,25,'z','ink',56)
    ring(channel,[0,0,-36],39,34,9,'z','steel',56)
    ring(channel,[0,0,-41],38,34,7,'z','joint',56)
    const rotor = unit('环形叶轮','joint',98,369,-147)
    ring(rotor,[0,0,-18],29.5,25,16,'z',undefined,48)
    ring(rotor,[0,0,-16],18,14,15,'z','steel',48)
    ring(rotor,[0,0,-24],17.7,14,3,'z','ink',48)
    for(let i=0;i<20;i++) {
      const blade = group(rotor,[0,0,-24],[0,0,tau*i/20])
      poly(blade,[[-5,16],[-1,16],[7,28],[-.5,28]],0,5,.5,'steel')
    }
    const halo = unit('涵道导光环','light',-52,420,-109)
    ring(halo,[0,0,-39],34,29.5,9,'z','ink',64)
    ring(halo,[0,0,-43],33,29,8,'z',undefined,64)
    ring(halo,[0,0,-26],26,24.8,2,'z',undefined,48)
    const housing = unit('推进器外壳','shade',180,292,-146)
    ring(housing,[0,0,4],40,37,51,'z',undefined,48)
    ring(housing,[0,0,-29],50,39,33,'z','dark',6)
    ring(housing,[0,0,-42],51,40,10,'z','joint',6)
    const swivel = vector({parts:[cradle,channel,rotor,halo,housing],pivot:pin,axis:[1,0,0],degrees:-24})
    // 两级动作。先沿涵道退开，再沿各瓣局部切线张开。
    const collar = nozzle({frame:housing,parent:swivel,slide:[0,0,-9],phase:[0,40]})
    for (let i=0;i<6;i++) {
      const a = tau*i/6
      const g = group(housing,[0,0,0],[0,0,a])
      // 六块弧形整流罩沿轴向收窄，凹槽嵌入位置灯。
      hull(g,[[-13,28,40],[13,28,40],[-15,34,30],[15,34,30],[-22,48,-8],[22,48,-8],
        [-25,49,-24],[25,49,-24],[-22,45,-35],[22,45,-35],[-18,31,-35],[18,31,-35],
        [-11,21,34],[11,21,34]])
      box(g,[0,45,-5],[17,3,23],1,[-2.8,0,0],'dark')
      box(g,[0,45.7,-6],[11,2,16],.7,[.34,0,0])
      box(g,[0,49,-19],[19,2,7],.65,undefined,'ink')
      box(g,[0,50,-19],[15,1.6,4],.5,undefined,'light')
      const petal = unit('喷口瓣甲 '+(i+1),'white',
        260-128*Math.sin(a),377+123*Math.cos(a),-139)
      const trim = group(petal,[0,0,0],[0,0,a])
      nozzle({parent:collar,parts:[trim],pivot:[0,41,-22],axis:[1,0,0],degrees:18,phase:[15,100]})
      poly(trim,[[-23,44],[-18,34],[18,34],[23,44],[19,49],[-19,49]],-32,18,2,'shade')
      poly(trim,[[-26,46],[-18,35],[18,35],[26,46],[22,52],[-22,52]],-43,27,2)
      box(trim,[0,46,-56],[18,5,2],.7,undefined,'joint')
      box(trim,[0,46,-57],[14,3,1.3],.5,undefined,'orange')
      for(const t of [-1,1]) bolt(trim,[t*17,43,-56.6],1.4,'z','steel')
      box(trim,[0,52,-39],[12,1.6,4],.55,undefined,'orange')
    }
  }
}
