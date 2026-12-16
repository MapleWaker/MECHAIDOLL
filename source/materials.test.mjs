import test from 'node:test'
import assert from 'node:assert/strict'
import {materials,surface,factorySurface,paintSurface,loadPaint,savePaint} from './src/materials.js'
import {setup,refs,exportModel} from './src/model.js'
import {parts} from './src/kit.js'

test('同色材质各自响应光照，切换表面处理后可恢复机体微调',()=>{
  const signatures=new Set()
  for(const id of Object.keys(materials)){
    const m=surface(id,'#436582')
    signatures.add([m.roughness,m.metalness,m.clearcoat,m.opacity,m.emissive.getHex()].join())
    assert.equal(m.color.getHexString(),'436582')
    assert.equal(m.emissive.getHex()!==0,id==='emitter')
    m.envMapIntensity=.61
    const original=factorySurface(m)
    const opacity=m.opacity
    paintSurface(m,original,'#749cbc','metal')
    assert.equal(m.metalness,.86)
    if(m.isMeshPhysicalMaterial)assert.equal(m.clearcoat,0)
    paintSurface(m,original,'#749cbc','factory')
    assert.equal(m.color.getHexString(),'749cbc')
    assert.equal(m.emissive.getHexString(),id==='emitter'?'749cbc':'000000')
    assert.equal(m.opacity,opacity)
    assert.deepEqual(factorySurface(m),original)
  }
  assert.equal(signatures.size,Object.keys(materials).length)
  assert.throws(()=>surface('unknown','#fff'),/未知材质/)
})

test('版本 1 旧涂装与手动选择的同名表面处理可区分',()=>{
  const groups=['white','glass','steel','light'].map((key,i)=>({key,idCode:'A0'+(i+1)}))
  const file={version:1,model:'QA-01',parts:{A01:['#123456','matte'],A02:['#222222','gloss'],A03:['#333333','metal'],A04:['#abcdef','metal']}}
  const read=data=>loadPaint(file.model,groups,data)
  const state=read(file)
  assert.deepEqual(state.map(([c,fx])=>fx),['factory','factory','factory','metal'])
  assert.deepEqual(savePaint(file.model,groups,state),file)
  state[0][1]='matte'
  state[2][1]='metal'
  const explicit=savePaint(file.model,groups,state)
  assert.deepEqual(explicit.parts,file.parts)
  assert.deepEqual(explicit.finishOverrides,['A01','A03'])
  assert.deepEqual(read(explicit),state)
  for(const bad of [{version:2},{model:'XY-01'},{finishOverrides:['B01']},{finishOverrides:'A01'},
    {parts:{...file.parts,A02:['#444444','factory']}},{parts:{...file.parts,A02:['#123456',['metal']]}}]){
    assert.equal(read({...file,...bad}),undefined)
  }
})

test('红隼可沿肩甲查到主架，主漆与固定防滑垫保持独立',()=>{
  setup()
  assert.equal(parts.length,96)
  const chain=[]
  for(let p=refs.E04;p;p=refs[p.design.mount])chain.push([p.idCode,p.design.material])
  assert.deepEqual(chain,[['E04','armor'],['E02','frame'],['E01','steel'],['B02','frame']])
  assert.equal(refs.B06.key,refs.B08.key)
  assert.notEqual(refs.B06.paint.metalness,refs.B08.paint.metalness)
  const sole=refs.G09
  const details=sole.children.filter(m=>m.material.name==='joint')
  assert.deepEqual(new Set(details.map(m=>m.material.userData.materialId)),new Set(['frame','rubber']))
  const original=details.map(m=>m.material.color.getHex())
  paintSurface(sole.paint,sole.factory,'#ff0000','metal')
  assert.deepEqual(details.map(m=>m.material.color.getHex()),original)
  const clone=exportModel().getObjectByName(sole.name)
  assert.deepEqual(clone.userData.design,JSON.parse(JSON.stringify(sole.design)))
  assert.ok(clone.children.some(m=>m.material.userData.finish==='metal'))
})
