import {part,box,poly,cyl,loft,group,ring,bolt,mark,modules} from './kit.js'

const rad=Math.PI/180
const origin=[0,0,0], faceOut=[0,Math.PI/2,0]
const scaled=(xy,scale)=>xy.map(([x,y])=>[x*scale,y*scale])

// Position each part in its own frame so mirrored parts keep independent finishes.
export function arms(){
  for(const sign of [1,-1]){
    const arm=sign>0?'armL':'armR',code=modules[arm][0]
    function component(label,key,dx,dy,dz,design,position,rotation){
      const p=part(arm,label,key,[sign*dx,dy,dz],design)
      if(sign<0)p.scale.x=-1
      return group(p,position,rotation)
    }
    function pauldron(...args){
      return component(...args,[33.33,93.73,-4.28],[0,0,11.5*rad])
    }
    function forearm(...args){
      return component(...args,[39.6,65.35,-3.96],[-20*rad,0,15*rad])
    }
    function hand(...args){
      return component(...args,[41.07,49.05,1.25],[-18*rad,-9*rad,8*rad])
    }

    // Shoulder clevis and pivot. The transverse shaft seats inside the chest.
    let p=component('肩部转轴','joint',31,18,0,{material:'steel',mount:'B02',purpose:'连接胸架和上臂并支撑肩甲',curve:'横轴和前后轴分别配合两处轴孔'},[21,86,0])
    cyl(p,[3,0,0],3.3,12,'x',undefined,20,.24)
    cyl(p,[1.4,0,0],4.12,2.4,'x','dark',20,.2)
    ring(p,[2.73,0,0],3.76,3.25,.44,'x','steel',24)
    box(p,[8.63,2.48,-2.9],[9.6,10.5,10.7],2.6)
    cyl(p,[9.46,2.35,-3.04],5.31,12.4,'z',undefined,20,.42)
    cyl(p,[9.46,2.35,-3.04],3.68,12.88,'z','dark',20,.26)
    cyl(p,[9.46,2.35,-3.04],2.46,13.25,'z','steel',12,.13)

    // The outer shoulder is a wedge with one broad recessed intake.
    p=pauldron('肩甲内框','dark',49,23,0,{material:'frame',mount:code+'01',purpose:'围绕肩轴支撑顶盖与前后板'})
    const core=[[-11.48,-7.2],[-8.55,-9.6],[6.85,-8.36],[12.84,4.27],[9.3,9.15],[-6.5,9.42],[-9.91,6.55]]
    poly(p,core,0,14.14,.48)
    for(const s of [-1,1]){
      poly(p,scaled(core,.945),s*7.08,.66,.14,'joint')
      cyl(p,[-1.5,.3,s*7.6],3.24,1.88,'z','joint',16,.35)
    }
    let rib=group(p,[9.85,-2.05,0],[0,0,-25.4*rad])
    let side=group(rib,origin,faceOut)
    box(side,[0,-.18,-.23],[13.32,13.68,1.3],.35,origin,'joint')
    box(side,[0,-2.11,.36],[10.39,8.75,1.08],.4)
    box(side,[0,3.86,.36],[11.6,6.19,2.01],.56,origin,'dark')
    box(side,[0,3.93,1.39],[10.15,4.32,.53],.23,origin,'joint')
    box(side,[0,3.92,1.63],[9.21,3.13,.24],.11,origin,'ink')
    box(side,[0,3.88,1.79],[8.55,.37,.24],.07,origin,'dark')
    for(const s of [-1,1]){
      box(side,[s*5.91,-2.29,.46],[1.27,7.88,1.11],.21)
    }
    p=pauldron('肩甲顶盖','white',49,32,0,{material:'armor',mount:code+'02',purpose:'盖住肩架顶面与两侧板上缘'})
    const crown=[[-10.11,6.08],[-6.81,10.09],[9.56,9.83],[13.46,4.68],[12.48,3.29],[8.49,8.04],[-6,8.27],[-9,4.81]]
    poly(p,crown,0,14.12,.29)
    for(const s of [-1,1]){
      box(p,[1.31,9.97,s*5.68],[15.29,.055,.13],.015,[0,0,-.016],'shade')
    }
    const plate=[[-11.41,-7.02],[-8.51,-9.12],[7.13,-8.14],[13.37,4.34],[9.69,9.89],[-6.78,10.15],[-10.12,6.76]]
    for(const s of [1,-1]){
      p=pauldron(s===1?'肩甲前板':'肩甲后板','white',49,23,s*14,{material:'armor',mount:code+'02',purpose:s===1?'遮挡肩架前侧':'遮挡肩架后侧'})
      poly(p,plate,s*9.08,4.06,1.14)
      const face=group(p,[0,0,s*11.11],[0,s===1?0:Math.PI,0])
      if(sign===1 && s===1)mark(face,'07',[-1.12,1.04,.022],6.97)
      for(const [x,y,a,w] of [[8.08,5.1,.62,1.78],[4.65,-4.11,-.8,2.21],[-6.51,-4.62,1.13,2.15]]){
        const tab=group(face,[s*x,y,.02],[0,0,a*s])
        box(tab,origin,[w,.85,.11],.04,origin,'steel')
        box(tab,[0,.03,.069],[w-.29,.54,.06],.024,origin,'shade')
      }
    }

    // A two-stage swivel hides inside the upper arm's flared white shell.
    p=component('上臂装甲','white',49,12,0,{material:'armor',mount:code+'01',purpose:'保护肩轴至肘铰链之间的连杆'},[33.02,81.19,-5.28],[.105,0,16*rad])
    cyl(p,[0,5.87,0],5.24,5.69,'y','joint',16,.42)
    ring(p,[0,4.98,0],5.98,5.15,1.57,'y','dark',16)
    loft(p,[
      [-6.11,0,0,10.81,10.9,1.9],
      [-4.83,0,0,12.26,12.52,2.2],
      [3.61,0,0,12.58,12.65,2.3],
      [4.25,0,0,11.74,11.91,2.1]
    ])
    for(const s of [-1,1]){
      box(p,[0,-4.29,s*5.83],[7.46,4.77,1.31],.31,origin,'ink')
      box(p,[0,-3.79,s*6.48],[5.88,2.39,.57],.19,origin,'dark')
    }
    p=component('肘部铰链','joint',49,3,0,{material:'steel',mount:code+'06',purpose:'连接上臂与前臂并允许屈肘',curve:'铰链套筒绕肘轴转动'},[35.7,73.82,-6.23],[0,0,15*rad])
    box(p,[0,.29,-.22],[7.03,10.73,12.58],1.38)
    cyl(p,origin,5.15,9.25,'x',undefined,16,.5)
    cyl(p,origin,3.78,9.83,'x','dark',16,.36)
    cyl(p,origin,2.72,10.41,'x','ink',12,.25)
    cyl(p,origin,1.64,10.72,'x','steel',8,.14)
    for(const s of [-1,1]){
      const hinge=group(p,[0,.17,s*6.52],[0,s===1?0:Math.PI,0])
      box(hinge,origin,[6.51,8.71,1.62],.56)
      box(hinge,[0,.77,.72],[4.85,5.7,.71],.23,origin,'dark')
      box(hinge,[0,-2.98,.64],[4.86,1.13,.61],.22)
    }

    p=forearm('前臂装甲','white',49,-9,0,{material:'armor',mount:code+'07',purpose:'包覆前臂并承托腕部护环'})
    loft(p,[
      [-6.02,-.87,-.42,12.58,13.33,2.04],
      [-1.47,-.87,-.29,13.92,14.31,2.32],
      [5.26,-.98,-.26,13.38,14.16,2.51],
      [8.27,-1.04,.08,12.34,13.17,2.64],
      [9.55,-.99,.14,10.18,11.39,2.35]
    ])
    for(const s of [-1,1]){
      box(p,[-1.15,7.55,s*5.79],[7.28,5.36,2.35],.61,origin,'joint')
    }
    box(p,[4.66,1.7,-.28],[2.55,9.76,12.11],.72,origin,'joint')
    for(const s of [-1,1]){
      box(p,[-7.59,.2,s*2.68],[.22,3.88,.27],.045,[0,0,-.02],'shade')
    }
    p=forearm('前臂外护板','orange',62,-7,0,{material:'enamel',mount:code+'08',purpose:'加强前臂外侧的防护'})
    loft(p,[
      [-5.09,6.31,-.71,4.6,15.0,2.14],
      [-3.21,6.56,-.73,5.2,16.52,2.12],
      [4.84,6.42,-.55,4.78,15.87,1.97],
      [10.94,6.03,-.55,3.87,12.81,1.72],
      [12.23,6.04,-.61,2.94,10.41,1.35],
      [12.63,6.04,-.6,1.56,9.67,.64]
    ])
    side=group(p,[8.92,0,-.23],[0,Math.PI/2,.063])
    box(side,[.3,-.27,.02],[4.32,5.84,.51],.24,origin,'joint')
    box(side,[.3,-.3,.28],[3.54,5.08,.45],.17,origin,'dark')
    box(side,[.3,-.3,.47],[2.92,4.09,.14],.05,origin,'joint')
    for(const s of [-1,1]){
      box(side,[s*3.77,6.28,-.35],[.46,2.37,.2],.08,origin,'joint')
    }

    p=forearm('腕部护环','orange',49,-19,0,{material:'enamel',mount:code+'08',purpose:'护住腕轴与前臂的接缝'})
    loft(p,[
      [-10.21,.46,-.75,14.79,15.37,2.48],
      [-9.13,.46,-.75,16.89,17.28,2.86],
      [-3.29,.41,-.63,17.8,17.5,2.88],
      [-2.58,.41,-.63,16.67,16.62,2.49]
    ])
    box(p,[.11,-10.32,-.61],[13.74,1.46,14.19],.65,origin,'joint')
    cyl(p,[.02,-11.25,-.45],5.58,2.13,'y','ink',12,.25)
    cyl(p,[.02,-11.83,-.45],4.71,2.24,'y','dark',12,.21)
    box(p,[9.13,-5.89,-.51],[.13,5.7,.115],.03,[0,0,-.069],'joint')

    p=hand('掌部骨架','joint',49,-30,0,{material:'frame',mount:code+'10',purpose:'连接腕轴并支撑各指根部'})
    cyl(p,[.32,5.52,0],4.28,4.5,'y','joint',12,.27)
    box(p,[.84,.26,.06],[8.86,10.57,11.92],1.91)
    box(p,[.36,-3.55,0],[8.39,5.02,12.04],1.18,origin,'ink')
    box(p,[1.42,1.4,4.76],[5.01,6.44,4.56],1.28,origin,'dark')

    // Each finger has a separate proximal block, chamfered knuckle and curled tip.
    p=hand('指节组件','joint',40,-31,8,{material:'polymer',mount:code+'11',purpose:'通过拇指与四指对握夹持物体'})
    for(let i=0;i<4;i++){
      const z=4.68-3.12*i
      const dy=[-.12,-.29,.05,.57][i]
      const f=group(p,[.27,dy,z])
      f.digit=i+1
      box(f,[-.4,-5.14,0],[6.52,4.09,3.01],.83,[0,0,.25])
      box(f,[-4.19,-3.09,0],[3.53,4.74,2.95],.73,[0,0,.84])
      box(f,[-4.76,-.21,0],[3.31,3.16,2.9],.69,[0,0,-.45])
      box(f,[-1.41,-6.98,0],[3.26,.24,2.13],.085,[0,0,.25],'dark')
    }
    const thumb=group(p,[-3.26,2.31,5.65],[0,0,.27])
    thumb.digit=0
    box(thumb,[.37,.62,0],[5.9,4.13,4.18],.89)
    box(thumb,[-2.68,-1.12,.14],[3.45,4.07,3.84],.78,[0,0,.36])
    box(thumb,[-2.27,-3.99,.05],[3.39,3.43,3.82],.69,[0,0,-.29])
    cyl(thumb,[-2.57,-1.22,2.04],.74,.21,'z','dark',10,.05)

    p=hand('手背护甲','white',60,-30,0,{material:'armor',mount:code+'11',purpose:'保护掌骨外侧并留出指节活动空间'})
    side=group(p,[4.55,-.18,.04],faceOut)
    const guard=[[-6.3,3.86],[-5.04,5.54],[4.89,5.54],[6.45,4.02],[6.92,-3.86],[5.13,-5.25],[-5.21,-5.25],[-6.68,-3.81]]
    poly(side,scaled(guard,1.03),-.33,2.32,.47,'ink')
    poly(side,guard,.68,3.36,.78)
    for(const s of [-1,1]){
      box(side,[s*4.06,-3.13,2.39],[.26,1.37,.09],.03,origin,'shade')
    }
    bolt(side,[0,3.64,2.31],.48,'z','shade')
  }
}
