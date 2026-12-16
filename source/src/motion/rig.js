import {secondary,lowest} from './detail.js'
import spec from '../machine.json' with {type:'json'}
import {calibrate} from './profile.js'
import {T,mechanical} from '../kit.js'
import {mechanismDriver} from './mechanism.js'

export const mechanisms=mechanical.controls

// Angles in degrees relative to the assembled model. Positive flexion, spread
// and inward twist have the same meaning on both sides of the machine.
const axes={
  head:[['左右转头',-52,52],['俯仰',-16,14],['侧倾',-12,12]],
  waist:[['转腰',-38,38],['前倾',-15,30],['侧倾',-18,18]],
  shoulder:[['前摆',-60,135],['外展',-12,100],['内旋',-62,75]],
  elbow:[['屈肘',-12,113]],
  wrist:[['旋腕',-80,80],['屈腕',-32,35]],
  hip:[['前抬',-42,105],['外展',-18,55],['外旋',-26,35]],
  knee:[['屈膝',0,125]],
  ankle:[['抬脚尖',-52,54],['侧倾',-32,32]],
  body:[['朝向',-180,180],['前扑',-100,100],['侧倒',-100,100]],
  fine:[['前掌',-16,25],['提肩',-12,24],...['拇指','食指','中指','无名指','小指'].map(label=>[label,-10,52])],
  pack:[['后掠',-16,55],['展翼',-25,15]],
  lag:[['左右摆动',-10,10],['前后摆动',-10,10]]
}
export const joints={
  head:'头部',waist:'腰部',
  shoulderR:'右肩',shoulderL:'左肩',elbowR:'右肘',elbowL:'左肘',wristR:'右腕',wristL:'左腕',
  hipR:'右髋',hipL:'左髋',kneeR:'右膝',kneeL:'左膝',ankleR:'右踝',ankleL:'左踝'
}
export const limits=id=>id==='mechanisms'?mechanisms.map(c=>[c.name,0,100]):axes[id.replace(/[LR]$/,'')]
export const sides=[['L',1],['R',-1]]
export const extras=['body','fineL','fineR','pack','lag','mechanisms']
export function restPose(){
  const pose={base:[0,0,0],air:[0]}
  for(const id of [...Object.keys(joints),...extras])pose[id]=limits(id).map((_,i)=>id==='mechanisms'?mechanisms[i].rest:0)
  return pose
}
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
export function constrain(pose){
  for(const id of Object.keys(pose))limits(id)?.forEach(([,low,high],k)=>{
    pose[id][k]=clamp(pose[id][k],low,high)
  })
  return pose
}

const rad=Math.PI/180
const V=T.Vector3
export const profile=Object.hasOwn(spec,'motion')?calibrate(spec):null
// Gait distances scale with the usable hip-to-ankle drop, independently of helmet size.
export const legScale=profile?profile.leg.drop/44.81:1
export const strideDepth=profile?.leg.depth??0
const gains=Object.entries(spec.motion?.gain??{})
for(const [id,weights] of gains){
  if(!Object.hasOwn(joints,id)||!Array.isArray(weights)||weights.length!==limits(id).length||
     !weights.every(n=>Number.isFinite(n)&&Math.abs(n)<=1))throw Error('动作幅度无效 '+id)
}
export function adapt(pose){
  for(const [id,weights] of gains)weights.forEach((k,i)=>{pose[id][i]*=k})
  return pose
}

// Match a world-space foot target while the pelvis travels. Remove the
// lateral lean first, then solve the two links in their sagittal plane.
// The built-in splay and slight bend of the stock mesh are part of zero.
export function plant(pose,side,travel=0,lift=0,toe=0,lateral=0){
  const sign=side==='L'?1:-1
  const [x,y,z]=pose.base
  const {a,b,u,v,width,drop,depth}=profile.leg
  const dx=width+sign*(lateral-x),dy=drop+y-lift,dz=depth+travel-z
  const down=Math.sqrt(Math.max(0,dx*dx+dy*dy-width*width))
  const bank=Math.atan2(dx,dy)-Math.atan2(width,down)
  const bend=Math.acos(T.MathUtils.clamp((down*down+dz*dz-a*a-b*b)/(2*a*b),-1,1))
  const flex=Math.atan2(dz,down)+Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend))-u
  pose['hip'+side]=[flex/rad,bank/rad,0]
  pose['knee'+side]=[(bend-u+v)/rad]
  pose['ankle'+side]=[pose['knee'+side][0]-flex/rad+toe,-bank/rad]
}

