import { box, cyl, group, loft, mesh, poly, ring, sections, mechanism, bindPackTrim } from './kit.js'

// 正视图每侧四支。各自沿展向后掠，首项为 X=160 处的深度。
const leading = [-158,.36]
const upper = [-171,.34]
const lower = [-241,.32]
const tail = [-227,.36]
const depth = ([z,slope],x) => z - (x - 160)*slope

// 每站记录两条外缘 XY、半厚、折脊占弦长的比例。
// 甲板凸脊靠后，晶体在中段交替改变脊线，前后面都有真实切面。
function foil(p, sweep, rows, crystal = false) {
  mesh(p, sections(rows.map(([x,y,X,Y,h,r]) => {
    const facets = crystal
      ? [[0,.095],[.09,.50],[r-.025,.97],[r,1],[r+.026,.94],[.9,.58],[1,.10]]
      : [[0,.27],[.065,.63],[r,1],[.94,.77],[1,.30]]
    return [...facets,...facets.slice().reverse().map(([u,w])=>[u,-w])].map(([u,w])=>{
      const ax = x+(X-x)*u
      return [ax,y+(Y-y)*u,depth(sweep,ax)+w*h]
    })
  })))
}

// 与同一翼面共用后掠角，前后罩板及夹梁的接触面保持平行。
function panel(p, sweep, contour, offset, thickness, bevel, key) {
  const m = poly(p,contour,offset,thickness,bevel,key)
  const v = m.geometry.attributes.position
  for (let i=0;i<v.count;i++) v.setZ(i,v.getZ(i)+depth(sweep,v.getX(i)))
  m.geometry.computeVertexNormals()
}

// 同一片主翼的甲板与连接榫保持刚性。
function fan(add) {
  const root = add('上翼叠甲','orange',[286,186,-42])
  root.paint.metalness = .36
  foil(root,leading,[
    [128,426,162,485,17,.31],
    [168,418,190,501,22,.34],
    [222,442,225,520,18,.37],
    [235,480,252,534,15,.39],
    [286,517,277,541,9,.31],
    [298,540,301,545,5,.38]
  ])
  const bridge = add('上翼前缘连接榫','joint',[423,172,-64])
  panel(bridge,leading,[[204,445],[220,488],[283,528],[297,542],
    [309,535],[293,491],[259,437],[232,437]], 0,21,3)
  const main = add('上翼彗弧主甲','orange',[367,252,-103])
  foil(main,leading,[
    [232,443,244,479,16,.22],
    [262,434,289,515,22,.43],
    [326,473,301,546,20,.34],
    [335,495,353,575,18,.26],
    [453,585,439,620,12,.51],
    [475,632,473,640,4,.48],
    [477,638,476,640,1.7,.48]
  ])

  const sill = add('上翼根部整流甲','orange',[247,117,-102])
  sill.paint.metalness = .27
  panel(sill,leading,[[109,404],[118,426],[133,437],[158,443],[176,427],
    [209,450],[239,435],[208,376],[149,329],[124,342]],0,47,5,'ink')
  for (const side of [-1,1]) {
    panel(sill,leading,[[110,400],[119,425],[134,438],[156,441],
      [176,425],[154,394],[129,359]],side*23,12,3.6)
    panel(sill,leading,[[125,357],[174,425],[209,448],[237,435],
      [205,376],[150,330]],side*24,15,4)
    panel(sill,leading,[[129,432],[157,439],[170,426],[168,420],
      [148,422],[134,417]],side*28,6,1.8)
    panel(root,leading,[[133,437],[160,481],[175,476],[154,438]],
      side*16,10,3,'ink')
    panel(root,leading,[[142,443],[161,476],[166,474],[151,444]],
      side*21,4,1,'joint')
    panel(bridge,leading,[[221,462],[224,476],[251,484],[249,470]],
      side*10,4,1,'dark')
  }
  return [root,bridge,main,sill]
}

