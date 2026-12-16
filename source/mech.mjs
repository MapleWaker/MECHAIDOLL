import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {stock,issueId,assignCredit,checkIdentity,identifyNew,listCatalog,resolveId} from './catalog.mjs'
import {isMachineId,workNumber} from './templates/identity.mjs'
import { modelAssets } from './model-assets.mjs'
import {defaultStyle,getStyle,promptFor,styleCommand,styleHelp,validateProfile} from './templates/styles.mjs'
import {canonicalStyleId,normalizeBuiltinStyle} from './templates/profiles.mjs'
import {getWorld,readWorld,worldCommand,worldHelp} from './templates/worlds.mjs'
import {requireWorldId} from './templates/world-profile.mjs'

const source = path.dirname(fileURLToPath(import.meta.url))
const root = path.dirname(source)
const studyRoot = path.join(root,'local-study')
const read = file => fs.readFileSync(file, 'utf8')
const json = file => JSON.parse(read(file))
const put = (file, obj) => fs.writeFileSync(file, JSON.stringify(obj,null,2)+'\n')
const sha = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const help = `在项目根目录运行
  node source/mech.mjs id
  node source/mech.mjs catalog [ID 或作者/序号]
  node source/mech.mjs credit <ID> <作者> [序号]
  node source/mech.mjs prompt <ID> 苍鹭 HERON 180 [--style facet] [--world aureon] [--author 作者] [--serial 序号] [--from 来源ID]
  node source/mech.mjs new <ID> 苍鹭 HERON 180 [选项同 prompt]
${styleHelp}
${worldHelp}
  node source/mech.mjs check ML-02
  node source/mech.mjs build ML-02 [--test] [--compare]
  node source/mech.mjs build V4-001 --test
  node source/mech.mjs study
  node source/mech.mjs study new QA-02 练习 SAMPLE 160
  node source/mech.mjs study check QA-02
  node source/mech.mjs study build QA-02 [--test] [--compare]
study 生成本地草绘台。study new/check/build 仅使用 local-study，学习成果不能合站。
id 只生成机体 ID，不创建文件。作者作品号可在投稿前用 credit 补齐。
prompt 只输出提示词草稿。向用户展示概念图，等用户确认后再用 new 创建机体目录和草模。
check 核对草模与布局。build 在本地生成整套交付文件。
--test 用 Chrome 测试网页。--compare 要求概念原图、标定坐标和 compare 依赖。`

