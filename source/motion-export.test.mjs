import assert from 'node:assert/strict'
import test from 'node:test'
import {parts,T} from './src/kit.js'
import {setup} from './src/model.js'
import {createRig,restPose} from './src/motion/rig.js'
import {clips} from './src/motion/clips.js'
import {bake} from './src/motion/export.js'
import {sequence} from './src/motion/sequence.js'

setup()
const rig=createRig(parts)
test('在副本烘焙，不改实时姿势，独立播放保留腕指、连杆、米制单位和零件',()=>{
  rig.apply(clips.run.sample(.21))
  const pos=parts.map(p=>p.position.clone())
  const {out,clip}=bake(clips.wave,'wave')
  assert.equal(out.scale.x,.001)
  assert.equal(clip.duration,clips.wave.seconds)
  const mixer=new T.AnimationMixer(out)
  mixer.clipAction(clip).play()
  mixer.setTime(.46*clip.duration)
  const hand=out.getObjectByName(parts.find(p=>p.idCode==='E12').name)
  assert.ok(hand.children.some(m=>m.rotation.z>.1))
  assert.ok(out.getObjectByName('Linkages').children.some(m=>m.scale.y>1))
  for(const [i,p] of parts.entries()){
    assert.ok(p.position.equals(pos[i]))
    assert.equal(out.getObjectByName(p.name).userData.id,p.idCode)
  }
  for(const track of clip.tracks){
    assert.ok([...track.values].every(Number.isFinite))
    if(!track.name.endsWith('quaternion'))continue
    for(let i=4;i<track.values.length;i+=4){
      const a=new T.Quaternion().fromArray(track.values,i-4)
      const b=new T.Quaternion().fromArray(track.values,i)
      assert.ok(a.dot(b)>=0)
    }
  }
})
test('自编动画精准落在原始关键帧，单帧静态姿势不伪造动画',()=>{
  const pose=restPose(),frame={ms:700,pose}
  assert.throws(()=>bake(sequence([frame]),'still',true),/包含运动/)
  const track=sequence([frame,{ms:1100,pose:{...restPose(),elbowL:[64]}}])
  const {out,clip}=bake(track,'custom',true)
  const mixer=new T.AnimationMixer(out)
  mixer.clipAction(clip).play()
  mixer.setTime(.7)
  assert.ok(Math.abs(out.getObjectByName(parts.find(p=>p.idCode==='E08').name).rotation.x+64*Math.PI/180)<1e-4)
})
