const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL, fileURLToPath } = require('node:url')
const url = (process.env.MECHAIDOLL_URL || pathToFileURL(__dirname + '/../MECHAIDOLL.html').href).split('#')[0]

// 从实际渲染的轮廓找头部，避免写死随屏幕、视角和画布分辨率变化的坐标。
function sample(previous) {
  const model = document.querySelector('#model'), size = 96
  const preview = document.createElement('canvas')
  preview.width = preview.height = size
  const ctx = preview.getContext('2d')
  ctx.drawImage(model, 0, 0, size, size)
  const mask = ctx.getImageData(0, 0, size, size).data.filter((_, i) => i % 4 === 3).map(a => a > 127)
  if (previous) return mask.filter((v, i) => v !== previous[i]).length > 8
  const top = Math.floor(mask.indexOf(1) / size), bottom = Math.floor(mask.lastIndexOf(1) / size)
  // 竖屏上宽翼机体由画布宽度决定缩放，按短边估算最小可识别高度。
  if (bottom - top < size * .25 * Math.min(1, model.width / model.height)) return false
  const row = Math.round(top + (bottom - top) * .22), line = mask.slice(row * size, (row + 1) * size)
  if (!line.includes(1)) return false
  const box = model.getBoundingClientRect()
  return {
    x: box.x + box.width * (line.indexOf(1) + line.lastIndexOf(1) + 1) / (2 * size),
    y: box.y + box.height * (row + .5) / size, mask: [...mask]
  }
}

async function dragHead(page, mobile) {
  const { x, y, mask } = await (await page.waitForFunction(sample)).jsonValue()
  const width = Math.sqrt(mask.length)
  assert.ok(!mask.some((on, i) => on && (i % width === 0 || i % width === width - 1)),
    '正视动作的轮廓被画布左右边缘裁切')
  if (mobile) {
    const cdp = await page.context().newCDPSession(page)
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', [{ x, y }])
    for (const dx of [12, 36, 64]) await send('touchMove', [{ x: x + dx, y }])
    await send('touchEnd', [])
    await cdp.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 90, y, { steps: 6 })
    await page.mouse.up()
  }
}

async function drive(page, mobile) {
  const state = name => page.waitForFunction(value => document.querySelector('#locomotion').textContent === value, name)
  if (mobile) {
    await page.tap('#touchDrive')
    const box = await page.locator('#stick').boundingBox()
    const cdp = await page.context().newCDPSession(page)
    const finger = {x: box.x + box.width / 2, y: box.y + box.height / 2}
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [finger]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{...finger, x: finger.x + 40}]})
    await state('奔跑')
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    await cdp.detach()
    await state('待机')
    await page.tap('#leap')
  } else {
    await page.keyboard.down('w')
    await state('行走')
    const initial = await page.locator('#track').evaluate(el => el.style.backgroundPosition)
    await page.keyboard.down('Shift')
    await state('奔跑')
    assert.notEqual(await page.locator('#track').evaluate(el => el.style.backgroundPosition), initial)
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
    await state('待机')
    await page.keyboard.press('Space')
  }
  await state('跳跃')
  await state('待机')
  await page.click('#exitDrive')
}

async function keyframes(page, { mobile, machine, hit, axis }) {
  const showTimeline = async () => {
    if (!mobile) return
    await hit('#joints .close')
    await hit('#showClips')
  }
  const save = async () => {
    const [download] = await Promise.all([page.waitForEvent('download'), hit('#exportMotion')])
    return JSON.parse(fs.readFileSync(await download.path(), 'utf8'))
  }
  const load = async text => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), hit('#importMotion')])
    await chooser.setFiles({name:'Motion.json', mimeType:'application/json', buffer:Buffer.from(text)})
  }
  if (mobile) await hit('#showJoints')
  await hit('#restPose')
  await axis.fill('-30')
  await hit('#captureFrame')
  assert.ok(await page.isDisabled('#playSequence'))
  await axis.fill('20')
  await showTimeline()
  await hit('#addFrame')
  await page.fill('#frameDuration', '1200')
  assert.equal(await page.textContent('#sequenceLength'), '2.0 s')
  await hit('#frameRail button:first-child')
  await hit('#playSequence')
  await page.waitForFunction(() => {
    const angle = document.querySelector('#jointAxes input').valueAsNumber
    return angle > -20 && angle < 10
  })
  await page.fill('#motionTime', '400')
  await page.waitForFunction(() => document.querySelector('#jointAxes input').value === '20')
  if (mobile) await hit('#showJoints')
  await hit('#restPose')
  await page.waitForFunction(() => document.querySelector('#jointAxes input').value === '0')
  assert.equal(await page.textContent('#frameRail [aria-pressed=true]'), '02', '恢复站姿不应改变待更新帧')
  await axis.fill('35')
  await showTimeline()
  await hit('#replaceFrame')
  const saved = await save()
  assert.deepEqual([saved.format, saved.version, saved.model], ['MECHAIDOLL.Motion', 1, machine])
  assert.deepEqual(saved.frames.map(f => [f.ms, f.pose.head[0]]), [[800, -30], [1200, 35]])
  await hit('#deleteFrame')
  assert.ok(await page.isDisabled('#playSequence'))
  await hit('#deleteFrame')
  assert.ok(await page.isDisabled('#exportMotion'))
  await load(JSON.stringify(saved))
  await page.locator('#frameRail button:nth-child(2)').waitFor()
  const bad = structuredClone(saved)
  bad.frames[1].pose.head[0] = 999
  await load(JSON.stringify(bad))
  await page.locator('#toast').filter({ hasText: '无效' }).waitFor()
  await load('{')
  await page.locator('#toast').filter({ hasText: '有效的动作 JSON' }).waitFor()
  assert.deepEqual(await save(), saved, '导入失败应保留原有的全部关键帧')
  if (mobile) await hit('#clips .close')
}