function validate(spec,id) {
  if (id!==spec.id) throw Error('目录名与 machine.json 中的 id 不一致')
  checkIdentity(spec)
  if (Object.hasOwn(spec,'world')) requireWorldId(spec.world)
  if (typeof spec.name!=='string'||!/^[\p{Script=Han}A-Za-z0-9·]{1,6}$/u.test(spec.name)) throw Error('名称应为 1 至 6 个汉字、字母、数字或间隔号')
  if (typeof spec.latin!=='string'||!/^[A-Z][A-Z0-9-]{0,13}$/.test(spec.latin)) throw Error('英文名用 1 至 14 位大写字母、数字和短横线，以字母开头')
  if (!Number.isFinite(spec.height)||spec.height<=0) throw Error('机高必须为正数，单位 mm')
  if (!/^[A-H]\d{2}$/.test(spec.selection)) throw Error('selection 应为默认选中的零件编号')
  if ('storageKey' in spec) throw Error('涂装按机体编号独立保存，请移除 storageKey')
  if (id!==stock && spec.framing) throw Error('新机体自动取景，请移除 framing')
  for (const color of Object.values(spec.palette||{})) {
    if (!/^[\p{Script=Han}A-Za-z0-9· -]{1,12}$/u.test(color.name)||typeof color.name!=='string'||!/^#[\da-f]{6}$/i.test(color.hex)) throw Error('请检查色名和六位 HEX')
  }
}
function directory(dir) {
  fs.mkdirSync(dir,{recursive:true})
  if (!fs.lstatSync(dir).isDirectory()) throw Error('需要本地目录 '+dir)
}
function startMachine(cmd, dir, id, args, local) {
  const options=new Map()
  const allowed=local?['--style','--world']:['--style','--world','--author','--serial','--from']
  while(args.length>2 && args.at(-2).startsWith('--')){
    const [key,value]=args.splice(-2)
    if(!allowed.includes(key)||options.has(key)||!value||value.startsWith('--')) throw Error(help)
    options.set(key,value)
  }
  const style=canonicalStyleId(options.get('--style')??defaultStyle)
  const [name, latin, mm='160'] = args
  if (args.length<2||args.length>3) throw Error(help)
  const spec={id,name,latin,style,height:Number(mm),selection:'A01',requireDesign:true,palette:{orange:{name:'信号橙',hex:'#ff7029'}}}
  if (local) spec.localOnly=true
  if (id===stock||fs.existsSync(dir)) throw Error('编号已存在，保留原机体 '+id)
  if (!local) identifyNew(spec,options)
  validate(spec,id)
  const profile=getStyle(style)
  const world=options.has('--world')?getWorld(options.get('--world')):null
  if(world) spec.world=world.id
  const brief=local?'仅本地学习。记录参考图版本、分件依据和需要推定的部位。\n':promptFor(spec,profile,world)
  if (cmd==='prompt') return process.stdout.write(brief)
  directory(path.dirname(dir))
  fs.mkdirSync(dir)
  if (!spec.localOnly) spec.motion='auto'
  put(path.join(dir,'machine.json'),spec)
  fs.copyFileSync(path.join(source,'templates/geometry.js'),path.join(dir,'geometry.js'))
  put(path.join(dir,'style.json'),profile)
  if(world) put(path.join(dir,'world.json'),world)
  if (spec.author) console.log('作品号',workNumber(spec))
  console.log('造型风格',profile.name,'('+profile.id+')')
  fs.writeFileSync(path.join(dir,'prompt.txt'),brief)
  if(local) return console.log('仅本地学习，已创建草模 '+path.relative(root,dir)+'。编辑 geometry.js 后执行 node source/mech.mjs study build '+id+' --test')
  console.log('已创建草模 models/'+id+'。正式制作时将实际提示词保存到 prompt.txt，按用户确认的概念图重建 geometry.js。')
  console.log('仅检查草模可直接执行 node source/mech.mjs check '+id+' 和 node source/mech.mjs build '+id+' --test')
}
function conceptFor(dir,id,spec) {
  if (id===stock) return modelAssets(spec).concept
  const images=fs.readdirSync(dir).filter(name=>/^concept\./i.test(name))
  if (images.length>1) throw Error('只保留一张 concept.jpg 或 concept.png')
  if (!images.length) { spec.concept=null; return }
  const file=path.join(dir,images[0])
  if (!fs.lstatSync(file).isFile()) throw Error('请使用本地概念图文件')
  const magic=fs.readFileSync(file).subarray(0,8).toString('hex')
  spec.concept=magic.startsWith('ffd8ff')?'jpg':magic==='89504e470d0a1a0a'?'png':null
  if (!spec.concept||images[0]!=='concept.'+spec.concept) throw Error('概念图需为真实格式的 concept.jpg 或 concept.png')
  return file
}
function prepare(dir,stage,spec,compare,world) {
  const src=path.join(stage,'source')
  directory(path.join(src,'src'))
  directory(path.join(src,'drawing'))
  fs.cpSync(path.join(source,'templates'),path.join(src,'templates'),{recursive:true})
  fs.cpSync(path.join(source,'src/motion'),path.join(src,'src/motion'),{recursive:true})
  fs.cpSync(path.join(source,'src/flight'),path.join(src,'src/flight'),{recursive:true})
  const copy = (file,from=source,to=file) => fs.copyFileSync(path.join(from,file),path.join(src,to))
  for (const f of ['LICENSE','ASSETS.md']) copy(f,root,'../'+f)
  for (const f of ['package.json','index.html','app.css','build.cjs','page.cjs','model-assets.mjs','generate.cjs','smoke.cjs','drawing/sheet.cjs','drawing/verify.mjs']) copy(f)
  for (const f of ['kit','materials','model','detail','main','studio','generate']) copy('src/'+f+'.js')
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.js')||f==='embedded.js') continue
    if (spec.id===stock && !['geometry.js','helmet.js','body.js','arms.js','legs.js','offsets.js'].includes(f)) continue
    const dest='src/'+f
    if (fs.existsSync(path.join(src,dest))||!fs.lstatSync(path.join(dir,f)).isFile()) throw Error('机体文件名与工作台冲突或不是本地文件 '+f)
    copy(f,dir,dest)
  }
  if (!fs.existsSync(path.join(src,'src/geometry.js'))) throw Error('请创建 geometry.js')
  fs.symlinkSync(path.join(source,'node_modules'),path.join(src,'node_modules'),'dir')
  const image=conceptFor(dir,spec.id,spec)
  const files=modelAssets(spec,stage)
  directory(files.dir)
  if (image) fs.copyFileSync(image,files.concept)
  if (compare) {
    if (!image||!spec.calibration) throw Error('--compare 需要概念图和 machine.json 中的 calibration')
    if (!fs.existsSync(path.join(source,'compare/node_modules/pngjs'))) throw Error('先运行 npm --prefix source/compare ci')
    directory(path.join(src,'compare'))
    for (const f of ['compare/compare.js','compare/package.json']) copy(f)
    fs.symlinkSync(path.join(source,'compare/node_modules'),path.join(src,'compare/node_modules'),'dir')
  }
  put(path.join(src,'src/machine.json'),spec)
  if(world) put(path.join(src,'src/world.json'),world)
  return src
}

