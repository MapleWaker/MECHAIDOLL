import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Group,Mesh,Quaternion,Vector3} from 'three'
import {mechanismRegistry,mechanismDriver} from './src/motion/mechanism.js'

// As in model.setup, the geometry declares joints before the paint groups
// are centred. Rig.transform applies the body pose anew before every sample.
function assembly(){
  const registry=mechanismRegistry(),root=new Group(),parts=[]
  function part(x=0,y=0,z=0){
    const p=new Group()
    p.idCode='C'+String(parts.length+1).padStart(2,'0')
    p.rest=new Vector3(x,y,z)
    root.add(p)
    parts.push(p)
    return p
  }
  function build(nodes=[{groups:parts}]){
    root.updateMatrixWorld(true)
    registry.resolve(root,parts)
    const drive=mechanismDriver(registry,parts,nodes)
    return (values,rotation=new Quaternion(),offset=new Vector3())=>{
      for(const p of parts){
        p.position.copy(p.rest).applyQuaternion(rotation).add(offset)
        p.quaternion.copy(rotation)
      }
      drive(values)
    }
  }
  return {part,build,mechanism:registry.mechanism}
}
function near(actual,x,y,z){
  assert.ok(actual.distanceTo(new Vector3(x,y,z))<1e-8,actual.toArray()+' ≠ '+[x,y,z])
}

test('变形甲与盖板共用斜轴和滑轨，跟随躯干旋转与平移，轴座不随甲板转',()=>{
  const {part,build,mechanism}=assembly()
  const base=part(1,1,1),pin=new Mesh(),plate=part(3,1,1),cover=part(3,1,2)
  base.add(pin)
  pin.position.copy(base.rest)
  const armor=mechanism({id:'armor',name:'变形甲'})
  // A 120° turn about the space diagonal cycles X → Y → Z.
  armor({parts:[plate,cover],pivot:pin,axis:[2,2,2],degrees:120,slide:[2,0,-1]})
  const pose=build()
  pose([100],new Quaternion().setFromAxisAngle(new Vector3(0,1,0),Math.PI/2),new Vector3(10,10,10))
  near(plate.position,10,13,7)
  near(cover.position,10,13,6)
  near(base.position,11,11,9)
  near(new Vector3(1,0,0).applyQuaternion(plate.quaternion),0,1,0)
  pose([0])
  near(plate.position,3,1,1)
  near(cover.position,3,1,2)
  assert.ok(plate.quaternion.angleTo(new Quaternion())<1e-7)
})

test('尾根先转，空中间关节再伸出，末端鳍以 50% 为装配位独立正反转',()=>{
  const {part,build,mechanism}=assembly()
  const stem=part(2),tip=part(4)
  const tail=mechanism({id:'tail',name:'尾部'}),fin=mechanism({id:'fin',name:'尾鳍',rest:50})
  const base=tail({parts:[stem],axis:[0,0,1],pivot:[1,0,0],degrees:90,phase:[20,80]})
  const rail=tail({parent:base,frame:stem,slide:[2,0,0],phase:[60,100]})
  fin({parent:rail,parts:[tip],axis:[0,0,1],pivot:[3,0,0],degrees:-180})
  const pose=build()
  pose([10,50])
  near(tip.position,4,0,0)
  pose([50,50])
  near(tip.position,1+3*Math.SQRT1_2,3*Math.SQRT1_2,0)
  pose([80,50])
  near(tip.position,1,4,0)
  for(const [value,x,y] of [[50,1,5],[100,2,4],[0,0,4],[50,1,5]]){
    pose([100,value])
    near(stem.position,1,1,0)
    near(tip.position,x,y,0)
  }
  pose([0,50])
  near(tip.position,4,0,0)
})

test('镜像父组的旋转、缩放和位移同时计入局部铰点、转向与滑移',()=>{
  const {part,build,mechanism}=assembly()
  const flap=mechanism({id:'flaps',name:'侧板'})
  const panels=[1,-1].map(sign=>{
    const panel=part(8*sign),mount=new Group(),frame=new Group()
    panel.add(mount)
    mount.add(frame)
    mount.position.x=4*sign
    mount.scale.set(2*sign,2,2)
    mount.rotation.x=Math.PI/2
    flap({parts:[frame],pivot:[1,0,0],axis:[0,0,1],degrees:90,slide:[.5,0,0]})
    return {panel,sign}
  })
  const pose=build()
  pose([100])
  for(const {panel,sign} of panels){
    near(panel.position,7*sign,0,2)
    near(new Vector3(sign,0,0).applyQuaternion(panel.quaternion),0,0,1)
  }
})

test('拒绝重复编号、缺失父关节、无效转轴、越界行程和非有限数',()=>{
  const {part,mechanism}=assembly()
  const name='尾轴',joint=mechanism({id:'tail',name})
  assert.throws(()=>mechanism({id:'tail',name}),/编号/)
  assert.throws(()=>mechanism({id:'fin',name,rest:101}),/装配/)
  const valid={parts:[part()],pivot:[0,0,0],axis:[0,0,1],degrees:80}
  for(const bad of [{parent:{}},{pivot:undefined},{axis:[0,0,0]},{axis:[1,NaN,0]},
    {phase:[55,55]},{phase:[-1,60]},{degrees:Infinity},{slide:[1,NaN,0]},{slide:[1,,3]}]){
    assert.throws(()=>joint({...valid,...bad}),/机械关节/)
  }
})

test('转轴归一化时若溢出退化为零轴，不能继续驱动装甲',()=>{
  const {part,build,mechanism}=assembly()
  const joint=mechanism({id:'armor',name:'变形甲'})
  assert.throws(()=>{
    joint({parts:[part()],pivot:[0,0,0],axis:[1e200,0,0],degrees:45})
    build()
  },/机械关节/)
})

test('拒绝重复驱动同一涂装组或让同一条链横跨不同主关节',()=>{
  const {part,build,mechanism}=assembly()
  const plate=part(),cap=new Group()
  plate.add(cap)
  const joint=mechanism({id:'panel',name:'盖板'})
  joint({parts:[plate],slide:[1,0,0]})
  joint({parts:[cap],slide:[0,1,0]})
  assert.throws(()=>build(),/重复驱动/)

  const other=assembly(),left=other.part(),right=other.part()
  const track=other.mechanism({id:'rail',name:'导轨'})
  const parent=track({parts:[left],slide:[0,0,1]})
  track({parts:[right],parent,slide:[1,0,0]})
  assert.throws(()=>other.build([{groups:[left]},{groups:[right]}]),/主关节/)
})
