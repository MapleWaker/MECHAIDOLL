import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'
import { buildStudy } from './build.mjs'

function fixture(t) {
  const parent = path.resolve(import.meta.dirname, '../../artifacts')
  fs.mkdirSync(parent, {recursive: true})
  const root = fs.mkdtempSync(path.join(parent, '.study-'))
  t.after(() => fs.rmSync(root, {recursive: true, force: true}))
  const topics = ['方块', '镜像'].map((name, i) => ({
    id: 'QA-0' + i, name, title: '形体练习', steps: ['观察轮廓', '调节宽度'], refs: [], colors: ['#ee5831', '#223344']
  }))
  const write = () => fs.writeFileSync(path.join(root, 'subjects.json'), JSON.stringify(topics))
  return {root, topics, write, file: path.join(root, 'index.html')}
}

test('只有通过本地验证的实体目录会生成链接，拒绝路径越界', t => {
  const {root, topics, write, file} = fixture(t)
  const build = () => {
    buildStudy(root)
    return JSON.parse(fs.readFileSync(file, 'utf8').match(/id="lessons">([^<]*)<\/script>/)[1])[0]
  }
  assert.ok(!build().model)
  const lesson = topics[0]
  const ref = {name: '样图', file: '../outside.png'}
  lesson.refs.push(ref)
  write()
  assert.throws(build, /参考图/)
  ref.file = 'https://example.invalid/plate.png'
  write()
  assert.throws(build, /参考图/)
  ref.file = 'plate.png'
  write()
  const refs = path.join(root, 'references')
  fs.mkdirSync(refs)
  fs.symlinkSync('../subjects.json', path.join(refs, ref.file))
  assert.throws(build, /实体/)
  fs.unlinkSync(path.join(refs, ref.file))
  fs.writeFileSync(path.join(refs, ref.file), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'))
  assert.match(build().refs[0].src, /^data:image\/png;base64,/)
  const dir = path.join(root, 'artifacts', lesson.id)
  const latest = path.join(dir, 'latest'), release = path.join(dir, 'build-01')
  fs.mkdirSync(path.join(release, 'checks'), {recursive: true})
  fs.symlinkSync('../../references', latest, 'dir')
  assert.throws(build, /越界/)
  fs.unlinkSync(latest)
  fs.symlinkSync('build-01', latest, 'dir')
  const html = '<p>本地测试</p>'
  fs.writeFileSync(path.join(release, 'MECHAIDOLL.html'), html)
  const report = {localOnly: true, browserTest: true, id: lesson.id, sha256: {'MECHAIDOLL.html': createHash('sha256').update(html).digest('hex')}}
  for (const changes of [{localOnly: false}, {browserTest: false}, {id: 'OTHER'}, {sha256: {}}, {}]) {
    fs.writeFileSync(path.join(release, 'checks/report.json'), JSON.stringify({...report, ...changes}))
    assert.equal(build().model, Object.keys(changes).length ? undefined : './artifacts/QA-00/build-01/MECHAIDOLL.html')
  }
  assert.equal(fs.existsSync(path.join(root, 'dist')), false)
})

test('离线草绘、分课恢复、JSON 互操作、触屏和非本机协议拦截', async t => {
  const {root, write, file} = fixture(t)
  write()
  buildStudy(root)
  const browser = await chromium.launch({channel: 'chrome', args: ['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  t.after(() => browser.close())
  const errors = []
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      offline: true, isMobile: mobile, hasTouch: mobile, acceptDownloads: true,
      viewport: mobile ? {width: 390, height: 820} : {width: 1366, height: 850}
    })
    page.setDefaultTimeout(8000)
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', msg => { if (/content security policy/i.test(msg.text())) errors.push(msg.text()) })
    const site = 'https://study.invalid/'
    await page.route(/^https?:/, route => {
      if (route.request().url() === site && route.request().isNavigationRequest()) return route.fulfill({path: file})
      errors.push(route.request().url())
      return route.abort()
    })
    await page.goto(pathToFileURL(file).href)
    await page.waitForSelector('#subjects button')
    const notices = await page.locator('#licenses').textContent()
    assert.match(notices, /Copyright \(c\) 2024, Mapbox/)
    assert.ok(notices.includes(fs.readFileSync(new URL('../templates/licenses/three-notices.txt', import.meta.url), 'utf8').trim()))
    assert.match(await page.getAttribute('meta[http-equiv]', 'content'), /connect-src 'none'/)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const hit = selector => mobile ? page.tap(selector) : page.click(selector)
    const count = () => page.locator('#parts option').count()
    const photo = () => page.locator('#scene').evaluate(c => c.toDataURL())
    const initial = await photo()
    await hit('[data-add=cylinder]')
    assert.equal(await count(), 2)
    assert.notEqual(await photo(), initial, '画布应显示新零件')
    if (!mobile) {
      await hit('[data-add=wedge]')
      await hit('#undo')
      assert.equal(await count(), 2)
      await hit('#redo')
      const x = 'input[type=number][data-key=x]'
      await page.fill(x, '22.5')
      await hit('#mirror')
      await hit('#colors button:first-child')
      const [download] = await Promise.all([page.waitForEvent('download'), hit('#save')])
      const saved = JSON.parse(fs.readFileSync(await download.path(), 'utf8'))
      const {shape, mirror, color} = saved.parts[2]
      assert.deepEqual([saved.version, saved.lesson, shape, mirror, color, saved.parts[2].x], [1, 'QA-00', 'wedge', true, '#ee5831', 22.5])
      const load = async (draft, message) => {
        await page.setInputFiles('#load', {name:'draft.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(draft))})
        await page.locator('#status').filter({hasText:message}).waitFor()
      }
      await page.setInputFiles('#reference', {name:'ref.png', mimeType:'image/png', buffer:await page.screenshot()})
      await page.waitForSelector('#ref')
      await hit('[data-id=QA-01]')
      assert.ok(await page.isHidden('#ref'))
      await load(saved, '其他课程')
      assert.equal(await count(), 1)
      const stored = await page.evaluate(() => localStorage.getItem('mechaidoll.study.v1.QA-00'))
      assert.deepEqual(JSON.parse(stored), saved)
      await page.reload()
      assert.equal(await count(), 3)
      await hit('#remove')
      await load({...saved, parts:[{...saved.parts[0], w:-2}]}, '尺寸范围')
      assert.equal(await count(), 2)
      await load(saved, '已保存')
      assert.equal(await count(), 3)
    }
    await hit('[data-id=QA-01]')
    assert.equal(await count(), 1)
    await page.goto(site)
    assert.equal(await page.locator('#scene, #lessons').count(), 0)
    assert.match(await page.textContent('body'), /仅本地学习/)
    await page.close()
  }
  assert.deepEqual(errors, [])
})
