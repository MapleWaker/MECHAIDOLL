import { cyl, group, poly } from './kit.js'
import { bead, cord, panel, sample, vessel } from './curves.js'

const pi = Math.PI
const mix = (a,b,t) => a+(b-a)*t
const sides = [[1,'左'],[-1,'右']]

// 以前后两片独立腰封压住内架，绳股绕椭圆形腰带互相绞合。
function belt(make) {
  const base = make('髋部中座','joint',[0,-86,0])
  vessel(base,[[395,57,50],[424,94,69],[465,110,88],[505,100,76]],undefined,2.8)
  cyl(base,[0,436,0],34,174,'x','ink',28,3)
  const band = make('环腰甲','steel',[0,-197,-34])
  vessel(band,[[454,100,82],[461,108,91],[521,115,95],[534,111,90]],undefined,2.5)
  for (const y of [454,524]) {
    vessel(band,[[y,110,92],[y+3,116,96],[y+9,116,96],[y+11,113,93]],'white',2.5)
  }
  const buckle = make('束腰前扣','steel',[-208,-64,139])
  function buckleFace(u,v,d) {
    const a = 2*u-1, x = a*63
    const offset = 18/(1+Math.exp(-20*(Math.abs(a)-.54)))
    return [x,mix(458+offset,537-offset,v),141+d-18*a*a]
  }
  panel(buckle,(u,v,w)=>buckleFace(u,v,45*w-47),32,6,'white')
  panel(buckle,(u,v,w)=>buckleFace(u,.115+v*.77,9*w-5),32,6)
  const rope = make('双股束绳','ink',[-378,-67,173])
  for (const s of [-1,1]) {
    const strand = sample(240,t=>{
      const a=t*2*pi, twist=a*26
      const r=s*3.6*Math.cos(twist)
      return [(116+r)*Math.sin(a),506-5*Math.cos(a)+s*3.6*Math.sin(twist),
        (139+14*Math.cos(a)+r)*Math.cos(a)]
    })
    cord(rope,strand.slice(0,-1),4.7,s===1 ? undefined : 'joint',true)
  }
  const tie = make('垂结','ink',[244,-85,135])
  for (const s of [-1,1]) {
    cord(tie,[[58+4*s,504,132],[61+4*s,489,131],[67+4*s,464,134],
      [70+4*s,446,149],[70+4*s,434,161],[69+4*s,425,148],[68+4*s,449,124]],4)
  }
  for(const [x,y,z] of [[61,493,133],[66,454,139]]) {
    const knot=group(tie,[x,y,z],[.39,0,.18])
    for(const yy of [-4,1,6]) bead(knot,[0,yy,0],8.7,3.4,'y',yy===1?'joint':undefined)
  }
  const jade = make('碧玉环','glass',[344,-115,195])
  bead(jade,[70,415,145],22.6,8.7)
}

// 裙摆从髋骨外侧延至背面中缝。下缘同时向外翻、向后折，内衬和包银共用这条曲线。
function tail(p) {
  function sweep(u,v,d) {
    const a = mix(1.28-.58*v,pi-.15,u)
    const fold = Math.sin(pi*u)
    const x = 120+176*(1-v)**1.12 + 14*Math.sin(2*pi*v) + 13*Math.sin(pi*v) + d
    const z = 142-34*v+d+4*Math.sin(4*pi*u)
    const tuck = 55*v**3*(1-u)**3
    const hem = 166+67*fold**1.65 + 9*Math.sin(2*pi*u)
    return [x*Math.sin(a),mix(hem,477-18*u,v),-56+98*v+z*Math.cos(a)-tuck]
  }
  panel(p,(u,v,w)=>sweep(u,v,-13+8*w),36,24,'dark')
  panel(p,(u,v,w)=>sweep(u,v,-6+9*w),36,24,'white')
  panel(p,(u,v,w)=>sweep(.021+.958*u,.037+.963*v,2+4*w),36,24)
  // 中缝下端收一朵回云。
  const scroll=sample(24,t=>{
    const a=pi*(.21+2.05*t), r=1-.54*t
    return sweep(.936+.029*r*Math.cos(a),.09+.053*r*Math.sin(a),6)
  })
  cord(p,scroll,2.9,'shade')
}

function hipPlate(p) {
  function cover(u,v,d) {
    const a = mix(.56+.07*v,2.66,u)
    const x = mix(193,133,v)+d+6*Math.sin(pi*v)
    const z = mix(133,121,v)+d
    const hem=391+34*Math.exp(-(((u-.05)/.16)**2))+24*Math.sin(pi*u)**2
    return [x*Math.sin(a),mix(hem,502-12*Math.sin(pi*u),v),z*Math.cos(a)]
  }
  panel(p,(u,v,w)=>cover(u,v,16*w-16),36,12,'white')
  panel(p,(u,v,w)=>cover(.046+.908*u,.1+.82*v,10*w-5),36,12)
  const pin=group(p,cover(.08,.65,5),[0,.69,0])
  cyl(pin,[0,0,0],8,6,'z','joint',24,2)
  cyl(pin,[0,0,3],6.5,7,'z','orange',24,1.7)
}

