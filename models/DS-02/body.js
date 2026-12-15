import { group, box, cyl, bolt, loft, poly } from './kit.js'
import { plate, mirrored, sidePlate } from './plates.js'

export function body(piece) {
  const chest = (...args) => piece('chest', ...args)
  const frame = chest('耐压胸舱','joint',[0,4,0])
  loft(frame, [[314,0,6,106,112,14],[326,0,6,124,118,12],[366,0,1,148,126,21],
    [389,0,-2,145,117,18],[404,0,-4,108,101,20]])
  cyl(frame,[0,390,-15],25,179,'x','dark',32,3)
  const neck = chest('颈部回转台','joint',[0,88,-10])
  cyl(neck,[0,416,0],36,37,'y',undefined,32,2)
  cyl(neck,[0,419,0],40,8,'y','ink',32,1.3)
  cyl(neck,[0,424,0],37,4,'y','steel',32,1)
  const collar = chest('锁骨护圈','steel',[0,48,30])
  loft(collar, [[388,0,27,74,89,11],[395,0,27,94,85,13],[414,0,6,92,83,13]])
  box(collar,[0,407,59],[65,28,6],2,[-.82,0,0],'joint')
  for(const s of [1,-1]) box(collar,[s*34,404,58],[7,28,26],1.5,[0,0,-.55*s])
  const keel = chest('胸前导流板','shade',[-42,10,119])
  loft(keel,[[299,0,60,38,30,6],[304,0,62,47,39,6],[344,0,72,55,60,10],
    [367,0,76,55,74,9],[390,0,54,57,41,5]])
  const well = group(keel,[0,331,96],[.52,0,0])
  box(well,[0,0,0],[33,63,5],2,undefined,'dark')
  for(const y of [-14,14]) {
    box(well,[0,y,2],[27,24,4],1.8)
    box(well,[0,y+10,4],[22,2,1],.2,undefined,'dark')
  }
  for (const x of [-15,15]) bolt(keel,[x,372,105],1.3,'z','steel')
  for (const s of [1,-1]) {
    const side = s>0?'左':'右'
    const panel = mirrored(chest(side+'胸舷甲','shade',[s*120,38,22]),s)
    loft(panel,[[336,47,10,49,118,7],[342,50,11,56,136,9],
      [369,50,16,56,149,9],[388,49,7,54,139,8],[413,55,-5,42,105,7]])
    // 甲片顶部向颈圈收拢，通水口嵌在倾斜的胸部平面上。
    const rim = group(panel,[50,395,70],[-.89,.095,.08])
    box(rim,[0,-1,0],[48,39,6],2.6)
    box(rim,[11,7,3],[7,17,2],.8,undefined,'dark')
    box(rim,[11,7,4],[4,13,1.4],.6,undefined,'steel')
    box(rim,[3,-15,3],[28,1.2,.8],.2,undefined,'dark')
    const grille = mirrored(chest(side+'进水格栅','orange',[s*128,-30,110]),s)
    const intake = group(grille,[50,361,92],[.26,.105,.10])
    box(intake,[0,0,-5],[48,37,19],5,undefined,'dark')
    box(intake,[0,0,3],[43,31,9],3)
    box(intake,[0,0,7],[36,23,2.5],1.2,undefined,'joint')
    for(const y of [-7,0,7]) box(intake,[0,y,8.6],[34,3.9,5],1,[.32,0,0])
    const rib = mirrored(chest(side+'腹侧护壳','joint',[s*108,-53,-23]),s)
    loft(rib,[[316,42,26,31,84,6],[321,43,27,37,97,7],
      [341,45,28,39,101,7],[348,44,24,36,95,6]])
    bolt(rib,[55,331,78],2.2,'z','steel')
    box(rib,[45,327,76],[19,2,3],.4,[0,0,.1],'ink')
  }
  waist(piece)
}

