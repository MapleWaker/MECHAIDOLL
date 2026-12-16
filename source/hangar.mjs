import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { Resvg } from '@resvg/resvg-js'
import { page } from './page.cjs'
import { fleet, indexMachines } from './catalog.mjs'
import { validateIdentity } from './templates/identity.mjs'
import { buildHome } from './home/build.mjs'
import { validateWorld } from './templates/world-profile.mjs'
import { default as pkg } from './package.json' with { type: 'json' }

const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const help = 'node source/hangar.mjs --pages\nnode source/hangar.mjs [--assembly] <机体构建实体目录> <另一机体构建实体目录> [...]'

// 外部传入的目录仍需已验收。Pages 只读取当前进程刚生成的临时目录。
function machine(dir, write, fresh = false) {
  if (!fs.lstatSync(dir).isDirectory()) throw Error('请传入构建实体目录，可先用 realpath 解析 ' + dir)
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'checks/report.json')))
  if (report.localOnly) throw Error('仅本地学习的构建不能加入机库')
  if (report.version !== pkg.version) throw Error(dir + ' 构建版本不一致')
  if (!fresh && report.browserTest !== true) throw Error(dir + ' 需要以当前版本执行 build --test')
  function verified(file) {
    const src = path.join(dir, file)
    if (!fs.lstatSync(src).isFile()) throw Error('需要普通文件 ' + src)
    const bytes = fs.readFileSync(src)
    if (sha(bytes) !== report.sha256[file]) throw Error('文件摘要与构建记录不符 ' + src)
    return bytes
  }
  const spec = JSON.parse(verified('checks/machine.json'))
  validateIdentity(spec)
  const { id, author, serial, derivedFrom, name, latin, height, concept, localOnly, world, motion } = spec
  if (localOnly) throw Error('仅本地学习的机体不能加入机库')
  const { parts } = report
  if (id !== report.id || !Number.isInteger(parts) ||
      !Number.isFinite(height) || !/^[\p{Script=Han}A-Za-z0-9·]{1,6}$/u.test(name) || !/^[A-Z][A-Z0-9-]{0,13}$/.test(latin)) {
    throw Error('机体配置与构建信息无效 ' + dir)
  }
  const assets = {}
  for (const file of Object.keys(report.sha256).filter(f => f.startsWith('dist/'))) {
    const key = file.slice(5)
    if (key === 'index.html') continue
    if (key !== 'licenses.txt' && !/^[\w-]+-[a-f0-9]{12}\.(png|jpg|js|css|svg|woff2)$/.test(key)) {
      throw Error('不支持的站点资源 ' + file)
    }
    write(key, verified(file))
    if (/^fallback-[a-f0-9]{12}\.png$/.test(key)) assets.cover = './' + key
    const match = key.match(/^mechaidoll-[a-f0-9]{12}\.(js|css|svg)$/)
    if (match) assets[match[1] === 'svg' ? 'logo' : match[1]] = './' + key
  }
  if (!assets.cover) throw Error('缺少机体预览图 ' + id)
  const item = { id, name, latin, height, parts, concept, motion: !!motion, url: './' + id.toLowerCase() + '.html' }
  if (author) Object.assign(item,{author,serial})
  if (derivedFrom) item.derivedFrom=derivedFrom
  if (page(item, parts, assets) !== verified('dist/index.html').toString()) {
    throw Error('单机页面与当前模板不一致，请重新构建 ' + id)
  }
  function thumbnail(prefix, bytes, w, h) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}"><image width="${w}" height="${h}" xlink:href="data:image/png;base64,${bytes.toString('base64')}"/></svg>`
    const png = new Resvg(svg, {font:{loadSystemFonts:false}}).render().asPng()
    const file = prefix + '-' + sha(png).slice(0, 12) + '.png'
    write(file, png)
    return './' + file
  }
  item.image = thumbnail('bay', verified('checks/iso.png'), 400, 512)
  if (world !== undefined || report.world) {
    const snapshot = validateWorld(JSON.parse(verified('checks/world.json')), true)
    if (snapshot.id !== world || snapshot.id !== report.world?.id || snapshot.name !== report.world.name) {
      throw Error(id + ' 世界观与构建记录不符')
    }
    item.world = world
    item.worldProfile = snapshot
  }
  if (report.style) {
    const {id:style, name:styleName} = JSON.parse(verified('checks/style.json'))
    const {front} = JSON.parse(verified('checks/measure.json'))
    if (style !== report.style.id || !/^[a-z][a-z0-9-]{1,31}$/.test(style) ||
        !styleName || styleName !== report.style.name || front === undefined) {
      throw Error(id + ' 需要重新构建风格与正视标点')
    }
    const png = verified('checks/front.png')
    const src = thumbnail('front', png, png.readUInt32BE(16)/2, png.readUInt32BE(20)/2)
    item.style = style
    item.styleName = styleName
    item.front = {src, p:front?.map(pair => pair.map(n => n/2)) ?? null}
  }
  return { item, assets }
}

