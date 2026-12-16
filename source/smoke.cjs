const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const spec = require('./src/machine.json')
const { modelAssets } = require('./model-assets.mjs')
const { workNumber } = require('./templates/identity.mjs')
const { parts } = require('./drawing/measure.json')
const dist = path.resolve(__dirname, '../dist')
const standalone = pathToFileURL(path.resolve(__dirname, '../MECHAIDOLL.html')).href
const site = 'https://mechaidoll.invalid/index.html'
const local = spec.localOnly === true

function primaryMaterials(file) {
  const bytes = fs.readFileSync(file)
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
  const primary = gltf.materials.filter(m => /^[A-H]\d{2} /.test(m.name))
  assert.equal(primary.length, parts.length)
  return Object.fromEntries(primary.map(m => [m.name, m]))
}

async function check(browser, url, mobile = false) {
  const page = await browser.newPage({
    offline: true, reducedMotion: 'reduce', acceptDownloads: true,
    isMobile: mobile, hasTouch: mobile,
    viewport: mobile ? { width: 390, height: 800 } : { width: 1440, height: 900 }
  })
  page.setDefaultTimeout(20000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('requestfailed', r => errors.push(r.url().slice(0, 160)))
  if (local) {
    await page.route(/^https?:/, route => {
      errors.push('离线工作台请求了外部资源 ' + route.request().url().slice(0, 160))
      return route.abort()
    })
    page.on('console', msg => {
      if (/content security policy/i.test(msg.text())) errors.push(msg.text().slice(0, 160))
    })
  }
  // 直接从 dist 响应静态资源，保留站点的同源行为，无需联网或启动服务器。
  if (url === site) await page.route('https://mechaidoll.invalid/**', route => {
    const name = path.basename(new URL(route.request().url()).pathname)
    const file = path.join(dist, name)
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort()
  })
  const click = q => page.locator(q).click()
  const text = async q => (await page.locator(q).textContent()).trim()
  const hex = () => page.inputValue('#hex')
  const importPaint = async data => {
    await page.locator('#import').setInputFiles({
      name: 'paint.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data))
    })
    await page.waitForFunction(() => !document.querySelector('#import').value)
  }
  const paper = async () => {
    await page.locator('#paper img').waitFor()
    return page.locator('#paper img').evaluate(async img => {
      await img.decode()
      return [img.currentSrc.length, img.currentSrc.slice(-48)]
    })
  }
  await page.goto(url)
  assert.equal(await page.locator('#homeOpen, #hangarOpen, #hangar').count(), 0, '单机站不应显示切换入口')
  const title = await page.title()
  assert.ok(title.includes('MECHAIDOLL 机偶工坊'))
  assert.ok(title.includes('MapleWaker'))
  assert.equal(await text('.brand'), 'MECHAIDOLL')
  if (!local || !mobile) assert.ok(await page.isVisible('.byline'))
  await page.locator('#aboutOpen').press('Enter')
  await page.locator('#about[open]').waitFor()
  assert.equal(await text('#about [itemprop=softwareVersion]'), require('./package.json').version)
  assert.equal(await text('#about [itemprop=publisher] [itemprop=name]'), 'MapleWaker')
  const number = workNumber(spec)
  assert.deepEqual(await page.locator('.about-machine dd').allTextContents(), [spec.id,number,spec.derivedFrom].filter(Boolean))
  assert.deepEqual(await page.locator('.hero .work-number').allTextContents(), number ? [number] : [])
  await page.waitForFunction(() => document.querySelector('#aboutModel').naturalWidth > 0)
  assert.ok(await page.locator('#about .maple').evaluate(img => img.src.startsWith('data:image/svg+xml') && img.naturalWidth > 0))
  const website = page.locator('#about .about-org a')
  if (local) assert.equal(await page.locator('#about a').count(), 0)
  else {
    assert.equal(await page.locator('.about-source').getAttribute('href'),'https://github.com/MapleWaker/MECHAIDOLL')
    assert.equal(await website.getAttribute('href'), 'https://www.maplewaker.com/')
    assert.equal(await website.getAttribute('target'), '_blank')
  }
  if (mobile) await page.tap('#aboutClose')
  else await page.keyboard.press('Escape')
  await page.locator('#about').waitFor({state:'hidden'})
  assert.equal(await page.evaluate(() => document.activeElement.id), 'aboutOpen')
  const notices = url === site
    ? await page.evaluate(async () => (await fetch(document.querySelector('link[rel=license]').href)).text())
    : await text('#licenses')
  for (const file of ['LICENSE','ASSETS.md','source/templates/licenses/three-notices.txt']) {
    assert.ok(notices.includes(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8').trim()), file)
  }
  assert.match(notices, /Copyright \(c\) 2024, Mapbox/)
  if (local) {
    assert.match(title, /仅本地学习/)
    assert.ok(await page.isVisible('#localOnly'))
    assert.equal(await text('#localOnly'), '仅本地学习')
    assert.match(await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'), /connect-src 'none'/)
    assert.ok(await page.evaluate(() => {
      const badge = document.querySelector('#localOnly').getBoundingClientRect()
      return badge.left >= 0 && badge.right <= innerWidth &&
        [...document.querySelectorAll('header button, header a')].every(control => {
          const box = control.getBoundingClientRect()
          return badge.right <= box.left || badge.left >= box.right || badge.bottom <= box.top || badge.top >= box.bottom
        })
    }), '学习标记与操作按钮重叠')
  }
  assert.ok(title.includes(spec.id) && title.includes(spec.name), title)
  assert.equal(await text('.kicker'), spec.id)
  assert.equal(await text('.hero h1'), spec.latin)
  assert.equal(parseFloat(await text('.hero span:last-child')), spec.height)
  assert.equal(Number(await text('#partsCount')), parts.length)
  assert.equal(await page.locator('#detailList option').count(), parts.length)
  assert.ok((await text('#partCode')).endsWith(spec.selection))
  assert.equal(await page.locator('#materials .chosen').getAttribute('data-finish'),'factory')
  assert.ok((await text('#materialName')).includes('出厂'))
  if(spec.requireDesign)assert.ok((await text('#purpose')).length>0)
  assert.equal(await page.isVisible('#motionOpen'),Boolean(spec.motion))
  if (spec.world) {
    const world = require('./src/world.json')
    await click('#styleOpen')
    assert.equal(await page.locator('#worldSelect').inputValue(),spec.world)
    await click('#worldsTab')
    assert.equal(await text('#worldName'),world.name)
    assert.equal(await text('[data-note="premise"] p'),world.premise)
    assert.ok((await text('#worldModels')).includes(spec.id))
    await click('#styleClose')
  }
  if (spec.motion) {
    await click('#motionOpen')
    await page.locator('body.in-motion').waitFor()
    assert.equal(await page.locator('#jointPick option').count(),14)
    await page.fill('#motionTime','500')
    await page.locator('#motionPlay[aria-label="播放"]').waitFor()
    if(url===standalone&&!mobile)await require('./src/motion/review.cjs')(page,path.resolve(__dirname,'../checks'),spec.id)
    await click('#motionOpen')
    await page.locator('body.in-motion').waitFor({state:'detached'})
  }
  // 读取画布的小样，确保实际渲染了模型，而非空白 WebGL 画布。
  await page.waitForFunction(() => {
    const model = document.querySelector('#model')
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.drawImage(model, 0, 0, 48, 48)
    const px = ctx.getImageData(0, 0, 48, 48).data
    return px.some((value, i) => i % 4 === 3 && value > 127)
  })
  if (mobile) {
    await click('#showTree')
    await page.locator('#tree [data-expand]').first().waitFor()
    await click('.left .close')
    await click('#showPaint')
    await page.locator('#hex').waitFor()
  } else {
    const original = await hex()
    const color = original === '#387AE5' ? '#C37A41' : '#387AE5'
    await page.fill('#hex', color)
    await page.press('#hex', 'Enter')
    assert.equal(await hex(), color)
    await click('#export')
    const [download] = await Promise.all([page.waitForEvent('download'), click('#saveKit')])
    const saved = JSON.parse(fs.readFileSync(await download.path(), 'utf8'))
    assert.equal(saved.model, spec.id)
    assert.deepEqual(await page.evaluate(id => JSON.parse(localStorage.getItem('mechaidoll_paint_' + id)), spec.id), saved)
    assert.deepEqual(Object.keys(saved.parts).sort(), parts.map(p => p.id).sort())
    assert.equal(saved.parts[spec.selection][0].toUpperCase(), color)
    const otherFinish = saved.parts[spec.selection][1] === 'metal' ? 'matte' : 'metal'
    await click('[data-finish="' + otherFinish + '"]')
    await click('#reset')
    assert.equal(await hex(), original)
    if (url === standalone) {
      await click('#export')
      const [glb] = await Promise.all([page.waitForEvent('download'), click('#saveGlb')])
      const originalFile = modelAssets(spec).glb
      assert.deepEqual(primaryMaterials(await glb.path()), primaryMaterials(originalFile), '复原后应保留各零件的出厂材质')
    }
    await importPaint({ ...saved, model: spec.id + '-OTHER' })
    assert.equal(await hex(), original, '误载入其他机体涂装')
    await importPaint(saved)
    assert.equal(await hex(), color)
    await page.reload()
    assert.equal(await hex(), color)
    await click('#explode')
    await page.waitForFunction(() => document.querySelector('#range').value === '100')
    assert.equal(await text('#percent'), '100%')
    await click('#blueprints')
    assert.equal(await text('.sheetbar strong'), spec.id)
    const blueprint = await paper()
    assert.equal(await page.locator('#conceptBtn').isVisible(), Boolean(spec.concept))
    if (spec.concept) {
      await click('#conceptBtn')
      assert.notDeepEqual(await paper(), blueprint)
    }
    await click('#closeSheet')
  }
  assert.deepEqual(errors, [])
  await page.close()
  console.log(spec.id, parts.length, url === site ? 'dist' : 'MECHAIDOLL.html', mobile ? '移动端' : '桌面端', '通过')
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  try {
    if (local) assert.ok(!fs.existsSync(dist), '学习版不应构建 dist')
    else await check(browser, site)
    await check(browser, standalone)
    await check(browser, local ? standalone : site, true)
  } finally {
    await browser.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