// Smooth shading is a review cue. Counting triangles would overstate tiny, finely
// tessellated details, so rank only primary surfaces by their area in model space.
function reviewDesign(parts,refs,T) {
  const materials={},smooth=[],gaps=[]
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(const p of parts){
    const {material,mount,curve}=p.design
    materials[material]=(materials[material]??0)+1
    const parent=refs[mount]
    if(parent){
      const delta=a.subVectors(p.rest,parent.rest).set(Math.abs(a.x),Math.abs(a.y),Math.abs(a.z))
      const distance=delta.addScaledVector(p.dims,-.5).addScaledVector(parent.dims,-.5).max(b.setScalar(0)).length()
      if(distance>.0001)gaps.push({id:p.idCode,mount,mm:+distance.toFixed(4)})
    }
    let area=0
    for(const mesh of p.children)if(mesh.material===p.paint){
      const {index,attributes:{position,normal}}=mesh.geometry
      for(let i=0;i<index.count;i+=3){
        const x=index.getX(i),y=index.getX(i+1),z=index.getX(i+2)
        a.fromBufferAttribute(normal,x)
        if(a.distanceToSquared(b.fromBufferAttribute(normal,y))<1e-8&&a.distanceToSquared(c.fromBufferAttribute(normal,z))<1e-8)continue
        a.fromBufferAttribute(position,x)
        area+=b.fromBufferAttribute(position,y).sub(a).cross(c.fromBufferAttribute(position,z).sub(a)).length()/2
      }
    }
    if(area>0)smooth.push({id:p.idCode,name:p.label,mm2:+area.toFixed(3),curve})
  }
  smooth.sort((a,b)=>b.mm2-a.mm2)
  return {materials,smooth,gaps}
}

