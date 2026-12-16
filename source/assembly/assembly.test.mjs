import assert from 'node:assert/strict'
import test from 'node:test'
import {Matrix4,Vector3,Box3} from 'three'
import {gyrfalcon} from './model.mjs'
import {palette} from './palette.js'
import {compile,massProperties} from './compile.mjs'
import {inspectSeats} from './fit-check.mjs'
import {Assembly,trialProgress} from './sequence.js'
import {blockers,landArea} from './sweep.mjs'
import {box,X,Y} from './solid.mjs'
import {nearby,overlap,staticCheck} from './probe.mjs'
import {poseHits} from './motion-check.mjs'
import {balance} from './balance.js'
import {verifyPart} from './pack.mjs'
import {allowances} from './clearance.js'
import {camState,lift,onset,skirtFor} from './cam.js'
import {hinge} from './gravity.js'
import {transforms,jointAngles,fitting} from './kinematics.js'
import {sectionGeometry,sectionPlane,padSection} from './section.js'
import {buildMeshes} from './render.js'
import {exchange,single,table} from './export.js'

const kit=gyrfalcon()
const pkg=compile(kit,{motion:true})
const {parts,count}=pkg
const meshes=buildMeshes(parts)
const byId=new Map(parts.map(p=>[p.id,p]))
const eq=(actual,expected,eps=.0001)=>assert.ok(Math.abs(actual-expected)<eps,actual+' ≠ '+expected)
const ordered=parts.map(p=>kit.parts.get(p.id))

test('R03 有 96 组，40 件裸架与 79 件外装，全部来自同一装配体',()=>{
  assert.equal(parts.length,119)
  assert.equal(byId.size,119)
  assert.equal(new Set(parts.map(p=>p.group)).size,96)
  assert.equal(count,40)
  assert.equal(new Set(parts.slice(0,count).map(p=>p.group)).size,24)
  assert.equal(new Set(parts.slice(count).map(p=>p.group)).size,72)
  assert.equal(parts.filter(p=>p.joint).length,21)
  assert.equal(parts.filter(p=>!p.parent).length,1)
  assert.equal(parts[0].id,'B02')
  assert.deepEqual(pkg.seats,{keys:125,pins:19,bushings:2,grips:19,rails:6,flanges:4,caps:2})
  assert.equal(pkg.size[1],160)
  assert.ok(pkg.sweep.samples>1000)
  for(const p of parts){
    assert.ok(p.metric.mass>0&&p.use&&p.seat&&p.fit&&p.name&&p.faces.length,p.id)
    if(p.parent)assert.ok(p.requires.includes(p.parent))
    assert.ok(p.requires.every(id=>byId.get(id).index<p.index))
    assert.ok(p.faces.some(([key])=>key===p.finish),p.id+' 无主表面')
  }
})

// Keep the R03 plate index independent of the generated geometry. Named
// carriers on the 2D drawings refer to the separate U/T beams and ankle pins.
test('逐号复核 R03 对照稿的 24 组骨架和 72 组外装，保留直接承接件与主表面',()=>{
  const retained='A02 A05 B01 B02 C01 D01 E01 E02 E07 E11 E12 F01 F02 F07 F11 F12 G02 G07 G08 G09 H02 H07 H08 H09'.split(' ')
  assert.deepEqual([...new Set(parts.filter(p=>p.kind==='frame').map(p=>p.group))].sort(),retained)
  const carrier={
    A02:'A01 A03 A04 A06 A08 A10 A11 A12 A13 A15 A16 A17',A06:'A07',A08:'A09',A13:'A14',A17:'A18',
    B02:'B03 B04 B05 B06 B07 B09',B07:'B08',B09:'B10',C01:'C02 C03 C04',
    D01:'D02 D04 D05 D06 D07 D08 D09 D10',D02:'D03',
    E02:'E03 E04 E05','E01.U':'E06',E07:'E08 E09 E10',E11:'E13',
    F02:'F03 F04 F05','F01.U':'F06',F07:'F08 F09 F10',F11:'F13',
    'G02.T':'G01',G02:'G03 G05 G06',G03:'G04',G09:'G10 G11 G13',G10:'G12','G07.P':'G14',
    'H02.T':'H01',H02:'H03 H05 H06',H03:'H04',H09:'H10 H11 H13',H10:'H12','H07.P':'H14'
  }
  const otherFinishes={glass:'A04',polymer:'A07 A13 A17 G04 H04',steel:'B08 B10 G14 H14',
    enamel:'A14 A18 B06 D03 E09 E10 F09 F10 G12 H12',frame:'C03 C04'}
  const surfaces=new Map(Object.entries(otherFinishes).flatMap(([key,ids])=>ids.split(' ').map(id=>[id,key])))
  const actual=parts.filter(p=>p.kind==='shell'&&p.id===p.group)
  assert.deepEqual(actual.map(p=>p.id).sort(),Object.values(carrier).join(' ').split(' ').sort())
  assert.equal(actual.filter(p=>byId.get(p.parent).kind==='shell').length,11)
  for(const [base,ids] of Object.entries(carrier))for(const id of ids.split(' ')){
    const p=byId.get(id)
    assert.equal(p.parent,base,id+' 直接承接件')
    assert.equal(palette[p.finish][0],surfaces.get(id)??'armor',id+' 主表面')
  }
})

