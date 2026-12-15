import test from 'node:test'
import assert from 'node:assert/strict'
import {setup} from './src/model.js'
import {T,parts} from './src/kit.js'
import {createRig} from './src/motion/rig.js'
import {locomotion} from './src/motion/driver.js'
import {course,followTerrain} from './src/motion/terrain.js'
import {legScale as u} from './src/motion/rig.js'

setup()
const rig=createRig(parts)
test('每道矮障只在横杆的十毫米宽度内抬高地面，经过后回到平地',()=>{
  for(const z of [-72,0,63]){
    const {floor,step}=course('hurdle',z)
    for(const i of [-3,-1,1,3])for(const d of [-25,-5.1,-4.9,0,4.9,5.1,25]){
      assert.equal(floor(i*step+d*u-z),Math.abs(d)<5?8*u:0)
    }
  }
})
test('平移模式锁住朝向，侧移与倒车保持各自方向',()=>{
  for(const [angle,dir,state] of [[Math.PI/2,'x','侧移'],[Math.PI,'z','后退']]){
    const d=locomotion()
    d.sample(1,angle,1,true)
    assert.equal(d.heading,0)
    assert.equal(d.state,state)
    assert.ok(Math.abs(d[dir])>8)
    assert.ok(Math.abs(d[dir==='x'?'z':'x'])<.01)
  }
})
test('从三个方向经过斜面、台阶和矮障，逐顶点核对足底净空和支撑',()=>{
  const point=new T.Vector3()
  for(const type of ['slope','stairs','hurdle'])for(const angle of [0,.47,Math.PI]){
    const drive=locomotion()
    for(let i=0;i<160;i++){
      const pose=drive.sample(.03,angle,1)
      const surface=course(type,drive.z)
      followTerrain(rig,pose,drive.heading,surface)
      rig.apply(pose,drive.heading,surface.floor)
      let clearance=Infinity
      for(const {foot} of rig.limbs)for(const p of foot.groups)for(const m of p.children){
        m.updateWorldMatrix(true,false)
        const v=m.geometry.attributes.position
        for(let j=0;j<v.count;j++){
          point.fromBufferAttribute(v,j).applyMatrix4(m.matrixWorld)
          clearance=Math.min(clearance,point.y-surface.floor(point.z))
        }
      }
      assert.ok(Math.abs(clearance)<.00001,type+' '+i+' '+clearance)
    }
  }
})
