import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,PI}=Math
const ink=0x16182c,edge=0x464c65,steel=0x9ba3b8,white=0xffeedc
const red=0xe62741,scarlet=0xff4b33,amber=0xffb538

// One vertex-coloured hull, one articulated pair and one signal lens per flyer.
// All measurements are multiples of the simulation's core radius.
function assembly(){
  const pieces=[]
  function add(shape,color,x,y,z,angle=0){
    const g=shape.index?shape.toNonIndexed():shape
    g.rotateZ(angle).translate(x,y,z)
    const paint=new T.Color(color)
    const colors=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for(let i=0;i<colors.count;i++)colors.setXYZ(i,paint.r,paint.g,paint.b)
    g.setAttribute('color',colors)
    pieces.push(g)
  }
  function plate(points,depth,z,color){
    const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
    const bevel=Math.min(.022,depth*.14)
    add(new T.ExtrudeGeometry(path,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1}),color,0,0,z-depth/2)
  }
  const slab=(x,y,z,w,h,d,color,angle)=>add(new T.BoxGeometry(w,h,d),color,x,y,z,angle)
  function disk(x,y,z,r,d,color,n=12){
    const shape=new T.CylinderGeometry(r,r,d,n).rotateX(PI/2)
    add(shape,color,x,y,z,PI/n)
  }
  function merge(){
    const result=mergeGeometries(pieces)
    pieces.length=0
    return result
  }
  return {plate,slab,disk,merge}
}

function chassis(kind){
  const {plate,slab,disk,merge}=assembly()
  const heavy=kind==='guard',elite=kind==='ace'
  const armor=heavy?scarlet:red
  disk(0,0,-.08,.64,.61,ink,8)
  disk(0,0,-.42,.48,.16,edge)
  disk(0,0,-.52,.39,.08,ink)
  disk(0,0,-.57,.22,.05,amber)
  slab(0,0,.03,1.69,.24,.29,steel)
  for(const side of [-1,1]){
    slab(.49*side,.02,.15,.23,.58,.43,armor,side*-.15)
    slab(.49*side,.18,.38,.14,.12,.04,white,side*-.15)
    slab(.49*side,-.31,.12,.09,.21,.34,edge,side*-.34)
    slab(.25*side,-.51,.32,.12,.08,.07,amber,side*.32)
  }
  plate([[-.53,.41],[-.3,.64],[.3,.64],[.53,.41],[.39,.25],[-.39,.25]],.65,.15,armor)
  plate([[-.41,.41],[-.24,.56],[.24,.56],[.41,.41],[0,.34]],.055,.498,heavy?ink:white)
  plate([[-.31,-.32],[.31,-.32],[.19,-.62],[0,-.69],[-.19,-.62]],.52,.13,armor)
  slab(0,-.515,.403,.21,.085,.04,ink)
  if(elite){
    plate([[-.26,.55],[0,.93],[.26,.55],[0,.36]],.08,.53,ink)
    plate([[-.12,.61],[0,.82],[.12,.61],[0,.47]],.05,.60,amber)
  }
  disk(0,0,.35,.448,.25,ink)
  disk(0,0,.485,.39,.08,steel)
  disk(0,0,.54,.35,.095,ink)
  disk(0,0,.591,.263,.04,elite?amber:armor)
  disk(0,0,.621,.227,.04,ink)
  for(let j=0;j<4;j++){
    const a=j*PI/2+PI/4
    slab(.38*cos(a),.38*sin(a),.56,.14,.093,.11,edge,a)
  }
  const hull=merge()
  disk(0,0,.642,.172,.072,white)
  for(const sign of [-1,1])slab(sign*.287,0,.601,.25,.046,.044,amber)
  const lamp=merge()

  // The two nacelles share a local pivot at the end of the central spar.
  disk(0,0,.025,.23,.49,edge)
  disk(0,0,.275,.12,.034,ink)
  if(kind==='scout'){
    disk(.285,.09,-.05,.438,.36,red)
    disk(.285,.09,.15,.374,.105,edge)
    disk(.285,.09,.215,.32,.06,white)
    disk(.285,.09,.262,.288,.055,ink)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      slab(.285+.174*cos(a),.09+.174*sin(a),.30,.187,.047,.022,edge,a+.46)
    }
    disk(.285,.09,.314,.114,.059,scarlet,8)
    plate([[.01,.373],[.27,.53],[.72,.79],[.584,.37],[.44,.21]],.285,-.08,red)
    slab(.46,.50,.089,.2,.065,.027,white,.45)
    plate([[.22,-.24],[.5,-.19],[.48,-.55],[.39,-.45]],.18,-.07,edge)
  }else if(heavy){
    plate([[-.05,.54],[.27,.72],[.61,.51],[.61,-.47],[.36,-.71],[-.02,-.58]],.71,0,ink)
    plate([[-.02,.48],[.25,.63],[.53,.44],[.53,-.35],[.41,-.52],[0,-.45]],.19,.391,scarlet)
    plate([[.03,.25],[.38,.13],[.38,-.33],[.03,-.29]],.068,.529,ink)
    for(let j=0;j<3;j++)slab(.20,.077-.131*j,.575,.24,.049,.035,j?steel:amber,-.23)
    slab(.22,.351,.52,.36,.086,.051,white,-.26)
    slab(.57,-.043,.042,.083,.68,.59,amber)
    slab(.25,-.65,.18,.34,.11,.31,edge)
  }else{
    plate([[-.08,.18],[.3,.39],[.99,.88],[.78,.245],[.17,-.11]],.34,-.16,ink)
    plate([[0,.17],[.31,.37],[.91,.792],[.69,.293],[.17,.025]],.17,.111,red)
    plate([[.04,-.11],[.6,.12],[.935,-.58],[.47,-.38]],.24,-.17,ink)
    plate([[.19,-.11],[.54,.045],[.808,-.43],[.47,-.286]],.13,.05,scarlet)
    plate([[.176,.13],[.738,.534],[.63,.329]],.038,.22,amber)
    disk(.095,.015,.13,.231,.16,edge,8)
    disk(.095,.015,.235,.17,.09,ink,8)
    disk(.095,.015,.291,.088,.036,amber,8)
  }
  return {hull,lamp,wing:merge()}
}