function waist(piece) {
  const hip = (...args) => piece('waist', ...args)
  const belt = hip('腰部旋轴','joint',[0,-51,0])
  cyl(belt,[0,306,1],58,33,'y',undefined,12,2)
  cyl(belt,[0,297,1],62,6,'y','ink',16,1)
  const pelvis = hip('骨盆承架','dark',[0,-106,-10])
  box(pelvis,[0,266,3],[137,60,103],15)
  box(pelvis,[0,274,57],[106,39,38],9,undefined,'joint')
  cyl(pelvis,[0,247,0],27,149,'x','joint',24,3)
  const buckle = hip('前腰中甲','white',[0,-113,92])
  loft(buckle,[[211,0,68,32,30,4],[215,0,68,38,36,5],[278,0,58,38,42,5],[298,0,54,36,38,4]])
  box(buckle,[0,259,82],[30,2,2],.4,undefined,'joint')
  box(buckle,[0,259,83],[14,6,3],.6,undefined,'steel')
  box(buckle,[0,220,86],[25,27,10],2,undefined,'joint')
  box(buckle,[0,282,78],[27,23,6],2,[-.23,0,0],'dark')
  poly(buckle,[[-11,288],[0,283],[11,288],[0,279]],82,3,.6,'orange')
  const back = hip('尾椎护块','white',[0,-136,-111])
  box(back,[0,256,-60],[35,89,28],4,[.07,0,0])
  for(const y of [220,278]) box(back,[0,y,-76+(y-256)*.07],[28,24,5],1.4,[.07,0,0])
  for(const s of [1,-1]) {
    const side = s>0?'左':'右'
    const apron = mirrored(hip(side+'前裙甲','white',[s*66,-135,75]),s)
    const plane = (x,y)=>100-.32*(y-245)-.31*(x-48)
    plate(apron,[[22,292],[61,298],[84,236],[33,204],[23,213]],plane,33,3.2)
    plate(apron,[[45,237],[64,247],[70,233],[48,220]],(x,y)=>plane(x,y)+1,3,.6,'steel')
    plate(apron,[[46,236],[63,245],[68,233],[49,222]],(x,y)=>plane(x,y)+2,3,.6)
    for(const [x,y] of [[36,222],[72,245]]) bolt(apron,[x,y,plane(x,y)],1.9,'z','steel')
    const catchPlate = mirrored(hip(side+'裙甲锁盖','white',[s*72,-73,65]),s)
    const cap = group(catchPlate,[42,280,92],[.31,.27,.07])
    poly(cap,[[-20,17],[16,17],[20,-4],[10,-14],[-13,-17],[-20,-12]],0,12,1.7,'joint')
    poly(cap,[[-19,17],[16,17],[19,-4],[10,-12],[-13,-15],[-19,-10]],6,10,1.7)
    bolt(cap,[9,10,11],2,'z','steel')
    box(cap,[-10,10,11],[6,1.8,1],.3,undefined,'steel')
    const skirt = mirrored(hip(side+'髋侧挡板','white',[s*138,-116,0]),s)
    const flare = group(skirt,[85,267,-1],[0,0,.36])
    box(flare,[0,0,0],[18,75,91],6)
    sidePlate(flare,[[-42,30],[42,30],[42,-28],[30,-36],[-30,-36],[-42,-26]],9,6,2)
    sidePlate(flare,[[-25,25],[27,25],[27,18],[-25,18]],12,2,1,'steel')
    for(const z of [-30,30]) bolt(flare,[12,-23,z],2.5,'x','steel')
    const rear = mirrored(hip(side+'后裙甲','white',[s*77,-146,-86]),s)
    const aft = group(rear)
    aft.scale.z=-1
    const surface = (x,y)=>65-.28*(x-35)-.22*(y-254)
    plate(aft,[[22,297],[58,297],[84,234],[33,204],[22,217]],surface,20,3)
    plate(aft,[[24,297],[57,296],[61,276],[52,267],[32,264],[25,270]],
      (x,y)=>surface(x,y)+5,10,1.8)
    for(const [x,y] of [[46,290],[32,271]]) bolt(aft,[x,y,surface(x,y)+5],1.7,'z','steel')
    box(aft,[34,225,72],[2,10,2],.3,undefined,'joint')
  }
}
