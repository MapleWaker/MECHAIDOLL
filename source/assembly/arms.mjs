import {Z,NY,sides,box,cut,union,bevel,bolt,face,prism,hull,loft,rake,cyl,Y} from './solid.mjs'

const mirroredCap=s=>[[24.44,103.06],[25.41,105.18],[35.69,106.46],[39.63,106.4],[40.71,104.8],[32.12,104.21]].map(([x,y])=>[x*s,y])
function shoulder(kit,a,s){
  const x=32*s,carrier=kit.parts.get(a+'02')
  for(const t of sides){
    const id=a+(t>0?'04':'05')
    const p=kit.part(id,carrier,[0,0,t],{guide:'将定位脚推入肩托止口，再用顶盖压住前后板上缘。'})
    const pts=[[22.55,102.82],[36.32,106.31],[43.25,104.6],[42.33,95.97],[37.82,94.94],[25.49,92.47],[22.74,95.15]]
    p.put(face(pts.map(([u,v])=>[u*s,v]),t*7.28,t*11.62,.8,.52*s,-.23))
    const housing=face([[37.54,104.52],[43.09,103.42],[42.82,96.25],[36.19,94.91]].map(([u,v])=>[u*s,v]),t*9.15,t*12.04,.43,.28*s)
    p.put(housing,'gun')
    for(const j of [0,1]){
      const z=t*12.06
      p.bore(bevel([s*(40.32-j*.14),101.76-2.39*j,z],4.37,1.16,3.57,.21),'liner')
    }
    p.put(bolt([26.96*s,95.16,t*11.62],[0,0,t],.81),'steel')
    p.put(bolt([34.73*s,95.99,t*11.62],[0,0,t],.51),'steel')

    // Return along the outside of the carrier, split at the shoulder mid-plane.
    p.put(hull([[40.71,105.41,8.3],[42.36,104.14,9.58],[42.33,96.78,9.51],[40.62,96.28,8.24],
      [40.63,105.59,t>0?-3.86:.45],[42.24,104.48,t>0?-3.86:.45],[42.21,98.16,t>0?-3.86:.45],[40.62,97.42,t>0?-3.86:.45]]
      .map(([u,v,z])=>[u*s,v,t*z])),'gun')
    p.put(face(mirroredCap(s),t*7.91,t*10.74,.51),'ivory')
    if(t>0&&s>0){
      // Inlaid 01. It shares the arm's material groups and stays with the front shell.
      const zero=cut(bevel([28.67,100.07,11.58],4.27,6.11,.27,.58),bevel([28.67,100.07,11.58],1.83,4.13,1,.32))
      const one=prism([[31.35,102.04],[33.08,103.12],[34.17,103.12],[34.17,98.04],[35.57,98.04],[35.57,97.02],
        [31.35,97.02],[31.35,98.04],[32.77,98.04],[32.77,101.6],[31.35,100.78]],11.58,.27)
      p.put(union(zero,one).translate([-31,-100,0]).rotate([0,0,10]).translate([31,100,0]),'blue')
    }
    if(t>0){
      // Relief plane follows the 45° shoulder sweep. Leave the pivot fixed.
      p.solid=p.solid.translate([0,0,4.26])
      const relief=hull([[88,4],[88,19.6],[103.6,4]].flatMap(([v,w])=>[[s*28.1,v,w],[s*39.83,v,w]]))
      p.bore(relief,'ivory')
      for(const j of sides)carrier.put(bevel([x+j*6.65,102.33,8.64],3.23,6.38,4.8,.56),'gun')
      carrier.bore(box([x+s*6.65,96.51,6.13],3.96,4.42,6.5))
    }
    const land=t>0?11.04:-6.75
    kit.keys(p,[[x+s*6.65,101.39,land],[x-s*6.65,101.39,land]],{w:1.46,h:1.85,depth:1.81,reach:1.35})
    if(t<0){
      for(const j of [0,1,2])p.bore(bevel([30*s,98.3+j*1.38,-11.57],6.6,.59,1.46,.15),'shade')
    }
  }
  const roof=kit.part(a+'03',carrier,Z,{fit:'双 T 轨滑盖',travel:24,guide:'对准两条顶轨，推至后挡肩，底部磁吸片对齐。拆卸时先抽顶盖。'}).after(a+'04',a+'05')
  roof.put(hull([[23.68,106.75,9.76],[25.97,108.77,8.35],[35.95,111.14,6.65],[40.6,110.21,7.21],[43.39,106.75,9.25]]
    .flatMap(([u,v,z])=>[[u*s,v,z+4.4],[u*s,v,-z]])))
  for(const t of sides){
    const u=x+t*3.25
    roof.bore(box([u,107.14,-2.83],2.08,1.78,17.97),'iron')
    roof.bore(box([u,107.67,-2.83],2.64,.72,17.97),'iron')
    const magnet=cyl([x,106.5,t*3],Y,.95,.5)
    const keeper=cyl([x,107,t*3],Y,.95,.5)
    carrier.bore(magnet,'iron').put(magnet,'magnet')
    roof.bore(keeper,'iron').put(keeper,'steel')
    roof.sites.push({type:'rail',at:[u,107.67,0],w:2.46,h:.54,depth:12,side:.09,catchAt:[x,106.75,t*3]})
  }
}

