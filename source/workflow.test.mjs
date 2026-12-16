// Build in a private project copy so no real machine or previous output is changed.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { fonts } from './page.cjs'

function fixture(t) {
  const src=import.meta.dirname
  const scratch=path.resolve(src,'../artifacts')
  fs.mkdirSync(scratch,{recursive:true})
  const dir=fs.mkdtempSync(path.join(scratch,'.test-'))
  t.after(()=>fs.rmSync(dir,{force:true,recursive:true}))
  for(const f of ['LICENSE','ASSETS.md'])fs.copyFileSync(path.join(src,'..',f),path.join(dir,f))
  const tmp=path.join(dir,'source')
  for (const f of ['package.json','app.css','index.html','build.cjs','page.cjs','generate.cjs','layout.mjs','catalog.mjs','mech.mjs','model-assets.mjs','smoke.cjs','hangar.mjs','test-hangar.mjs','home','templates','drawing','src']) {
    fs.cpSync(path.join(src,f),path.join(tmp,f),{recursive:true,
      filter:p=>!/\.(png|log)$|embedded\.js$/.test(p)&&!p.endsWith('node_modules')})
  }
  fs.symlinkSync(path.join(src,'node_modules'),path.join(tmp,'node_modules'),'dir')
  function run(args,fail,entry='mech.mjs') {
    const argv=Array.isArray(args)?args:args.split(' ')
    const {status,stdout,stderr}=spawnSync(process.execPath,[path.join(tmp,entry),...argv],{cwd:dir,encoding:'utf8'})
    if (fail) {
      assert.equal(status,1,stdout)
      assert.match(stderr,fail)
    } else assert.equal(status,0,stderr+'\n'+stdout)
    return stdout
  }
  const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
  const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data))
  return {dir,run,read,write}
}

test('只有草稿时首页仍可选机、发起创作，资料中的标记按文字显示', async t => {
  const {dir,read,write}=fixture(t)
  const src=path.join(dir,'source')
  const {buildHome}=await import(pathToFileURL(path.join(src,'home/build.mjs')))
  const world=path.join(src,'templates/worlds/aureon.json')
  write(world,{...read(world),theme:''})
  const style=path.join(src,'templates/styles/facet.json')
  const title='棱甲 <em>测试</em> & @flag'
  write(style,{...read(style),name:title})
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
  const sha256={}
  for(const font of fonts){
    const bytes=fs.readFileSync(path.join(src,'node_modules/@fontsource',font+'.woff2'))
    const file=path.basename(font)+'-'+sha(bytes).slice(0,12)+'.woff2'
    fs.writeFileSync(path.join(dir,file),bytes)
    sha256['dist/'+file]=sha(bytes)
  }
  const image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>')
  const item={id:'QA-01',name:'样机',latin:'TEST',style:'facet',parts:30,height:160,image,url:'./qa-01.html'}
  buildHome([{item,assets:{cover:image,logo:image}}],{version:'test',sha256},
    (name,bytes)=>fs.writeFileSync(path.join(dir,name),bytes),sha)
  const browser=await chromium.launch({channel:'chrome'})
  t.after(()=>browser.close())
  const tab=await browser.newPage({offline:true})
  const errors=[]
  tab.on('pageerror',e=>errors.push(e.message))
  await tab.goto(pathToFileURL(path.join(dir,'index.html')).href)
  assert.deepEqual(errors,[])
  assert.equal(await tab.locator('.hero-label a').getAttribute('href'),item.url)
  assert.equal(await tab.locator('.stylecard h2').textContent(),title)
  assert.equal(await tab.locator('.storycard .corner b').textContent(),'00')
  await tab.click('.storycard .slice')
  await tab.click('[data-create="world"]')
  assert.equal(await tab.locator('input[name=kind]:checked').inputValue(),'2')
  assert.equal(await tab.locator('#uni option').count(),1)
  assert.deepEqual(errors,[])
})