async function build(dirs) {
  const pages = dirs[0] === '--pages'
  const lab = pages || dirs[0] === '--assembly'
  if (lab) dirs = dirs.slice(1)
  if (pages ? dirs.length !== 0 : dirs.length < 2) throw Error(help)
  const releases = path.resolve(import.meta.dirname, '../artifacts', pages ? 'pages' : 'hangar')
  fs.mkdirSync(releases, {recursive:true})
  const stage = fs.mkdtempSync(path.join(releases, '.build-'))
  const dist = path.join(stage, 'dist')
  const sha256 = {}
  function write(name, bytes) {
    const file = 'dist/' + name, hash = sha(bytes)
    if (sha256[file] === hash) return
    if (sha256[file]) throw Error('同名资源内容冲突 ' + name)
    fs.writeFileSync(path.join(dist, name), bytes, {flag:'wx'})
    sha256[file] = hash
  }
  try {
    fs.mkdirSync(dist)
    const builds = []
    if (pages) {
      const {buildPageModel} = await import('./mech.mjs')
      for (const id of fleet) builds.push(await buildPageModel(id, dir => machine(dir, write, true)))
    } else {
      for (const dir of dirs) builds.push(machine(dir, write))
    }
    const machines = builds.map(b => b.item)
    indexMachines(machines,{checkSources:pages})
    const checks = path.join(stage, 'checks')
    fs.mkdirSync(checks)
    const report = { version: pkg.version, machines, sha256 }
    if (lab) {
      const {prepareLab} = await import('./assembly/package.mjs')
      const {bytes, summary} = await prepareLab(pages ? null : checks)
      const file = 'r03-' + sha(bytes).slice(0, 12) + '.js'
      write(file, bytes)
      report.assembly = {...summary, file}
      const owner = builds.find(b => b.item.id === summary.id)
      if (!owner) throw Error('缺少装配实验对应的机体 ' + summary.id)
      owner.item.assembly = summary.revision
      owner.assets.lab = './' + file
    }
    for (const {item, assets} of builds) {
      write(item.url.slice(2), page(item, item.parts, assets, machines))
    }
    buildHome(builds, report, write, sha)
    if (!pages) {
      const {testHangar} = await import('./test-hangar.mjs')
      await testHangar(dist, report)
      if (lab) {
        const {packLab} = await import('./assembly/pack.mjs')
        report.assembly.kit = packLab(checks)
      }
    }
    fs.writeFileSync(path.join(stage, 'checks/report.json'), JSON.stringify({...report, browserTest:!pages}, null, 2) + '\n')
    const name = new Date().toISOString().replace(/[:.]/g, '-')
    if (pages) {
      fs.renameSync(stage, path.join(releases, name))
      console.log('Pages 构建完成，未运行浏览器验收。发布目录', path.join(releases, name, 'dist'))
      return
    }
    const latest = path.join(releases, 'latest')
    const old = fs.lstatSync(latest, {throwIfNoEntry:false})
    if (old && !old.isSymbolicLink()) throw Error('latest 已有用户文件，未覆盖')
    const pointer = path.join(releases, '.latest-' + process.pid)
    fs.renameSync(stage, path.join(releases, name))
    fs.symlinkSync(name, pointer, 'dir')
    fs.renameSync(pointer, latest)
    console.log('机库通过核验，发布目录', path.join(releases, name, 'dist'))
  } finally {
    fs.rmSync(stage, {recursive:true, force:true})
  }
}

if (process.argv[2] === '--help') console.log(help)
else build(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1 })
