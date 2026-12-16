import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {advance,spawn,step} from './src/flight/simulation.js'
import {machines} from './src/flight/roster.js'
import {Box3} from 'three'

// Each build owns an independent kit, geometry and joint profile. Cache
// local modules by machine, and share Three.js exactly as mech.mjs does.
async function assemble(id){
  const shared=new URL('./src/',import.meta.url)
  const model=id==='V4-001'?shared:new URL('../models/'+id+'/',import.meta.url)
  const hooks=registerHooks({resolve(path,context,next){
    if(path.startsWith('three'))return next(path,{...context,parentURL:import.meta.url})
    if(!path.startsWith('.'))return next(path,context)
    const file=path.split('/').at(-1)
    const url=file==='kit.js'?new URL(file,shared):
      ['geometry.js','machine.json'].includes(file)?new URL(file,model):new URL(path,context.parentURL)
    url.search=id
    return {url:url.href,shortCircuit:true}
  }})
  try{
    const {setup,refs}=await import('./src/model.js')
    const {parts,root}=await import('./src/kit.js')
    const {default:spec}=await import('./src/machine.json',{with:{type:'json'}})
    setup()
    if(spec.motion==='auto'){
      const {inferMotion}=await import('./src/motion/bind.js')
      spec.motion=inferMotion(parts,spec.height)
    }
    const {lowest}=await import('./src/motion/detail.js')
    const {createPilot}=await import('./src/flight/pilot.js')
    const {createGear}=await import('./src/flight/gear.js')
    return {parts,refs,root,lowest,update:createPilot(parts),gear:createGear(root,parts)}
  }finally{
    hooks.deregister()
  }
}
const gale=await assemble('V4-003')
const {parts,refs,lowest,update}=gale

test('青鸾悬停展开、推进后掠、横移压低同侧翼，复位无残留',()=>{
  const idle=spawn()
  update(idle,0)
  const start=parts.map(p=>p.position.clone())
  const flight={...idle,grounded:false,hover:true}
  const span=()=>refs.C12.position.x-refs.C31.position.x
  update(flight,0)
  const wide=span()
  update({...flight,boost:true,forward:52},0)
  assert.ok(span()<wide-15)
  for(const direction of [1,-1]){
    update({...flight,boost:true,right:52*direction},0)
    assert.ok(direction*(refs.C12.position.y-refs.C31.position.y)>20)
  }
  update(idle,0)
  parts.forEach((p,i)=>assert.ok(p.position.distanceTo(start[i])<1e-6,p.idCode))
})

test('跑步、短冲、上升、悬停、反向、俯冲、落地的机体网格始终在地面以上',()=>{
  for(const fps of [30,120]){
    const state=spawn()
    update(state,0)
    for(let i=0;i<fps*4;i++){
      const t=i/fps
      for(let j=0;j<Math.round(1/(step*fps));j++){
        advance(state,{yaw:.5*Math.sin(t*3),forward:t<1.5?1:t<2.25?-1:0,right:t>=2.25&&t<2.75?1:0,
          jump:i===fps&&!j,up:t>=1&&t<2,down:t>=2.75,boost:t>=.5&&t<1.5})
      }
      update(state,1/fps)
      assert.ok(lowest(parts)>-1e-5,`${fps} fps，${t} 秒`)
    }
    assert.ok(state.grounded)
    assert.ok(Math.abs(lowest(parts))<.01)
  }
})

for(const id of Object.keys(machines)){
  test(id+' 换装、瞄准、击发、挥刃、失衡与复起保持装备跟手，切回试飞隐藏道具',async()=>{
    const {parts,root,lowest,update,gear}=id==='V4-003'?gale:await assemble(id)
    const original=new Set(root.children)
    const state=spawn()
    const visible=()=>root.children.filter(c=>!original.has(c)&&c.visible)
    const palm=parts.find(p=>p.mod==='armR'&&/掌骨|手掌|掌部/.test(p.label))
    for(const slot of [0,1,2]){
      const b=state.battle={slot,down:0,aim:0,accent:0x4defff,kick:0,slash:0,hit:0,preview:true}
      update(state,0)
      const tip=gear(state,0)
      assert.equal(visible().length,1)
      const prop=visible()[0]
      assert.ok(tip.grip.distanceTo(palm.position)<1e-5)
      const start=tip.clone()
      b.preview=false
      for(let frame=0;frame<=90;frame++){
        b.aim=.68*Math.sin(frame/7)
        b.kick=slot===2?0:Math.max(0,1-frame/10)
        b.slash=slot===2?Math.max(0,1-frame/24):0
        b.hit=Math.max(0,1-Math.abs(frame-34)/8)
        b.down=Math.max(0,1-Math.abs(frame-60)/17)
        update(state,1/60)
        const point=gear(state,1/60)
        assert.ok(Number.isFinite(point.lengthSq()))
        assert.ok(point.grip.distanceTo(palm.position)<1e-5)
        assert.ok(lowest(parts)>-1e-4,'机体穿地，帧 '+frame)
        assert.equal(prop.visible,b.down<.4)
        if(prop.visible){
          prop.updateWorldMatrix(true,true)
          assert.ok(new Box3().setFromObject(prop,true).min.y>=-.001,'装备穿地，帧 '+frame)
        }
      }
      b.preview=true
      b.aim=0
      update(state,0)
      assert.ok(gear(state,0).distanceTo(start)<1e-5)
    }
    root.position.set(-21,13,104)
    root.rotation.y=1.4
    root.scale.setScalar(.015)
    update(state,0)
    const point=gear(state,0)
    assert.ok(point.grip.distanceTo(root.localToWorld(palm.position.clone()))<1e-5)
    state.battle.respawn=2
    assert.equal(gear(state,0),null)
    assert.equal(visible().length,0)
    root.position.setScalar(0)
    root.rotation.y=0
    root.scale.setScalar(1)
    state.battle.respawn=0
    gear(state,0)
    assert.equal(gear(spawn(),0),null)
    assert.equal(visible().length,0)
  })
}
