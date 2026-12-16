import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { workNumber } from './templates/identity.mjs'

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

async function check(browser, dist, {machines, sha256, assembly}, base, screenshots, mobile) {
  const root = new URL(base || 'https://mechaidoll.invalid/MECHAIDOLL/')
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
  if (!base) await page.route(root.href + '**', route => {
    const file = new URL(route.request().url()).pathname.slice(root.pathname.length) || 'index.html'
    return sha256['dist/' + file] ? route.fulfill({path:path.join(dist, file)}) : route.abort()
  })
  const tap = q => mobile ? page.locator(q).tap() : page.locator(q).click()
  const text = async q => (await page.locator(q).textContent()).trim()
  const snap = async key => {
    if (!screenshots) return
    await page.evaluate(() => document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())))))
    await page.screenshot({path:path.join(screenshots, (mobile ? 'phone-' : 'desktop-') + key + '.png'), animations:'disabled'})
  }
  async function checkNavigation(m) {
    assert.deepEqual(await page.locator('.platformNav :is(button,a):visible').allInnerTexts(),['首页','机库','风格','世界观'])
    const entry = page.locator('.actions #machineAssembly')
    assert.equal(await entry.count(),m.id===assembly?.id ? 1 : 0)
    if (m.id===assembly?.id) {
      assert.equal(await entry.getAttribute('href'),'?assembly='+assembly.revision)
      assert.ok(await entry.isVisible())
    }
    assert.equal(await page.locator('header .switch #battleOpen').count(),1)
    assert.ok(await page.locator('.right #undo').count())
    assert.ok(await page.evaluate(() => {
      const header = document.querySelector('body>header')
      const controls = [...header.querySelectorAll('button,a')].filter(b=>b.offsetWidth)
      const boxes = controls.map(b=>b.getBoundingClientRect())
      return boxes.every((a,i) => a.top>=0 && a.left>=0 && a.bottom<=header.offsetHeight && a.right<=innerWidth &&
        boxes.slice(0,i).every(b=>a.left>=b.right||a.right<=b.left||a.top>=b.bottom||a.bottom<=b.top))
    }),m.id+' 平台与机体按钮重叠或超出顶栏')
  }
  async function open(m) {
    await tap('#hangarOpen')
    await page.locator('#hangar[open]').waitFor()
    assert.equal(await text('.hangar-org'), 'MapleWaker')
    assert.equal(await page.locator('.bay:has([aria-current="page"])').getAttribute('data-machine'), m.id)
    assert.equal(await page.locator('.bay').count(), machines.length)
    const groups = await page.locator('.hangar-group').evaluateAll(items => items.map(group => ({
      style: group.dataset.style, name: group.querySelector('h3').firstChild.textContent.trim(),
      ids: Array.from(group.querySelectorAll('.bay'), card => card.dataset.machine)
    })))
    assert.deepEqual(groups, [...Map.groupBy(machines, item => item.style)].map(([style, rows]) => ({
      style: style || '', name: rows[0].styleName || style || '未分类', ids: rows.map(item => item.id)
    })))
    assert.equal(await page.locator('#assemblyOpen').count(), assembly ? 1 : 0)
    for (const item of machines) {
      const card = page.locator('.bay[data-machine="' + item.id + '"]')
      if (item.id === assembly?.id) {
        assert.equal(await card.locator('#assemblyOpen').getAttribute('href'), item.url + '?assembly=' + assembly.revision)
      }
      assert.equal(await card.locator('.bay-id').textContent(), item.id)
      const number = workNumber(item)
      assert.deepEqual(await card.locator('.work-number').allTextContents(), number ? [number] : [])
      assert.equal(await card.locator('.bay-world').count(),item.world?1:0)
      assert.ok(await card.evaluate(el => {
        const bounds = el.getBoundingClientRect()
        return [...el.querySelectorAll('.bay-id,.work-number,strong,.bay-meta,.bay-select,.bay-assembly,.bay-world')].every(label => {
          const box = label.getBoundingClientRect()
          return box.height > 0 && box.top >= bounds.top && box.bottom <= bounds.bottom &&
            box.left >= bounds.left && box.right <= bounds.right
        })
      }), item.id + ' 机库卡片文字被裁切')
      assert.equal(await card.locator('img').getAttribute('src'), item.image)
      if (item !== m) assert.equal(await card.locator('.bay-select').getAttribute('href'), item.url)
    }
    // 往返核对涂装时也须等缩略图就绪，避免下一次导航中断还在加载的图片。
    await page.waitForFunction(() => [...document.querySelectorAll('.bay img')].every(img => img.complete && img.naturalWidth > 0))
  }
  async function go(from, to) {
    await open(from)
    await Promise.all([page.waitForURL(new URL(to.url, root).href), tap('.bay[data-machine="' + to.id + '"] a.bay-select')])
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
  // Desktop follows old bookmarks first. Mobile starts with an empty visit history.
  const gyrfalcon = machines.find(m=>m.id==='V4-001')
  const returning = !mobile && gyrfalcon?.motion
  if (returning) {
    for (const [hash,selector] of [['#motion?clip=walk','#motionOpen[aria-pressed=true]'],
        ['#battle','#flight[open] #playMatch'],['#flight','#flight[open] #model']]) {
      await page.goto(new URL(hash,root).href)
      await page.waitForURL(new URL(gyrfalcon.url+hash,root).href)
      await page.locator(selector).waitFor()
      await page.waitForLoadState('networkidle')
    }
  }
  const palette = []
  assert.equal((await page.goto(root.href)).status(), 200)
  assert.equal(page.url(), root.href)
  assert.equal(await text('main h1'),'机偶工坊')
  assert.equal(await page.locator('#model,#hangarData').count(),0)
  if (returning) assert.equal(await page.locator('.resume').getAttribute('href'),gyrfalcon.url)
  else assert.equal(await page.locator('.resume').count(),0)
  assert.deepEqual(await page.locator('nav a').allInnerTexts(),['首页','机库','风格','世界观'])
  assert.equal(Number(await text('.feature .corner b')),machines.length)
  const readyImages = () => page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth))
  await readyImages()
  await snap('home')
  const featured = await page.locator('.hero-label a').getAttribute('data-machine')
  await tap('#next')
  assert.notEqual(await page.locator('.hero-label a').getAttribute('data-machine'),featured)
  await readyImages()
  await tap('#prev')
  assert.equal(await page.locator('.hero-label a').getAttribute('data-machine'),featured)
  await readyImages()
  const worldLink=await page.locator('.storycard .slice').getAttribute('href')
  const worldID=worldLink.split('/')[1]
  await tap('.stylecard .slice')
  await tap('[data-style="facet"]')
  assert.equal(await page.inputValue('#sty'),'facet')
  await tap('#close')
  await tap('nav a[href="#world"]')
  await page.locator('main.world').waitFor()
  if (worldID) {
    if (await page.locator('.world .styles').count()) await tap('a[href="'+worldLink+'"]')
    await tap('[data-world="'+worldID+'"]')
    assert.equal(await page.inputValue('#uni'),worldID)
  } else {
    await tap('#create')
    assert.equal(await page.locator('#uni option').count(),1)
  }
  await page.selectOption('#sty','facet')
  await page.fill('#idea','勘察礁石的轻型机甲')
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copied=value}}}))
  await tap('form [type="submit"]')
  const brief=await page.inputValue('#out')
  assert.equal(await page.evaluate(()=>window.copied),brief)
  assert.match(brief,/\$mechaidoll.*勘察礁石.*\n.*facet/)
  if (worldID) assert.ok(brief.includes('（'+worldID+'）'))
  await tap('#close')
  await tap('nav a[href="#hangar"]')
  await page.locator('.fleet').waitFor()
  await readyImages()
  assert.deepEqual(await page.locator('.fleet .view').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),
    machines.map(m=>'./'+m.id.toLowerCase()+'.html'))
  assert.equal(await page.locator('.fleet [href*="assembly="]').count(),assembly ? 1 : 0)
  assert.deepEqual(await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name)
    .filter(url=>/\/(?:mechaidoll|r03)-.*\.js$/.test(url))),[],'选机前加载了三维工作台或装配包')
  await snap('catalog')
  if (!mobile) await verifyFiles(page, sha256)
  const first = machines[0], target = new URL(first.url,root).href
  await Promise.all([page.waitForURL(target),tap('.view[data-machine="'+first.id+'"]')])
  assert.equal(await text('.kicker'),first.id)
  await Promise.all([page.waitForURL(root.href),tap('#homeOpen')])
  await readyImages()
  assert.equal(await page.locator('.resume').getAttribute('href'),first.url)
  await Promise.all([page.waitForURL(target),tap('.resume')])
  console.log(mobile?'触屏':'桌面','首页独立加载、浏览与创作、选机和返回通过')
  for (const [i, m] of machines.entries()) {
    if (i) await go(machines[i-1], m)
    assert.equal(await text('.kicker'), m.id)
    assert.equal(await text('.hero h1'), m.latin)
    const number = workNumber(m)
    assert.deepEqual(await page.locator('.hero .work-number').allTextContents(), number ? [number] : [])
    assert.deepEqual(await page.locator('.about-machine dd').allTextContents(), [m.id,number,m.derivedFrom].filter(Boolean))
    assert.ok((await page.title()).includes(m.name))
    assert.ok(await page.isVisible('.byline'))
    await checkNavigation(m)
    if (!i) {
      const size=page.viewportSize()
      for (const width of mobile ? [320,375,675] : [676,768,980,1120,1280]) {
        await page.setViewportSize({...size,width})
        await checkNavigation(m)
      }
      await page.setViewportSize(size)
      await tap('#worldOpen')
      await page.locator('#worldPage').waitFor()
      assert.ok(await page.locator('#stylePage').isHidden())
      await tap('#hangarTab')
      await tap('#hangarStyle')
      await page.locator('#stylePage').waitFor()
      await tap('#modelFront')
      await tap('#hangarTab')
      await tap('#hangarStyle')
      assert.equal(await page.locator('#modelFront').getAttribute('aria-pressed'),'true')
      await tap('#worldsTab')
      await page.locator('#worldPage').waitFor()
      await tap('#styleClose')
      assert.equal(await page.locator('dialog[open]').count(),0)
      assert.equal(await text('.kicker'),m.id)
    }
    assert.equal(Number(await text('#partsCount')), m.parts)
    await page.waitForFunction(() => {
      const c = document.createElement('canvas').getContext('2d')
      c.drawImage(document.querySelector('#model'), 0, 0, 64, 64)
      return c.getImageData(0, 0, 64, 64).data.filter((x,k) => k % 4 === 3 && x > 127).length > 50
    })
    await snap(m.id)
    await open(m)
    await snap(m.id + '-hangar')
    if (mobile && !i) {
      await page.setViewportSize({width:320,height:844})
      assert.ok(await page.locator('.hangar-bar').evaluate(el => {
        const title=el.querySelector('h2')
        return el.scrollWidth<=el.clientWidth && title.offsetHeight<=el.querySelector('button').offsetHeight
      }), '窄屏机库标题或世界观入口没有排在同一行')
      await page.setViewportSize({width:390,height:844})
    }
    if (i<2 || m.world) {
      await tap(m.world ? '.bay[data-machine="'+m.id+'"] .bay-world' : '#hangarWorld')
      await page.locator('#worldPage').waitFor()
      if (m.world) {
        assert.equal(await text('#worldName'),m.worldProfile.name)
        assert.ok((await text('#worldModels')).includes(m.id))
      }
      if (!i) {
        await tap('#worldNew')
        for (const [field,value] of Object.entries({id:'qa-shared',name:'跨机验证',theme:'测试',premise:'仅供机库回归'})) {
          await page.locator('#worldForm [name="'+field+'"]').fill(value)
        }
        await tap('#worldSave')
      } else if (i===1) {
        await page.locator('#worldBrowse').selectOption('qa-shared')
        assert.equal(await text('#worldName'),'跨机验证')
      }
      await tap('#styleClose')
    } else if (mobile) await tap('#hangarClose')
    else await page.keyboard.press('Escape')
    await page.locator('#hangar').waitFor({state:'hidden'})
    await tap('#styleOpen')
    await page.locator('#stylePanel[open]').waitFor()
    assert.equal(await page.locator('#worldSelect').inputValue(),m.world??'')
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
  for (const [route,selector] of [['#hangar','#hangar[open]'],['#style','#stylePage'],[worldLink,'#worldPage']]) {
    await page.goto(new URL(route,page.url()).href)
    await page.locator(selector).waitFor()
    if(worldID&&route===worldLink)assert.equal(await text('#worldID'),worldID)
    await page.keyboard.press('Escape')
    await page.waitForFunction(()=>!location.hash && !document.querySelector('dialog[open]'))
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
    if (report.assembly) {
      const {testLab} = await import('./assembly/accept.mjs')
      await testLab(browser, dist, report, base, screenshots)
    }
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