export function arms(kit){
  for(const s of sides){
    const a=s>0?'E':'F',out=[s,0,0]
    shoulder(kit,a,s)
    const upper=kit.parts.get(a+'01.U'),fore=kit.parts.get(a+'07'),hand=kit.parts.get(a+'11')
    const cap=kit.part(a+'06',upper,Z,{fit:'双榫 U 形壳',guide:'两只内脚对准上臂孔梁的长槽，向后压至两肩贴合。保持上下轴眼外露。'})
    const x=s*34,y=88.78
    cap.put(loft([[[x,y,3.05],10.38,9.6,.82],[[x,y,5.01],10.81,9.6,.88],[[x,y,6.44],7.55,8.03,.44]]))
    for(const t of sides){
      cap.put(bevel([x+t*4.72,y,.94],1.18,8.38,5.27,.23))
    }
    cap.put(bevel([x-s*3.59,y+2.73,6.03],.72,1.19,.75,.16),'ivory')
    cap.solid=rake(cap.solid,y,-s*.184)
    kit.keys(cap,[[x-2.68,y,2.8],[x+2.68,y,2.8]],{w:1.26,h:3.34,depth:1.52,reach:.89,lip:.28,shade:'iron'})
    const sleeve=kit.part(a+'08',fore,Z,{fit:'前臂双榫',guide:'两侧定位榫压入前臂梁，外侧开口留给橙色导轨。'})
    sleeve.put(face([[32.24,73.75],[33.41,74.61],[43.44,75.02],[45.21,73.59],[45.58,65.97],[34.03,65.87],[32.79,66.88]].map(([u,v])=>[u*s,v]),3.12,7.48,1.14,s*.14,-.13))
    sleeve.put(bevel([37.54*s,73.75,5.37],6.79,1.12,3.06,.23),'ivory')
    sleeve.put(bevel([s*33.42,69.94,.71],1.22,8.32,6.33,.22))
    sleeve.put(bolt([s*34.68,67.06,7.48],Z,.46),'steel')
    // Planar setback at the inside of the folded elbow.
    sleeve.bore(hull([[72.55,7.64],[75.21,4.33],[77.3,4.33],[77.3,9.85],[72.55,9.85]]
      .flatMap(([y,z])=>[[s*31.2,y,z],[s*45.75,y,z]])),'ivory')
    kit.keys(sleeve,[[s*35.35,69.86,2.8],[s*40.65,69.86,2.8]],{w:1.19,h:3.44,reach:.99,depth:1.43})
    const guard=kit.part(a+'09',fore,NY,{finish:'orange',fit:'T 形滑轨',travel:10.7,guide:'从腕端套入 T 形轨，沿前臂上推至封闭端。装好腕扣后不能向下退出。'})
    guard.exit=out
    fore.put(bevel([43.55*s,70.14,0],4.03,8.3,5.6,.32))
    fore.put(union(box([46.07*s,70.51,0],1.65,7.27,1.74),bevel([46.91*s,70.51,0],.9,7.27,3.34,.16)),'steel')
    const cheek=hull([[45.81,65.86,4.92],[45.81,74.47,4.26],[46.41,76.99,2.86],[48.02,76.79,2.73],[49.49,72.35,4.1],[50.56,67.63,4.54],[49.68,65.86,5.31]]
      .flatMap(([u,v,d])=>[[s*u,v,d],[s*u,v,-d]]))
    guard.put(cut(cheek,box([46*s,72.875,0],1.75,12,1.96),box([46.91*s,72.875,0],1.12,12,3.56)))
    guard.bore(bevel([49.62*s,70.17,1.27],1.68,3.87,.85,.16),'amber')
    guard.bore(bevel([49.62*s,70.17,-.58],1.68,3.87,.85,.16),'amber')
    guard.sites.push({type:'rail',at:[46.91*s,70.51,0],w:.9,h:3.34,depth:7.27,side:.11})
    const cuff=kit.part(a+'10',fore,Z,{finish:'orange',guide:'推入腕轴前座。外端止挡封住侧甲的退轨方向。'}).after(guard)
    cuff.put(face([[33.15,63.94],[49.64,65.54],[50.52,64.66],[50.44,62.23],[49.39,61.63],[34.94,60.65],[32.82,62.12]].map(([u,v])=>[u*s,v]),3.8,7.92,.68))
    for(const u of [36.35,43.65])cuff.put(bevel([u*s,64.15,4.37],2.61,2.67,2.14,.27))
    cuff.put(bevel([48.55*s,64.53,.69],1.96,2.02,6.23,.33))
    kit.keys(cuff,[[s*36.35,64.74,2.952],[s*43.65,64.74,2.952]],{w:1.24,h:.83,reach:.9,depth:1.3,lip:.24})
    const palm=kit.part(a+'13',hand,out,{guide:'从手掌外侧对正掌架的两个定位孔，避开指根与腕销。'})
    palm.put(axialPalm(s))
    palm.put(bolt([46.86*s,53.68,1.33],out,.54),'steel')
    kit.keys(palm,[[44.3*s,53,1.79],[44.3*s,53,-1.79]],{w:1.34,h:2.04,reach:.93})
  }
}
function axialPalm(s){
  return loft([[[0,53,44.61],7.38,6.53,.95],[[0,53.1,46.27],7.4,6.74,.87],[[0,53,46.86],6.13,5.73,.55]]).rotate([0,90*s,0])
}
