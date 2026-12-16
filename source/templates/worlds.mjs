import fs from 'node:fs'
import path from 'node:path'
import {requireWorldId, validateWorld, worldReady} from './world-profile.mjs'

const folder = path.join(import.meta.dirname, 'worlds')
export const worldHelp = `  node source/mech.mjs world list
  node source/mech.mjs world show <世界观ID>
  node source/mech.mjs world check <世界观ID>
  node source/mech.mjs world new <世界观ID> "<名称>" [--from <已有世界观ID>]
  node source/mech.mjs world import <世界观.json>`

export function readWorld(file, requireReady = true) {
  const stat = fs.lstatSync(file,{throwIfNoEntry:false})
  if (!stat?.isFile() || stat.size > 256*1024) throw Error('找不到世界观文件或文件过大 '+path.basename(file))
  return validateWorld(JSON.parse(fs.readFileSync(file,'utf8')), requireReady)
}

export function getWorld(id, requireReady = true) {
  requireWorldId(id)
  const file = path.join(folder, id+'.json')
  if (!fs.existsSync(file)) throw Error('未知世界观 '+id+'，请使用 world list 查询')
  const world = readWorld(file, requireReady)
  if (world.id !== id) throw Error('世界观文件名与 ID 不匹配 '+id)
  return world
}

export function worldLibrary() {
  return fs.readdirSync(folder).filter(f=>f.endsWith('.json')).sort().map(f=>getWorld(f.slice(0,-5),false))
}

function save(data) {
  const w = validateWorld(data)
  const file = path.join(folder,w.id+'.json')
  if (fs.existsSync(file)) throw Error('世界观 ID 已存在，保留原世界观 '+w.id)
  fs.writeFileSync(file, JSON.stringify(w,null,2)+'\n', {flag:'wx'})
  console.log(worldReady(w)?'已添加世界观':'已创建世界观草稿', w.name, path.relative(process.cwd(),file))
}

export function worldCommand([cmd='list', ...args]) {
  const [id,name,from,parent] = args
  if (cmd==='list' && !args.length) {
    for (const w of worldLibrary()) console.log(w.id,w.name,worldReady(w)?'可用':'草稿')
  } else if (cmd==='show' && args.length===1) {
    console.log(JSON.stringify(getWorld(id,false),null,2))
  } else if (cmd==='check' && args.length===1) {
    const w = getWorld(id)
    console.log('世界观配置通过', w.id, w.name)
  } else if (cmd==='new' && (args.length===2 || (args.length===4 && from==='--from'))) {
    const base = parent ? getWorld(parent,false) : {theme:'',premise:''}
    save({...base, id, name})
  } else if (cmd==='import' && args.length===1) {
    save(readWorld(path.resolve(id),false))
  } else if (cmd==='--help') console.log(worldHelp)
  else throw Error(worldHelp)
}