test('故意错移定位榫和引入实体重叠，会被实际截面检测与体积检测拒绝',()=>{
  const p=kit.parts.get('E06'),before=p.solid
  try{
    p.solid=before.translate([.04,0,0])
    assert.throws(()=>inspectSeats(kit),/E06/)
    p.solid.delete()
    p.solid=before.translate([0,0,-1])
    assert.ok(staticCheck(kit).some(e=>e.includes('E06')&&e.includes('干涉')))
    p.solid.delete()
  }finally{p.solid=before}
})

test('台肩实测面积排除线接触与无关平面，挖掉一侧止口必须拒绝',()=>{
  for(const d of [X,Y,[0,0,1],[-1,0,0],[0,-1,0],[0,0,-1]]){
    const k=d.findIndex(v=>v!==0),width=[2,3,4],h=k===1?4:3,w=k===0?4:2
    const half=d.map((v,i)=>v*width[i]/2)
    const site={at:[0,0,0],w:w-.4,h:h-.4,lip:.1}
    const a=box(half,...width),b=box(half.map(v=>-v),...width)
    const slide=d.map((_,i)=>i===(k+1)%3?width[i]:0)
    const edge=b.translate(slide)
    eq(landArea(a,b,d,site),(w-.2)*(h-.2))
    eq(landArea(a,edge,d,site),0)
    for(const shape of [a,b,edge])shape.delete()
  }
  const keys=parts.flatMap(p=>p.sites.filter(s=>s.type==='key'))
  assert.equal(keys.length,125)
  assert.ok(keys.every(s=>s.landMM2>.50))
  const p=kit.parts.get('B03'),before=p.solid
  const {at,w,side}=p.sites[0]
  const notch=box([at[0]+w/2+side+.1,at[1],at[2]],.21,.35,.11)
  try{
    p.solid=before.subtract(notch)
    assert.throws(()=>inspectSeats(kit),/B03 榫根止口 · 第 1 榫 \+X 侧/)
  }finally{
    notch.delete();p.solid.delete();p.solid=before
  }
})

test('直线扫掠捕获比采样步长窄的遮挡，同时对第二段换向生效',()=>{
  const a={id:'a',dir:X,travel:3,exit:Y,solid:box([0,0,0],.05,.05,.05)}
  const part=(id,v)=>({id,solid:box(v,.01,.01,.01)})
  const hits=blockers([a,part('first',[1.257,0,0]),part('other',[3,.781,0]),part('outside',[3.2,.781,0])])
  assert.deepEqual(hits.map(h=>[h.obstruction,h.segment]),[['first',1],['other',2]])
  eq(hits[0].at,1.227)
  eq(hits[1].at,.751)
})