// Keep the eight original module groups and all paint IDs intact. Each frame
// maps assembled positions directly through the joint chain, without drift.
export function createRig(parts){
  const nodes=[],owners=new Map(),feet=[],pivots={},hands={}
  const {groups:binding,points}=profile
  const byId=new Map(parts.map(p=>[p.idCode,p]))
  function link(id,parent,pivot,ids=[],marker=true){
    const position=pivot.clone(),rotation=new T.Quaternion(),euler=new T.Euler()
    const groups=ids.map(code=>{
      if(!byId.has(code))throw Error('动作绑定未找到 '+code)
      return byId.get(code)
    })
    for(const p of groups){
      if(owners.has(p))throw Error('重复绑定 '+p.idCode)
      owners.set(p,id)
    }
    const node={id,pivot,position,rotation,groups,parent}
    // With nested links (e.g. pauldron and upper arm), show the moving axis.
    if(marker)pivots[id]=position
    nodes.push(node)
    node.rotate=(x,y,z,order='YXZ')=>{
      rotation.setFromEuler(euler.set(x*rad,y*rad,z*rad,order))
      position.copy(pivot).sub(parent.pivot).applyQuaternion(parent.rotation).add(parent.position)
      rotation.premultiply(parent.rotation)
    }
    node.point=(target,point)=>target.copy(point).sub(pivot).applyQuaternion(rotation).add(position)
    return node
  }
  const codes=pat=>parts.filter(p=>pat.test(p.idCode)).map(p=>p.idCode)
  const base=link('waist',null,new V(0,points.waist.y,0),binding.base)
  const trunk=link('waist',base,points.waist,codes(/^[BC]/))
  const neck=link('head',trunk,points.head,codes(/^A/))
  const center=key=>binding[key]?.length?link('waist',base,points[key],binding[key],false):null
  const apron=center('centerFront'),tail=center('centerRear')
  const slide=new V()
  function shift(node,parent,x,y,z){
    if(node)node.position.add(slide.set(x,y,z).multiplyScalar(legScale).applyQuaternion(parent.rotation))
  }
  const limbs=sides.map(([side,s])=>{
    const suffix=side==='L'?'':'R'
    const bind=(joint,parent,key,axis=joint)=>link(joint+side,parent,points[axis+suffix],binding[key+suffix])
    const shaft=bind('shoulder',trunk,'shaft','shaft')
    const shield=bind('shoulder',shaft,'shield')
    const guide=shield.groups.find(p=>p.shoulderGuide)?.shoulderGuide
    const upper=bind('shoulder',shaft,'upper')
    const fore=bind('elbow',upper,'fore')
    const hand=bind('wrist',fore,'hand')
    const palm=hand.groups.find(p=>/掌骨|手掌|掌部|手部/.test(p.label))??hand.groups[0]
    hands[side]=new V()
    const plate=key=>binding[key+suffix].length?bind('hip',base,key,key):null
    const front=plate('front'),rear=plate('rear'),skirt=plate('skirt')
    const skirtSize=skirt?Math.max(...skirt.groups.map(p=>p.dims.z))/legScale:0
    const longTail=rear&&rear.groups.some(p=>p.dims.y>profile.leg.drop*.55)
    const upperLeg=bind('hip',base,'thigh')
    const guard=bind('knee',upperLeg,'guard')
    const lowerLeg=bind('knee',upperLeg,'shin')
    const foot=bind('ankle',lowerLeg,'foot')

    // Include toe caps and heels at steep pitch. Only the rotated Y row is needed per vertex.
    const sole=binding['sole'+suffix].map(id=>byId.get(id))
    const box=new T.Box3()
    for(const p of sole)box.union(new T.Box3().setFromCenterAndSize(p.rest,p.dims))
    if(Math.abs(box.min.y)>.0001)throw Error('指定鞋底未触地 '+side)
    const mid=box.getCenter(new V()).setY(0)
    const contact={center:new V(),height:0,scale:spec.height/160,rest:mid,size:box.getSize(new V())}
    feet.push(contact)
    function floor(ground){
      foot.point(contact.center,mid)
      contact.ground=ground?.(contact.center.z)??0
      return contact.height=lowest(foot.groups,ground)
    }
    function arm(pose){
      const [swing,spread,twist]=pose['shoulder'+side]
      const [roll,bend]=pose['wrist'+side]
      shaft.rotate(-swing*.3,0,s*pose['fine'+side][1])
      const raise=clamp((swing+Math.max(0,spread)*.75)/100,0,1)
      // A wide chin passes above the near shoulder when the neck swivels.
      const tuck=clamp((s*pose.head[0]+Math.max(0,pose.head[1])*1.7-4)/18,0,1)
      const lift=pose['fine'+side][1]/24
      // Optional pauldron travel in scaled mm per degree. Keep the upper arm's full range.
      const out=guide?Math.max(0,spread)*guide.out:0
      const up=guide?Math.max(0,spread,twist)*guide.up:0
      shield.rotate(-swing*.48,0,s*Math.min(spread*.45,guide?.angle??Infinity))
      shift(shield,trunk,s*(raise*2.5+tuck*2+out),raise*2-tuck*2.5-lift*3+up,-raise*3)
      upper.rotate(-swing*.7,-s*twist,s*spread,'XZY')
      fore.rotate(-pose['elbow'+side][0],0,0)
      hand.rotate(-bend,-s*roll,0)
      hand.point(hands[side],palm.rest)
    }
    function move(pose){
      arm(pose)
      const [flex,out,turn]=pose['hip'+side]
      const [curl]=pose['knee'+side]
      const [toe,bank]=pose['ankle'+side]
      const high=clamp(flex/65,0,1),open=clamp((Math.abs(flex)*.92+Math.max(out,0))/40,0,1)
      front?.rotate(-clamp(flex*.87,0,85),0,s*Math.max(out,0)*.45)
      shift(front,base,s*high*3,high*2,high*10)
      const back=clamp((curl-flex)/86,0,1)
      rear?.rotate(-Math.min(0,flex)*.75+back*(longTail?52:25)+back**4*26,0,s*(Math.max(out,0)*.5+back*(longTail?23:10)+back**4*16))
      shift(rear,base,s*open*2,back*3+back**4*4,-back*5)
      skirt?.rotate(-flex*.2,0,s*(Math.max(out,0)*.9+open*16))
      shift(skirt,base,s*open*clamp(skirtSize*.31,3,10),open*3,0)
      upperLeg.rotate(-flex,s*turn,s*out,'ZXY')
      guard.rotate(curl*.56,0,0)
      lowerLeg.rotate(curl,0,0)
      foot.rotate(-toe,0,s*bank,'XYZ')
    }
    return {floor,move,arm,foot,shield,skirt,hand}
  })
  if(owners.size!==parts.length)throw Error('未绑定零件 '+parts.filter(p=>!owners.has(p)).map(p=>p.idCode).join(' '))
  const driven=new Set(mechanical.links.flatMap(link=>link.parts))
  const {apply:detail,hasPackAxes}=secondary(parts,limbs,driven)
  const actuate=mechanismDriver(mechanical,parts,nodes)
  // Flexible parts own their mesh and independent weights, including on export clones.
  const surfaces=parts.filter(p=>p.motionSurface).map(p=>p.motionSurface(p,mechanisms))
  const euler=new T.Euler()
  function forward(pose,heading=0){
    const [turn,pitch,bank]=pose.body
    base.rotation.setFromEuler(euler.set(pitch*rad,turn*rad+heading,bank*rad,'YXZ'))
    base.position.fromArray(pose.base).applyAxisAngle(T.Object3D.DEFAULT_UP,heading).add(base.pivot)
    const [yaw,lean,roll]=pose.waist,[look,nod,tilt]=pose.head
    trunk.rotate(lean,yaw,roll)
    const high=clamp(Math.max(pose.hipL[0],pose.hipR[0])/75,0,1)
    const tiltUp=Math.max(0,Math.sin(lean*rad))
    shift(trunk,base,0,high*tiltUp*15,-high*tiltUp*4)
    neck.rotate(nod,look,tilt)
    apron?.rotate(-high*(binding.front.length?13:55),0,0)
    if(binding.front.length)shift(apron,base,0,-high*3-tiltUp*8,high*4)
    tail?.rotate(-Math.min(0,pose.hipL[0],pose.hipR[0])*.68,0,0)
    for(const limb of limbs)limb.move(pose)
  }
  function transform(pose){
    for(const node of nodes)for(const p of node.groups){
      node.point(p.position,p.rest)
      p.quaternion.copy(node.rotation)
    }
    detail(pose)
    actuate(pose.mechanisms)
  }
  function apply(pose,heading=0,ground,phase=0,seconds=0){
    forward(pose,heading)
    transform(pose)
    for(const deform of surfaces)deform(pose,phase,seconds)
    let floor=Math.min(limbs[0].floor(ground),limbs[1].floor(ground))
    if(Math.abs(pose.body[1])+Math.abs(pose.body[2])>20)floor=Math.min(floor,lowest(parts,ground))
    const dy=pose.air[0]-floor
    for(const p of parts)p.position.y+=dy
    for(const node of nodes)node.position.y+=dy
    for(const h of Object.values(hands))h.y+=dy
    for(const f of feet){f.height+=dy;f.center.y+=dy}
    return dy
  }
  return {apply,forward,transform,parts,feet,pivots,hands,limbs,nodes,mechanisms,hasPackAxes,jointFor:p=>owners.get(p)}
}
