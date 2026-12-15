import test from 'node:test'
import assert from 'node:assert/strict'
import {botTier,createBots,rangeToWall,tickBots} from './src/flight/bots.js'
import {buildings} from './src/flight/field-layout.js'
import {spawn,step} from './src/flight/simulation.js'

function game(practice=false){
  return {...spawn(),battle:{bots:createBots(),practice,shots:[],events:[],kills:0,invuln:0,respawn:0}}
}
function run(s,seconds){
  for(let i=0;i<Math.round(seconds/step);i++)tickBots(s,step)
}

test('机库、平台和甲板遮挡使用相同的距离，平行光线与边界也可求交',()=>{
  const {x,z,h,w,d}=buildings[0]
  const origin={x,y:h/2,z:z+d/2+8},dir={x:0,y:0,z:-1}
  assert.equal(rangeToWall(origin,dir,50),8)
  assert.equal(rangeToWall(origin,dir,5),5)
  assert.equal(rangeToWall({...origin,x:x+w/2},dir,50),8)
  assert.equal(rangeToWall({...origin,y:h+1},dir,10),10)
  assert.equal(rangeToWall({x,y:h+3,z},{x:0,y:-1,z:0},100),3)
  assert.equal(rangeToWall({x:0,y:12,z:0},{x:0,y:-1,z:0},100),12)
  assert.equal(rangeToWall({x:0,y:12,z:0},{x:0,y:1,z:0},100),100)
})

test('练习模式全程静默，击败数量不增加难度',()=>{
  const s=game(true)
  s.battle.kills=40
  run(s,10)
  assert.equal(botTier(s.battle),0)
  assert.equal(s.battle.shots.length,0)
  assert.ok(s.battle.bots.every(b=>!b.charge&&Math.hypot(b.vx,b.vy,b.vz)>0))
})

test('预警先于发射，硬直中断蓄能，复活和无敌期间不发射',()=>{
  const s=game(),a=s.battle.bots[0]
  run(s,1.35)
  assert.ok(a.charge>0&&a.charge<1)
  assert.equal(s.battle.shots.length,0)
  const position=[a.x,a.y,a.z]
  a.stun=.4
  a.flash=1
  run(s,.3)
  assert.deepEqual(position,[a.x,a.y,a.z])
  assert.deepEqual([a.vx,a.vy,a.vz,a.flash,a.charge],[0,0,0,0,0])
  s.battle.invuln=2
  run(s,2)
  s.battle.invuln=0
  s.battle.respawn=2
  run(s,2)
  assert.equal(s.battle.shots.length,0)
  s.battle.respawn=0
  run(s,2)
  assert.ok(s.battle.shots.length>0)
  assert.ok(s.battle.shots.every(p=>p.enemy&&p.damage>=8&&p.damage<=15))
})

test('机器人重生后按阶段增加耐久，不继承上一次的速度与预警',()=>{
  const s=game(),a=s.battle.bots[0],base=a.hp
  for(const kills of [3,4,8,19]){
    s.battle.kills=kills
    const tier=kills<4?0:kills<8?1:2
    assert.equal(botTier(s.battle),tier)
    Object.assign(a,{hp:0,respawn:3,stun:.2,charge:.91})
    run(s,3-step)
    assert.ok(!a.hp&&!a.visible)
    run(s,step)
    assert.equal(a.maxHp,Math.round(base*(1+.15*tier)))
    assert.equal(a.hp,a.maxHp)
    assert.deepEqual([a.vx,a.vy,a.vz,a.charge,a.stun],[0,0,0,0,0])
    assert.ok(Math.hypot(a.x-s.x,a.z-s.z)>14)
  }
  assert.equal(s.battle.events.filter(e=>e.type==='spawn').length,4)
})

test('从跑道跨过机库追至地图角落，再跟随高空机体，全程不穿墙',()=>{
  const s=game(true)
  for(const [x,y,z] of [[-132,0,-120],[126,47,146]]){
    Object.assign(s,{x,y,z})
    const found=new Set()
    for(let i=0;i<16/step;i++){
      tickBots(s,step)
      for(const b of s.battle.bots){
        if(b.visible&&Math.hypot(b.x-x,b.y-y,b.z-z)<62)found.add(b.id)
        for(const p of buildings){
          const above=b.y-b.radius>=p.h
          const outside=Math.abs(b.x-p.x)>=p.w/2+b.radius||Math.abs(b.z-p.z)>=p.d/2+b.radius
          assert.ok(above||outside)
        }
      }
    }
    assert.equal(found.size,3)
  }
})
