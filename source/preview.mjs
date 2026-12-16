import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { execFileSync } from 'node:child_process'

const root = path.resolve(import.meta.dirname, '..')
const hangars = path.join(root, 'artifacts/hangar')
const host = '127.0.0.1', port = 8788, url = `http://${host}:${port}/`
// Keep drafts and local studies out of the default hangar.
export const fleet = ['KX-07', 'DS-02', 'AY-05', 'SF-06']
const mime = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml',
  '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8'
}

function build(extra) {
  const run = (...args) => execFileSync(process.execPath, args, {cwd:root, stdio:'inherit'})
  const dirs = []
  const assembly = extra.includes('--assembly')
  for (const id of new Set([...fleet, ...extra.filter(id => id !== '--assembly')])) {
    run('source/mech.mjs', 'build', id, '--test')
    dirs.push(fs.realpathSync(path.join(root, 'artifacts', id, 'latest')))
  }
  run('source/hangar.mjs', ...(assembly ? ['--assembly'] : []), ...dirs)
}

function current(dir) {
  const release = fs.realpathSync(path.join(dir, 'latest'))
  if (path.dirname(release) !== dir) throw Error('机库目录无效')
  const report = JSON.parse(fs.readFileSync(path.join(release, 'checks/report.json')))
  if (report.browserTest !== true || !fleet.every(id => report.machines?.some(m => m.id === id))) {
    throw Error('需要完整且已通过浏览器测试的机库')
  }
  return {release, report, dist:path.join(release, 'dist')}
}

export function previewServer(dir = hangars) {
  return createServer((req, res) => {
    const end = status => res.writeHead(status).end()
    if (!['GET','HEAD'].includes(req.method)) return end(405)
    const file = req.url.split('?')[0].slice(1) || 'index.html'
    const type = mime[path.extname(file)]
    if (!type || !/^[\w-]+\.\w+$/.test(file)) return end(404)
    try {
      // Resolve the atomic pointer once per request, keeping the report and file together.
      const {release, report, dist} = current(dir)
      if (!Object.hasOwn(report.sha256, 'dist/' + file)) return end(404)
      const target = path.join(dist, file)
      if (!fs.lstatSync(dist).isDirectory() || !fs.lstatSync(target).isFile()) return end(404)
      const body = req.method === 'HEAD' ? undefined : fs.readFileSync(target)
      res.writeHead(200, {'Content-Type':type, 'Cache-Control':'no-store',
        'X-Mechaidoll-Release':path.basename(release)})
      res.end(body)
    } catch {
      end(503)
    }
  })
}

async function main([mode, ...extra]) {
  if (mode === '--build' && extra.every(id => id === '--assembly' || /^[A-Z][A-Z0-9-]{1,9}$/.test(id))) build(extra)
  else if (mode !== undefined && (mode !== '--serve' || extra.length)) throw Error('用法 npm run dev -- [--assembly] [机体编号 ...] 或 npm run preview')
  if (!fs.existsSync(path.join(hangars, 'latest'))) throw Error('请先运行 npm --prefix source run dev')
  const {release, report, dist} = current(hangars)
  const server = previewServer()
  try {
    await once(server.listen(port, host), 'listening')
  } catch (e) {
    if (e.code !== 'EADDRINUSE' || mode === '--serve') throw e
    const response = await fetch(url, {method:'HEAD', signal:AbortSignal.timeout(3000)})
    if (response.headers.get('x-mechaidoll-release') !== path.basename(release)) {
      throw Error(url + ' 已被其他服务占用')
    }
  }
  console.log('本地机库', url, path.basename(release))
  if (mode === '--serve') return
  try {
    const {testHangar} = await import('./test-hangar.mjs')
    await testHangar(dist, report, url)
    console.log('机库 Web 验收通过', url)
  } catch (e) {
    if (server.listening) server.close()
    throw e
  }
}

if (import.meta.main) await main(process.argv.slice(2))