test('任一外甲或关节都能按依赖拆下并复装，销未穿时不给活动梁加载',()=>{
  const a=new Assembly(parts)
  const route=id=>a.route(id).map(p=>p.id)
  assert.deepEqual(route('E06'),['E03','E04','E06'])
  assert.deepEqual(route('D05'),['D07.P','D07','D05.P','D05'])
  assert.deepEqual(route('D08'),['D10.P','D10','D08.P','D08'])
  assert.throws(()=>a.move(byId.get('D05'),false))
  for(const p of parts.slice(1)){
    const order=a.route(p.id)
    for(const q of order)a.move(q,false)
    assert.ok(!a.installed.has(p.id))
    for(const q of order.reverse())a.move(q,true)
    assert.equal(a.installed.size,parts.length)
  }
  for(const p of parts.slice(1).reverse())a.move(p,false)
  assert.deepEqual([...a.installed],['B02'])
  for(const p of parts.slice(1)){
    assert.equal(a.next().id,p.id)
    a.move(p,true)
  }
  a.installed=a.prefix(byId.get('E01.U').index+1)
  assert.equal(a.loose().id,'E01.U')
  assert.ok(a.blockers('E06').includes('E01.U.P'))
  for(const q of a.supportedRoute('D05'))a.move(q,true)
  assert.ok(a.installed.has('D05.P'))
})

test('上臂和前裙的最小试合组能逐件从 B02 起装，也可续装全部余件',()=>{
  const trial=trialProgress(parts),a=new Assembly(parts)
  assert.equal(trial.model,'V4-001')
  assert.equal(trial.installed.length,11)
  a.installed=a.prefix(1)
  for(const id of trial.installed.slice(1))a.move(byId.get(id),true)
  assert.deepEqual(a.export(),trial)
  assert.equal(a.loose(),undefined)
  assert.ok(a.installed.has('E06')&&a.installed.has('D05.P')&&a.installed.has('G01'))
  for(const p of parts)if(!a.installed.has(p.id))a.move(p,true)
  assert.equal(a.installed.size,119)
})

test('进度只接受属于本版本且所有前置件齐全的无重复清单，失败保持原状态',()=>{
  const a=new Assembly(parts)
  a.installed=a.prefix(count)
  const data=a.export()
  assert.equal(data.model,'V4-001')
  const b=new Assembly(parts)
  b.load(data)
  assert.deepEqual(a.export(),b.export())
  for(const invalid of [null,{},[],{model:'V4-001',version:1,parts:{}},{...data,revision:'R02'},{...data,model:'V4-003'},
    ...[[],['E06'],['B02','D05'],['B02','B02'],['B02','__proto__'],{}].map(installed=>({...data,installed}))]){
    assert.throws(()=>b.load(invalid))
    assert.deepEqual(b.export(),data)
  }
})

test('独立复算每件平移路径，中途不得穿过已装零件',()=>{
  const prior=[]
  for(const [i,p] of parts.entries()){
    const shape=ordered[i].solid
    let previous=[0,0,0]
    for(const end of p.path||[]){
      for(const fraction of [.05,.23,.5,.81,1]){
        const location=end.map((v,j)=>v*fraction+previous[j]*(1-fraction))
        const part=shape.translate(location)
        const box=part.boundingBox()
        for(const q of prior){
          if(!nearby(box,q.box,-.00001))continue
          const v=overlap(part,q.solid)
          assert.ok(v<.000001,p.id+' 在 '+location+' 碰到 '+q.id+' / '+v)
        }
        part.delete()
      }
      previous=end
    }
    const {id,solid}=ordered[i]
    prior.push({id,solid,box:solid.boundingBox()})
  }
})

test('局部配对与剖切覆盖所有接口。甲板就位后才穿入轴销',()=>{
  for(const p of parts.slice(1)){
    const local=fitting(p,byId)
    const plane=sectionPlane(p,local.shaft)
    const at0=local.at(0),at1=local.at(1)
    if(p.sites[0].type==='rail')assert.equal(p.dir[plane.k],plane.sign)
    if(p.joint?.brake){
      const bands=padSection(p,plane)
      assert.equal(bands.attributes.position.count,24)
      bands.dispose()
    }
    assert.equal(at0.body+at0.pin,0)
    assert.equal(at1.body,1)
    if(local.shaft){
      assert.equal(at1.pin,1)
      assert.equal(local.at(.4).pin,1)
      assert.equal(local.at(.2).body,0)
    }
    for(const id of local.ids){
      const geometry=sectionGeometry(meshes.get(id).geometry,plane)
      const {array}=geometry.attributes.position
      assert.ok(array.length&&array.every(Number.isFinite),p.id+' 缺少 '+id+' 的截面')
      for(let k=plane.k;k<array.length;k+=3)eq(array[k],plane.cut-plane.sign*.001)
      geometry.dispose()
    }
  }
})