function flyer(parent,kind){
  const {hull,lamp,wing}=chassis(kind)
  const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.18})
  const glass=new T.MeshBasicMaterial({color:amber,fog:false})
  const frame=new T.Group()
  const eye=new T.Mesh(lamp,glass)
  frame.add(new T.Mesh(hull,finish),eye)
  const wings=[-1,1].map(sign=>{
    const joint=new T.Mesh(wing,finish)
    joint.position.x=.64*sign
    joint.scale.x=sign
    frame.add(joint)
    return joint
  })
  parent.add(frame)
  const center=new T.Vector3()
  return {frame,update(bot,t,beacon){
    const {x,y,z,radius,yaw,flash,charge,stun}=bot
    const phase=t*3.24+bot.id*2.58
    const reel=stun>0?.18*sin(phase*4.5):0
    frame.visible=true
    frame.scale.setScalar(radius)
    frame.position.set(x,y+.035*radius*sin(phase),z)
    frame.rotation.set(.07*cos(phase)-.31*flash+reel,PI-yaw,.066*sin(phase)+reel,'YXZ')
    const pulse=flash**4
    finish.emissive.setRGB(pulse*1.72,pulse*.79,pulse*.53)
    glass.color.setHex(stun>0?0x86d8ff:charge>.38?0xfff7e3:0xffab38)
    for(const joint of wings){
      joint.rotation.z=joint.scale.x*(.092*sin(phase*1.52)+.31*charge-.36*flash)
      joint.rotation.x=.13*cos(phase)+reel
    }
    if(charge>0){
      frame.updateMatrixWorld()
      center.set(0,0,.703).applyMatrix4(frame.matrixWorld)
      beacon(center,charge,radius)
    }
  }}
}

export function drones(parent){
  const units=new Map()
  return (bots,t,beacon)=>{
    for(const {frame} of units.values())frame.visible=false
    for(const bot of bots){
      if(bot.hp<=0)continue
      if(!units.has(bot.kind))units.set(bot.kind,flyer(parent,bot.kind))
      units.get(bot.kind).update(bot,t,beacon)
    }
  }
}