async function inspect(src,dir,spec) {
  const {layout,checkLayout} = await import('./layout.mjs')
  const load = f => import(pathToFileURL(path.join(src,'src',f)))
  const {setup,measurements,refs} = await load('model.js')
  const {parts,byMod,T} = await load('kit.js')
  setup()
  const info=measurements()
  for (const [mod,group] of Object.entries(byMod)) if (!group.children.length) throw Error('组件为空 '+mod)
  if (!refs[spec.selection]) throw Error('默认零件不存在 '+spec.selection)
  const height=info.max[1]-info.min[1]
  if (Math.abs(info.min[1])>.0001 || Math.abs(height-spec.height)>.0001) throw Error('需要足底 Y=0 且全高符合设定。当前最低点 '+info.min[1]+'，高 '+height+' mm')
  const file=path.join(dir,'layout.json')
  const manual=fs.existsSync(file)?json(file):{}
  if (!manual||typeof manual!=='object'||Array.isArray(manual)) throw Error('layout.json 需要编号对应位移的对象')
  const locked=Object.keys(manual).length>0
  if (locked && Object.keys(manual).length!==parts.length) throw Error('固定布局需覆盖全部编号，重新求解可移走 layout.json')
  const offsets=locked?manual:layout(parts)
  for (const p of parts) {
    const delta=offsets[p.idCode]
    if (!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite)) throw Error('位移无效 '+p.idCode)
    p.displace.fromArray(delta)
  }
  const {views}=checkLayout(parts,{gap:2.5})
  for (const view of views) {
    if (view.overlaps.length) throw Error('拆解间距不足 2.5 mm '+JSON.stringify(view.overlaps.slice(0,8)))
  }
  put(path.join(src,'src/layout.json'),offsets)
  const design=reviewDesign(parts,refs,T)
  const report={id:spec.id,height,parts:parts.length,modules:info.modules.length,layout:locked?'fixed':'auto',views,design}
  console.log(spec.id,Object.keys(design.materials).length,'种主材质，主材质平滑面面积较大的零件',design.smooth.slice(0,5).map(p=>p.id+p.name).join('、')||'无')
  if(spec.requireDesign){
    const review=design.smooth.filter(p=>!p.curve)
    if(review.length)console.log('请复核平滑面的造型或功能依据',review.map(p=>p.id).join('、'))
    if(design.gaps.length)console.log('建议复核安装间隔',design.gaps.map(g=>g.id+' / '+g.mount+' '+g.mm+' mm').join('，'))
  }
  if (Object.hasOwn(spec,'motion')) {
    if(spec.motion==='auto'){
      const {inferMotion}=await load('motion/bind.js')
      const file=path.join(src,'src/machine.json')
      const {default:machine}=await import(pathToFileURL(file),{with:{type:'json'}})
      machine.motion=inferMotion(parts,spec.height)
      put(file,machine)
    }
    const {verifyMotion}=await load('motion/verify.js')
    report.motion=verifyMotion(parts)
    console.log(spec.id,'动作核验',report.motion.joints,'关节',report.motion.axes,'轴',report.motion.clips,'组预设')
    const risk=Object.entries(report.motion.contacts).sort((a,b)=>b[1].mm-a[1].mm)[0]
    if(risk)console.log('建议目视复核',risk[1].parts.join(' / '),'#motion?clip='+risk[0]+'&t='+risk[1].phase)
  }
  console.log(spec.id,'全高',height.toFixed(3),'mm，',report.modules,'组件，',report.parts,'组零件，拆解最小间距',views.map(v=>v.minGap.toFixed(3)).join(' / '),'mm')
  return {report,expected:measurements().parts}
}