test('逐件检查材质、用途与安装链，兼容旧式零件编号', t => {
  const {dir,run,read,write}=fixture(t)
  run('new QA-01 测试 SAMPLE')
  const input=path.join(dir,'models/QA-01')
  const file=path.join(input,'machine.json'),geo=path.join(input,'geometry.js')
  const {requireDesign,motion,...legacy}=read(file)
  assert.equal(requireDesign,true)
  const template=fs.readFileSync(geo,'utf8')
  const check=(design,expected)=>{
    const source=template.replace('    const p = part(',`    if (name === '头盔') design = ${JSON.stringify(design)}
    const p = part(`)
    fs.writeFileSync(geo,source)
    return run('check QA-01',expected)
  }
  const helmet={material:'armor',mount:'B02',purpose:'保护头部传感器'}
  check({...helmet,curve:'盔顶连续弧线衬托眉甲的折角'})
  check({...helmet,curve:' '},/A01.*曲面的造型或功能依据/)
  check({...helmet,purpose:' '},/A01.*缺少用途/)
  check({...helmet,material:undefined},/A01.*缺少主材质/)
  check({...helmet,material:'unknown'},/未知材质 unknown/)
  check({...helmet,mount:'B99'},/A01.*安装件不存在 B99/)
  check({...helmet,mount:'A02'},/A01.*安装关系成环/)
  check({...helmet,mount:null},/指定一个主承架/)
  assert.match(check({...helmet,mount:'D01'}),/建议复核安装间隔.*A01 \/ D01/)

  // An explicit non-sequential ID must work as the selected part without a design declaration.
  write(file,{...legacy,selection:'A91'})
  fs.writeFileSync(geo,template.replace('value * scale), design)',"value * scale), name === '头盔' ? 'A91' : undefined)"))
  run('check QA-01')
})

test('两人可各用 001，选稿前不落盘，衍生关系保存稳定 ID，补署名不改机体',t=>{
  const {dir,run,read}=fixture(t)
  const first=run('id').trim(), second=run('id').trim()
  for (const id of [first,second]) assert.match(id,/^M-[0-9A-HJKMNP-TV-Z]{8}$/)
  assert.notEqual(first,second)
  const options=first+' 闪电 FLASH --author cloud'
  const prompt=run('prompt '+options)
  assert.equal(fs.existsSync(path.join(dir,'models')),false)
  run('new '+options)
  assert.equal(fs.readFileSync(path.join(dir,'models',first,'prompt.txt'),'utf8'),prompt)
  const child=second+' 闪电 FLASH --from cloud/001'
  run('new '+child)
  const file=path.join(dir,'models',second,'machine.json')
  const spec=read(file)
  assert.equal(spec.derivedFrom,first)
  assert.equal(spec.author,undefined)
  run('catalog '+second,/credit/)
  const added=run('credit '+second+' river')
  assert.equal(added.trim(),'river/001 '+second)
  assert.deepEqual(read(file),{...spec,author:'river',serial:1})
  assert.equal(run('credit '+second+' river'),added)
  assert.ok(run('catalog river/001').includes(second+' 闪电 FLASH ← '+first))
  assert.ok(run('check cloud/001').includes(first+' 全高'))
  run('credit '+second+' stranger',/不能替换/)
  run('new OR-01 星辉 STAR --author cloud')
  assert.ok(run('catalog').includes('cloud/002 OR-01'))
  run('new OR-02 星辉 STAR --author cloud --serial 1',/作品号冲突/)
  run('new OR-02 星辉 STAR --from XX-00',/找不到来源/)
  run('new OR-02 星辉 STAR --from OR-02',/来源必须/)
  run('new OR-02 星辉 STAR --author Bad--Author',/公开署名/)
  run('new OR-02 星辉 STAR --serial 2',/公开署名/)
  run('new OR-02 星辉 STAR --author cloud --serial 0',/正整数/)
  run('new OR-02 星辉 STAR --author cloud --serial 1.5',/正整数/)
  run('new GL-03 星辉 STAR',/停用/)
  run('new INDEX 星辉 STAR',/机体编号/)
  assert.equal(fs.existsSync(path.join(dir,'models','OR-02')),false)
})