function sail(add,isUpper) {
  const prefix = isUpper ? '上翼' : '下翼'
  const plane = isUpper ? upper : lower
  const blade = add(prefix+'霞光晶片','glass',
    isUpper ? [465,103,-93] : [464,-53,-99])
  foil(blade,plane,isUpper ? [
    [238,393,240,402,9,.53],
    [248,388,284,436,13,.47],
    [285,369,322,439,16,.58],
    [337,378,344,441,13,.42],
    [350,388,371,443,17,.57],
    [413,400,399,445,12,.44],
    [467,410,471,450,11,.43],
    [482,414,510,452,7,.40],
    [523,450,525,453,1.6,.41]
  ] : [
    [211,341,213,355,8,.46],
    [233,305,246,358,12,.52],
    [285,279,269,360,16,.46],
    [300,281,317,330,14,.57],
    [349,258,366,299,17,.43],
    [405,232,427,261,11,.57],
    [417,227,446,249,8,.48],
    [465,232,469,234,1.6,.42]
  ],true)

  const rail = add(prefix+'晶片夹梁','joint',
    isUpper ? [328,82,-61] : [344,-37,-84])
  const hinge = add(prefix+'晶片滑座','dark',
    isUpper ? [259,52,-145] : [265,-44,-129])
  const contour = isUpper
    ? [[160,405],[201,416],[319,416],[320,402],[211,379],[161,381]]
    : [[155,366],[196,384],[288,323],[281,310],[186,351],[164,350]]
  const clasp = isUpper
    ? [[163,404],[207,411],[239,407],[237,394],[191,388],[163,388]]
    : [[165,371],[183,380],[214,362],[206,352],[167,362]]
  // 两侧夹梁收口于滑座。梁末的透明体向外伸出，露出完整的亮边。
  panel(hinge,plane,clasp,0,50,4)
  const shoe = isUpper
    ? [[222,392],[221,410],[258,412],[262,396]]
    : [[196,352],[205,368],[229,354],[218,341]]
  panel(hinge,plane,shoe,0,40,3,'ink')
  for (const side of [-1,1]) {
    panel(rail,plane,contour,side*22,14,3)
    panel(hinge,plane,clasp,side*28,7,1.8)
    panel(rail,plane,isUpper
      ? [[224,409],[315,412],[313,407],[227,398]]
      : [[211,365],[281,322],[278,318],[208,354]],
      side*28,5,1.4)
    panel(hinge,plane,isUpper
      ? [[193,403],[224,404],[224,400],[193,398]]
      : [[180,369],[188,374],[202,364],[199,361]],
      side*31,3,.65,'ink')
  }
  return [blade,rail,hinge]
}

function trailing(add) {
  const elbow = add('下翼根甲','orange',[206,-102,-121])
  elbow.paint.metalness = .72
  foil(elbow,tail,[
    [128,351,158,373,18,.55],
    [146,313,182,337,20,.48],
    [161,286,200,308,21,.53],
    [176,239,220,298,19,.43],
    [184,236,244,258,16,.52],
    [208,233,245,237,15,.43]
  ])
  const trailing = add('下翼彗尾后掠甲','orange',[331,-150,-89])
  trailing.paint.metalness = .59
  foil(trailing,tail,[
    [208,233,245,237,15,.43],
    [232,198,275,186,17,.39],
    [270,143,300,144,15,.56],
    [302,100,332,86,11,.55]
  ])
  const flare = add('下翼彗尾晶缘','glass',[247,-239,-123])
  foil(flare,tail,[
    [184,236,208,233,9,.52],
    [228,173,232,198,9,.46],
    [267,121,270,143,9,.53],
    [304,73,302,100,11,.44],
    [324,62,332,86,9,.55],
    [354,47,356,48,2,.5]
  ],true)
  return [elbow,trailing,flare]
}