function deliver(stage,src,spec,{report,expected},flags,profile,world) {
  const run = (entry,capture=false) => execFileSync(process.execPath,[entry],{
    cwd:src,stdio:capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8',maxBuffer:4e6
  })
  run('generate.cjs')
  const measures=json(path.join(src,'drawing/measure.json'))
  if (measures.parts.length!==expected.length) throw Error('浏览器与本地零件数量不一致')
  for (const [i,p] of measures.parts.entries()) {
    const ref=expected[i]
    const same=(a,b)=>a.length===b.length&&a.every((v,j)=>Number.isFinite(v)&&Math.abs(v-b[j])<=.0001)
    if (['id','key','name'].some(k=>p[k]!==ref[k])||JSON.stringify(p.design)!==JSON.stringify(ref.design)||['min','max','displace'].some(k=>!same(p[k],ref[k]))) {
      throw Error('浏览器与本地模型不一致，请检查随机数或平台差异 '+p.id)
    }
  }
  const checks=path.join(stage,'checks')
  directory(checks)
  if(profile){
    put(path.join(checks,'style.json'),profile)
    report.style={id:profile.id,name:profile.name}
  }
  if(world){
    put(path.join(checks,'world.json'),world)
    report.world={id:world.id,name:world.name}
  }
  for (const file of ['drawing/measure.json','src/machine.json','src/layout.json']) fs.copyFileSync(path.join(src,file),path.join(checks,path.basename(file)))
  for (const view of ['front','side','back','iso','exploded']) fs.copyFileSync(path.join(src,'drawing',view+'.png'),path.join(checks,view+'.png'))
  fs.copyFileSync(path.join(checks,'iso.png'),path.join(src,'fallback.png'))
  run('drawing/sheet.cjs')
  const files=modelAssets(spec,stage)
  fs.copyFileSync(path.join(src,'drawing/sheet.png'),files.sheet)
  const log = (script,name) => {
    try { fs.writeFileSync(path.join(checks,name),run(script,true)) }
    catch(e) { console.error(e.stdout); throw e }
  }
  log('drawing/verify.mjs','geometry.txt')
  if (flags.has('--compare')) log('compare/compare.js','silhouette.txt')
  run('build.cjs')
  if (flags.has('--test')){
    if(report.motion)put(path.join(checks,'motion-review.json'),report.motion.contacts)
    run('smoke.cjs')
  }
  // 独立交付包保留原有的顶层文件名，生成摘要前先将机体文件移到交付目录。
  for (const name of fs.readdirSync(files.dir)) fs.renameSync(path.join(files.dir,name),path.join(stage,name))
  fs.rmdirSync(files.dir)
  fs.rmdirSync(path.dirname(files.dir))
  Object.assign(report,{version:json(path.join(source,'package.json')).version,browserTest:flags.has('--test'),compared:flags.has('--compare'),sha256:{}})
  if (spec.localOnly) {
    report.localOnly=true
    if (fs.existsSync(path.join(stage,'dist'))) throw Error('学习构建中不允许存在 dist')
  }
  for (const dir of spec.localOnly?['','checks']:['','dist','checks']) {
    for (const file of fs.readdirSync(path.join(stage,dir))) {
      const name=path.join(dir,file), full=path.join(stage,name)
      if (fs.lstatSync(full).isFile()) report.sha256[name]=sha(full)
    }
  }
  put(path.join(checks,'report.json'),report)
  fs.rmSync(src,{recursive:true})
}

function saveBuild(stage,spec) {
  const releases=path.join(path.dirname(stage),spec.id)
  directory(releases)
  const name=new Date().toISOString().replace(/[:.]/g,'-')
  const latest=path.join(releases,'latest')
  const old=fs.lstatSync(latest,{throwIfNoEntry:false})
  if (old&&!old.isSymbolicLink()) throw Error('latest 已有用户文件，请先移走')
  fs.renameSync(stage,path.join(releases,name))
  const pointer=path.join(releases,'.latest-'+process.pid)
  fs.symlinkSync(name,pointer,'dir')
  fs.renameSync(pointer,latest)
  console.log('核验通过，文件在 '+path.relative(root,latest)+'/  ('+name+')')
}

// Pages consumes fresh files before cleanup, without changing any local preview pointer.
export function buildPageModel(id,consume) {
  return main(['build',id],consume)
}