test('抬腿锁死前裙的负例能测出相交，滑靴顶开后通过，脚底支承区域随动作变化',()=>{
  const pose={'G02.T':40}
  const jam=poseHits(ordered,pose)
  assert.ok(jam.some(h=>[h.a,h.b].includes('D05')&&[h.a,h.b].includes('G01')))
  const raised=jointAngles('G02.T',40)
  assert.deepEqual(poseHits(ordered,raised),[])
  assert.ok(pkg.rest.tip>10)
  assert.ok(balance(parts,pkg.feet,raised).tip<0)
  assert.throws(()=>transforms(parts,{E07:81}))
  const arm=transforms(parts,{E07:60})
  assert.ok(arm.get('E06').equals(new Matrix4()))
  assert.ok(arm.get('E07').equals(arm.get('E08')))
  assert.ok(!arm.get('E07').equals(arm.get('E06')))
})

test('双侧前裙在实际滑靴接触前静止，松手时独立回落且仅发生单向接触',()=>{
  eq(onset(),4.5412)
  eq(lift(4.5),0)
  eq(lift(40),18.75531)
  for(const r of pkg.sweep.followers){
    assert.equal(r.panel,skirtFor(r.hip))
    assert.ok(r.maxError<.00085&&r.kneeGap>.41)
    eq(r.initialGap,.56)
    eq(r.open,lift(r.max))
    const motor=hinge(parts,r.hip)
    const frames=motor.trace(40)
    for(const [i,f] of frames.entries()){
      const state=camState(r.hip,f.angle,f.panel)
      assert.ok(state.gap>=-1e-8)
      if(i)assert.ok(f.energy<=frames[i-1].energy+1e-7)
      if(i%6===0&&f.angle>0)assert.deepEqual(poseHits(ordered,jointAngles(r.hip,f.angle,f.panel)),[])
    }
    eq(frames.at(-1).panel,0)
    eq(frames.at(-1).angle,0)
    const open=motor.trace(20,{panel:32})
    assert.ok(open[2].panel>lift(open[2].angle)+10)
    assert.ok(open.some(f=>f.panel>0&&camState(r.hip,f.angle,f.panel).engaged))
    assert.throws(()=>motor.trace(40,{panel:0}))
  }
})

test('有向四面体积分的质量、重心和惯量与实心长方体验算一致',()=>{
  const sample=box([55,77.3,-15.6],10,20,30)
  const m=massProperties(sample,2)
  sample.delete()
  eq(m.mass,12)
  ;[55,77.3,-15.6].forEach((n,j)=>eq(m.centroid[j],n))
  ;[1300,1000,500].forEach((n,j)=>eq(m.inertia[j],n,.001))
})

test('重力矩与势能梯度相反。松手后遵守各轴限位，绕竖轴保持原角度',()=>{
  for(const p of parts.filter(p=>p.joint)){
    const m=hinge(parts,p.id),angle=m.max*.65,step=.0001
    const delta=(m.energy(angle+step)-m.energy(angle-step))/(2*step*Math.PI/180)
    eq(m.torque(angle),-delta)
    const result=m.release(angle)
    assert.ok(result.every(x=>x>=m.min&&x<=m.max))
    assert.ok(m.energy(result.at(-1))<=m.energy(angle)+1e-6)
    if(m.vertical)eq(result.at(-1),angle)
    assert.throws(()=>m.release(m.max+1))
  }
  eq(hinge(parts,'E07').release(80).at(-1),0)
  eq(hinge(parts,'F07').release(80).at(-1),0)
  assert.ok(hinge(parts,'B06').release(0).every(q=>q===0))
  assert.ok(hinge(parts,'B06').release(0,{unlatched:true}).at(-1)>60)
  assert.ok(hinge(parts,'B06').release(2).at(-1)>60)
})