function apronZ(x,y) {
  return 144 - .0033*x*x + (400-y)*.065 - .001*(y-367)**2
}

function apron(make) {
  const p = make('垂云前裳','steel',[-139,-325,176])
  poly(p,[[-50,486],[50,486],[44,438],[-44,438]],96,44,4,'joint')
  function shield(u,v,d) {
    const a=u*2-1, x=a*mix(67,58,v), y=mix(286+42*Math.abs(a),474,v)
    return [x,y,apronZ(x,y)+d]
  }
  panel(p,(u,v,w)=>shield(u,v,19*w-26),24,16,'dark')
  panel(p,(u,v,w)=>shield(u,v,13*w-10),24,16,'white')
  panel(p,(u,v,w)=>shield(.057+.886*u,.061+.939*v,9*w-3),24,16)
  for (const [s] of sides) {
    const scroll = sample(30,t=>{
      const a=pi*(-.8+2.25*t), r=16-10*t
      const x=s*(46+r*Math.cos(a)),y=336+r*Math.sin(a)
      return [x,y,apronZ(x,y)+6]
    })
    cord(p,scroll,3.25,'white')
  }
  cord(p,sample(18,t=>{
    const x=85*(t-.5),y=421+.024*x*x
    return [x,y,apronZ(x,y)+5.7]
  }),1.65,'shade')

  // 浅浮雕沿护板贴合，两岸远近分层。每一折的高度按山脊折线取样。
  const land = make('烟岚山水纹','dark',[-273,-364,205])
  function ridge(points,base,depth,key) {
    panel(land,(u,v,w)=>{
      const t=u*(points.length-1),i=Math.min(Math.floor(t),points.length-2)
      const [ax,ay]=points[i], [bx,by]=points[i+1]
      const x=mix(ax,bx,t-i),y=mix(typeof base==='function'?base(x):base,mix(ay,by,t-i),v)
      return [x,y,apronZ(x,y)+depth+1.6*w]
    },(points.length-1)*2,6,key)
  }
  ridge([[-56,369],[-46,376],[-39,390],[-36,396],[-32,398],[-27,391],
    [-23,376],[-18,382],[-14,378],[-10,366],[-5,364],[-1,356],[6,351],[20,346]],
    x=>342+.008*(x-7)**2,5.55)
  ridge([[-9,357],[-1,363],[6,365],[10,369],[15,371],[22,377],[29,381],
    [36,375],[44,370],[50,366],[55,368]],x=>348+.003*x*x,5.62)
  ridge([[-52,366],[-45,372],[-41,377],[-36,377],[-29,368],[-26,363],[-22,367],
    [-16,360],[-10,354],[1,348]],x=>343+.006*x*x,6.9,'steel')
  ridge([[-47,345],[-36,349],[-27,347],[-23,352],[-17,348],[-9,345],[-4,345]],
    x=>342+.001*x*x,5.75)
  for (const [x,y,r] of [[-19,339,16],[14,331,22],[3,325,12],[-3,316,15]]) {
    ridge([[x-r,y+1],[x-r*.32,y+3],[x+r,y+.7]],y,5.7)
  }
}

function flaps(make) {
  for (const [s,name] of sides) {
    const side = make(name+'后掠长裙甲','steel',[s*457,-339,-205])
    side.scale.x *= s
    tail(side)
    const short = make(name+'髋侧叠甲','steel',[s*288,-203,36])
    short.scale.x *= s
    hipPlate(short)
  }
  for(const upper of [false,true]) {
    const g = group(make(upper?'后腰搭扣':'后腰垂甲','steel',[upper?159:292,-245,-178]),[0,0,0],[0,pi,0])
    function depth(x,y) {
      return (upper ? 119 : 109) + (485-y)*.34 - .0019*x*x
    }
    function skirt(u,v,d) {
      const a=2*u-1, r=Math.abs(a)
      const x=a*(upper?mix(76,57,v):mix(90,57,v))
      const bottom=upper?433+28*r+10/(1+Math.exp(-50*(r-.62))):350+49*r
      const y=mix(bottom,upper?519:484,v)
      return [x,y,depth(x,y)+d]
    }
    panel(g,(u,v,w)=>skirt(u,v,29*w-29),32,12,'white')
    panel(g,(u,v,w)=>skirt(.052+.896*u,upper ? .109+.8*v : .076+.92*v,10*w-5),32,12)
    if (!upper) {
      for (const [s] of sides) cord(g,sample(26,t=>{
        const a=pi*(-.76+2.2*t),r=15-10*t
        const x=s*(62+r*Math.cos(a)), y=408+r*Math.sin(a)
        return [x,y,depth(x,y)+5.5]
      }),3,'white')
    }
  }
}

export function waist(piece) {
  const make = (name,key,delta)=>piece('waist',name,key,delta)
  belt(make)
  apron(make)
  flaps(make)
}