async function main([cmd,id,...args],consume) {
  if (!cmd||cmd==='--help') return console.log(help)
  if (cmd==='id' && id===undefined) return console.log(issueId())
  if (cmd==='catalog' && !args.length) return listCatalog(id)
  if (cmd==='credit' && isMachineId(id) && (args.length===1 || args.length===2)) {
    return console.log(assignCredit(id,...args),id)
  }
  if (['id','catalog','credit'].includes(cmd)) throw Error(help)
  if (cmd==='check'||cmd==='build') id=resolveId(id)
  if (cmd==='style') return styleCommand(id===undefined?[]:[id,...args])
  if (cmd==='world') return worldCommand(id===undefined?[]:[id,...args])
  const local=cmd==='study'
  if (local) {
    if (id==='--help') return console.log(help)
    directory(studyRoot)
    if (!id) {
      const {buildStudy}=await import('./study/build.mjs')
      return buildStudy(studyRoot)
    }
    if (!['new','check','build'].includes(id)) throw Error(help)
    cmd=id
    id=args.shift()
  }
  if (!isMachineId(id)) throw Error('机体编号用 2 至 10 位大写字母、数字或短横线，以字母开头')
  const base=local?studyRoot:root
  if (local && (id===stock||fs.existsSync(path.join(root,'models',id)))) throw Error('已有正式机体使用该编号 '+id)
  if (!local && fs.existsSync(path.join(studyRoot,'models',id))) throw Error('仅本地学习，请使用 study 命令 '+id)
  const models=path.join(base,'models')
  if (local && fs.existsSync(models) && !fs.lstatSync(models).isDirectory()) throw Error('学习机体需要本地目录')
  const dir=id===stock?path.join(source,'src'):path.join(models,id)
  if (cmd==='prompt'||cmd==='new') return startMachine(cmd,dir,id,args,local)
  if (!['check','build'].includes(cmd)||args.some(f=>cmd!=='build'||!['--test','--compare'].includes(f))) throw Error(help)
  if (!fs.lstatSync(dir,{throwIfNoEntry:false})?.isDirectory()) throw Error('机体不存在 '+id+'，请先执行 new')
  const spec=json(path.join(dir,'machine.json'))
  if (local ? spec.localOnly!==true : Object.hasOwn(spec,'localOnly')) throw Error('机体的 localOnly 标记与构建模式不一致')
  validate(spec,id)
  // Newly created models freeze the design brief. Legacy models have no assigned style.
  const snapshot=path.join(dir,'style.json')
  if(spec.style)spec.style=canonicalStyleId(spec.style)
  const profile=id===stock?getStyle(defaultStyle):fs.existsSync(snapshot)?normalizeBuiltinStyle(validateProfile(json(snapshot),true)):spec.style?getStyle(spec.style):null
  if(profile&&id!==stock&&profile.id!==spec.style) throw Error('机体 style 和 style.json 的风格 ID 不一致')
  const worldFile=path.join(dir,'world.json')
  const world=fs.existsSync(worldFile)?readWorld(worldFile):null
  if(world?.id!==spec.world) throw Error('机体 world 和 world.json 的世界观 ID 不一致，请检查快照')
  if (!fs.existsSync(path.join(source,'node_modules','three'))) throw Error('请先运行 npm --prefix source ci')
  const workspace=path.join(base,'artifacts')
  directory(workspace)
  const stage=fs.mkdtempSync(path.join(workspace,'.'+id+'-'))
  const flags=new Set(args)
  try {
    const src=prepare(dir,stage,spec,flags.has('--compare'),world)
    const checked=await inspect(src,dir,spec)
    if (cmd==='build') {
      deliver(stage,src,spec,checked,flags,profile,world)
      if (consume) return await consume(stage)
      saveBuild(stage,spec)
    }
  } finally {
    fs.rmSync(stage,{recursive:true,force:true})
  }
}
if (import.meta.main) main(process.argv.slice(2)).catch(e=>{ console.error(e.message); process.exitCode=1 })
