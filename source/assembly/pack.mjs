import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'
import {buildMeshes} from './render.js'
import {single,table} from './export.js'
import {trialProgress} from './sequence.js'

const slug='V4-001-R03'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const fileName=p=>'STL/'+(p.kind==='frame'?'01-Frame':'02-Shell')+'/'+String(p.index+1).padStart(3,'0')+'-'+p.id+'.stl'

// Meshes for individual inspection have their own positive local origin. Test
// reassembly from the exported bytes, not by reading back the source objects.
export function verifyPart(bytes,p,mesh){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const index=mesh.geometry.index.array,xyz=mesh.geometry.attributes.position.array
  const n=view.getUint32(80,true)
  assert.equal(n*3,index.length)
  assert.equal(bytes.byteLength,84+50*n)
  let maxError=0
  for(let i=0;i<n;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++){
    const value=view.getFloat32(96+i*50+j*12+k*4,true)+p.metric.origin[k]
    maxError=Math.max(maxError,Math.abs(value-xyz[3*index[3*i+j]+k]))
  }
  assert.ok(maxError<.00002,p.id+' STL 复装坐标异常 '+maxError)
  return maxError
}

export function saveSolids(dir,parts){
  const meshes=buildMeshes(parts)
  const manifest=[]
  for(const p of parts){
    const file=fileName(p)
    const mesh=meshes.get(p.id)
    const bytes=new Uint8Array(single(mesh))
    const target=path.join(dir,file)
    fs.mkdirSync(path.dirname(target),{recursive:true})
    fs.writeFileSync(target,bytes)
    const error=verifyPart(fs.readFileSync(target),p,mesh)
    manifest.push({id:p.id,file,translationMM:p.metric.origin,maxErrorMM:error,sha256:hash(bytes)})
  }
  fs.writeFileSync(path.join(dir,'locations.json'),JSON.stringify(manifest,null,2)+'\n')
  return manifest.reduce((m,p)=>Math.max(m,p.maxErrorMM),0)
}

function archive(dir,suffix,files){
  const zipped=zipSync(files,{level:6})
  const target=path.join(dir,slug+suffix+'.zip')
  fs.writeFileSync(target,zipped)
  const expanded=unzipSync(fs.readFileSync(target))
  assert.equal(Object.keys(files).length,Object.keys(expanded).length)
  for(const [name,bytes] of Object.entries(files))assert.equal(hash(expanded[name]),hash(bytes),name)
  return {files:Object.keys(files).length,sha256:hash(zipped)}
}

export function packLab(checks){
  const dir=path.join(checks,'assembly')
  const read=file=>fs.readFileSync(path.join(dir,file))
  const files={}
  for(const file of [slug+'.glb',slug+'.csv',slug+'-Reference.png',slug+'-Interfaces.png',slug+'-Contact.png',slug+'-Trial.png','assessment.json','locations.json'])files[file]=read(file)
  const manifest=JSON.parse(files['locations.json'])
  for(const part of manifest){
    const bytes=read(part.file)
    assert.equal(hash(bytes),part.sha256)
    files[part.file]=bytes
  }
  const {parts}=JSON.parse(files['assessment.json'])
  const trial=trialProgress(parts)
  const subset=manifest.filter(p=>trial.installed.includes(p.id))
  assert.deepEqual(subset.map(p=>p.id),trial.installed)
  const progress=slug+'-Trial.json'
  files[progress]=Buffer.from(JSON.stringify(trial,null,2)+'\n')
  fs.writeFileSync(path.join(dir,progress),files[progress])
  const guide=`V4-001 白隼 R03 · 实体装配实验
=================================

先看 V4-001-R03-Reference.png 总图和 V4-001-R03-Interfaces.png 接口图。
V4-001-R03-Contact.png 显示大腿甲滑靴顶起前裙的剖面及角度曲线。
V4-001-R03-Trial.png 为 11 件试合组。导入 V4-001-R03-Trial.json 可从这一步续装。
GLB 保留装配层级、定位轴、材料和两条动作轨。Assembly 从 B02 开始装配，Joint study 演示联动。
在 MECHAIDOLL 仓库运行 npm --prefix source run dev:assembly 后，可在本地机库内试装。

装配方法
--------
按 V4-001-R03.csv 的顺序先装骨架，再装外甲。共 ${manifest.length} 个独立实体。
U 和 T 后缀分别表示上臂梁、大腿梁。P 表示轴销。拆卸时反向操作。
STL 的长度单位为毫米。各件以自身包围盒最小角为原点，方向和静止装配态相同。
关闭导入软件的自动居中、旋转与缩放。按 locations.json 的 translationMM 逐件平移即可复装。
坐标轴为 X 向机体左侧，Y 向上，Z 向前。导入 Z 向上的环境时，对整套坐标统一使用 (x, -z, y)。
assessment.json 保留每件的承接件、路径、轴心、行程、估算质量以及几何检查结果。

试制边界
--------
数字样机仅用于评审设计与复装。试动假设胸梁由工装支承。
前裙与滑靴按无摩擦单向接触近似。磁吸及弹性衬圈按就位形状处理，预埋件、涂层和紧固细节已合入对应主体。
摩擦垫按压紧状态建模。网页用每面 0 至 6 N 和假定摩擦系数 0.25 做对照。
单材质 STL 只保留外形，不能直接实现磁吸、弹性预紧或多材质的保持力。
几何间隙未含制造误差。保持力、材料强度、变形、耐久度和工艺可行性均待实测。
整机文件用于查看装配关系，不能当作已验证的整体打印件。

V4-001 GYRFALCON from MECHAIDOLL by vv4k3r, © 2026.
CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
Adaptation by Codex. New R03 frame, detachable panels, joints, sections and assembly animation.
`
  files['README.txt']=Buffer.from(guide)
  const sample={}
  for(const name of [progress,slug+'-Trial.png',slug+'-Interfaces.png',...subset.map(p=>p.file)])sample[name]=files[name]
  sample['locations.json']=Buffer.from(JSON.stringify(subset,null,2)+'\n')
  sample[slug+'-Trial.csv']=Buffer.from(table(parts.filter(p=>trial.installed.includes(p.id))))
  sample['README.txt']=Buffer.from(`V4-001 白隼 R03 · 首次试合
=================================

这是从整机提取的 ${subset.length} 件原件。用工装固定 B02，按图 V4-001-R03-Trial.png 试合。
文件名前缀和 CSV 序号沿用整机原序号。图中 01–11 为本组的局部顺序。

${trial.installed.join(' → ')}

左上臂用 E01.U.P 穿销，再试 E06 的两个定位榫。左大腿用 G02.T.P 穿销。
G01 带圆头滑靴。D05 单耳进入 D01 双耳后装 D05.P，试转前裙并观察止挡。
本组不含膝甲及其余下肢。抬腿受力、膝甲避让和站立重心需要在整机上另查。

在本地机库的实体装配实验中导入 ${progress} 可继续装成整机。
${guide.slice(guide.indexOf('STL 的长度单位'),guide.indexOf('assessment.json 保留'))}
${guide.slice(guide.indexOf('试制边界'))}`)
  return {...archive(dir,'-Kit',files),trial:{parts:subset.length,...archive(dir,'-Trial',sample)}}
}
