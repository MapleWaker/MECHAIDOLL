import assert from 'node:assert/strict'
import {AnimationMixer,Box3,LoopOnce,Matrix4,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gesture,transforms} from './kinematics.js'

// Read the browser's actual download using a separate loader. Check the
// transforms of the visible bodies, not just node counts or exported labels.
export async function verifyGLB(buffer,metadata){
  const bytes=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength)
  const {scene,animations}=await new GLTFLoader().parseAsync(bytes,'')
  const {parts,size}=metadata
  const extents=new Box3().setFromObject(scene).getSize(new Vector3()).multiplyScalar(1000).toArray()
  for(let i=0;i<3;i++)assert.ok(Math.abs(extents[i]-size[i])<.0006)
  const mounts=new Map(),meshes=new Map()
  scene.traverse(o=>{
    if(o.userData.part)mounts.set(o.userData.part,o)
    if(o.userData.id)meshes.set(o.userData.id,o)
  })
  assert.equal(mounts.size,parts.length)
  assert.equal(meshes.size,parts.length)
  for(const p of parts){
    const m=meshes.get(p.id),node=mounts.get(p.id)
    assert.equal(m.parent,node)
    assert.equal(node.parent.userData.part??null,p.parent)
    assert.equal(m.userData.group,p.group)
    assert.equal(node.userData.step,p.index+1)
    assert.deepEqual(node.userData.withdrawalMM,p.path||[])
    assert.deepEqual(node.userData.jointMM,p.joint)
    assert.deepEqual(node.userData.sites,p.sites)
    let corners=0
    m.traverse(o=>{if(o.isMesh)corners+=o.geometry.index.count})
    assert.equal(corners,p.faces.reduce((n,[,count])=>n+count,0),p.id+' 导出面数')
  }
  const unit=new Matrix4().makeScale(.001,.001,.001)
  const check=(p,expected)=>{
    const actual=meshes.get(p.id).matrixWorld.elements
    unit.clone().multiply(expected).elements.forEach((x,i)=>{
      assert.ok(Math.abs(x-actual[i])<1e-7,p.id+' 位置或旋转不一致 '+i+' / '+x+' / '+actual[i])
    })
  }
  for(const p of parts)check(p,new Matrix4())
  const mixer=new AnimationMixer(scene)
  assert.deepEqual(animations.map(a=>a.name),['Joint study','Assembly'])
  function play(clip){
    mixer.stopAllAction()
    const action=mixer.clipAction(clip)
    action.clampWhenFinished=true
    action.setLoop(LoopOnce,1).play()
  }
  function seek(t){
    mixer.setTime(t)
    scene.updateMatrixWorld(true)
  }
  play(animations[0])
  for(let frame=0;frame<=120;frame++){
    seek(frame/20)
    const target=transforms(parts,gesture(frame/120))
    for(const p of parts)check(p,target.get(p.id))
  }
  play(animations[1])
  for(const p of parts.slice(1)){
    const time=p.index*.32
    seek(time-.01)
    assert.equal(mounts.get(p.id).scale.x,0)
    const path=p.path.toReversed().concat([[0,0,0]])
    for(let k=1;k<path.length;k++){
      seek(time+.30*(k-.5)/(path.length-1))
      const point=path[k].map((v,i)=>(v+path[k-1][i])/2)
      check(p,new Matrix4().makeTranslation(...point))
    }
  }
  seek(animations[1].duration)
  for(const p of parts)check(p,new Matrix4())
}

export function verifySTL(bytes,p){
  assert.equal(bytes.readUInt32LE(80),p.faces.reduce((n,[,corners])=>n+corners/3,0))
  assert.match(bytes.toString('ascii',0,80),new RegExp('V4-001 R03 '+p.id))
  assert.equal(bytes.length,84+50*bytes.readUInt32LE(80))
  const box=new Box3()
  for(let i=84;i<bytes.length;i+=50)for(const j of [12,24,36]){
    box.expandByPoint(new Vector3(...[0,4,8].map(k=>bytes.readFloatLE(i+j+k))))
  }
  assert.ok(box.min.length()<.0001)
  box.max.toArray().forEach((v,i)=>assert.ok(Math.abs(v-p.metric.size[i])<.0006))
}
