import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {compile} from './compile.mjs'
import {verifyPart} from './pack.mjs'
import {buildMeshes} from './render.js'
import {approach,fitText} from './sequence.js'
import {substrate,palette} from './palette.js'
import {trialProgress} from './sequence.js'
import {hinge} from './gravity.js'
import {lift} from './cam.js'
import {allowances} from './clearance.js'
import {materials} from '../src/materials.js'

const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')

// A handbook is a local companion. It is never served by the hangar and
// ReportLab is not required by any of the web or model build commands.
export async function renderHandbook(dir,work){
  const checks=path.join(dir,'checks','assembly')
  const report=read(path.join(dir,'checks','report.json'))
  assert.ok(report.browserTest&&report.assembly?.kit)
  assert.equal(sha(fs.readFileSync(path.join(checks,'V4-001-R03-Kit.zip'))),report.assembly.kit.sha256)
  const {parts}=compile(),meshes=buildMeshes(parts)
  const metadata=read(path.join(checks,'assessment.json'))
  const files=read(path.join(checks,'locations.json'))
  assert.equal(files.length,parts.length)
  const info=[]
  for(const [i,p] of parts.entries()){
    const {data,indices,...description}=p
    assert.deepEqual(JSON.parse(JSON.stringify(description)),metadata.parts[i],p.id+' 需重新构建机库')
    assert.equal(files[i].id,p.id)
    const stl=fs.readFileSync(path.join(checks,files[i].file))
    assert.equal(sha(stl),files[i].sha256)
    verifyPart(stl,p,meshes.get(p.id))
    info.push({...description,method:approach(p),tolerance:fitText(p),material:substrate(p.finish),
      surface:p.finish==='smoke'?'光学抛光':materials[palette[p.finish][0]].name})
  }
  fs.mkdirSync(work,{recursive:true})
  const follower=metadata.sweep.followers[0]
  const axis=hinge(parts,follower.hip)
  const motion={
    follower,angles:Array.from({length:81},(_,i)=>lift(.5*i)),
    release:[0,3,5].map(n=>({force:n,torque:axis.capacity(n),rest:axis.release(follower.max,{preload:n}).at(-1)})),
    friction:parts.find(p=>p.id===follower.hip).joint.brake.mu,
    torque:Math.abs(axis.torque(follower.max)),
    tolerance:[.02,.035,.04].map(value=>{
      const fit=allowances(parts,value)
      return {value,min:fit.bottom.remaining,count:fit.sections.length,lost:fit.failed.length}
    })
  }
  fs.writeFileSync(path.join(work,'book.json'),JSON.stringify({parts:info,assembly:report.assembly,
    trial:trialProgress(parts).installed,motion,rest:metadata.rest}))
  const src=await build({stdin:{contents:"import {catalogue} from './handbook-view.js';window.make=catalogue",resolveDir:import.meta.dirname},
    bundle:true,minify:true,write:false})
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage({offline:true})
    const problems=[]
    page.on('pageerror',e=>problems.push(e.message))
    page.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
    await page.addScriptTag({content:src.outputFiles[0].text})
    await page.evaluate(data=>{window.drawPart=window.make(data)},parts)
    for(const p of [...parts,{id:'cover',index:-1}]){
      const result=await page.evaluate(id=>window.drawPart(id),p.id)
      if(problems.length)throw Error(p.id+' '+problems.join(' '))
      for(const [i,data] of result.entries())fs.writeFileSync(path.join(work,p.id+'-'+i+'.jpg'),Buffer.from(data,'base64'))
      if(p.index>=0&&((p.index+1)%20===0||p.index===parts.length-1))console.log('图册视图',p.index+1,'/',parts.length)
    }
  }finally{await browser.close()}
}

if(import.meta.main){
  const dir=fs.realpathSync(path.resolve(import.meta.dirname,'../../artifacts/hangar/latest'))
  const checks=path.join(dir,'checks/assembly')
  const tmp=path.join(checks,'tmp/pdfs')
  fs.mkdirSync(tmp,{recursive:true})
  const work=fs.mkdtempSync(path.join(tmp,'handbook-'))
  try{
    await renderHandbook(dir,work)
    const python=process.env.ASSEMBLY_PYTHON||'python3'
    const name='V4-001-R03-Assembly.pdf'
    execFileSync(python,[path.join(import.meta.dirname,'handbook.py'),work],{stdio:'inherit'})
    const dest=path.join(checks,'output/pdf')
    fs.mkdirSync(dest,{recursive:true})
    fs.renameSync(path.join(work,name),path.join(dest,name))
    console.log('装配手册',path.join(dest,name))
  }finally{
    fs.rmSync(work,{recursive:true,force:true})
  }
}
