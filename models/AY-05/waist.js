import { box, cyl, group, loft } from './kit.js'
import { plate, prow } from './armor.js'

function center(make) {
  const hub = make('髋部轴座','joint',[0,-37,-8])
  loft(hub,[[154,0,0,50,66,11],[172,0,0,103,85,16],[206,0,0,112,90,18],[218,0,1,93,84,11]])
  cyl(hub,[0,169,0],18,104,'x','ink',28,3)
  cyl(hub,[0,215,0],36,24,'y',undefined,24,2)
  const belt = make('裙甲铰座','shade',[0,-117,-54])
  loft(belt,[[192,0,1,115,99,14],[198,0,1,125,108,15],[210,0,1,117,103,14],[213,0,0,109,93,12]])
  for(const s of [-1,1]){
    cyl(belt,[s*36,202,52],8,44,'x','joint',20,1.4)
    cyl(belt,[s*36,202,-39],6,38,'x','joint',20,1.3)
    cyl(belt,[s*62,201,1],8,48,'z','joint',20,1.4)
  }
  const keystone = make('中裙前甲','white',[0,-165,112])
  prow(keystone,[
    [137,12,50,81,3,1],[145,18,50,94,4,1],[186,18,49,103,3,1],
    [207,18,46,87,3,1],[213,15,44,81,3,1]
  ])
  plate(keystone,[[-16,185],[16,185],[15,157],[-15,157]],[63,0,.23],7,1.1)
  const lock = make('朱砂腰扣','glass',[0,-99,168])
  const face = [276,0,-.9]
  plate(lock,[[-12,212],[12,212],[15,209],[15,190],[12,188],[-12,188],[-15,190],[-15,209]],face,16,1.5,'joint')
  plate(lock,[[-11,211],[11,211],[13,209],[13,192],[11,190],[-11,190],[-13,192],[-13,209]],face,9,1.5,undefined,1.9)
  plate(lock,[[-11,206],[0,199],[11,206],[0,197]],face,3,.28,'ink',2.9)
  plate(lock,[[-10,206],[0,200],[10,206],[0,198]],face,3,.25,'steel',3.8)
  const kick = make('中裙下护块','joint',[0,-224,115])
  prow(kick,[[136,12,75,91,2,2],[140,14,75,97,3,2],[156,13,78,102,2,1],[159,11,80,101,2,1]])
  const tail = make('中裙后甲','white',[0,-169,-103])
  tail.scale.z*=-1
  prow(tail,[[138,12,33,51,3,1],[147,16,29,61,3,1],[205,18,29,51,4,1],[216,14,32,49,3,1]])
  plate(tail,[[-12,214],[12,214],[10,193],[-10,193]],[92,0,-.18],8,1.4)
  plate(tail,[[-14,170],[14,170],[13,145],[-13,145]],[90,0,-.18],10,1.5,'shade')
  plate(tail,[[-13,145],[13,145],[11,139],[-11,139]],[62],9,1,'joint')
}

function panels(make,s,side) {
  function panel(name,key,d) {
    const p=make(side+name,key,[d[0]*s,d[1],d[2]])
    p.scale.x *= s
    return p
  }
  const front = panel('髋前裙甲','white',[97,-96,114])
  const slope = [155,-.41,-.34]
  const outline = [[20,207],[24,212],[58,210],[72,168],[71,162],[32,137],[20,145]]
  plate(front,outline,slope,27,5.4)
  plate(front,[[21,208],[55,206],[68,166],[34,145],[21,150]],slope,10,1.5,undefined,.8)
  plate(front,[[60,178],[64,174],[63,171],[59,175]],slope,4,.55,'shade',1.6)
  plate(front,[[31,157],[33,155],[32,149],[30,151]],slope,4,.45,'shade',1.6)
  const lid = panel('前裙叠片','white',[99,-17,169])
  const top = [[21,210],[26,213],[54,212],[58,193],[56,190],[26,181],[22,184]]
  plate(lid,top,slope,12,1.9,'joint',6)
  plate(lid,[[23,209],[26,212],[53,211],[56,194],[55,192],[27,184],[24,185]],slope,11,1.6,undefined,8)
  plate(lid,[[47,206],[48,208],[50,207],[50,204],[48,203]],slope,3,.5,'shade',9)
  const rear = panel('髋后裙甲','white',[110,-109,-128])
  rear.scale.z*=-1
  const aft = [135,-.37,-.31]
  plate(rear,[[20,210],[58,211],[73,164],[70,159],[29,131],[20,136]],aft,25,5)
  plate(rear,[[23,206],[54,207],[68,168],[27,144],[23,146]],aft,10,1.3,undefined,.8)
  plate(rear,[[59,178],[64,173],[62,170],[58,174]],aft,5,.6,'shade',2)
  plate(rear,[[29,155],[32,154],[32,147],[29,145]],aft,5,.5,'shade',2)
  const flank = panel('外髋悬甲','white',[187,-83,2])
  loft(flank,[
    [154,88,8,5,25,2],[166,85,8,18,50,6],[196,73,4,19,52,6],
    [212,66,2,16,47,6],[216,65,1,11,37,4]
  ])
  const cover=panel('侧裙压条','shade',[242,-99,18])
  const shell=group(cover,[78,186,4],[0,0,.38])
  box(shell,[0,0,0],[14,54,50],5)
  box(shell,[6,-5,0],[9,45,45],3,undefined,'white')
  box(shell,[8,17,0],[6,3,31],.8,undefined,'joint')
}

export function waist(piece) {
  const make=(name,key,d)=>piece('waist',name,key,d)
  center(make)
  panels(make,1,'左')
  panels(make,-1,'右')
}
