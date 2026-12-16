import {part,box,poly,cyl,hull,loft,group,ring,bolt,mark,T,mesh,sections} from './kit.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

export function softened(p,geo,k){
  geo.deleteAttribute('normal')
  const g=mergeVertices(geo,.0001)
  g.computeVertexNormals()
  return mesh(p,g,undefined,undefined,k)
}
export function oval(p,rows,k,n=64){
  let path=rows.map(([y,rx,rz,z=0,power=.86])=>Array.from({length:n},(_,i)=>{
    let a=i*2*Math.PI/n,x=Math.sin(a),d=-Math.cos(a)
    return [rx*Math.sign(x)*Math.pow(Math.abs(x),power),y,z+rz*Math.sign(d)*Math.pow(Math.abs(d),power)]
  }))
  return softened(p,sections(path),k)
}
function facet(p,xy,z,d,b,k){
  let m=poly(p,xy,0,d,b,k),a=m.geometry.attributes.position
  for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i);a.setZ(i,a.getZ(i)+z(x,y))}
  m.geometry.computeVertexNormals()
  return m
}
function rail(g,a,b,rad,k){
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a)),o=cyl(g,b.map((x,i)=>(x+a[i])/2),rad,dir.length(),'z',k,10,0)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
}
function mir(p,s){let g=group(p);g.scale.x=s;return g}
function side(p,xy,x,w,b,k){
  let g=group(p,[x,0,0],[0,-Math.PI*.5,0])
  return poly(g,xy,0,w,b,k)
}
export function helmet(){
  const head=(...args)=>part('head',...args)
  const cap=head('头盔主壳','white',[0,72,-5],{material:'armor',mount:'A02',purpose:'覆盖内衬顶部并承托导流罩',curve:'保留原稿穹顶轮廓，与后脑护环相接'})
  const core=head('内衬骨架','joint',[0,26,0],{material:'frame',mount:'B01',purpose:'将头盔与面罩固定在颈轴上',curve:'贴合盔壳内壁并向颈轴收口'})
  const rear=head('后脑护环','white',[0,45,-40],{material:'armor',mount:core.idCode,purpose:'封护头盔后侧与颈部间隙',curve:'环绕内衬并贴合主壳后缘'})
  const shield=head('光学面罩','glass',[0,37,26],{material:'glass',mount:core.idCode,purpose:'为双目提供连续的观察窗',curve:'视窗从正面连续延伸到两颊'})
  const eyes=head('双目传感器','light',[0,34,44],{material:'emitter',mount:shield.idCode,purpose:'标示双目观测方向',curve:'发光片贴合面罩弧度'})
  const face=head('前颊面甲','white',[0,29,53],{material:'armor',mount:core.idCode,purpose:'遮护面罩下缘和进气口'})
  const jaw=head('下颌护块','dark',[0,18,60],{material:'polymer',mount:face.idCode,purpose:'包覆面甲下端的接缝'})
  const brow=head('眉部装甲','white',[0,56,39],{material:'armor',mount:cap.idCode,purpose:'从上方遮挡直射入眼的光线'})
  const beak=head('额心护板','white',[0,58,56],{material:'armor',mount:brow.idCode,purpose:'封住左右眉甲的中缝'})
  const crest=head('头顶导流罩','white',[0,93,-1],{material:'armor',mount:cap.idCode,purpose:'连接盔顶前后通风口'})
  oval(core,[[97,11,9,2],[99.2,15,16,2],[104,20,20.5,0],[113,22.5,23.5,-1],[126,22,23,-1],[133,18,19,-1],[137,12,15,-1]])
  oval(cap,[[121,22.2,22.8,-1],[122,22.75,23.7,-1],[126,22.65,23.7,-1],[130,22.15,23.2,-1],[134,21,22,-1],[137.5,19.2,20.9,-1],[141.5,16,18,-1],[144,12,15,-1],[146.4,6,10,-1],[147,1,5,-1]],undefined,80)
  oval(rear,[[100.1,13.8,15,-6.1],[101,16.2,17.1,-5.15],[108,20.6,19,-4.55],[113.5,21.2,21,-4],[119,21,21,-4]])
  // The lower rim of the helmet is stepped back from the dark visor
  oval(rear,[[112.8,21.5,18.8,-6],[113.4,22.4,19.7,-6],[115.2,22.7,19.7,-6],[125.4,22.45,19.5,-6],[126.15,21.99,19.2,-6]])
  oval(rear,[[112.25,21,18.6,-6],[112.7,21.55,18.9,-6],[113.12,21.55,18.9,-6]],'joint')
  box(rear,[0,119.65,-25.66],[.19,12,.12],.03,undefined,'steel')
  for(const s of [-1,1]){
    box(rear,[s*13,111.95,-21.9],[5,1.45,1.4],.3,[0,-s*.46,0],'joint')
    box(rear,[s*13,111.95,-22.46],[3.7,.55,.95],.13,[0,-s*.46,0],'ink')
    // Fine seams over the crown
    let lens=group(cap,[s*17.2,135,12.9],[-.42,.79*s,0])
    cyl(lens,[0,0,0],2.46,2.75,'z','shade')
    cyl(lens,[0,0,1.3],2.14,.58,'z','joint')
    cyl(lens,[0,0,1.6],1.46,.32,'z','ink')
    cyl(lens,[0,0,1.81],.94,.13,'z','glass')
    cyl(lens,[-.275,.38,1.9],.22,.1,'z','steel')
  }
  // continuous curved face shield

  oval(shield,[[106.7,9,12,9],[109,15,16,6],[115,19.85,21,4],[121,20.8,21.6,4],[127,20.65,21,4],[129.6,17.8,20,4]],undefined,84)
  // Center cowl is a trapezoidal duct, the top edge follows the dome
  const scoop=[[-23,136],[-17.7,144.2],[-10,150.2],[-5.2,153.1],[3.7,153.1],[15.6,149.6],[24.8,145.4],[22.15,136.9],[17,136.8],[0,144],[-10.6,141],[-16,134]]
  side(crest,scoop,0,15.85,.7)
  box(crest,[0,140.69,23.16],[11.1,6.9,2.1],.78,[-.30,0,0],'joint')
  box(crest,[0,140.52,24.29],[9.3,4.9,.39],.16,[-.30,0,0],'ink')
  box(crest,[0,140.26,24.54],[7.9,3.1,.25],.1,[-.30,0,0],'dark')
  box(crest,[0,139.09,-21.87],[11.1,6.25,2.3],.42,[.53,0,0],'joint')
  box(crest,[0,139.69,-22.84],[8.65,4.13,.68],.28,[.53,0,0],'ink')
  box(crest,[0,139.82,-23.15],[6.53,2.21,.4],.14,[.53,0,0],'dark')
  for(const s of [-1,1]){
    const g=mir(brow,s)
    // Wing-like brow: the nose projects well ahead of the side edges
    const shell=[
      [0,118.3,31.8,137.3,24.6],
      [5.7,121.4,30.1,136.8,23.7],
      [12.85,123.4,25.3,134.6,19.1],
      [18.6,124.45,18.8,132.5,13.7],
      [21.95,125.2,10,130,8.2]]
    let rows=shell.map(([x,y,z,t,w])=>[[y,z,x],[t,w,x],[t-.46,w-2,x],[y+.3,z-3,x]])
    // rotate coordinates cyclically to sweep along X
    function sweep(rows,k){
      const a=[]
      for(let i=1;i<rows.length;i++){
        for(let j=0;j<4;j++){
          let v=rows[i-1],w=rows[i],l=(j+1)%4
          for(let b of [v[j],w[j],w[l],v[j],w[l],v[l]])a.push(b[2],b[0],b[1])
        }
      }
      let w=rows.at(-1)
      for(let b of [w[0],w[1],w[2],w[0],w[2],w[3]])a.push(b[2],b[0],b[1])
      let geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
      geo.computeVertexNormals()
      let pos=geo.attributes.position,nor=geo.attributes.normal
      if(nor.getZ(0)<0){
        for(let i=0;i<pos.count;i+=3){
          let v=new T.Vector3().fromBufferAttribute(pos,i+1)
          pos.setXYZ(i+1,pos.getX(i+2),pos.getY(i+2),pos.getZ(i+2));pos.setXYZ(i+2,v.x,v.y,v.z)
        }
        geo.computeVertexNormals()
      }
      return mesh(g,geo,undefined,undefined,k)
    }
    sweep(rows)
    for(let i=1;i<shell.length;i++){
      const [x,y,z]=shell[i-1],[u,v,w]=shell[i]
      rail(g,[x,y-.17,z-.47],[u,v-.17,w-.47],.26,'joint')
      rail(g,[x,y+.16,z-.042],[u,v+.16,w-.042],.12,'white')
    }
    const f=mir(beak,s)
    let ridge=hull(f,[[0,118.65,32.25],[0,124.4,32.55],[0,137.9,24.55],[6.9,136.8,23.88],[5.5,121.95,30.32],[5.55,126.3,30.2],[0,121.9,28],[5.3,123,27],[0,136.6,21]])
    rail(f,[5.69,122,30.45],[6.95,136.7,23.94],.14,'shade')
    let e=mir(eyes,s)
    const eye=[[3.85,116.4],[4.9,118.7],[13.96,122.55],[15.42,121.65],[15.17,119.15],[10.02,114.96],[8.9,114.78],[4.3,115.61]]
    const zEye=(x,y)=>25.99-.0205*x*x-.014*(y-121)**2
    facet(e,eye.map(([x,y])=>[9+(x-9)*1.16,118.5+(y-118.5)*1.17]),zEye,1.65,.22,'ink')
    facet(e,eye,(x,y)=>zEye(x,y)+.9,1.08,.24)
    facet(e,[[5,116.35],[5.45,117.65],[13.7,121.15],[13.65,119.6],[9.18,115.79]],(x,y)=>zEye(x,y)+1.42,.18,.07)
    let p=mir(face,s)
    const ch=[[0,114.65],[10.15,111.85],[9.2,104.5],[4.8,100.28],[0,99.3]]
    const zMask=(x,y)=>27.46-.49*x+.23*(y-111)
    facet(p,ch.map(([x,y])=>[x*1.13,107+(y-107)*1.12]),(x,y)=>zMask(x,y)-1.2,5.4,.27,'joint')
    facet(p,ch,zMask,4.6,.24)
    for(let y of [108.9,110.72]){
      facet(p,[[0,y],[2.72,y-.92],[2.7,y+.08],[0,y+1]],(x,y)=>zMask(x,y)+2.32,.32,.05,'ink')
    }
    const cheek=head((s>0?'左':'右')+'颊侧护甲','white',[s*31,37,21],{material:'armor',mount:core.idCode,purpose:'护住面罩侧缘和耳座前侧'})
    let c=mir(cheek,s)
    // White angular cheek bars framing the visor
    const rim=[[17.7,127.1],[21.3,125.5],[20.9,111.3],[15.1,101.8],[11.25,99.8],[10.15,111.05],[17.12,116.3]]
    const zR=(x,y)=>22.4-.84*(x-10.15)
    facet(c,rim,(x,y)=>zR(x,y)-3.9,10.1,.38)
    facet(c,[[11.64,110.15],[14.9,111.6],[14.1,102.2],[12.2,101.83]],(x,y)=>zR(x,y)+1.18,.61,.13,'shade')
    facet(c,[[12.09,109.97],[14.35,110.86],[13.8,102.8],[12.5,102.45]],(x,y)=>zR(x,y)+1.53,.58,.11,'ink')
    hull(c,[[11.5,100,22],[11,111.8,23],[12.55,100,8],[20.7,112,12],[21.2,124,10],[20.4,107,4],[14.8,103,-9],[16,117,-11],[20.1,110,-9]])
    side(c,[[1,117],[15.9,110.8],[15.1,107.4],[1.44,111.05]],20,1.8,.22,'shade')
    const ear=head((s>0?'左':'右')+'耳部圆盘','white',[s*49,43,-1],{material:'armor',mount:core.idCode,purpose:'支撑天线根部并封闭侧舱',curve:'外盖与侧舱圆座同轴贴合'})
    let a=mir(ear,s)
    cyl(a,[22.55,118.65,-4.12],11.35,4.6,'x','joint',56,.48)
    cyl(a,[24.41,118.65,-4.12],10.98,5.72,'x',undefined,56,.87)
    cyl(a,[27.1,118.65,-4.12],9,1.38,'x','joint',56,.13)
    cyl(a,[27.98,118.65,-4.12],8.55,1.12,'x',undefined,56,.49)
    box(a,[28.54,122.56,-8.01],[.12,1.25,4.6],.05,[.79,0,0],'shade')
    box(a,[28.57,122.56,-8.01],[.14,.5,3.9],.02,[.79,0,0],'joint')
    const mast=head((s>0?'左':'右')+'通讯天线','white',[s*42,64,-16],{material:'polymer',mount:ear.idCode,purpose:'将通信端伸出盔壳上方'})
    let m=mir(mast,s)
    let blade=hull(m,[[22,126,-11.4],[25.28,126,-11.4],[21.35,128.35,.18],[24.7,128.35,.18],[22.04,136,-5.4],[25.38,136,-5.4],[25.84,153.78,-21.14],[28.35,153.78,-21.14],[28.93,150.93,-27.5],[25.5,150.93,-27.5]])
    // inclined rear edge picks up a thin silver return
    rail(m,[25.22,136.4,-10.8],[27.77,151.2,-24.38],.32,'shade')
    let tip=mir(head((s>0?'左':'右')+'天线端帽','orange',[s*46,77,-23],{material:'enamel',mount:mast.idCode,purpose:'封住天线末端并标示最高点'}),s)
    hull(tip,[[25.45,151,-27.52],[28.99,151,-27.52],[25.7,153.97,-20.88],[28.58,153.97,-20.88],[28.1,159.9,-25.46],[29.7,159.9,-25.46],[30.17,159,-27.42],[28.17,160,-26.78],[29.77,160,-26.78],[29.73,155.36,-28.38],[26.48,155.36,-28.38]])
    cyl(m,[22.5,130.8,-7.6],2.7,4.5,'x','shade')
  }
  box(beak,[0,128.45,30.16],[1.23,2.05,.39],.14,[-.536,0,0],'shade')
  box(beak,[0,128.45,30.29],[.67,1.52,.26],.08,[-.536,0,0])
  loft(jaw,[[96.45,0,21,6.4,8.2,1],[97,0,21,8,8.9,1.4],[100.6,0,23.22,8.8,9.7,2],[104.5,0,25.72,5.96,8.6,1.62],[105.15,0,25.9,4.8,7.2,1.1]])
}