test('同一作者在独立分支同时取号，合并前只给未发表的作品重新编号',t=>{
  const a=fixture(t), b=fixture(t)
  const first=a.run('id').trim(), second=b.run('id').trim()
  a.run('new '+first+' 甲 ALPHA --author nova')
  b.run('new '+second+' 乙 BETA --author nova')
  const incoming=path.join(a.dir,'models',second)
  fs.cpSync(path.join(b.dir,'models',second),incoming,{recursive:true})
  a.run('catalog '+second,/作品号冲突 nova\/001/)
  assert.equal(a.run('credit '+second+' nova').trim(),'nova/002 '+second)
  assert.ok(a.run('catalog nova/001').includes(first))
  assert.ok(a.run('catalog nova/002').includes(second))
  a.run('credit '+second+' nova 1',/作品号冲突/)
  a.run('credit V4-001 vv4k3r 9',/已收录作品号不可变更/)
  for (const id of ['TT-03','TT-04']) {
    const model=path.join(a.dir,'models',id)
    fs.mkdirSync(model)
    a.write(path.join(model,'machine.json'),{id,author:'nova',serial:1})
  }
  assert.equal(a.run('credit TT-03 nova').trim(),'nova/003 TT-03')
  assert.equal(a.run('credit TT-04 nova').trim(),'nova/004 TT-04')
  assert.ok(a.run('catalog').includes('nova/004 TT-04'))
  const parent=path.join(a.dir,'models',first,'machine.json')
  const child=path.join(incoming,'machine.json')
  a.write(parent,{...a.read(parent),derivedFrom:second})
  a.write(child,{...a.read(child),derivedFrom:first})
  a.run('catalog',/来源成环/)
})

test('合站按稳定 ID 和公开作品号分别查重，V4 系列可用作品号查找',async()=>{
  const {indexMachines,readMachines}=await import('./catalog.mjs')
  const {byId,byNumber}=indexMachines(readMachines())
  const titles=[['白隼','GYRFALCON'],['渊鲸','LEVIATHAN'],['青鸾','AZUREWING'],['赤凰','FIREBIRD']]
  for (const [i,title] of titles.entries()) {
    const id='V4-00'+(i+1)
    assert.equal(byNumber.get('vv4k3r/00'+(i+1)),id)
    const {name,latin}=byId.get(id)
    assert.deepEqual([name,latin],title)
  }
  const a={id:'TX-01',author:'cloud',serial:1}
  assert.throws(()=>indexMachines([a,{...a,author:'rain'}]),/重复编号/)
  assert.throws(()=>indexMachines([a,{...a,id:'TX-02'}]),/作品号冲突/)
  assert.throws(()=>indexMachines([{...a,derivedFrom:'TX-99'}]),/找不到来源/)
  const many=Array.from({length:10005},(_,i)=>({id:'MX-'+i,author:'cloud',serial:i+1}))
  assert.equal(indexMachines(many).byNumber.get('cloud/10005'),'MX-10004')
})

