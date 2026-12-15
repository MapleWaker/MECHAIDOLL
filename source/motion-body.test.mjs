import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parts} from './src/kit.js'
import {setup} from './src/model.js'
import {createRig,restPose} from './src/motion/rig.js'
import {bodyModel,guardPose,clearArms} from './src/motion/body.js'
import {balance,servos} from './src/motion/dynamics.js'
import {lowest} from './src/motion/detail.js'
import {clips} from './src/motion/clips.js'
setup()
const rig=createRig(parts),body=bodyModel(rig)
test('质量分布左右对称，姿势改变重心，涂装不影响惯性',()=>{
  rig.apply(restPose())
  const a=body.center()
  assert.ok(Math.abs(a.x)<.1&&a.y>70)
  assert.ok(body.inertia.shoulderL>body.inertia.elbowL&&body.inertia.elbowL>body.inertia.wristL)
  rig.apply({...restPose(),waist:[0,24,0]})
  assert.ok(body.center().z>a.z+3)
  parts[0].paint.color.set('#ffaa00')
  assert.equal(bodyModel(rig).mass,body.mass)
})
test('手动朝头盔内摆臂、双足交叉时限位，普通屈肘不受影响',()=>{
  for(const changes of [{shoulderL:[95,-10,60],elbowL:[103]},{hipL:[0,-18,0],hipR:[0,-18,0]}]){
    const p={...restPose(),...changes}
    rig.apply(p)
    const before=body.contacts()[0].depth
    const hit=guardPose(rig,body,restPose(),p)
    rig.apply(p)
    assert.ok(hit&&body.contacts()[0].depth<before)
  }
  assert.equal(guardPose(rig,body,restPose(),{...restPose(),elbowL:[42]}),null)
})
test('行走时手臂根据装甲间距让位，接触减少且保持足底轨迹',()=>{
  let before=0,after=0
  const count=hits=>hits.filter(h=>h.a.mod==='waist'&&h.b.mod.startsWith('arm')).length
  for(let i=0;i<60;i++){
    const pose=clips.walk.sample(i/60)
    rig.apply(pose)
    const foot=rig.feet[0].center.clone()
    before+=count(clearArms(rig,body,pose))
    rig.apply(pose)
    after+=count(body.contacts())
    assert.ok(foot.distanceTo(rig.feet[0].center)<1e-6)
  }
  assert.ok(before>20&&after<before*.2)
})
test('电机限制起步加速度、最终收敛，外力扰动可稳住或倾倒并自行恢复',()=>{
  const servo=servos(body)
  servo.track(restPose(),0)
  const target=()=>({...restPose(),head:[45,0,0]})
  assert.ok(servo.track(target(),.01).head[0]<2)
  for(let i=0;i<120;i++)servo.track(target(),.01)
  assert.ok(Math.abs(servo.track(target(),.01).head[0]-45)<1e-4)
  for(const force of [1,5]){
    const b=balance(rig,body),states=new Set()
    b.push(force)
    for(let i=0;i<250;i++){
      const p=b.correct(restPose(),.02)
      rig.apply(p)
      states.add(b.state)
      if(i%5===0)assert.ok(lowest(parts)>-.001)
    }
    assert.equal(states.has('起身'),force===5)
    assert.equal(b.state,'')
  }
})
