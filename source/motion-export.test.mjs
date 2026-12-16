import assert from 'node:assert/strict'
import test from 'node:test'
import spec from './src/machine.json' with {type:'json'}
import {parts,T} from './src/kit.js'
import {setup} from './src/model.js'
import {createRig,restPose} from './src/motion/rig.js'
import {clips} from './src/motion/clips.js'
import {bake} from './src/motion/export.js'
import {actuators} from './src/motion/effects.js'
import {sequence} from './src/motion/sequence.js'

setup()
const rig=createRig(parts)
test('在副本烘焙，不改实时姿势，独立播放保留腕指、米制单位和零件',()=>{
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
  assert.ok(!out.getObjectByName('Linkages'))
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
test('附加连杆需主动开启，开关不改变行走姿势、落脚点或动画轨迹',t=>{
  const before=spec.motionLinkages
  t.after(()=>{
    if(before===undefined)delete spec.motionLinkages
    else spec.motionLinkages=before
  })
  function walk(){
    const effects=new T.Group(),update=actuators(rig,effects)
    const frames=Array.from({length:61},(_,i)=>{
      rig.apply(clips.walk.sample(i/60))
      update()
      return [...parts.flatMap(p=>[...p.position,...p.quaternion]),...rig.feet.flatMap(f=>[...f.center,f.height])]
    })
    const {out,clip}=bake(clips.walk,'walk')
    assert.equal(effects.children.length,out.getObjectByName('Linkages')?.children.length??0)
    const tracks=clip.tracks.filter(track=>out.getObjectByProperty('uuid',track.name.split('.')[0]).parent.name!=='Linkages')
    return {frames,tracks:tracks.map(track=>track.values),count:effects.children.length}
  }
  const normal=walk()
  assert.equal(normal.count,0)
  spec.motionLinkages=true
  const linked=walk()
  assert.ok(linked.count>0)
  assert.deepEqual(normal.frames,linked.frames)
  assert.deepEqual(normal.tracks,linked.tracks)
})
test('柔性零件在烘焙副本上保留固定点、局部形变和循环复位',t=>{
  const part=parts.find(p=>p.mod==='pack')
  const before=part.motionSurface
  t.after(()=>{
    if(before===undefined)delete part.motionSurface
    else part.motionSurface=before
  })
  // 仅在导出副本中让一个顶点沿 Y 轴移动，第二个顶点作为固定点。
  part.motionSurface=clone=>{
    assert.notEqual(clone,part)
    const mesh=clone.children[0]
    const geometry=mesh.geometry.clone()
    mesh.geometry=geometry
    const delta=new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3)
    delta.setY(0,1)
    geometry.morphTargetsRelative=true
    geometry.morphAttributes.position=[delta]
    mesh.updateMorphTargets()
    return (_,phase)=>{mesh.morphTargetInfluences[0]=Math.sin(Math.PI*phase)**2}
  }
  const {out,clip}=bake(clips.run,'run')
  const mesh=out.getObjectByName(part.name).children[0]
  const mixer=new T.AnimationMixer(out)
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  const y=i=>mesh.getVertexPosition(i,new T.Vector3()).y
  const start=y(0),fixed=y(1)
  mixer.setTime(clip.duration/2)
  assert.ok(y(0)-start>.99)
  assert.equal(y(1),fixed)
  mixer.setTime(clip.duration)
  assert.ok(Math.abs(y(0)-start)<1e-5)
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