async function check(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    hasTouch: mobile, isMobile: mobile, offline: url.startsWith('file:'),
    reducedMotion: mobile ? 'reduce' : 'no-preference'
  })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('requestfailed', r => errors.push(r.url().slice(0, 120)))
  const hit = s => mobile ? page.locator(s).tap() : page.locator(s).click()
  const playback = label => page.locator('#motionPlay[aria-label="' + label + '"]').waitFor()
  const axis = page.locator('#jointAxes input[type=range]').first()
  await page.goto(mobile ? url + '#motion' : url)
  const machine = (await page.textContent('.kicker')).trim()
  assert.match(machine, /^[A-Z][A-Z0-9-]{1,9}$/)
  if (!process.env.MECHAIDOLL_URL) assert.equal(machine, 'KX-07')
  const original = await page.inputValue('#hex')
  const color = original === '#315EE3' ? '#EF4240' : '#315EE3'
  const count = Number(await page.textContent('#partsCount'))
  if (machine === 'KX-07') {
    assert.equal(original, '#F1F0E8')
    assert.equal(count, 96)
  }
  if (!mobile) {
    await hit('[data-color="' + color.toLowerCase() + '"]')
    await hit('[data-vis=legL]')
    await page.fill('#range', '48')
    await hit('#motionOpen')
  }
  await page.locator('body.in-motion').waitFor()
  await playback(mobile ? '播放' : '暂停')
  if (mobile) {
    await hit('#motionPlay')
    await playback('暂停')
  }
  const { mask } = await (await page.waitForFunction(sample)).jsonValue()
  await page.waitForFunction(sample, mask)
  await drive(page, mobile)
  await playback('暂停')
  await hit('#motionPlay')
  await playback('播放')
  if (!mobile) {
    await hit('[data-clip=jump]')
    await playback('暂停')
    await page.fill('#motionTime', '430')
    await playback('播放')
    assert.equal(await page.inputValue('#motionTime'), '430')
    await hit('[data-clip=walk]')
    await playback('暂停')
    await page.waitForFunction(() => {
      const phase = document.querySelector('#motionTime').valueAsNumber
      return phase >= 200 && phase < 400
    })
  }
  // 从驾驶回到预设时朝向仍在过渡。先固定朝向，避免背包或肩甲遮住头部。
  await page.fill('#motionTime', '250')
  await hit('#view')
  await hit('[data-view=front]')
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await dragHead(page, mobile)
  await playback('播放')
  assert.equal(await page.inputValue('#jointPick'), 'head')
  assert.ok(Math.abs(Number(await axis.inputValue())) > 10, '拖动头部应改变转角')
  await keyframes(page, { mobile, machine, hit, axis })
  if (!mobile) {
    await hit('#restPose')
    await page.waitForFunction(() => Number(document.querySelector('#jointAxes input').value) === 0)
    await page.selectOption('#jointPick', 'elbowL')
    await hit('#mirror')
    const neutral = await page.evaluate(sample)
    await axis.fill('42')
    await page.waitForFunction(sample, neutral.mask)
    await hit('[data-joint=elbowR]')
    assert.equal(Number(await axis.inputValue()), 42, '镜像模式应同步左右肘')
    await hit('#export')
    const [download] = await Promise.all([page.waitForEvent('download'), hit('#saveGlb')])
    const buf = fs.readFileSync(await download.path())
    const glb = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString())
    const nodes = glb.nodes.filter(n => n.extras?.id)
    assert.equal(nodes.length, count)
    const ids = await page.locator('#detailList option').evaluateAll(options => options.map(o => o.value))
    assert.deepEqual(nodes.map(n => n.extras.id).sort(), ids.sort())
    // 青钛剑仙的右臂已屈肘结诀，通用基准取左臂。红隼仍对两臂逐一核验。
    // 自动绑定只写入本次构建的检查目录。源文件里始终保留 'auto'。
    const metadata = url.startsWith('file:') && fileURLToPath(new URL('checks/machine.json', url))
    const spec = machine === 'KX-07' ? null : require(metadata && fs.existsSync(metadata)
      ? metadata : '../models/' + machine + '/machine.json')
    const fore = !spec ? ['E08', 'F08'] : spec.motion === 'auto'
      ? nodes.filter(n => n.extras.id.startsWith('E') && Math.abs(n.rotation?.[0]) > .1).map(n => n.extras.id)
      : spec.motion.bindings.fore
    assert.ok(fore.length, '缺少前臂零件')
    for (const id of fore) {
      const node = nodes.find(n => n.extras.id === id)
      assert.ok(Math.abs(node?.rotation?.[0] + Math.sin(21 * Math.PI / 180)) < 1e-5, machine + ' ' + id + ' 屈肘角度')
    }
    await page.keyboard.press('Escape')
  } else await hit('#motionOpen')
  await page.locator('body.in-motion').waitFor({ state: 'detached' })
  assert.equal(new URL(page.url()).hash, '')
  if (!mobile) {
    assert.equal(await page.inputValue('#range'), '48')
    assert.equal(await page.inputValue('#hex'), color)
    assert.ok(await page.locator('[data-vis=legL].hidden').isVisible())
    await hit('#undo')
    assert.equal(await page.inputValue('#hex'), original)
  }
  assert.deepEqual(errors, [])
  await page.close()
  console.log(machine, mobile ? '触屏' : '桌面', '动作、关节拖动、关键帧编辑与返回工作台通过')
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  try { for (const mobile of [false, true]) await check(browser, mobile) }
  finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
