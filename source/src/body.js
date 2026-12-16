import {part,box,poly,cyl,hull,loft,group,ring,bolt,mark,T,mesh,sections} from './kit.js'
const zero=[0,0,0]
const sideName=s=>s>0?'左':'右'
function mirror(p,s){let g=group(p);g.scale.x=s;return g}
export function body(){
 const torso=(...args)=>part('chest',...args)
 let neck=torso('颈部转轴','joint',[0,14,0],{material:'steel',mount:'B02',purpose:'支撑头部并允许转头',curve:'回转轴与颈部轴套同心'})
 cyl(neck,[0,98.6,0],7.22,10.8,'y',undefined,20,.55)
 cyl(neck,[0,99.8,0],8.2,2.8,'y','steel',20,.27)
 cyl(neck,[0,96.46,0],9,2.4,'y','ink',20,.36)
 let core=torso('胸腔主架','dark',[0,2,-3],{material:'frame',mount:null,purpose:'连接颈轴、双肩、腰部与背包'})
 loft(core,[
  [72.3,0,0,26,16,2],[77.4,0,1.8,36,26,5],[79,0,2.5,42.9,29,5.75],[82.5,0,3.8,44,33,5.55],[89.3,0,2.1,43.5,32,5.8],[96.6,0,-.96,40.55,22,3.7],[98.5,0,-2.06,37.65,17,2.2]
 ])
 let collar=torso('锁骨护甲','white',[0,11,17],{material:'armor',mount:core.idCode,purpose:'保护颈轴两侧的胸架上缘'})
 let panel=torso('胸部中央装甲','white',[0,4,29],{material:'armor',mount:core.idCode,purpose:'封护胸腔前侧中段'})
 loft(panel,[[76.55,0,20.5,10.4,6.4,1.3],[80.52,0,22,14.45,8,1.93],[84.56,0,23,15.5,10.55,1.81],[90.38,0,19.25,17.84,9.9,1.53],[91,0,18.8,16.33,9.3,1.56],[94,0,13.3,19.21,13,2],[94.55,0,12.75,18.5,12,2]])
 let spine=torso('腹部主甲','dark',[0,-3,4],{material:'armor',mount:core.idCode,purpose:'衔接胸架与腰部转台'})
 loft(spine,[[63.6,0,0,28,17,2],[65.6,0,0,33,21,3],[71.4,0,0,32,20,3],[74.74,0,0,36,22,3.15],[79,0,0,34.4,18.7,3.11]])
 poly(spine,[[-8,83.25],[8,83.25],[5.55,65.27],[-5.55,65.27]],13.55,11.4,1.06)
 box(spine,[0,70.66,19.33],[10.98,1.19,1.4],.35,undefined,'joint')
 let lamp=torso('胸部动力舱','orange',[0,-4,47],{material:'enamel',mount:spine.idCode,purpose:'容纳动力模块并标出检修位置'})
 const chestP=[[ -6.8,5.41],[-5.33,7.08],[5.33,7.08],[6.8,5.41],[4.84,-6.55],[3.96,-7.32],[-3.96,-7.32],[-4.84,-6.55]]
 const badge=group(lamp,[0,75.92,23.45],[.504,0,0])
 poly(badge,chestP.map(pt=>pt.map(i=>i*1.16)),-2.7,7.3,.6,'joint')
 poly(badge,chestP.map(pt=>pt.map(i=>i*1.063)),.95,1.2,.31,'ink')
 poly(badge,chestP,1.94,1.7,.56)
 box(badge,[0,5.2,2.86],[6.23,.55,.12],.055,undefined,'shade')
 box(panel,[0,90,24.44],[5.63,.66,.51],.11,[-.57,0,0],'orange')
 for(let s of [-1,1]){
   let c=mirror(collar,s)
   let co=group(c,[9.9,93.56,12],[-.52,.09,-.39])
   box(co,[0,0,0],[2.62,12.72,8.2],.55)
   box(co,[0,-.25,4.17],[1.72,10.8,.4],.18,undefined,'shade')
   let fr=mirror(spine,s)
   poly(fr,[[6.76,77.55],[17.52,79.11],[16.1,71.6],[6,69.46]],11.7,6.55,.75,'joint')
   poly(fr,[[7.68,76.77],[16.88,78.29],[15.28,72.11],[6.97,70.2]],14.8,1.34,.43)
   let pan=torso(sideName(s)+'胸外甲','dark',[s*19,2,7],{material:'armor',mount:core.idCode,purpose:'包覆胸架侧面并承托格栅'})
   let g=mirror(pan,s)
   loft(g,[[74.6,8.91,13.91,4.6,7.74,.72],[77.75,14.7,12.83,13.65,13,2.42],[80.4,14.65,14,14.37,15.45,2.51],[87.15,14.55,14.05,14.4,15.65,3.15],[92.9,14.94,9.11,13.05,10.63,1.7],[97.47,14.89,4,10.21,8.6,1.8],[97.97,14.92,4,9.52,7.7,1.34]])
   let trim=group(g,[14.94,92.34,14.95],[-.88,.05,0])
   box(trim,[0,0,0],[10,.38,1.51],.08,undefined,'joint')
   box(trim,[3.17,1.2,.2],[.33,2.47,1.42],.06,undefined,'joint')
   let vent=torso(sideName(s)+'散热格栅','orange',[s*23,6,28],{material:'steel',mount:pan.idCode,purpose:'引导气流通过胸侧散热口'})
   let l=group(mirror(vent,s),[14.21,82.53,22],[-.048,.13,.195])
   box(l,[0,0,-.93],[12.94,7.64,4.6],.68,undefined,'joint')
   box(l,[0,0,1.45],[11.81,6.56,1.05],.45,undefined,'ink')
   for(let dy of [-1.39,1.39]){
    box(l,[0,dy,2.38],[10.87,2.3,1.33],.32,[.2,0,0])
    box(l,[0,dy+.38,3.04],[10.14,.18,.14],.06,undefined,'shade')
   }
 }
 pack();waist()
}
function pack(){
 const back=(...args)=>part('pack',...args)
 let p=back('背包框体','dark',[0,5,-34],{material:'frame',mount:'B02',purpose:'将背包固定在胸架后方'})
 box(p,[0,85.9,-15.75],[27.2,24.04,12.32],2.24)
 box(p,[0,84.2,-12.2],[31.6,21.56,6.8],1.8,undefined,'joint')
 for(let s of [1,-1]){
  box(p,[s*17.42,87,-13.78],[8.25,20.89,11.08],1.72)
  box(p,[s*17.63,89.69,-19.33],[4.7,8.8,1.48],.68,undefined,'joint')
  box(p,[s*17.63,89.69,-20.02],[3.51,7.54,1.13],.37)
 }
 let x=back('背包检修盖','dark',[0,11,-50],{material:'armor',mount:p.idCode,purpose:'封闭背包后侧的检修口'})
 box(x,[0,85.2,-23.51],[31.44,29.82,11.63],2.31,undefined,'joint')
 const xy=[[-14.94,96.53],[-12.5,99.28],[-5,99.28],[-4.4,96.66],[4.4,96.66],[5,99.28],[12.5,99.28],[14.94,96.53],[14.94,80],[12,74],[4.32,74],[3.57,85.12],[-3.57,85.12],[-4.32,74],[-12,74],[-14.94,80]]
 poly(x,xy,-28.02,6,.65)
 box(x,[0,78.83,-29.57],[6.63,11.37,1],.37,undefined,'dark')
 box(x,[0,80.37,-30.16],[6.53,.27,.35],.13,undefined,'ink')
 for(let s of [1,-1]){
  cyl(x,[s*8.69,91.66,-31.15],4.02,1.61,'z','ink')
  cyl(x,[s*8.69,91.66,-31.99],3.44,1.1,'z','dark')
  box(x,[s*8.69,91.66,-32.54],[.88,6.44,.14],.04,[0,0,-s*.76],'ink')
  bolt(x,[s*11.3,85.86,-31.08],.52,'z','steel')
  let v=back(sideName(s)+'背包风道','joint',[s*17,-7,-59],{material:'frame',mount:x.idCode,purpose:'引导热气从背包下缘排出'})
  let g=group(v,[s*9.32,76.58,-29.7],[-.49,0,0])
  box(g,[0,0,0],[10.5,12.66,9.15],.83)
  box(g,[0,0,-4.31],[9.5,11.4,1.72],.56,undefined,'steel')
  box(g,[0,0,-5.02],[8.16,9.63,1.35],.47,undefined,'ink')
  for(let i=-1;i<=1;i++)box(g,[0,i*2.16,-5.77],[7.3,1.32,1.47],.31,[.18,0,0])
 }
}
function waist(){
 const skirt=(...args)=>part('waist',...args)
 let p=skirt('髋部骨架','joint',[0,-14,0],{material:'frame',mount:'B05',purpose:'承托腰部并连接双腿和裙甲'})
 box(p,[0,59.12,0],[38.51,12.44,20.73],2.14)
 cyl(p,[0,56.41,0],5.98,34.5,'x','dark',26,.72)
 cyl(p,[0,65.2,0],9.87,4.6,'y','ink',24,.77)
 let u=skirt('中央裙甲','white',[0,-18,24],{material:'armor',mount:p.idCode,purpose:'遮护两侧髋轴之间的骨架'})
 loft(u,[[41.84,0,10.6,8.15,13,1.46],[44.37,0,11.88,11.62,14.13,1.66],[57,0,10.5,11.62,16.2,1.65],[65.2,0,9,9.89,14.37,1.7],[65.99,0,9,8.37,13.51,1.4]])
 box(u,[0,45.33,18.44],[9.21,7.77,3.94],1,undefined,'joint')
 box(u,[0,45.32,20.21],[7.84,6.73,1.76],.53,undefined,'dark')
 box(u,[0,56,2],[9.51,14,13.5],1.52,undefined,'joint')
 let latch=skirt('腰扣','orange',[0,-16,36],{material:'enamel',mount:u.idCode,purpose:'盖住中央裙甲上端的锁座'})
 let q=group(latch,[0,61.72,17.53],[-.279,0,0])
 box(q,[0,0,.04],[8.45,7.5,1.9],.72,undefined,'joint')
 box(q,[0,0,.94],[7.21,6.5,1.06],.4)
 for(let s of [1,-1])box(q,[s*1.54,.86,1.51],[3.79,.42,.23],.07,[0,0,s*.51],'shade')
 let back=skirt('后腰护甲','white',[0,-17,-23],{material:'armor',mount:p.idCode,purpose:'封护腰轴后侧'})
 box(back,[0,53.84,-10.95],[11.65,23.83,12.02],1.66)
 box(back,[0,45.8,-17.6],[8.2,6.88,2.03],.56,undefined,'steel')
 box(back,[0,60.81,-17.25],[7.52,7.79,1.9],.59,undefined,'shade')
 box(back,[0,60.8,-18.17],[6.35,6.53,1.1],.43)
 for(let s of [1,-1]){
  for(let f of [1,-1]){
   let plate=skirt(sideName(s)+(f===1?'前':'后')+'裙甲','white',[s*19,-20,f*21],{material:'armor',mount:p.idCode,purpose:f===1?'遮护髋轴前侧并为抬腿让位':'遮护髋轴后侧并为后摆让位'})
   let g=mirror(plate,s)
   if(f===-1)g.scale.z=-1
   let r=group(g,[14.19,54.13,14.03],[-.232,.36,-.083])
   let xy=[[-7.54,10.68],[3.74,10.97],[9.41,-5.45],[-3.14,-12.11],[-7.54,-9.47]]
   poly(r,xy.map(([x,y])=>[x*1.054,y*1.04]),-.68,4,.59,'joint')
   poly(r,xy,1.03,4.24,.7)
   if(f===1)box(r,[-1.6,1.27,-4.77],[9.99,12.53,7.9],1.7,undefined,'joint')
   let tab=[[-6.14,10.32],[2.93,10.47],[4.11,5.26],[-5.55,1.79],[-6.1,2.58]]
   poly(r,tab,3.34,1.3,.38,'steel')
   poly(r,tab.map(([x,y])=>[x*.923,6+(y-6)*.896]),3.88,1.51,.29)
   for(let [x,y] of [[2,8.42],[-3.6,-6.51],[5.97,-1.98]])box(r,[x,y,y>5?4.68:3.17],[.82,1.74,.26],.12,[0,0,.08+x*.097],'steel')
  }
  let side=skirt(sideName(s)+'侧裙甲','white',[s*36,-12,-3],{material:'armor',mount:p.idCode,purpose:'覆盖髋轴外端并为侧抬腿让位'})
  let g=group(mirror(side,s),[23.4,57.28,-1],[0,0,.39])
  box(g,[-1.16,1.11,0],[5.9,16.22,15.66],1.91,undefined,'joint')
  box(g,[.71,0,0],[4.57,20.9,14.5],1.55)
  box(g,[2.75,2.44,0],[1.25,11.4,8.6],.53,undefined,'shade')
  box(g,[3.33,2.44,0],[.91,10.34,7.7],.4)
 }
}
