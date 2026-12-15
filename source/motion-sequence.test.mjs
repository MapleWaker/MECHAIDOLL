import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clips} from './src/motion/clips.js'
import {restPose,mechanisms} from './src/motion/rig.js'
import {capacity,sequence,exportSequence,importSequence} from './src/motion/sequence.js'
import {exportBook,importBook} from './src/motion/compose.js'

test('不同帧长下连续插值，中间帧不停顿，折返不过冲，首尾相接',()=>{
  const frames=[[-40,200],[-35,3000],[52,300],[28,900]].map(([yaw,ms])=>({
    ms,pose:{...restPose(),head:[yaw,0,0]}
  }))
  const track=sequence(frames)
  assert.equal(track.seconds,4.4)
  const yaw=t=>track.sample(t).head[0]
  for(const [i,t] of track.times.entries()){
    assert.equal(track.at(t),i)
    assert.equal(yaw(t),frames[i].pose.head[0])
    const next=(i+1)%frames.length,end=track.times[next]||1
    for(let j=0;j<100;j++){
      const v=yaw(t+(end-t)*j/100)
      assert.ok(v>=Math.min(yaw(t),yaw(end))&&v<=Math.max(yaw(t),yaw(end)))
    }
  }
  const mid=track.times[1]
  assert.ok(yaw(mid+1e-6)-yaw(mid-1e-6)>.0001)
  assert.deepEqual(track.sample(0),track.sample(1))
  assert.deepEqual(sequence([frames[1]]).sample(.5),frames[1].pose)
  assert.equal(frames[1].pose.head[0],-35)
})

test('动作 JSON 往返保留预设姿势，拒绝涂装、缺轴、越限、非法帧数和时间',()=>{
  const frames=Object.values(clips).map(c=>({ms:800,pose:c.sample(.52)}))
  const data=exportSequence(frames)
  assert.deepEqual(importSequence(data),frames)
  assert.throws(()=>importSequence({model:data.model,version:1,parts:{}}))
  for(const damage of [
    d=>d.version++,d=>d.frames=[],d=>d.frames=Array(capacity+1).fill(d.frames[0]),
    d=>d.frames[0].ms=199,d=>d.frames[0].ms=850,d=>delete d.frames[1].pose.hipL,
    d=>d.frames[0].pose.air=[-1],d=>d.frames[0].pose.elbowR=[114],
    d=>d.frames[0].pose.base=[NaN,0,0],d=>d.frames[0].pose.kneeR=[0,0]
  ]){
    const copy=structuredClone(data)
    damage(copy)
    assert.throws(()=>importSequence(copy))
  }
})

test('机构按稳定 ID 跨机迁移，缺项和旧稿回到装配值，草稿、收藏与曲线保留开合度',t=>{
  const original=[...mechanisms]
  t.after(()=>mechanisms.splice(0,mechanisms.length,...original))
  mechanisms.length=0
  const legacy=exportSequence([{ms:800,pose:restPose()}])
  assert.ok(!Object.hasOwn(legacy.frames[0].pose,'mechanisms'))

  const wings={id:'wings',rest:100},vents={id:'rearVents',rest:0}
  mechanisms.push(wings,vents)
  assert.deepEqual(importSequence(legacy)[0].pose.mechanisms,[100,0])
  const frames=[
    {ms:800,pose:restPose(),curve:[.2,.8,.6,1]},
    {ms:800,pose:{...restPose(),mechanisms:[0,68.5]}}
  ]
  const collection=[{name:'收翼散热',frames}]
  const book=JSON.parse(JSON.stringify(exportBook(frames,collection)))
  assert.deepEqual(book.draft.frames[1].pose.mechanisms,{wings:0,rearVents:68.5})
  const restored=importBook(book)
  assert.deepEqual(restored,{frames,collection})
  const track=sequence(restored.frames)
  assert.deepEqual(track.sample(.5).mechanisms,[0,68.5])
  assert.deepEqual(track.sample(0).mechanisms,track.sample(1).mechanisms)
  const [fold,heat]=track.sample(.25).mechanisms
  assert.ok(fold>0&&fold<50&&heat>34.25&&heat<68.5)

  mechanisms.splice(0,2,vents,{id:'tail',rest:50},wings)
  assert.deepEqual(importSequence(book.draft)[1].pose.mechanisms,[68.5,50,0])
  mechanisms.splice(0,3,{id:'armor',rest:25},wings)
  assert.deepEqual(importBook(book).collection[0].frames[1].pose.mechanisms,[25,0])
  mechanisms.length=0
  assert.deepEqual(importSequence(book.draft)[1].pose.mechanisms,[])
})

test('拒绝机构索引数组、错误标识、非数字和跨机越限值',()=>{
  const data=exportSequence([{ms:800,pose:restPose()}])
  for(const bad of [null,0,'50',[30,20],new Map(),{jets:100.01},{jets:-.01},{jets:NaN},{jets:Infinity},
    {jets:'50'},{jets:null},{jets:[42]},{'bad key':20}]){
    data.frames[0].pose.mechanisms=bad
    assert.throws(()=>importSequence(data),/第 1 帧/)
  }
})
