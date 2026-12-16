import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parts} from './src/kit.js'
import {setup} from './src/model.js'
import {createRig,restPose} from './src/motion/rig.js'
import {actions} from './src/motion/library.js'
import {clipNames} from './src/motion/labels.js'
import {compose,readBvh,exportBook,importBook} from './src/motion/compose.js'
import {exportSequence,importSequence,sequence} from './src/motion/sequence.js'
setup()
const library=actions(createRig(parts))

test('英文动作库名称和组合指令生成与中文相同的关键帧',()=>{
  assert.deepEqual(compose('Walk + wave, then nod',library),compose('边走边挥手，然后点头',library))
  assert.deepEqual(compose('WALK and Wave + Look Around then Kneel',library),compose('边走边挥手，同时转头观察，然后单膝跪地',library))
  for(const [id,clip] of Object.entries(library)){
    assert.ok(clipNames[id],id)
    assert.deepEqual(compose(clipNames[id],library),compose(clip.name,library))
  }
  assert.throws(()=>compose('Run then unknown',library))
})

test('用中文叠加三层动作并串联下一段，无法识别的指令保留原稿',()=>{
  const f=compose('边走边挥手，同时转头观察，然后单膝跪地',library)
  assert.ok(f.length<=32&&f.length>15)
  assert.ok(f.some(({pose:p})=>p.elbowL[0]>35&&Math.abs(p.head[0])>18&&p.kneeR[0]>26))
  assert.ok(f.some(({pose:p})=>p.kneeR[0]>110))
  assert.deepEqual(importSequence(exportSequence(f)),f)
  assert.throws(()=>compose('行走+后退',library))
  assert.throws(()=>compose('行走然后未知',library))
})

test('自定义贝塞尔段不越界，旧动作字段可省，收藏与草稿各自往返',()=>{
  const a=restPose(),b=restPose()
  b.head[0]=48
  const f=[{ms:800,pose:a,curve:[.2,.8,.6,1]},{ms:800,pose:b}]
  assert.ok(sequence(f).sample(.25).head[0]>35)
  for(let i=0;i<120;i++){
    const x=sequence(f).sample(i/120).head[0]
    assert.ok(x>=0&&x<=48)
  }
  const collection=[{name:'转头',frames:f}]
  assert.deepEqual(importBook(exportBook(f,collection)),{frames:f,collection})
  const old=exportSequence(f)
  delete old.frames[0].pose.fineL
  assert.deepEqual(importSequence(old),f)
  old.frames[0].curve=[0,3,0,1]
  assert.throws(()=>importSequence(old))
})

test('动作、草稿与收藏仅接受 MECHAIDOLL 的格式标识',()=>{
  const frames=[{ms:500,pose:restPose()}]
  const book=exportBook(frames,[{name:'待机',frames}])
  assert.equal(book.format,'MECHAIDOLL.MotionBook')
  assert.equal(book.draft.format,'MECHAIDOLL.Motion')
  assert.equal(book.clips[0].motion.format,'MECHAIDOLL.Motion')
  assert.throws(()=>importBook({...book,format:'Other.MotionBook'}))
  const other={...book.draft,format:'Other.Motion'}
  assert.throws(()=>importSequence(other))
  assert.throws(()=>importBook({...book,draft:other}))
  assert.throws(()=>importBook({...book,clips:[{name:'待机',motion:other}]}))
})

test('BVH 载入关节相对首帧的旋转，拒绝不完整帧与不可映射骨架',()=>{
  const text='HIERARCHY\nROOT Hips\n{\nOFFSET 0 0 0\nCHANNELS 3 Xrotation Yrotation Zrotation\nJOINT Head\n{\nOFFSET 0 1 0\nCHANNELS 3 Xrotation Yrotation Zrotation\nEnd Site\n{\nOFFSET 0 1 0\n}\n}\n}\nMOTION\nFrames: 2\nFrame Time: 0.3\n0 0 0 0 10 0\n0 0 0 0 45 0'
  const f=readBvh(text)
  assert.equal(f[1].ms,300)
  assert.ok(Math.abs(f[1].pose.head[0]-35)<.001)
  assert.throws(()=>readBvh(text.replace('Frames: 2','Frames: 200')))
  assert.throws(()=>readBvh(text.replace('Head','Toy')))
})
