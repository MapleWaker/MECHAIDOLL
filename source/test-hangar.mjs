import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

async function verifyFiles(page, sha256) {
  const hashes = await page.evaluate(async files => {
    const results = await Promise.all(files.map(async file => {
      const name = file === 'dist/index.html' ? './' : './' + file.slice(5)
      const response = await fetch(name, {mode:'same-origin', cache:'no-store', signal:AbortSignal.timeout(90000)})
      if (!response.ok) throw Error(name + ' HTTP ' + response.status)
      const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer())
      return [file, Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')]
    }))
    return Object.fromEntries(results)
  }, Object.keys(sha256))
  for (const [file, hash] of Object.entries(sha256)) assert.equal(hashes[file], hash, '站点内容不一致 ' + file)
  console.log('机库资源 SHA-256 全部一致', Object.keys(hashes).length)
}

async function check(browser, dist, {machines, sha256}, base, screenshots, mobile) {
  const root = new URL(base || 'https://mechaidoll.invalid/')
  const page = await browser.newPage({
    viewport: mobile ? {width:390,height:844} : {width:1440,height:900},
    isMobile: mobile, hasTouch: mobile, acceptDownloads:true, serviceWorkers:'block',
    offline: !base, reducedMotion:'reduce'
  })
  page.setDefaultTimeout(45000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('requestfailed', r => errors.push(r.failure()?.errorText + ' ' + r.url().slice(0, 100)))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url().slice(0, 100)) })
  if (!base) await page.route(root.origin + '/**', route => {
    const file = path.basename(new URL(route.request().url()).pathname) || 'index.html'
    return sha256['dist/' + file] ? route.fulfill({path:path.join(dist, file)}) : route.abort()
  })
  const tap = q => mobile ? page.locator(q).tap() : page.locator(q).click()
  const text = async q => (await page.locator(q).textContent()).trim()
  const snap = async key => {
    if (!screenshots) return
    await page.evaluate(() => document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())))))
    await page.screenshot({path:path.join(screenshots, (mobile ? 'phone-' : 'desktop-') + key + '.png'), animations:'disabled'})
  }
  async function open(m) {
    await tap('#hangarOpen')
    await page.locator('#hangar[open]').waitFor()
    assert.equal(await text('.hangar-org'), 'MapleWaker')
    assert.equal(await page.locator('.bay[aria-current="page"]').getAttribute('data-machine'), m.id)
    assert.equal(await page.locator('.bay').count(), machines.length)
    for (const item of machines) {
      const card = page.locator('.bay[data-machine="' + item.id + '"]')
      assert.equal(await card.locator('.bay-id').textContent(), item.id)
      assert.ok(await card.evaluate(el => {
        const bounds = el.getBoundingClientRect()
        return [...el.querySelectorAll('.bay-id,strong,.bay-meta,.bay-status')].every(label => {
          const box = label.getBoundingClientRect()
          return box.height > 0 && box.top >= bounds.top && box.bottom <= bounds.bottom
        })
      }), item.id + ' 机库卡片文字被裁切')
      assert.equal(await card.locator('img').getAttribute('src'), item.image)
      if (item !== m) assert.equal(await card.getAttribute('href'), item.url)
    }
    // 往返核对涂装时也须等缩略图就绪，避免下一次导航中断还在加载的图片。
    await page.waitForFunction(() => [...document.querySelectorAll('.bay img')].every(img => img.complete && img.naturalWidth > 0))
  }
  async function go(from, to) {
    await open(from)
    await Promise.all([page.waitForURL(new URL(to.url, root).href), tap('a[data-machine="' + to.id + '"]')])
    assert.equal(await text('.kicker'), to.id)
  }
  async function front(id) {
    await page.locator('#candidate img').evaluate(img => img.decode())
    await page.locator('#candidate circle').nth(3).waitFor({state:'attached'})
    assert.ok((await text('#target')).startsWith(id))
    const pixels = await page.locator('#candidate img').evaluate(img => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 64
      canvas.getContext('2d').drawImage(img, 0, 0, 64, 64)
      return canvas.toDataURL()
    })
    const lines = await page.locator('#candidate circle').evaluateAll(dots => dots.map(p => p.cx.baseVal.value))
    const values = await page.locator('.metric .datum').allTextContents()
    // 默认测量线先画肩宽，再画头宽。读数必须和图上两段宽度一致。
    assert.equal(values[0], ((lines[1] - lines[0]) / (lines[3] - lines[2])).toFixed(2), id + ' 肩头比')
    return {pixels, lines, values}
  }
  const select = page.locator('#styleSelect'), machine = page.locator('#styleMachine')
  const link = page.locator('#openMachine')
  async function styleModel(current, target) {
    assert.equal(await page.locator('#styleModels').getAttribute('aria-pressed'), 'true')
    const style = await select.inputValue()
    assert.equal(await text('#refTitle'), style)
    assert.ok(await page.locator('#design').isVisible())
    assert.equal(await page.locator('#ref img').count(), 0)
    const group = machines.filter(item => item.style === style)
    assert.equal(await machine.isVisible(), group.length > 1)
    if (!group.length) {
      assert.ok(await page.locator('#candidate .empty').isVisible())
      assert.match(await text('#candidate .empty'), /暂无对应机体/)
      assert.ok(await page.locator('#candidate img').isHidden())
      assert.equal(await page.locator('#candidate circle').count(), 0)
      assert.deepEqual(await page.locator('.metric .datum').allTextContents(), ['—', '—', '—'])
      assert.ok(await page.locator('#copy').isDisabled())
      assert.ok(await link.isHidden())
      return
    }
    target ??= group.includes(current) ? current : group[0]
    if (group.length > 1) {
      assert.deepEqual(await machine.locator('option').evaluateAll(items => items.map(o => o.value)), group.map(m => m.id))
      assert.equal(await machine.inputValue(), target.id)
    }
    const view = await front(target.id)
    assert.equal(await link.isVisible(), target !== current)
    if (target !== current) {
      assert.equal(await link.getAttribute('href'), target.url)
      assert.equal(await page.locator('#candidate img').getAttribute('src'), target.front.src)
      const {p} = target.front
      const span = (i, k) => p[i + 1][k] - p[i][k]
      assert.deepEqual(view.values, [
        (span(6,0) / span(4,0)).toFixed(2), Math.round(span(2,1) / span(0,1) * 100) + '%', (span(8,0) / span(6,0)).toFixed(2)
      ], target.id + ' 正视图读数')
    }
    return view
  }
  const palette = []
  assert.equal((await page.goto(root.href)).status(), 200)
  assert.equal(page.url(), root.href)
  if (!mobile) await verifyFiles(page, sha256)
  for (const [i, m] of machines.entries()) {
    if (i) await go(machines[i-1], m)
    assert.equal(await text('.kicker'), m.id)
    assert.equal(await text('.hero h1'), m.latin)
    assert.ok((await page.title()).includes(m.name))
    assert.ok(await page.isVisible('.byline'))
    assert.ok(await page.evaluate(() => {
      const box = selector => document.querySelector(selector).getBoundingClientRect()
      const block = box('.brandBlock'), nav = box('.switch')
      return block.right <= box('.actions').left && (block.bottom <= nav.top || block.right <= nav.left)
    }), '项目署名与工具栏重叠')
    assert.equal(Number(await text('#partsCount')), m.parts)
    await page.waitForFunction(() => {
      const c = document.createElement('canvas').getContext('2d')
      c.drawImage(document.querySelector('#model'), 0, 0, 64, 64)
      return c.getImageData(0, 0, 64, 64).data.filter((x,k) => k % 4 === 3 && x > 127).length > 50
    })
    await snap(m.id)
    await open(m)
    await snap(m.id + '-hangar')
    if (mobile) await tap('#hangarClose')
    else await page.keyboard.press('Escape')
    await page.locator('#hangar').waitFor({state:'hidden'})
    await tap('#styleOpen')
    await page.locator('#stylePanel[open]').waitFor()
    assert.equal(await select.inputValue(), m.style)
    const original = await styleModel(m)
    // 末台机体额外验证同风格换机和跨风格浏览。
    const tour = m === machines.at(-1)
    if (tour) {
      await select.selectOption('facet')
      await styleModel(m)
      if (await machine.isVisible()) {
        const selected = await machine.inputValue()
        const other = machines.find(item => item.style === 'facet' && item.id !== selected)
        await machine.selectOption(other.id)
        await styleModel(m, other)
      }
      await select.selectOption('glaze')
      await styleModel(m)
    }
    const style = m.style === 'facet' ? 'streamline' : 'facet'
    await select.selectOption(tour ? 'streamline' : style)
    await styleModel(m)
    await tap('#tryStyle')
    if (tour && style !== 'streamline') {
      await front(m.id)
      await select.selectOption(style)
    }
    assert.equal(await page.locator('#tryStyle').getAttribute('aria-pressed'), 'true')
    const preview = await front(m.id)
    assert.notEqual(preview.pixels, original.pixels, m.id + ' 正视图未刷新')
    assert.deepEqual(preview.lines, original.lines, m.id + ' 内置风格试装改变了测量线')
    assert.deepEqual(preview.values, original.values, m.id + ' 内置风格试装改变了机体比例')
    await tap('#modelFront')
    assert.deepEqual(await front(m.id), original, m.id + ' 未恢复当前机体')
    await tap('#styleModels')
    await styleModel(m)
    await tap('#styleClose')
    await page.locator('#stylePanel').waitFor({state:'hidden'})
    if (!mobile) {
      await tap('#view')
      await tap('[data-view="back"]')
      await snap(m.id + '-rear')
      await tap('#blueprints')
      const image = () => page.locator('#paper img').evaluate(async img => {
        await img.decode()
        return [img.naturalWidth, img.naturalHeight, new URL(img.currentSrc).pathname.split('/').pop()]
      })
      const [w,h,file] = await image()
      assert.deepEqual([w,h], [6400,4256])
      assert.ok(file.startsWith(m.id + '-Reference-'))
      if (m.concept) {
        await tap('#conceptBtn')
        assert.ok((await image())[2].startsWith(m.id + '-Concept-'))
      }
      await tap('#closeSheet')
    } else {
      await tap('#explode')
      await page.waitForFunction(() => document.querySelector('#range').value === '100')
      assert.equal(await text('#percent'), '100%')
      await snap(m.id + '-exploded')
      await tap('#assemble')
      await page.waitForFunction(() => document.querySelector('#range').value === '0')
      await tap('#showPaint')
    }
    const color = '#' + (0x148dbc + i).toString(16).toUpperCase()
    assert.notEqual(await page.inputValue('#hex'), color)
    await page.fill('#hex', color)
    await page.press('#hex', 'Enter')
    await tap('[data-finish="metal"]')
    assert.equal(await page.inputValue('#hex'), color)
    await tap('#undo')
    assert.equal(await page.locator('#materials .chosen').getAttribute('data-finish'),'factory')
    await tap('#redo')
    assert.equal(await page.locator('#materials .chosen').getAttribute('data-finish'),'metal')
    if (mobile) await tap('.right .close')
    await tap('#export')
    const [download] = await Promise.all([page.waitForEvent('download'), tap('#saveKit')])
    const bytes = fs.readFileSync(await download.path())
    const saved = JSON.parse(bytes)
    assert.equal(saved.model, m.id)
    assert.equal(Object.keys(saved.parts).length, m.parts)
    const selected = (await text('#partCode')).split('/').at(-1).trim()
    assert.deepEqual(saved.parts[selected], [color.toLowerCase(), 'metal'])
    palette.push({color, bytes})
  }
  // 每台都改色后往返读取，并尝试导入另一台的涂装。
  for (const [i,m] of machines.entries()) {
    await go(machines.at(i-1), m)
    assert.equal(await page.inputValue('#hex'), palette[i].color)
    assert.equal(await page.locator('#materials .chosen').getAttribute('data-finish'), 'metal')
    await page.locator('#import').setInputFiles({name:'other.json', mimeType:'application/json', buffer:palette.at(i-1).bytes})
    await page.waitForFunction(() => !document.querySelector('#import').value)
    assert.equal(await page.inputValue('#hex'), palette[i].color)
    assert.ok((await text('#toast')).includes(m.id))
  }
  assert.deepEqual(errors, [])
  await page.close()
  console.log(mobile ? 'Chrome 模拟触屏拆装' : '桌面机库与图纸', '切换、同域涂装隔离、导出和拒绝跨机导入通过')
}

export async function testHangar(dist, report, base, screenshots) {
  const notices = fs.readFileSync(path.join(dist, 'licenses.txt'), 'utf8')
  const required = fs.readFileSync(new URL('./templates/licenses/three-notices.txt', import.meta.url), 'utf8')
  assert.ok(notices.includes(required.trim()), '机库缺少 Three.js 内含组件的许可，请重新构建各机体')
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  try {
    for (const mobile of [false,true]) await check(browser, dist, report, base, screenshots, mobile)
  } finally { await browser.close() }
}

if (import.meta.main) {
  const release = process.argv[2]
  assert.ok(release && fs.lstatSync(release).isDirectory(), 'node source/test-hangar.mjs <机库构建实体目录>')
  const report = JSON.parse(fs.readFileSync(path.join(release,'checks/report.json')))
  const screens = fs.mkdtempSync(path.join(path.dirname(release), '.qa-'))
  console.log('机库截图', screens)
  await testHangar(path.join(release,'dist'), report, process.env.MECHAIDOLL_URL, screens)
}
