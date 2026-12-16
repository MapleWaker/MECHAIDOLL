import { bind, box, cyl, group, loft } from './kit.js'
import { plate, prow } from './armor.js'

function suspension(make) {
  const hub = make('髋部轴座','joint',[0,-28,-23])
  loft(hub, [[184,0,0,48,36,9],[201,0,0,82,53,13],[226,0,0,139,100,20],
    [243,0,0,128,93,16],[248,0,0,110,88,14]])
  cyl(hub,[0,180,0],10,90,'x','ink',28,2.6)
  bind(hub,'base',cyl(hub,[0,246,0],38,25,'y',undefined,28,3))
  const belt=make('裙甲联接带','shade',[0,-103,-48])
  loft(belt,[[230,0,2,136,103,16],[235,0,1,149,111,17],
    [248,0,1,143,110,18],[253,0,1,131,104,15]])
  bind(belt,'base')

  const nose=make('中央前裙甲','white',[0,-159,118])
  bind(nose,'centerFront',[0,246,59])
  prow(nose,[[161,14,56,94,3,2],[170,22,53,107,4,2],[220,21,53,100,4,3],
    [246,20,46,83,4,2],[251,17,46,78,3,2]])
  const clasp=make('绯红腰扣','orange',[0,-89,167])
  bind(clasp,'centerFront')
  const plane=[250,0,-.66]
  plate(clasp,[[-17,247],[-14,250],[14,250],[17,247],[17,224],[14,220],[-14,220],[-17,224]],
    plane,12,2,'joint',1)
  plate(clasp,[[-14,246],[14,246],[14,224],[-14,224]],plane,10,1.5,undefined,3.8)
  plate(clasp,[[-13,242],[0,231],[13,242],[12,244],[0,235],[-12,244]],plane,3,.4,'ink',4.2)
  plate(clasp,[[-12,242],[0,233],[12,242],[0,237]],plane,2,.23,'steel',4.6)
  const tip=make('前裙护端','joint',[0,-225,125])
  bind(tip,'centerFront')
  prow(tip,[[161,14,84,106,3,1],[166,16,84,112,3,2],[185,15,86,109,2,2],[188,12,88,108,2,1]])
  const tail=make('中线后裙甲','white',[0,-164,-110])
  bind(tail,'centerRear',[0,246,49])
  tail.scale.z*=-1
  prow(tail,[[161,15,37,67,3,1],[167,19,37,74,4,2],[230,21,36,65,4,2],[251,18,37,59,4,1]])
  plate(tail,[[-15,242],[15,242],[12,222],[-12,222]],[111,0,-.18],12,1.6,'ink')
  for(const y of [233,226]) box(tail,[0,y,71],[20,3,6],.8,undefined,'orange')
  plate(tail,[[-13,186],[13,186],[12,168],[-12,168]],[78],8,1.4,'joint')
  return belt
}

function skirt(make, belt, s, side) {
  function piece(label, key, d) {
    const o=make(side+label,key,[s*d[0],d[1],d[2]])
    o.scale.x *= s
    return o
  }
  // 外缘退向髋侧，靠近膝盾的下端向前张开。
  const apron=piece('前裙折甲','white',[108,-108,125])
  // 转轴沿上盖内端的止动销，髋前连杆留在腰带上。
  bind(apron,'front',[32,246,96])
  box(belt,[s*40,240,64],[21,12,32],2,undefined,'joint')
  const slope=[199,-.43,-.38]
  plate(apron,[[23,170],[24,245],[30,253],[65,252],[82,212],[86,193],[37,154]],
    slope,14,5.2)
  plate(apron,[[27,175],[27,239],[62,244],[79,199],[39,166]],slope,12,1.5,undefined,1.8)
  plate(apron,[[44,222],[46,222],[63,188],[61.5,187]],slope,4,.3,'shade',2.35)
  for (const [x,y] of [[37,180],[65,202]]) {
    plate(apron,[[x-2,y+3],[x+1,y+4],[x+3,y-2],[x,y-4]],slope,4,.6,'shade',2.9)
  }
  const cap=piece('裙甲上盖','white',[107,-28,181])
  bind(cap,'front')
  plate(cap,[[24,249],[29,254],[61,253],[67,229],[32,212],[26,215]],slope,17,2,'joint',6)
  plate(cap,[[26,248],[29,252],[59,251],[64,231],[32,216],[28,218]],slope,14,2,undefined,9)
  for (const x of [32,55]) {
    plate(cap,[[x-1.6,247],[x+1.6,247],[x+1.6,243],[x-1.6,243]],slope,3,.6,'shade',10)
  }

  const aft=piece('尾部裙甲','white',[118,-113,-123])
  bind(aft,'rear',cyl(belt,[s*44,241,-46],8,47,'x','joint',20,1.5))
  aft.scale.z*=-1
  const aftPlane=[163,-.36,-.34]
  plate(aft,[[19,246],[24,252],[66,250],[86,192],[41,146],[20,155]],
    aftPlane,24,4.3)
  plate(aft,[[24,224],[63,237],[71,216],[28,200]],aftPlane,10,1.6,'joint',2)
  for (const h of [0,7]) {
    plate(aft,[[29,206+h],[66,219+h],[64,222+h],[29,210+h]],aftPlane,7,.7,'shade',4)
  }
  plate(aft,[[27,191],[74,205],[78,193],[42,157],[27,162]],aftPlane,9,1.4,undefined,1.2)
  // 侧裙尖端向前内收，给摆臂时的拇指留缝。
  const fin=piece('侧裙导流甲','white',[189,-92,8])
  bind(fin,'skirt',cyl(belt,[s*75,244,0],8,55,'z','ink',24,1.4))
  loft(fin,[[178,95,28,4,10,2],[190,91,24,10,22,4],[210,89,17,16,43,7],
    [249,80,0,27,48,7],[258,77,0,19,44,5],[260,75,0,12,35,5]])
  const strip=piece('侧裙折边','white',[239,-71,23])
  bind(strip,'skirt')
  // 上端包住铰链，向下逐渐后掠，折臂时前臂从斜边经过。
  loft(strip,[[212,107,-22,9,14,3],[219,103,-19,14,20,4],[237,94,-14,17,30,5],
    [251,87,-5,18,46,5],[259,84,2,14,54,4]])
  const rim=group(strip,[98,234,-17],[0,0,.48])
  box(rim,[3,0,0],[4,31,10],1.4,undefined,'joint')
  box(rim,[5,4,0],[2,12,7],.8,undefined,'shade')
}

export function waist(piece) {
  const make=(name,key,d)=>piece('waist',name,key,d)
  const belt=suspension(make)
  skirt(make,belt,1,'左')
  skirt(make,belt,-1,'右')
}