function mount(add) {
  const spar = add('展翼承架','joint',[151,30,-168])
  panel(spar,[-157,0.695],[[42,308],[92,312],[140,334],[162,347],[173,377],
    [148,400],[99,372],[61,368],[42,349]],0,35,6)
  panel(spar,[-157,0.695],[[64,318],[111,328],[154,360],[143,382],
    [99,352],[64,347]],-19,9,2,'dark')
  const pivot = add('日冕分翼轴座','dark',[169,92,-104])
  const pin = cyl(pivot,[159,370,-204],37,132,'z',undefined,12,4)
  cyl(pivot,[159,370,-277],32,22,'z','ink',40,2)
  const disc = add('翼轴铜箍','steel',[235,-5,-195])
  cyl(disc,[159,370,-289],26,10,'z',undefined,40,2.5)
  cyl(disc,[159,370,-294],19,5,'z','joint',32,1.5)
  cyl(disc,[159,370,-297],14,6,'z','dark',8,1.4)
  cyl(disc,[159,370,-301],8,4,'z',undefined,8,1.2)
  return {pin,pivot,disc}
}

function sun(pack) {
  const base = pack('日轮基座','joint',[94,54,-136])
  loft(base,[
    [289,0,-65,110,37,8],[304,0,-71,144,51,10],[353,0,-72,148,52,12],
    [367,0,-66,121,41,9],[374,0,-64,88,33,6]
  ])
  const casework = pack('日轮背甲','dark',[174,42,-222])
  poly(casework,[[-36,374],[36,374],[63,354],[60,303],[38,287],
    [-38,287],[-60,303],[-63,354]],-96,35,7)
  cyl(casework,[0,331,-113],42,16,'z','ink',48,3)
  const aureole = pack('日轮铜冠','steel',[263,63,-209])
  ring(aureole,[0,331,-122],37,29,10,'z',undefined,48)
  for(let i=0;i<12;i++){
    const spoke = group(aureole,[0,331,-121],[0,0,i*Math.PI/6])
    box(spoke,[0,37,-1],[10,i%3===0 ? 14 : 9,10],1.8)
  }
  const iris = pack('日轮芯镜','glass',[350,63,-219])
  cyl(iris,[0,331,-123],28,11,'z','joint',40,2)
  cyl(iris,[0,331,-130],23,12,'z',undefined,12,4.5)
  cyl(iris,[0,331,-136],12,7,'z',undefined,12,2)
}

export function wings(piece) {
  const articulate = mechanism({id:'wings',name:'分翼收展',rest:100,stow:0,labels:['收翼','半展','全展']})
  const pack = (name,key,delta) => piece('pack',name,key,delta)
  sun(pack)
  for (const [s,side] of [[1,'左'],[-1,'右']]) {
    const add = (name,key,[x,y,z])=>{
      const p = group(pack(side+name,key,[s*x,y,z]))
      p.scale.x = s
      return p
    }
    const fin = add('日轮散热鳍','orange',[111,-76,-142])
    fin.paint.metalness = .67
    poly(fin,[[55,363],[80,362],[94,338],[95,287],[72,275],[55,292]],
      -75,52,6)
    const grille = group(fin,[78,316,-101],[0,0,-.11])
    box(grille,[0,0,0],[28,52,9],4,undefined,'ink')
    for (let j=-2;j<=2;j++)
      box(grille,[0,j*8,-5],[20,5,6],1.2,[-.4,0,.15],'joint')
    const {pin,pivot,disc} = mount(add)
    const top = fan(add), upper = sail(add,true), lower = sail(add,false), bottom = trailing(add)
    bindPackTrim(pivot,[...top,...upper],[...lower,...bottom])
    const root = articulate({parts:[pivot,disc],pivot:pin,axis:[0,1,0],degrees:-42})
    for(const [sign,parts] of [[1,[...top,...upper]],[-1,[...bottom,...lower]]]){
      articulate({parent:root,parts,pivot:pin,axis:[0,0,1],degrees:sign*17,phase:[20,100]})
    }
  }
}
