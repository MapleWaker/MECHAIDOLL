import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { buildSync } from 'esbuild'
import { icon, logo } from '../page.cjs'
import { validName, validatedParts } from './schema.js'

const here = import.meta.dirname
const source = name => fs.readFileSync(path.join(here, name), 'utf8')
const sha = (data, encoding = 'hex') => createHash('sha256').update(data).digest(encoding)
const neutral = [{
  id: 'FORM-01', name: '形体练习', title: '用三个形体练习分层',
  steps: ['调节宽度、高度与倒角，观察轮廓。', '添加圆柱，调整前后 Z，再选中左右镜像。', '添加棱柱，改变角度。从侧面观察各层间距。'],
  refs: [], colors: ['#f6f7f8', '#ced6df', '#607287', '#1e2937', '#ed5726', '#f8bc47', '#2874c6']
}]

// 逐级检查，只有构建器创建的 latest 指针可以是符号链接。
function present(file, directory = false) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false })
  if (!stat) return false
  if (!(directory ? stat.isDirectory() : stat.isFile())) throw Error('学习资料需要本地实体文件或目录 ' + file)
  return true
}

function picture(root, {name, file}) {
  if (!validName(name) || typeof file !== 'string' || !/^[\p{L}\p{N}_. -]+\.(png|jpe?g|webp)$/iu.test(file)) {
    throw Error('参考图只接受 references 下的本地图片文件名')
  }
  const dir = path.join(root, 'references'), src = path.join(dir, file)
  if (!present(dir, true) || !present(src)) throw Error('找不到参考图 ' + file)
  const bytes = fs.readFileSync(src)
  const magic = bytes.subarray(0, 12).toString('hex')
  const type = magic.startsWith('89504e470d0a1a0a') ? 'png' : magic.startsWith('ffd8ff') ? 'jpeg'
    : /^52494646.{8}57454250$/.test(magic) ? 'webp' : null
  if (!type || bytes.length > 20 * 1024 * 1024) throw Error('需要 20 MB 以内的 PNG、JPEG 或 WebP 图片 ' + file)
  return { name, src: 'data:image/' + type + ';base64,' + bytes.toString('base64') }
}

function verifiedModel(root, id) {
  const builds = path.join(root, 'artifacts'), dir = path.join(builds, id)
  if (!present(builds, true) || !present(dir, true)) return
  const latest = path.join(dir, 'latest')
  if (!fs.lstatSync(latest, { throwIfNoEntry: false })?.isSymbolicLink()) return
  const name = fs.readlinkSync(latest)
  if (!/^[A-Za-z0-9_-]+$/.test(name)) throw Error('学习成果目录越界 ' + id)
  const release = path.join(dir, name), checks = path.join(release, 'checks')
  const report = path.join(checks, 'report.json'), html = path.join(release, 'MECHAIDOLL.html')
  if (!present(release, true) || !present(checks, true) || !present(report) || !present(html)) return
  const record = JSON.parse(fs.readFileSync(report, 'utf8'))
  if (record?.localOnly === true && record.browserTest === true && record.id === id &&
      record.sha256?.['MECHAIDOLL.html'] === sha(fs.readFileSync(html))) {
    return './artifacts/' + id + '/' + name + '/MECHAIDOLL.html'
  }
}

function lessons(root) {
  const config = path.join(root, 'subjects.json')
  const list = present(config) ? JSON.parse(fs.readFileSync(config, 'utf8')) : neutral
  if (!Array.isArray(list) || !list.length) throw Error('subjects.json 需要至少一个练习主题')
  const ids = new Set()
  return list.map(({ id, name, title, steps, refs = [], colors, parts, model }) => {
    if (typeof id !== 'string' || !/^[A-Z][A-Z0-9-]{1,9}$/.test(id) || ids.has(id)) throw Error('请检查课程编号及重复项')
    ids.add(id)
    if (!validName(name) || typeof title !== 'string' || !Array.isArray(steps) || !steps.every(s => typeof s === 'string') ||
        !Array.isArray(refs) || !Array.isArray(colors) || !colors.every(c => typeof c === 'string' && /^#[a-f\d]{6}$/i.test(c))) {
      throw Error('请检查课程名称、标题、步骤、参考图和颜色 ' + id)
    }
    if (model !== undefined) throw Error('学习模型链接只能从通过验证的本地成果生成')
    return { id, name, title, steps, colors, refs: refs.map(ref => picture(root, ref)),
      parts: parts === undefined ? undefined : validatedParts(parts), model: verifiedModel(root, id) }
  })
}

export function buildStudy(root) {
  if (!present(root, true)) throw Error('找不到本地学习目录')
  const data = JSON.stringify(lessons(root)).replaceAll('<', '\\u003c')
  const app = buildSync({entryPoints: [path.join(here, 'app.js')], bundle: true, minify: true, write: false}).outputFiles[0].text
  const code = ("if(location.protocol==='file:'){" + app +
    "}else{document.body.textContent='仅本地学习。请在电脑上直接打开 local-study/index.html。'}").replace(/<\/script/gi, '<\\/script')
  const policy = "default-src 'none'; connect-src 'none'; script-src 'sha256-" + sha(code, 'base64') +
    "'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'"
  const font = name => 'data:font/woff2;base64,' + fs.readFileSync(path.join(here, '../node_modules/@fontsource', name + '.woff2')).toString('base64')
  const assets = {
    CSS: source('style.css').replace('@barlow', font('barlow/files/barlow-latin-900-italic'))
      .replace('@mono', font('ibm-plex-mono/files/ibm-plex-mono-latin-500-normal')),
    LESSONS: data, APP: code,
    LICENSES: [
      source('../../LICENSE'),
      ...['three','lucide-static','@fontsource/barlow','@fontsource/ibm-plex-mono'].map(lib => source('../node_modules/' + lib + '/LICENSE')),
      source('../templates/licenses/three-notices.txt')
    ].join('\n\n')
  }
  const html = source('index.html').replace('{{policy}}', policy).replace('{{logo}}', logo)
    .replace(/@([\w-]+)/g, (_, id) => icon(id))
    .replace(/\/\*([A-Z]+)\*\//g, (_, key) => assets[key])
  const target = path.join(root, 'index.html'), tmp = target + '.' + randomUUID()
  present(target)
  try {
    fs.writeFileSync(tmp, html, {flag: 'wx'})
    fs.renameSync(tmp, target)
  } finally {
    fs.rmSync(tmp, {force: true})
  }
  console.log('仅本地学习，直接打开', target)
  return target
}
