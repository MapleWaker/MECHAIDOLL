// Shared by the machine generator and the local style library. No image service calls.
import fs from 'node:fs'
import path from 'node:path'

import {canonicalStyleId,defaultStyle,requireStyleId,validateProfile,ready,composePrompt} from './profiles.mjs'
import {worldBrief} from './world-profile.mjs'
export {defaultStyle,validateProfile} from './profiles.mjs'
export function promptFor(spec,p,world){
  return composePrompt(fs.readFileSync(path.join(templates,'prompt.txt'),'utf8'),spec,p,available(p.reference),world&&worldBrief(world))
}

const templates=import.meta.dirname
const source=path.dirname(templates)
const root=path.dirname(source)
const folder=path.join(templates,'styles')
export const styleHelp=`  node source/mech.mjs style list
  node source/mech.mjs style new <风格ID> "<名称>" [--from <已有风格ID>]
  node source/mech.mjs style import <风格.json>
  node source/mech.mjs style show <风格ID>
  node source/mech.mjs style check <风格ID>
  在首页浏览风格，选机后打开工作台的「风格」可编辑和对照。`
function fileFor(id){
  requireStyleId(id)
  return path.join(folder,id+'.json')
}
function read(file){
  if(!fs.lstatSync(file,{throwIfNoEntry:false})?.isFile()||fs.statSync(file).size>256*1024) throw Error('找不到风格文件或文件过大 '+path.basename(file))
  return JSON.parse(fs.readFileSync(file,'utf8'))
}
export function getStyle(id=defaultStyle,requireReady=true){
  id=canonicalStyleId(id)
  const file=fileFor(id)
  if(!fs.existsSync(file)) throw Error('未知风格 '+id+'，请使用 style list 查询')
  const p=validateProfile(read(file),requireReady)
  if(p.id!==id) throw Error('风格文件名与 ID 不匹配 '+id)
  return p
}
export function library(){
  return fs.readdirSync(folder).filter(f=>f.endsWith('.json')).sort().map(f=>getStyle(f.slice(0,-5),false))
    .sort((a,b)=>Number(b.id===defaultStyle)-Number(a.id===defaultStyle))
}
function save(data){
  const p=validateProfile(data),file=fileFor(p.id)
  if(canonicalStyleId(p.id)!==p.id||fs.existsSync(file))throw Error('风格 ID 已存在，请更换 ID。保留原风格 '+canonicalStyleId(p.id))
  fs.writeFileSync(file,JSON.stringify(p,null,2)+'\n',{flag:'wx'})
  console.log(ready(p)?'已添加风格':'已创建空白草稿，请填写描述',p.name,path.relative(root,file))
}
function available(ref){
  if(!ref)return false
  const file=path.join(root,ref)
  return fs.existsSync(file)&&fs.realpathSync(file).startsWith(fs.realpathSync(root)+path.sep)&&fs.statSync(file).isFile()
}
export function styleCommand([cmd='list',...args]){
  const [id,name,from,parent]=args
  if(cmd==='list'&&!args.length){
    for(const p of library()) console.log(p.id,p.name,p.id===defaultStyle?'默认':ready(p)?'可用':'草稿')
  }else if(cmd==='new'&&(args.length===2||(args.length===4&&from==='--from'))){
    const base=parent?getStyle(parent,false):{description:'',silhouette:'',face:'',armor:'',finish:'',avoid:'',ranges:{shoulders:null,head:null,stance:null}}
    save({...base,id,name,reference:null})
  }else if(cmd==='import'&&args.length===1){
    save(read(path.resolve(id)))
  }else if(cmd==='show'&&args.length===1){
    console.log(JSON.stringify(getStyle(id,false),null,2))
  }else if(cmd==='check'&&args.length===1){
    const p=getStyle(id)
    if(p.reference&&!available(p.reference))throw Error('参考图缺失，请核对工程内相对路径 '+p.reference)
    console.log('风格配置通过',p.id,p.name)
  }else if(cmd==='studio'&&!args.length){
    console.log('风格工坊已并入 MECHAIDOLL。打开主工作台，点击「风格」。')
  }else if(cmd==='--help')console.log(styleHelp)
  else throw Error(styleHelp)
}
