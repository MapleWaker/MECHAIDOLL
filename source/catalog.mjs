import fs from 'node:fs'
import path from 'node:path'
import {randomBytes} from 'node:crypto'
import {isMachineId,validateIdentity,workNumber} from './templates/identity.mjs'

const root=path.dirname(import.meta.dirname)
const models=path.join(root,'models')
export const stock='V4-001'

// Only maintainers change the site selection. Pin both keys so a later edit
// cannot silently move a published work to another author or serial.
const published=new Map([
  ['V4-001','vv4k3r/001'],
  ['V4-002','vv4k3r/002'],
  ['V4-003','vv4k3r/003'],
  ['V4-004','vv4k3r/004']
])
export const fleet=[...published.keys()]
const retired=new Set(['GL-03','QF-04'])
const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ'

export function issueId() {
  for (;;) {
    const id='M-'+Array.from(randomBytes(8),n=>alphabet[n&31]).join('')
    if (!published.has(id) && !retired.has(id) &&
        !fs.existsSync(path.join(models,id)) && !fs.existsSync(path.join(root,'local-study/models',id))) return id
  }
}

export function checkIdentity(spec) {
  validateIdentity(spec)
  const {id}=spec
  if (retired.has(id)) throw Error('已停用的机体 ID 不可重用 '+id)
  if (published.has(id) && published.get(id)!==workNumber(spec)) {
    throw Error(id+' 的已收录作品号不可变更，应为 '+published.get(id))
  }
}

// Validate the actual set being submitted or assembled, including two
// independently built directories that were never in the same checkout.
export function indexMachines(machines,{checkSources=true}={}) {
  const byId=new Map(), byNumber=new Map()
  for (const spec of machines) {
    checkIdentity(spec)
    const {id}=spec, number=workNumber(spec)
    if (byId.has(id)) throw Error('重复编号 '+id)
    byId.set(id,spec)
    if (!number) continue
    if (byNumber.has(number)) throw Error('作品号冲突 '+number+' · '+byNumber.get(number)+' / '+id)
    byNumber.set(number,id)
  }
  if (checkSources) {
    const checked=new Set()
    for (const {id} of machines) {
      const chain=new Set()
      let cursor=id
      while (cursor && !checked.has(cursor)) {
        if (!byId.has(cursor)) throw Error(id+' 找不到来源机体 '+cursor)
        if (chain.has(cursor)) throw Error('衍生来源成环 '+cursor)
        chain.add(cursor)
        cursor=byId.get(cursor).derivedFrom
      }
      for (const key of chain) checked.add(key)
    }
  }
  return {byId,byNumber}
}

function filename(id) {
  return path.join(id===stock ? path.join(root,'source/src') : path.join(models,id),'machine.json')
}

export function readMachines() {
  const result=[]
  const ids=[stock]
  if (fs.existsSync(models)) {
    for (const entry of fs.readdirSync(models,{withFileTypes:true})) {
      if (!entry.isDirectory()) continue
      if (entry.name===stock) {
        if (fs.existsSync(path.join(models,stock,'machine.json'))) throw Error('重复编号 '+stock)
      } else ids.push(entry.name)
    }
  }
  for (const id of ids) {
    const file=filename(id)
    const info=fs.lstatSync(file,{throwIfNoEntry:false})
    if (!info) continue
    if (!info.isFile()) throw Error('需要普通文件 '+file)
    const spec=JSON.parse(fs.readFileSync(file,'utf8'))
    if (spec.id!==id) throw Error(id+' 目录名与 machine.json 中的 id 不一致')
    checkIdentity(spec)
    result.push(spec)
  }
  return result
}

export function resolveId(value,index) {
  if (isMachineId(value)) return value
  if (typeof value!=='string'||!value.includes('/')) throw Error('请提供有效的机体编号或作品号')
  const id=(index??indexMachines(readMachines())).byNumber.get(value.toLowerCase())
  if (!id) throw Error('找不到作品号 '+value)
  return id
}

function credit(author,serial,others) {
  if (serial!==undefined && !/^[0-9]+$/.test(serial)) throw Error('作者序号必须是正整数')
  let high=0
  for (const item of others) if (item.author===author) high=Math.max(high,item.serial)
  return {author,serial:serial===undefined ? high+1 : Number(serial)}
}

export function identifyNew(spec,options) {
  const machines=readMachines()
  if (options.has('--from')) spec.derivedFrom=resolveId(options.get('--from'))
  if (options.has('--author') || options.has('--serial')) {
    Object.assign(spec,credit(options.get('--author'),options.get('--serial'),machines))
  }
  indexMachines([...machines,spec])
}

export function assignCredit(id,author,serial) {
  const machines=readMachines()
  const item=machines.find(m=>m.id===id)
  if (!item) throw Error('机体不存在 '+id)
  if (item.author && item.author!==author) throw Error('不能替换已有作者 '+item.author)
  const others=machines.filter(m=>m!==item)
  const taken=others.some(m=>m.author===author && m.serial===item.serial)
  const selected=serial??(taken?undefined:item.serial)
  const updated={...item,...credit(author,selected,others)}
  checkIdentity(updated)
  // Repair one pending submission even if other branches also need renumbering.
  const clash=others.find(m=>workNumber(m)===workNumber(updated))
  if (clash) throw Error('作品号冲突 '+workNumber(updated)+' · '+clash.id+' / '+id)
  if (workNumber(updated)!==workNumber(item)) {
    fs.writeFileSync(filename(id),JSON.stringify(updated,null,2)+'\n')
  }
  return workNumber(updated)
}

export function listCatalog(target) {
  const machines=readMachines()
  const index=indexMachines(machines)
  let chosen=machines
  if (target!==undefined) {
    const model=index.byId.get(resolveId(target,index))
    if (!model) throw Error('机体不存在 '+target)
    if (!workNumber(model)) throw Error(target+' 投稿前请用 credit 补充公开署名')
    chosen=[model]
  }
  chosen.sort((a,b)=>(a.author??'').localeCompare(b.author??'') || (a.serial??0)-(b.serial??0) || a.id.localeCompare(b.id))
  for (const m of chosen) {
    console.log(workNumber(m)||'—',m.id,m.name,m.latin+(m.derivedFrom?' ← '+m.derivedFrom:''))
  }
}