test('独立创建、构建、锁定布局和失败恢复', t => {
  const {dir,run,read,write}=fixture(t)
  const input=path.join(dir,'models/QA-02'),latest=path.join(dir,'artifacts/QA-02/latest')
  const preview=run('prompt QA-02 测试 SAMPLE 137.5 --world aureon')
  assert.match(preview,/QA-02 \/ SAMPLE, 137\.5 mm/)
  assert.match(run('prompt QA-02 测试 SAMPLE 137.5 --style glaze'),/陶釉 \(GLAZE\)/)
  run('prompt V4-001 原件 STOCK',/已存在/)
  assert.deepEqual(fs.readdirSync(dir).sort(),['ASSETS.md','LICENSE','source'])
  run('new ../aa 越界 NAME',/机体编号/)
  run('new V4-001 原件 STOCK',/已存在/)
  run('new QA-02 测试 SAMPLE 137.5 --world aureon')
  assert.equal(fs.readFileSync(path.join(input,'prompt.txt'),'utf8'),preview)
  run('new QA-02 重复 ANOTHER 180',/已存在/)
  const file=path.join(input,'machine.json'),spec=read(file)
  const worldFile=path.join(input,'world.json')
  const setting=read(worldFile)
  assert.equal(spec.world,setting.id)
  write(worldFile,{...setting,id:'wrong'})
  run('check QA-02',/世界观 ID 不一致/)
  fs.unlinkSync(worldFile)
  run('check QA-02',/世界观 ID 不一致/)
  write(worldFile,setting)
  fs.unlinkSync(path.join(dir,'source/templates/worlds/aureon.json'))
  assert.equal(spec.height,137.5)
  const {motion,...plain}=spec
  assert.equal(motion,'auto')
  write(file,plain)
  assert.doesNotMatch(run('check QA-02'),/动作核验/)
  spec.palette.orange={name:'湖青',hex:'#29b7a5'}
  write(file,spec)
  run('check QA-02')
  const styleFile=path.join(input,'style.json')
  const profile=read(styleFile)
  assert.equal(profile.id,'facet')
  const oldProfile={...profile,id:'facet-sd',name:'棱甲 SD',ranges:{...profile.ranges,head:[.34,.39]}}
  write(styleFile,oldProfile)
  write(file,{...spec,style:'glaze-sd'})
  run('check QA-02',/风格 ID 不一致/)
  write(file,{...spec,style:'facet-sd'})
  run('build QA-02 --test')
  const snapshot=fs.realpathSync(latest),report=read(path.join(latest,'checks/report.json'))
  assert.deepEqual(report.style,{id:'facet',name:'棱甲'})
  assert.deepEqual(report.world,{id:'aureon',name:'天冕纪元'})
  assert.deepEqual(read(path.join(snapshot,'checks/world.json')),setting)
  assert.equal(read(path.join(snapshot,'checks/machine.json')).style,'facet')
  assert.deepEqual(read(path.join(snapshot,'checks/style.json')).ranges,oldProfile.ranges)
  assert.deepEqual(read(styleFile),oldProfile)
  assert.equal(read(file).style,'facet-sd')
  write(styleFile,profile)
  write(file,spec)
  assert.equal(report.parts,30)
  const measured=read(path.join(snapshot,'checks/measure.json')).parts
  const designs=Object.fromEntries(measured.map(p=>[p.id,p.design]))
  assert.equal(measured.length,report.parts)
  assert.ok(measured.every(p=>p.design.material&&p.design.purpose&&(p.design.mount===null||designs[p.design.mount])))
  assert.equal(designs.B01.mount,null)
  assert.equal(designs.E03.mount,'E02')
  assert.equal(designs.F03.mount,'F02')
  assert.equal(designs.G04.material,'rubber')
  assert.deepEqual(report.design.materials,{armor:10,frame:5,glass:1,emitter:1,steel:4,enamel:3,polymer:4,rubber:2})
  assert.deepEqual(report.design.gaps,[])
  const smooth=report.design.smooth
  assert.deepEqual(smooth.map(p=>p.id).sort(),['B02','E02','F02'])
  assert.ok(smooth.every((p,i)=>p.curve&&p.curve===designs[p.id].curve&&p.mm2>0&&(!i||p.mm2<=smooth[i-1].mm2)))
  assert.ok(!fs.existsSync(path.join(latest,'models')))
  for (const name of ['QA-02.glb','QA-02-Parts.csv','QA-02-Reference.png']) assert.ok(report.sha256[name])
  const {contacts,...motionStats}=report.motion
  assert.equal(typeof contacts,'object')
  assert.deepEqual(motionStats,{joints:14,axes:30,clips:38,samples:241})
  assert.equal(report.modules,8)
  assert.ok(fs.statSync(path.join(latest,'checks/motion.png')).size>10000)
  assert.ok(report.browserTest&&!report.compared)
  assert.ok(report.views.every(v=>v.minGap>=2.5))
  for(const [name,hash] of Object.entries(report.sha256)) {
    assert.equal(hash,createHash('sha256').update(fs.readFileSync(path.join(latest,name))).digest('hex'))
  }
  assert.doesNotMatch(fs.readFileSync(path.join(latest,'dist/index.html'),'utf8'),/V4-001|GYRFALCON|白隼/)
  assert.match(fs.readFileSync(path.join(latest,'QA-02-Parts.csv'),'utf8'),/湖青,#29b7a5/)
  const built=read(path.join(latest,'checks/machine.json'))
  assert.equal(read(file).motion,'auto')
  assert.deepEqual(built.motion.sole,['G04'])
  assert.deepEqual(built.motion.soleR,['H04'])
  assert.deepEqual(built.motion.pivots.elbow,[25*1.375,46*1.375,0])
  assert.deepEqual(built.motion.pivots.elbowR,[-25*1.375,46*1.375,0])
  const invalid=(edit,expected)=>{
    const broken=structuredClone(built)
    edit(broken.motion)
    write(file,broken)
    run('check QA-02',expected)
  }
  invalid(m=>m.bindings.hand.push('E03'),/重复绑定 E03/)
  invalid(m=>m.bindings.foot.pop(),/未绑定零件 G05/)
  invalid(m=>m.pivots.knee[1]=m.pivots.hip[1],/髋、膝、踝/)
  invalid(m=>m.sole=['G02'],/必须属于足部/)
  invalid(m=>m.sole=['G05'],/鞋底未触地/)
  write(file,spec)
  const geo=path.join(input,'geometry.js'),text=fs.readFileSync(geo,'utf8')
  fs.writeFileSync(geo,text.replace("bind(forearm,'fore',elbowPin)","bind(forearm,'fore')"))
  assert.match(run('check QA-02'),/推算的轴心.*elbow/)
  fs.writeFileSync(geo,text.replace("bind(forearm,'fore'", "bind(forearm,'bad'"))
  run('check QA-02',/E03.*bind/)
  // A newly created machine can opt into a staged accessory without any
  // changes to the player or to the automatic biped profile.
  const vent=text.replace('import { part,','import { mechanism, part,').replace('  const waist = piece',`
    const open = mechanism({id:'rearVent',name:'背部散热片',flight:85})
    const rail = open({frame:pack,slide:[0,0,-3],phase:[0,35]})
    open({parent:rail,parts:[vents],pivot:[0,59,-16.5],axis:[1,0,0],degrees:55,phase:[35,100]})
    const waist = piece`)
  fs.writeFileSync(geo,vent)
  run('build QA-02 --test')
  const upgraded=fs.realpathSync(latest)
  assert.notEqual(upgraded,snapshot)
  const extra=read(path.join(upgraded,'checks/report.json')).motion
  assert.equal(extra.clips,39)
  assert.equal(extra.mechanisms.controls[0].id,'rearVent')
  assert.deepEqual(extra.mechanisms.links.map(l=>l.parts),[[],['C02']])
  assert.equal(extra.mechanisms.links[1].parent,0)
  assert.equal(extra.mechanisms.links[0].slide[2],-3*1.375)
  assert.deepEqual(extra.mechanisms.crossings,[])
  fs.writeFileSync(geo,vent.replace('parent:rail,parts:[vents]','parent:rail,parts:[vents,vents]'))
  run('check QA-02',/重复驱动零件 C02/)
  fs.writeFileSync(geo,text)
  const offsets=read(path.join(latest,'checks/layout.json'))
  const layout=path.join(input,'layout.json')
  write(layout,offsets)
  run('check QA-02')
  delete offsets.A01
  write(layout,offsets)
  run('build QA-02 --test',/覆盖全部编号/)
  assert.equal(fs.realpathSync(latest),upgraded)
  assert.equal(read(path.join(snapshot,'checks/report.json')).motion.clips,38)
  fs.unlinkSync(layout)
  run('build QA-02 --compare',/概念图/)
  // Change the physical pin and insert a one-sided plate on this unpublished
  // fixture. The now-asymmetric part numbers must follow the geometry.
  const variant=text.replace('s * 25, 46, 0','s * 24, 45.5, 0').replace('    const hand = piece',`
    if (s < 0) {
      const cover = piece(arm,'检修盖','steel',[-39,5,3],{material:'steel',mount:'F03',purpose:'封闭前臂检修口'})
      bind(cover,'fore')
      box(cover,[s*27,39,8],[8,7,1.5],.6)
    }
    const hand = piece`)
  fs.writeFileSync(geo,variant)
  run('build QA-02')
  const adjusted=read(path.join(latest,'checks/machine.json')).motion
  assert.deepEqual(adjusted.pivots.elbowR,[-24*1.375,45.5*1.375,0])
  assert.deepEqual(adjusted.bindings.foreR,['F03','F04'])
  assert.deepEqual(adjusted.bindings.handR,['F05'])
  assert.deepEqual(adjusted.bindings.hand,['E04'])
  assert.deepEqual(read(file),spec)
  // A low shoulder shortens the grasp. A longer thigh changes ankle pitch.
  for (const variation of [
    text.replace('22, 58, 0','22, 55, 0').replace('15, 58, 0','15, 55, 0'),
    text.replace('s*8,38,0','s*8,43,0').replace('s*9,26,0','s*9,28,0')
  ]) {
    fs.writeFileSync(geo,variation)
    assert.match(run('check QA-02'),/38 组预设/)
  }
  fs.writeFileSync(geo,text)
  write(file,{...spec,selection:'A98'})
  run('check QA-02',/默认零件不存在/)
  assert.deepEqual(fs.readdirSync(path.join(dir,'artifacts')),['QA-02'])
})

test('学习草模仅生成本地成果，不能转入普通构建或合站', t => {
  const {dir,run,read,write}=fixture(t)
  const input=path.join(dir,'local-study/models/QA-03')
  const file=path.join(input,'machine.json')
  run('study new V4-001 原件 STOCK',/正式机体/)
  run('study new QA-03 练习 STUDY 145')
  const spec=read(file)
  assert.equal(spec.localOnly,true)
  run('study check QA-03')
  run('study build QA-03 --test')
  const snapshot=fs.realpathSync(path.join(dir,'local-study/artifacts/QA-03/latest'))
  const reportFile=path.join(snapshot,'checks/report.json')
  const report=read(reportFile)
  assert.equal(report.localOnly,true)
  assert.equal(report.browserTest,true)
  assert.equal(read(path.join(snapshot,'checks/machine.json')).localOnly,true)
  for (const name of ['MECHAIDOLL.html','QA-03.glb','QA-03-Parts.csv','QA-03-Reference.png']) {
    assert.equal(createHash('sha256').update(fs.readFileSync(path.join(snapshot,name))).digest('hex'),report.sha256[name])
  }
  assert.ok(!fs.existsSync(path.join(snapshot,'dist')))
  assert.ok(!Object.keys(report.sha256).some(name=>name.startsWith('dist/')))
  run('new QA-03 重名 OTHER',/仅本地学习/)
  run('check QA-03',/仅本地学习/)
  run('build QA-03 --test',/仅本地学习/)
  assert.deepEqual(fs.readdirSync(dir).sort(),['ASSETS.md','LICENSE','local-study','source'])

  // 即使构建报告中漏写了标记，合站也必须检查机体配置。
  run([snapshot,snapshot],/仅本地学习.*不能加入机库/,'hangar.mjs')
  delete report.localOnly
  write(reportFile,report)
  run([snapshot,snapshot],/仅本地学习.*不能加入机库/,'hangar.mjs')
  assert.deepEqual(fs.readdirSync(path.join(dir,'artifacts/hangar')),[])

  // 模拟手动移出学习目录，避免编号冲突检查掩盖对配置标记的校验。
  fs.cpSync(input,path.join(dir,'models/QA-03'),{recursive:true})
  fs.renameSync(input,path.join(dir,'backup'))
  run('build QA-03 --test',/localOnly/)
  assert.ok(!fs.existsSync(path.join(dir,'artifacts/QA-03')))
})
