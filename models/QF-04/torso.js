import { box, cyl, group, poly } from './kit.js'
import { cord, panel, sample, vessel } from './curves.js'

const mix = (a, b, t) => a + (b-a)*t
const sides = [[1, '左'], [-1, '右']]

// 胸甲取同一拱面。两襟在胸骨处相交，右襟压在下方，只露出上半段。
function breast(x, y) {
  const r = (y - 634) / 134
  return 9 + (129 - 84*r*r) * Math.sqrt(Math.max(.01, 1 - (x/139)**2))
}

function collar(p, over) {
  function surface(u, v, d) {
    const t = over ? v : mix(.426, 1, v)
    const a = over ? u - .5 : .5 - u
    const x = (over ? 1 : -1) * (-57 + 139*t + 29*a - 6*Math.sin(2*Math.PI*t))
    const y = 582 + 178*t - 31*a
    const z = breast(x,y) + (over ? 11 : 4) + d + 3*(1-4*a*a)
    return [x,y,z]
  }
  panel(p, (u,v,w)=>surface(u,v,17*w-19), 8, 32, 'joint')
  panel(p, (u,v,w)=>surface(.035+.93*u,v,10*w-7), 8, 32)
  const edge = over ? 0 : .86
  panel(p, (u,v,w)=>surface(edge+.14*u,v,7*w-2), 3, 32, 'white')
  panel(p, (u,v,w)=>surface(over ? .955+u*.045 : u*.045,v,6*w-4), 2, 32, 'shade')
}

function breastplate(p) {
  // 中央护心下探，两侧向肋部回收。用窄银边重复勾出下缘。
  function shell(u, v, d) {
    const a = u*2-1, m = Math.abs(a)
    const x = Math.sin(a*1.38)*(138-18*v**4-21*(1-v)**4)
    const bottom = 559 + 33*Math.exp(-(((m-.405)/.165)**2)) + 12*m**2
    const y = mix(bottom, 707 + 38*Math.sin(Math.PI*m)**2, v)
    const lip = 4*Math.exp(-(((y-627-12*m)/13)**2))
    return [x+d*x/160, y, breast(x,y)+(lip+d)*Math.cos(a*1.2)]
  }
  panel(p, (u,v,w)=>shell(u,v,20*w-19), 56, 24)
  panel(p, (u,v,w)=>shell(u,v*.049,6*w-3), 56, 2, 'shade')
  for (const [s] of sides) {
    for (const high of [false,true]) {
      function seam(t) {
        const x = high ? 74+t*56 : 69+t*61
        const y = high ? 714-28*t : 591+44*t
        return [s*x,y,breast(x,y)+2]
      }
      cord(p,sample(8,seam),1.85,'joint')
      const pin = group(p,seam(.5),[high ? -.54 : .32, s*.72, s*(high ? -.25 : .45)])
      box(pin,[0,0,0],[15,16,8],2,undefined,'ink')
      box(pin,[0,0,3],[13,14,8],2,undefined,'orange')
      box(pin,[0,0,7],[5,1.5,1],.35,undefined,'shade')
    }
  }
}

export function torso(piece) {
  const chest = (name,key,d) => piece('chest',name,key,d)
  const p = chest('腰腹联动芯','joint',[0,-95,0])
  vessel(p,[[460,84,64],[480,95,69],[525,96,73],[550,107,80],[612,119,87]],undefined,2.6)
  for (const [s] of sides) {
    const g = group(p)
    g.scale.x = s
    for (const k of [-1,1]) {
      const h = group(g)
      h.scale.z = k
      poly(h,[[0,585],[48,586],[67,574],[45,546],[37,522],[0,522]],81,11,2,'dark')
      poly(h,[[10,557],[41,579],[77,576],[69,552],[50,541],[40,520],[15,526]],71,11,2,'dark')
      poly(h,[[40,512],[74,542],[97,535],[95,500],[64,484],[47,492]],62,12,2,'dark')
    }
  }
  const frame = chest('肩颈承架','dark',[0,134,-86])
  vessel(frame,[[570,102,83],[622,130,97],[689,125,91],[733,106,71],[742,80,66]],undefined,2.5)
  cyl(frame,[0,679,0],41,313,'x','ink',40,4)
  for (const [s] of sides) {
    cyl(frame,[s*130,679,0],57,13,'x','joint',44,2)
    cyl(frame,[s*139,679,0],47,10,'x','orange',44,2)
  }
  poly(frame,[[-52,694],[52,694],[29,660],[-29,660]],100,15,3,'shade')
  breastplate(chest('云弧胸甲','steel',[-254,10,182]))
  collar(chest('右衽内襟','steel',[-368,78,278]),false)
  collar(chest('交领外襟','steel',[-496,52,285]),true)
  const neck = chest('分节颈轴','joint',[0,309,-20])
  cyl(neck,[0,749,0],55,94,'y',undefined,32,6)
  for (const y of [734,752,783]) cyl(neck,[0,y,0],57,7,'y','ink',32,1)
  const rim = chest('立领护圈','steel',[0,224,-42])
  vessel(rim,[[706,94,78],[712,95,78],[741,77,65],[744,74,63]])
  vessel(rim,[[740,78,66],[744,76,65],[747,74,62]],'white')
  dorsal(piece)
}

function dorsal(piece) {
  function back(name, key, d) {
    return group(piece('pack',name,key,d),[0,0,0],[0,Math.PI,0])
  }
  const plate = back('后心拱甲','steel',[250,85,-179])
  function shell(u,v,w) {
    const a = u*2-1, m = Math.abs(a)
    const x = (139-18*v**3-24*(1-v)**4)*Math.sin(1.41*a)
    const y = mix(603-35*Math.sin(m*Math.PI*.87)**2,750-35*m,v)
    return [x,y,14+(74+20*Math.sin(v*Math.PI)+22*w)*Math.cos(1.31*a)]
  }
  panel(plate,shell,40,18)
  for (const t of [.73]) {
    cord(plate,sample(28,u=>shell(u,t,1)),1.8,'dark')
  }
  panel(plate,(u,v,w)=>shell(u,v*.029,.9+.16*w),40,2,'shade')
  const spine = back('脊甲中梁','steel',[410,71,-240])
  poly(spine,[[-30,746],[30,746],[45,726],[40,619],[19,582],[-19,582],[-40,619],[-45,726]],114,47,8)
  poly(spine,[[-19,745],[19,745],[28,721],[24,649],[-24,649],[-28,721]],137,18,4)
  poly(spine,[[-28,645],[28,645],[17,611],[-17,611]],139,7,3,'joint')
  poly(spine,[[-23,641],[23,641],[14,616],[-14,616]],142,5,1,'dark')
  for (const [s,name] of sides) {
    const vent = back(name+'背栅罩','steel',[330+s*115,-94,-202])
    vent.scale.x=-s
    const g = group(vent,[58,0,107],[0,.38,0])
    poly(g,[[-23,726],[15,726],[30,642],[-22,617]],0,38,6)
    poly(g,[[-17,652],[18,668],[24,640],[-17,623]],19,8,3,'ink')
    for(const y of [635,644,653]) box(g,[2,y,23],[32,3.5,5],1,[0,0,.43],'joint')
  }
}
