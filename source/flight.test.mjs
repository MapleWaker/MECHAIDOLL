import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,step,advance,ceiling,floorAt,gates} from './src/flight/simulation.js'
import {buildings} from './src/flight/field-layout.js'
function run(s,seconds,input={}){
  const c={yaw:0,forward:0,right:0,...input}
  for(let i=0;i<Math.round(seconds/step);i++){
    advance(s,c)
    c.pulse=c.jump=false
  }
  return s
}
test('短冲、续推、空中反向和松开滑行',()=>{
  const s=spawn()
  run(s,.15,{pulse:{forward:1}})
  assert.ok(-s.vz>45&&s.boost)
  run(s,.5)
  assert.ok(!s.boost&&Math.abs(s.vz)<2)
  run(s,.6,{boost:true,jump:true,up:true})
  assert.ok(!s.grounded&&s.y>6&&-s.vz>51)
  run(s,.2,{boost:true,forward:-1})
  assert.ok(s.hover&&s.vz>44)
  const altitude=s.y
  run(s,1)
  assert.ok(s.hover&&s.y-altitude<.1&&s.vz<1)
  run(s,1,{down:true})
  assert.ok(s.grounded&&!s.hover)
})
test('轻按跳跃自然落地，长按升空限高，耗尽降落，着陆后才能恢复',()=>{
  const s=run(spawn(),.3,{jump:true})
  assert.ok(s.y>2&&!s.hover)
  run(s,.6)
  assert.ok(s.grounded&&s.landing>0)
  run(s,4,{jump:true,up:true})
  assert.equal(s.y,ceiling)
  run(s,3.3,{up:true})
  assert.ok(s.empty&&s.energy===0&&!s.hover&&s.vy<0)
  run(s,3)
  assert.ok(s.grounded&&!s.empty&&s.energy>15)
})
test('快速推进不能穿过墙面，沿墙滑动、屋顶着陆和走下平台',()=>{
  for(const {x,z,w,d,h} of buildings){
    const s=Object.assign(spawn(),{x,z:z+d/2+1.5,vz:-52})
    run(s,.08,{boost:true,forward:1,right:1})
    assert.ok(s.z>=z+d/2+1.31&&s.x>x)
    Object.assign(s,{x,z,y:h+2,grounded:false,vx:0,vz:0})
    run(s,.3,{down:true})
    assert.equal(s.y,h)
    assert.ok(s.grounded)
  }
  const s=Object.assign(spawn(),{x:24,y:9,z:116})
  run(s,2.1,{right:-1})
  assert.equal(s.y,0)
  assert.equal(floorAt(s.x,s.z),0)
})
test('穿环按顺序判定，原地与过高擦过不计分，冲过首环不中断驾驶',()=>{
  const s=run(spawn(),1)
  assert.equal(s.elapsed,0)
  run(s,1,{boost:true})
  assert.equal(s.passed,1)
  run(s,1.3,{boost:true})
  assert.equal(s.passed,1)
  const miss=Object.assign(spawn(),{y:15,z:gates[0].z+1,grounded:false})
  run(miss,.1,{boost:true})
  assert.equal(miss.passed,0)
})
test('轻点侧向短冲，松开全部按键后仍保持方向',()=>{
  const s=run(spawn(),.23,{pulse:{right:1}})
  assert.ok(s.x>8&&s.z===148&&s.vx>50)
})
test('连续高速穿过八环，不重设位置或能量，计时完成后仍能自由驾驶',()=>{
  const s=spawn()
  // In seconds and degrees, relative to the launch strip. Each gate refuels
  // the next leg, including the hairpin around the north end of the course.
  const legs=[
    [.9,0],[.33,0,'up'],[.82,0],[.46,0,'up'],[.52,0],
    [.49,-26,'up'],[.89,-26],[.25,-44,'down'],[.97,-44],
    [.31,-162,'down'],[1.37,-162],[.35,-192,'up'],[1.44,-192],
    [.25,-222,'down'],[1.27,-222]
  ]
  for(const [seconds,degrees,key] of legs){
    run(s,seconds,{yaw:degrees*Math.PI/180,forward:1,boost:true,
      jump:key==='up',up:key==='up',down:key==='down'})
    assert.ok(!s.empty)
  }
  assert.equal(s.passed,gates.length)
  const finish=s.elapsed,x=s.x
  run(s,1,{right:1})
  assert.equal(s.elapsed,finish)
  assert.notEqual(s.x,x)
})
