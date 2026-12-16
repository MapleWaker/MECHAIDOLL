import {X,Y,Z,NZ,sides,box,bevel,face,hull,cut,cyl,ring,bolt,axial} from './solid.mjs'

import {shoe as cam,mirror} from './cam.js'

export function legs(kit){
  for(const s of sides){
    const l=s>0?'G':'H',out=[s,0,0],x=s*20.3
    const thigh=kit.parts.get(l+'02.T'),shin=kit.parts.get(l+'02'),foot=kit.parts.get(l+'09')
    const upper=kit.part(l+'01',thigh,out,{fit:'外包 U 形甲',guide:'让大腿甲两侧折边包住股梁，从髋外侧推入上下定位槽。'})
    upper.travel=10.58
    upper.exit=Z
    upper.put(axial([20.25*s,51.96,0],out,10.28,11.21,2.24,.56))
    for(const t of sides){
      upper.put(face([[8.81,57.79],[20.31,57.2],[21.24,47.55],[18.33,45.94],[11.43,46.53]]
        .map(([u,y])=>[s*u,y]),3.28*t,6.54*t,.68))
    }
    // Mould the sliding pad into the front return. Its curved nose is a
    // bearing surface. The narrow stem keeps the outer edges clear of D05/D08.
    const centre=mirror(cam.center,s)
    upper.put(bevel([centre[0],centre[1],7.67],cam.width,4.6,3.43,.28),'ivory')
    upper.put(cyl(centre,X,cam.radius,cam.width,cam.facets),'liner')
    upper.put(bolt([21.37*s,55.07,.5],out,.67),'steel')
    kit.keys(upper,[[s*18.75,48.98,0],[s*18.75,54.48,0]],{w:2,h:2.27,reach:1.25})
    const knee=kit.part(l+'03',shin,Z,{fit:'膝托定位座',guide:'膝盖内座对正胫梁上端的膝托，正向压入后随小腿转动。'})
    shin.put(bevel([s*16.2,40.55,3.44],4.54,5.25,3.3,.41),'gun')
    knee.put(face([[12.19,46.6],[19.2,46.13],[22.55,42.15],[22.05,37.05],[19.45,33.41],[12,34.1],[10.14,39.98]]
      .map(([u,y])=>[s*u,y]),6.96,10.28,1.23,s*.3,-.21))
    knee.put(bevel([s*16.15,45.45,7.98],4.56,2.57,2.74,.32),'ivory')
    kit.keys(knee,[[s*16.2,40.65,5.09]],{w:2.4,h:2.8,depth:1.75,reach:2.72})
    const bumper=kit.part(l+'04',knee,Z,{finish:'liner',travel:8})
    bumper.put(face([[12.82,39.13],[20.27,38.83],[19.96,32.04],[13.64,32.45]].map(([u,y])=>[s*u,y]),10.43,12.07,.5))
    kit.keys(bumper,[[s*16.39,37.03,10.28]],{w:3.42,h:1.27,reach:.75,depth:1.31})
    for(const t of sides){
      const front=t>0
      const guard=kit.part(l+(front?'06':'05'),shin,[0,0,t],{fit:'胫梁双槽'})
      const pts=(front?[[12.13,32.65],[23.49,32.84],[24.37,31.41],[27.57,21.45],[26.17,19.38],[13.82,19.47],[11.94,28.13]]:
        [[12.11,35.87],[23.83,35.67],[27.08,28.38],[25.46,19.78],[14.52,20.03],[10.9,30.11]]).map(([u,y])=>[u*s,y])
      guard.put(face(pts,t*3.74,t*(front?8.81:7.84),1.22,s*.19,-.22))
      for(const b of sides)guard.put(bevel([(18.25+5.59*b)*s,28.93,t*2.53],1.26,12.35,4.76,.27),'ivory')
      if(front){
        // The narrow side return and the centre ridge are folded from the same cover.
        guard.put(hull([[12.88,31.2,8.27],[21.55,31.51,8.2],[24.43,20.27,8.22],[15.1,20.11,8.25],
          [16.62,31.84,9.37],[17.95,20.03,9.65],[19.55,20.03,9.62]].map(([u,y,z])=>[s*u,y,z])))
      }else{
        for(const j of [0,1,2])guard.bore(bevel([18.17*s,30.31+1.38*j,-7.78],6.79,.72,1.92,.16),'iron')
      }
      guard.put(bolt([23.06*s,27.12,(front?8.81:-7.84)],[0,0,t],.58),'steel')
      kit.keys(guard,[[s*15.12,29.62,t*2.8],[s*21.38,29.62,t*2.8]],{w:1.56,h:3.24,reach:1.67})
    }
    const cap=kit.part(l+'14',kit.parts.get(l+'07.P'),out,{finish:'steel',fit:'六角轴帽',guide:'将内侧六角键嵌进踝销的外端凹座，内侧磁环贴住钢销肩。拆销前先取下端盖。'})
    const end=x+s*5.54
    cap.put(cyl([end+s*.45,17,0],X,2.47,.9))
    cap.put(cyl([end-s*.2,17,0],X,.80,.54,6),'iron')
    const keeper=ring([end+s*.13,17,0],X,1.77,1.02,.26)
    cap.bore(keeper,'iron').put(keeper,'magnet')
    cap.put(cyl([end+s*.97,17,0],X,1.34,.32,12),'gun')
    cap.bore(cyl([end+s*1.14,17,0],X,.75,.35,6),'liner')
    cap.sites.push({type:'hex',at:[end,17,0],r:.80,depth:.47,side:.1112,end:.18})
    cap.put(cyl([end+.45*s,17,0],X,2.99,.43,12),'steel')
    const heel=kit.part(l+'11',foot,NZ,{fit:'梁尾双槽'})
    heel.put(bevel([x,7.65,-11.72],16.97,7.24,4.67,.76))
    heel.put(bevel([x,7.06,-14.03],9.74,3.48,.9,.37),'gun')
    heel.put(bevel([x,7.06,-14.51],6.49,.89,.43,.18),'steel')
    kit.keys(heel,[[x-5.1,6.66,-9.1],[x+5.1,6.66,-9.1]],{reach:1.27,w:1.51,h:2})
    foot.put(bevel([x,9.81,4.56],13.8,2.6,3.68,.38))
    const shoe=kit.part(l+'10',foot,Y,{fit:'前掌止口',guide:'让两道槽让开足梁。脚背的前舌压入前掌，再跨装踝护板。'})
    shoe.travel=9
    shoe.exit=Z
    const arch=hull([[4.49,6.77,8.95],[4.49,16.52,9.31],[6.21,17.01,8.49],[8,15.62,7.72],[8,13.83,7.74],[11.78,7.58,6.28],[11.78,6.77,6.01]]
      .flatMap(([y,z,u])=>[[x+u,y,z],[x-u,y,z]]))
    shoe.put(cut(arch,box([x,9.5,15.97],7.01,3,5.14),...sides.map(j=>box([x+j*5.1,6.37,8.76],3.78,5.93,8.76))))
    shoe.put(bevel([x,9.29,10.12],6.13,2.69,5.47,.26),'iron')
    shoe.put(bevel([x,10.38,8.99],6.18,.58,4.19,.21),'liner')
    kit.keys(shoe,[[x-2,4.14,14.85],[x+2,4.14,14.85]],{w:1.88,h:1.36,reach:1.17})
    const badge=kit.part(l+'12',shoe,Y,{finish:'orange',travel:6})
    badge.exit=Z
    badge.put(bevel([x,8.36,14.96],6.48,.72,2.67,.18))
    badge.put(hull([[8.12,16.03],[8.72,15.97],[7.42,17.32],[7.14,16.92]].flatMap(([y,z])=>[[x-3.13,y,z],[x+3.13,y,z]])))
    kit.keys(badge,[[x,8,14.82]],{w:3.85,h:.8,lip:.24,reach:.4,depth:1.08})
    const guard=kit.part(l+'13',foot,Y,{fit:'跨梁双脚',guide:'跨过脚背甲，两个支脚分别落入足梁前肩。留出踝销两端。'}).after(shoe)
    guard.travel=7.6
    guard.exit=Z
    guard.put(hull([[12.42,5.51,9.67],[12.42,11.11,10.54],[13.64,11.37,10.15],[17.19,8.36,7.63],[17.19,5.51,7.73]]
      .flatMap(([y,z,u])=>[[x+u,y,z],[x-u,y,z]])))
    for(const j of sides){
      guard.put(bevel([x+j*5.54,13.29,5.42],2.23,2.67,2.46,.42),'ivory')
      guard.put(bolt([x+j*8,13.36,11.32],Z,.41),'steel')
    }
    for(const t of sides){
      guard.put(hull([[6.65,12.89,6],[8.38,15.39,5.22],[10.14,13.35,8.48],[9.58,12.53,11.02],[8.67,9.64,10.74],[7.44,10.51,8.57],[7.49,10.78,5.38]]
        .map(([u,y,z])=>[x+t*u,y,z])),'ivory')
    }
    kit.keys(guard,[[x-5.35,11.11,5.18],[x+5.35,11.11,5.18]],{reach:1.5,w:1.36,h:1.45})
  }
}
