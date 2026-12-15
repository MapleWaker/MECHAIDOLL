import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T,parts} from './src/kit.js'
import {setup,refs} from './src/model.js'
import {createRig,restPose,limits} from './src/motion/rig.js'
import {reach,stand} from './src/motion/ik.js'

setup()
const rig=createRig(parts)
test('移动骨盆时双脚贴地并保持锚点，抬脚时另一只脚不滑',()=>{
  for(const x of [-7,0,7])for(const z of [-10,0,6]){
    const p=restPose()
    p.base=[x,-5,z]
    rig.apply(stand(p))
    for(const foot of rig.feet)assert.ok(foot.center.distanceTo(foot.rest)<1e-4)
    rig.apply(stand(p,{L:[4,8,5]}))
    assert.ok(rig.feet[1].center.distanceTo(rig.feet[1].rest)<1e-4)
    assert.ok(rig.feet[0].center.distanceTo(rig.feet[0].rest.clone().add(new T.Vector3(4,8,5)))<1e-4)
  }
})
test('两侧手掌可触及目标、转腰后保持接触，过远目标停在可达范围内',()=>{
  for(const [side,sign] of [['L',1],['R',-1]]){
    const pose=restPose()
    rig.forward(pose)
    const goal=rig.hands[side].clone().add(new T.Vector3(sign*4,15,17))
    for(const angle of [0,8,-7,0]){
      pose.waist[0]=angle
      const gap=reach(rig,pose,side,goal)
      rig.apply(pose)
      assert.ok(gap<.1,side+' '+angle+' 误差 '+gap)
      assert.ok(rig.hands[side].distanceTo(goal)<.1)
    }
    assert.ok(reach(rig,pose,side,new T.Vector3(0,1500,0))>1000)
    for(const [id,angles] of Object.entries(pose))limits(id)?.forEach(([,min,max],i)=>{
      assert.ok(angles[i]>=min&&angles[i]<=max)
    })
  }
})
test('同一涂装组中的手指可独立运动，装配复位和脚尖接地精确',()=>{
  const pose=restPose()
  pose.fineL[3]=35
  pose.fineR[0]=20
  rig.apply(pose)
  const group=refs.E12.children
  assert.equal(new Set(group.map(m=>m.digit)).size,5)
  for(const m of group)assert.equal(m.rotation.z!==0,m.digit===1)
  assert.ok(refs.H09.position.y>refs.H09.rest.y)
  rig.apply(restPose())
  for(const m of group)assert.ok(m.position.length()<1e-7&&m.rotation.z===0)
})
