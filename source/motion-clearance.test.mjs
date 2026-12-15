import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Group,Mesh} from 'three'
import {mechanismClearance} from './src/motion/clearance.js'

const panel=[-2,-2,0, 2,-2,0, 0,2,0]
const rib=[0,-.5,-1, 0,-.5,1, 0,.5,0]
function part(idCode,vertices,x=0,y=0){
  const p=new Group(),geometry=new BufferGeometry()
  p.idCode=idCode
  p.position.set(x,y,0)
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  if(vertices===panel)geometry.setIndex([0,1,2])
  p.add(new Mesh(geometry))
  return p
}

test('镜像件只记录首次新增穿插，排除装配交叠、包围盒误判、共面和贴合',()=>{
  const left=part('C01',panel),right=part('C02',panel,0,10)
  right.scale.x=-1
  const parts=[left,right,part('C03',rib,-5.5),part('C04',rib,.5),part('C05',rib,-.5,10),
    part('C06',rib,.5,2.45),part('C07',panel),part('C08',[0,0,0, 0,1,0, 0,0,1])]
  const rig={parts,mechanisms:[{id:'wings',rest:100}],apply({mechanisms:[value]}){
    left.position.x=5-value/10
    right.position.x=-left.position.x
  }}
  const hits=mechanismClearance(rig,[{parts:['C01']},{parts:['C02']}])
  assert.deepEqual(hits,[
    {parts:['C01','C04'],percent:50},
    {parts:['C02','C05'],percent:50}
  ])
  assert.equal(left.position.x,-5)
  assert.equal(right.matrixWorld.elements[12],5)
})

test('联动时相对静止的两件，单独操作滑轨时仍要复核',()=>{
  const a=part('C01',panel),b=part('C02',rib)
  const rig={parts:[a,b],mechanisms:[{id:'rail',rest:0},{id:'cover',rest:0}],
    apply({mechanisms:[v,w]}){a.position.x=-5+v/10;b.position.x=.5+w/10}}
  const hits=mechanismClearance(rig,[{parts:['C01']},{parts:['C02']}])
  assert.deepEqual(hits,[{parts:['C01','C02'],id:'rail',percent:50}])
})

test('装配位在中间时反向扫描到 0%，提示封顶后仍复位',()=>{
  const moving=part('C01',panel)
  const obstacles=Array.from({length:35},(_,i)=>part('B'+(10+i),rib,-5.5))
  const rig={parts:[moving,...obstacles],mechanisms:[{id:'fin',rest:50}],
    apply({mechanisms:[v]}){moving.position.x=v/10-5}}
  const hits=mechanismClearance(rig,[{parts:['C01']}])
  assert.equal(hits.length,32)
  assert.ok(hits.every(hit=>hit.percent===0&&hit.id==='fin'))
  assert.equal(moving.position.x,0)
})