test('12 个承力关节的双面环垫按压紧力阻滞，接触反力计入静摩擦临界值',()=>{
  const bearing=parts.filter(p=>p.joint?.brake)
  assert.equal(bearing.length,12)
  for(const p of bearing){
    const m=hinge(parts,p.id)
    const test=m.max*.83
    const threshold=Math.abs(m.torque(test))/m.capacity(1)
    eq(m.radius,2.33066667)
    eq(m.capacity(1),1.165333333)
    assert.ok(m.trace(test,{preload:threshold+.001}).every(f=>Math.abs(f.angle-test)<1e-6))
    assert.ok(m.trace(test,{preload:threshold*.98}).some(f=>Math.abs(f.angle-test)>1e-5))
    assert.throws(()=>m.trace(test,{preload:-1}))
  }
  for(const id of ['G02.T','H02.T']){
    const m=hinge(parts,id)
    eq(m.release(40,{preload:5}).at(-1),40)
    eq(m.release(40,{preload:0}).at(-1),0)
    const partial=m.trace(40,{preload:3})
    assert.ok(partial.at(-1).angle>10&&partial.at(-1).angle<18)
    for(let i=1;i<partial.length;i++)assert.ok(partial[i].energy<=partial[i-1].energy+1e-7)
    const higher=m.trace(40,{preload:3,hz:1440})
    eq(partial.at(-1).angle,higher.at(-1).angle,.15)
  }
})

test('STL 的 119 件网格均闭合，方向一致，尺寸表和导出层级对应同一实例',()=>{
  const {root,animations}=exchange(parts,meshes)
  assert.equal(root.name,'V4-001 R03')
  assert.match(root.userData.credit,/V4-001 GYRFALCON/)
  assert.match(byId.get('E04').use,/「01」/)
  assert.deepEqual(animations.map(a=>a.name),['Joint study','Assembly'])
  assert.equal(animations[1].tracks.length,2*(parts.length-1))
  const size=new Box3().setFromObject(root).getSize(new Vector3()).multiplyScalar(1000).toArray()
  size.forEach((n,i)=>eq(n,pkg.size[i],.0006))
  assert.equal(table(parts).trimEnd().split('\r\n').length,120)
  for(const p of parts){
    const view=new DataView(single(meshes.get(p.id)))
    assert.ok(Buffer.from(view.buffer,0,80).toString().startsWith('V4-001 R03 '+p.id))
    verifyPart(new Uint8Array(view.buffer),p,meshes.get(p.id))
    const n=view.getUint32(80,true)
    assert.equal(n*3,p.faces.reduce((n,[,count])=>n+count,0))
    const edges=new Set()
    for(let i=0;i<n;i++){
      const pos=Array.from({length:3},(_,k)=>[0,4,8].map(l=>view.getFloat32(96+i*50+12*k+l,true)).join(','))
      assert.equal(new Set(pos).size,3,p.id+' 退化三角形')
      for(let j=0;j<3;j++){
        const a=pos[j],b=pos[(j+1)%3],key=a+'|'+b
        assert.ok(!edges.has(key),p.id+' 重复有向边')
        if(!edges.delete(b+'|'+a))edges.add(key)
      }
    }
    assert.equal(edges.size,0,p.id+' 有开放边界')
  }
})

test('试算按两侧分别扣减间隙，六角键按对边距离计算，衬圈不作为游隙',()=>{
  const a=allowances(parts,.035)
  assert.equal(a.sections.length,158)
  assert.equal(a.failed.length,0)
  eq(a.bottom.remaining,.01)
  eq(a.sections.find(s=>s.id==='G14').remaining,.1112*Math.cos(Math.PI/6)-.07)
  const b=allowances(parts,.04)
  assert.equal(b.failed.length,126)
  assert.ok(b.ids.includes('E06'))
  assert.ok(!b.ids.includes('D05'))
})
