import test from 'node:test'
import assert from 'node:assert/strict'
import {sortie,tickBattle,goal,duration,lives} from './src/flight/battle.js'
import {gear,machines,profile} from './src/flight/roster.js'
import {step} from './src/flight/simulation.js'

const pilot=(slot=0,practice=true,id='AY-05')=>sortie({id,slot},practice)
const tick=(s,inputs)=>tickBattle(s,{yaw:s.yaw,pitch:-s.battle.aim,forward:0,right:0,...inputs})
function run(s,seconds,inputs){
  for(let i=0;i<Math.round(seconds/step);i++)tick(s,inputs)
}

test('六机数值、装甲与轻量组件影响实际驾驶，整备时不计时',()=>{
  assert.equal(Object.keys(machines).length,6)
  for(const id of Object.keys(machines)){
    const base=pilot(1,true,id),light=sortie({id,mod:1}),armored=sortie({id,mod:2},false,true)
    assert.equal(armored.battle.hp,base.battle.hp+40)
    tick(armored,{fire:true})
    assert.deepEqual([armored.battle.elapsed,armored.battle.attacks],[0,0])
    for(const s of [base,light])run(s,1,{boost:true,forward:1})
    assert.ok(light.energy>base.energy)
    assert.equal(Math.round(-base.vz),machines[id].speed)
  }
  assert.ok(profile('AY-05',0).attack>profile('AY-05',1).attack)
  assert.equal(pilot(1,true,'SF-06').battle.ammo[1].count,36)
})

test('选近目标、轮换和解除锁定，隔着机库不能锁定或命中',()=>{
  const s=pilot(),b=s.battle,[a,next]=b.bots
  tick(s,{lock:true})
  assert.equal(b.locked,a)
  tick(s,{cycle:true})
  assert.equal(b.locked,next)
  tick(s,{lock:true})
  assert.equal(b.locked,null)
  Object.assign(s,{x:-25,z:149})
  Object.assign(a,{x:-25,y:3,z:109,stun:3})
  b.bots=[a]
  tick(s,{lock:true,fire:true})
  assert.ok(!a.visible&&b.locked===null&&b.miss>0)
  assert.equal(b.events.find(e=>e.type==='beam').to.z,135)
  assert.equal(a.hp,a.maxHp)
  b.locked=a
  run(s,.5)
  assert.equal(b.locked,null)
})

test('自由瞄准使用相机光线，弧光束瞬发，星脉命中有飞行时间，冷却独立',()=>{
  const s=pilot(),b=s.battle,t=b.bots[0]
  b.ray={origin:{x:0,y:3,z:153},dir:{x:0,y:0,z:-1}}
  tick(s,{fire:true})
  assert.equal(t.hp,t.maxHp-43)
  tick(s,{fire:true,slot:1})
  assert.equal(b.shots.length,1)
  assert.equal(b.hitCount,1)
  run(s,.2)
  assert.equal(b.hitCount,2)
  assert.ok(b.ammo[0].wait>0)
  assert.equal(b.ammo[0].count,gear[0].capacity-1)
  assert.equal(b.ammo[1].count,gear[1].capacity-1)
  tick(s,{switch:1})
  assert.equal(b.slot,2)
  tick(s,{switch:1})
  assert.equal(b.slot,0)
})

test('耗尽后在后台自动回充，切换不会跳过回充',()=>{
  const s=pilot(),b=s.battle,a=b.ammo[0]
  run(s,2.1,{fire:true})
  assert.ok(!a.count&&a.refill>0)
  tick(s,{slot:1})
  tick(s,{slot:0,fire:true})
  assert.equal(b.attacks,6)
  tick(s,{slot:1})
  run(s,1.4)
  assert.equal(a.count,6)
  assert.equal(a.refill,0)
})

test('青钛剑仙能从更远处突进，横斩多目标只计一次命中',()=>{
  for(const id of ['AY-05','QF-04']){
    const s=pilot(2,true,id),b=s.battle
    tick(s,{lock:true,fire:true})
    run(s,.55)
    assert.equal(b.kills,id==='QF-04'?1:0)
    if(id==='QF-04')assert.ok(s.z<134&&s.energy<100)
  }
  const s=pilot(2),b=s.battle
  b.bots.forEach((bot,i)=>Object.assign(bot,{x:i-1,z:144,y:3,stun:1,hp:60}))
  tick(s,{fire:true})
  run(s,.06)
  assert.ok(b.slash>0&&!b.hitCount)
  run(s,.1)
  assert.deepEqual([b.attacks,b.hitCount,b.kills,b.chain,b.score],[1,1,3,3,360])
  run(s,3.2)
  assert.ok(b.bots.every(t=>t.hp===t.maxHp))
})

test('硬直、倒地保护、重生保护和失去全部出击机会',()=>{
  const s=pilot(0,false),b=s.battle
  function impact(damage){
    b.shots.push({x:s.x,y:s.y+1.25,z:s.z,vx:0,vy:0,vz:39,life:1,damage,enemy:true})
    tick(s)
  }
  b.bots=[]
  for(let i=0;i<3;i++){
    impact(10)
    run(s,.22)
  }
  assert.ok(b.down>.8&&b.stun>0)
  impact(200)
  assert.equal(b.hp,s.tune.hp-30)
  run(s,1.2)
  for(let i=1;i<=lives;i++){
    impact(999)
    assert.equal(b.deaths,i)
    if(i===lives)break
    assert.ok(b.respawn>0)
    run(s,2.5)
    impact(999)
    assert.ok(b.hp===s.tune.hp&&b.invuln>0)
    run(s,2.1)
  }
  assert.equal(b.result,'挑战失败')
  const end=b.elapsed
  run(s,1)
  assert.equal(b.elapsed,end)
})

test('90 秒挑战超时判负，练习不计时限也无反击',()=>{
  for(const practice of [true,false]){
    const s=pilot(1,practice),b=s.battle
    b.elapsed=duration-.5
    run(s,6)
    assert.equal(b.result,practice?'':'挑战失败')
    assert.equal(b.hp,s.tune.hp)
  }
})

test('完整 AI 对战可以靠移动、选敌和持续攻击通过三阶段',()=>{
  const s=pilot(0,false),b=s.battle
  const kinds=new Set()
  for(let i=0;i<=duration/step&&!b.result;i++){
    tick(s,{fire:true,right:1,lock:!b.locked&&!(i%55)})
    for(const e of b.events)kinds.add(e.type)
    b.events.length=0
  }
  assert.equal(b.result,'胜利')
  assert.equal(b.kills,goal)
  assert.ok(b.elapsed<duration&&b.score>=goal*100&&b.hitCount<=b.attacks)
  for(const type of ['beam','hit','kill','enemy','spawn'])assert.ok(kinds.has(type))
})
