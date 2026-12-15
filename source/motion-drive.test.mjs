import {test} from 'node:test'
import assert from 'node:assert/strict'
import {locomotion} from './src/motion/driver.js'
import {clips} from './src/motion/clips.js'
import {createRig,joints,limits} from './src/motion/rig.js'
import {setup} from './src/model.js'
import {parts} from './src/kit.js'

test('转弯时保留向前的惯性，躯干压向弯内，头部反向调平',()=>{
  for(const sign of [1,-1]){
    const drive=locomotion()
    drive.sample(1,0,2)
    const start=drive.z
    const pose=drive.sample(.12,sign*Math.PI/2,2)
    assert.ok(sign*drive.heading>0&&sign*drive.heading<Math.PI/4)
    assert.ok(drive.z-start>sign*drive.x&&sign*drive.x>0)
    assert.ok(sign*pose.waist[2]<-3&&sign*pose.head[2]>1)
  }
})

test('松开方向后减速、收步，重心回弹后保持静止',()=>{
  const drive=locomotion()
  drive.sample(1,0,2)
  const start=drive.z
  drive.sample(.1,0,2)
  assert.ok(Math.abs(drive.z-start-.1*clips.run.velocity)<1e-5)
  let last=drive.z,step=Infinity
  for(let i=0;i<5;i++){
    drive.sample(.08,0,0)
    assert.equal(drive.state,'制动')
    assert.ok(drive.z>last&&drive.z-last<step)
    step=drive.z-last
    last=drive.z
  }
  const brake=drive.sample(0,0,0)
  const rest=drive.sample(.6,0,0)
  assert.equal(drive.state,'待机')
  assert.ok(brake.waist[1]<0&&brake.base[1]<rest.base[1])
  const stopped=drive.z
  drive.sample(.4,0,0)
  assert.equal(drive.z,stopped)
})

test('急转、反向与制动不越过关节限位，30 和 120 帧下轨迹一致',()=>{
  function path(fps){
    const drive=locomotion()
    for(const [angle,speed] of [[0,2],[Math.PI,2],[-Math.PI/2,1],[0,0]]){
      for(let i=0;i<fps;i++){
        const heading=drive.heading
        const pose=drive.sample(1/fps,angle,speed)
        assert.ok(Math.abs(drive.heading-heading)<7/fps)
        for(const id in joints)limits(id).forEach(([,low,high],i)=>{
          assert.ok(pose[id][i]>=low-1e-5&&pose[id][i]<=high+1e-5,id)
        })
      }
      if(speed)assert.ok(Math.cos(drive.heading-angle)>.99)
    }
    return [drive.x,drive.z,drive.heading]
  }
  const slow=path(30),fast=path(120)
  slow.forEach((v,i)=>assert.ok(Math.abs(v-fast[i])<1e-5))
})

test('腾空后无法在空中急转或停止',()=>{
  const drive=locomotion()
  drive.sample(1,0,1)
  drive.leap()
  assert.ok(drive.sample(.55,0,1).air[0]>0)
  const z=drive.z
  assert.ok(drive.sample(.15,Math.PI,2).air[0]>0)
  drive.sample(.1,0,0)
  assert.equal(drive.heading,0)
  assert.ok(Math.abs(drive.z-z-.25*clips.walk.velocity)<1e-5)
})

test('行进间起跳时蓄力与落地双脚锁地，腾空平滑推进，恢复步态不拖脚',()=>{
  setup()
  const rig=createRig(parts)
  for(const [speed,clip] of [[1,clips.walk],[2,clips.run]]){
    const drive=locomotion()
    drive.sample(2,0,speed)
    drive.leap()
    let anchor,velocity=clip.velocity
    for(let i=1;i<=140;i++){
      const z=drive.z
      rig.apply(drive.sample(.01,0,speed),drive.heading)
      const next=(drive.z-z)*100
      assert.ok(Math.abs(next-velocity)<.25*clip.velocity,'水平速度突变 '+i)
      velocity=next
      if(i>=55&&i<=80)assert.ok(Math.abs(next-clip.velocity)<1e-5)
      const contact=rig.feet.map(f=>drive.z+f.center.z)
      if(i===25||i===95)anchor=contact
      if((i>=25&&i<=45)||(i>=95&&i<=112)){
        rig.feet.forEach((f,j)=>{
          assert.ok(Math.abs(f.height)<1e-5)
          assert.ok(Math.abs(contact[j]-anchor[j])<1e-5,'支撑脚滑动 '+i)
        })
      }
      if(i>112)assert.ok(rig.feet.some((f,j)=>f.height<1e-5&&Math.abs(contact[j]-anchor[j])<.4))
    }
    assert.equal(drive.state,speed===2?'奔跑':'行走')
  }
})
