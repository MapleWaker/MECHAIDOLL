// Exercise the built page through public controls and read its real downloads.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const url = (process.env.MECHAIDOLL_URL || pathToFileURL(__dirname + '/../MECHAIDOLL.html').href).split('#')[0]

const mechanisms = {
  'V4-003': { rest:{wings:100}, moving:['C11','C30'] },
  'V4-004': { rest:{wings:100}, moving:['C11','C28'] },
  'V4-002': { rest:{vector:0,nozzle:0}, moving:['C06','C19','C10','C23'] }
}

async function readAnimation(bytes, count, duration, moving) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const { AnimationMixer, LoopOnce } = await import('three')
  const { scene, animations } = await new GLTFLoader().parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
  assert.equal(animations.length, 1)
  assert.ok(Math.abs(animations[0].duration - duration) < .001)
  const parts = new Map()
  scene.traverse(o => { if (o.userData.id) parts.set(o.userData.id, o) })
  assert.equal(parts.size, count)
  assert.ok(!scene.getObjectByName('Linkages'), '额外导出了通用连杆')
  scene.traverse(o => {
    if (o.isMesh) assert.ok(parts.has(o.parent.userData.id), '涂装组之外的附加网格 '+o.name)
  })
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(animations[0]).setLoop(LoopOnce, 1)
  action.clampWhenFinished = true
  action.play()
  if (moving) {
    // Sample the baked paint groups, not the decorative linkages or a looping first frame.
    const atRest = id => {
      const p = parts.get(id)
      const centre = p.userData.assembledCenterMM
      return p.position.toArray().every((v,i) => Math.abs(v-centre[i]) < .001) &&
        Math.abs(p.quaternion.w) > .999999
    }
    mixer.setTime(0)
    for (const id of moving) assert.ok(atRest(id), id+' 起点偏离装配态')
    mixer.setTime(duration / 2)
    for (const id of moving) assert.ok(!atRest(id), id+' 缺少机构运动')
    assert.ok(atRest('C02'), '背部固定件不应随机构运动')
    mixer.setTime(duration)
    for (const id of moving) assert.ok(atRest(id), id+' 终点未复位')
  } else {
    const before = [...parts.values()].map(p => p.quaternion.clone())
    mixer.setTime(duration * .46)
    assert.ok([...parts.values()].some((p, i) => p.quaternion.angleTo(before[i]) > .35))
  }
  scene.traverse(o => assert.ok(o.position.toArray().every(Number.isFinite)))
}

async function exercise(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? {width:390, height:844} : {width:1366, height:830},
    reducedMotion: 'reduce', hasTouch:mobile, isMobile:mobile, offline:url.startsWith('file:')
  })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('requestfailed', r => errors.push(r.url().slice(0, 100)))
  const click = s => mobile ? page.tap(s) : page.click(s)
  const value = s => page.inputValue(s)
  const count = () => page.locator('#frameRail button').count()
  const pressed = id => page.waitForSelector(id + '[aria-pressed=true]', {state:'attached'})
  const state = name => page.waitForFunction(n => document.querySelector('#locomotion').textContent === n, name)
  async function download(s) {
    const [d] = await Promise.all([page.waitForEvent('download'), click(s)])
    const bytes = fs.readFileSync(await d.path())
    return d.suggestedFilename().endsWith('.json') ? JSON.parse(bytes.toString()) : bytes
  }
  async function upload(data, name = 'take.json') {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), click('#importMotion')])
    await picker.setFiles({name,mimeType:'application/octet-stream',buffer:Buffer.from(
      typeof data === 'string' ? data : JSON.stringify(data))})
  }
  await page.goto(url + '#motion?clip=wave&t=0.44')
  await page.waitForSelector('body.in-motion')
  const id = (await page.textContent('.kicker')).trim()
  const parts = Number(await page.textContent('#partsCount'))
  await pressed('[data-clip=wave]')
  assert.equal(await value('#motionTime'),'440')
  const fixture = mechanisms[id]
  const checkAnimation = async (duration, moving) =>
    readAnimation(await download('#saveAnimation'), parts, duration, moving)
  const channels = await page.locator('#mechanismPick option').evaluateAll(options => options.map(o => o.value))
  if (fixture) assert.deepEqual(channels, Object.keys(fixture.rest))
  if (id==='V4-001') assert.deepEqual(channels, [])
  assert.equal(await page.locator('#mechanismTools').evaluate(el => el.hidden), !channels.length)
  assert.equal(await page.locator('#clipList button').count(), channels.length ? 39 : 38)
  if (fixture) {
    const slider = '#mechanismValue'
    const select = async key => {
      if (channels.length > 1) await page.selectOption('#mechanismPick',key)
      assert.equal(await value('#mechanismPick'),key)
    }
    const expectValue = async n => {
      await page.waitForFunction(n => document.querySelector('#mechanismValue').valueAsNumber === n, n)
      assert.equal(await page.textContent('#mechanismPercent'),n+'%')
    }
    await page.goto(url + '#motion?clip=mechanisms&t=0.5&view=back')
    await pressed('[data-clip=mechanisms]')
    if (mobile) await click('#showJoints')
    await page.waitForSelector('#mechanismTools')
    for (const key of channels) {
      await select(key)
      await expectValue(100-fixture.rest[key])
    }
    if (!mobile) {
      await click('#export')
      await checkAnimation(4, fixture.moving)
    }
    await click('#restPose')
    const authored = {}
    for (const [i,key] of channels.entries()) {
      await select(key)
      await expectValue(fixture.rest[key])
      for (const n of [50,100,0]) {
        const preset = '#mechanismPresets [data-value="'+n+'"]'
        await click(preset)
        await expectValue(n)
        await pressed(preset)
      }
      authored[key] = 37+i*24
      await page.fill(slider, String(authored[key]))
      await expectValue(authored[key])
    }
    await click('#captureFrame')
    await click('#restPose')
    await expectValue(fixture.rest[channels.at(-1)])
    if (mobile) { await click('#joints .close'); await click('#showClips') }
    const take = await download('#exportMotion')
    assert.deepEqual(take.frames[0].pose.mechanisms, authored)
    await click('#deleteFrame')
    await upload(take)
    await page.waitForSelector('#frameRail button')
    assert.deepEqual(await download('#exportMotion'),take)
    await expectValue(authored[channels.at(-1)])
    await click('#deleteFrame')
    if (mobile) await click('#clips .close')
    await page.goto(url + '#motion?clip=wave&t=0.44')
    await pressed('[data-clip=wave]')
    console.log(id, mobile?'模拟触屏':'桌面', '机构联动与独立调节回读通过')
  }
  if (!mobile) {
    await click('#export')
    await checkAnimation(3.8)
    assert.equal(await value('#motionTime'),'440')
    await page.goto(url + '#motion?clip=sit&t=0.65&view=side')
    await pressed('[data-clip=sit]')
    assert.equal(await value('#motionTime'),'650')
    await page.selectOption('#category', '互动')
    await click('[data-clip=carry]')
    await page.fill('#motionTime', '510')
    await click('#layers summary')
    await page.selectOption('#armLayer','wave')
    await page.selectOption('#headLayer','look')
    await page.fill('#motionTime','250')
    await click('#captureFrame')
    const captured = await download('#exportMotion')
    assert.ok(captured.frames[0].pose.elbowL[0] > 28 && captured.frames[0].pose.head[0] > 40)
    await click('#deleteFrame')
    await click('#restPose')
    // Find the assembled wrist in screen space and drag the palm, not a slider.
    await click('#view')
    await click('[data-view=front]')
    await page.selectOption('#jointPick','wristL')
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const marker = await page.locator('.joint-marker').boundingBox()
    const x = marker.x + marker.width/2, y = marker.y + marker.height/2 + 8
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+40,y-40,{steps:5})
    await page.mouse.up()
    assert.equal(await value('#jointPick'),'wristL')
    await click('#captureFrame')
    const hand = (await download('#exportMotion')).frames[0].pose
    assert.ok(Math.abs(hand.shoulderL[1]) > 1 && Math.abs(hand.elbowL[0]) > 2)
    await click('#deleteFrame')
    await click('#restPose')
    await click('#lockFeet')
    await click('#pinL')
    await pressed('#lockFeet')
    await pressed('#pinL')
    await click('#fineTitle')
    await page.fill('#fineAxes input[aria-label=下压]', '-4')
    await click('#captureFrame')
    const locked = (await download('#exportMotion')).frames[0].pose
    assert.ok(locked.base[1] < -2 && locked.kneeL[0] > 10)
    assert.ok(Math.abs(locked.shoulderL[0]) + Math.abs(locked.elbowL[0]) > .1)
    await click('#deleteFrame')
    await click('#restPose')
  }
  if (mobile) await click('#showClips')
  await click('#myClips')
  await page.fill('#words','边走边挥手，然后点头')
  await click('#phrase button')
  assert.ok(await count() >= 20)
  const draft = await download('#exportMotion')
  if (mobile) {
    const rail = page.locator('#frameRail'), rect = await rail.boundingBox()
    const cdp = await page.context().newCDPSession(page)
    const finger = {x:rect.x+rect.width-25, y:rect.y+15}
    const touch = (type,points) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    await touch('touchStart',[finger])
    await touch('touchMove',[{...finger,x:finger.x-110}])
    await touch('touchEnd',[])
    await cdp.detach()
    assert.ok(await rail.evaluate(el => el.scrollLeft > 60))
    assert.deepEqual(await download('#exportMotion'),draft)
  } else {
    const first = page.locator('#frameRail button').first(), second = page.locator('#frameRail button').nth(1)
    await first.dragTo(second)
    const moved = await download('#exportMotion')
    assert.deepEqual(moved.frames[0], draft.frames[1])
    await page.keyboard.press('Control+z')
    assert.deepEqual(await download('#exportMotion'), draft)
    await click('#redoFrame')
    assert.deepEqual(await download('#exportMotion'), moved)
    await second.press('ArrowLeft')
    assert.deepEqual(await download('#exportMotion'), draft)
  }
  await click('#curveTools summary')
  await page.selectOption('#easing','custom')
  const knob = page.locator('#curvePlot circle').first()
  await knob.press('ArrowRight')
  const edited = await download('#exportMotion')
  assert.equal(edited.frames[0].curve[0],.27)
  await click('#curveTools summary')
  await click('#shelf summary')
  await page.fill('#takeName', '巡视')
  await click('#keepTake')
  const book = await download('#saveBook')
  assert.equal(book.format,'MECHAIDOLL.MotionBook')
  assert.equal(book.clips[0].motion.format,'MECHAIDOLL.Motion')
  assert.deepEqual(await page.evaluate(id => JSON.parse(localStorage.getItem('mechaidoll_motion_'+id)),id),book)
  assert.equal(book.clips[0].name,'巡视')
  assert.deepEqual(book.draft,edited)
  await page.reload()
  if (mobile) await click('#showClips')
  await click('#myClips')
  assert.deepEqual(await download('#exportMotion'),edited)
  await click('#shelf summary')
  await click('#clearTake')
  assert.equal(await count(),0)
  await click('#takes button:first-child')
  assert.deepEqual(await download('#exportMotion'),edited)
  await click('#clearTake')
  await upload('HIERARCHY\nROOT Head\n{\nOFFSET 0 0 0\nCHANNELS 3 Xrotation Yrotation Zrotation\nEnd Site\n{\nOFFSET 0 1 0\n}\n}\nMOTION\nFrames: 2\nFrame Time: 0.3\n0 5 0\n0 40 0','head.bvh')
  await page.waitForSelector('#frameRail button:nth-child(2)')
  assert.ok(Math.abs((await download('#exportMotion')).frames[1].pose.head[0]-35)<.001)
  if (!mobile) {
    await click('#export')
    await checkAnimation(.6)
  }
  await upload(book)
  await page.waitForSelector('#frameRail button:nth-child(3)')
  assert.deepEqual(await download('#exportMotion'),edited)
  const invalid = structuredClone(book)
  invalid.clips[0].motion.frames[0].ms = -1
  await upload(invalid)
  await page.locator('#toast').filter({hasText:'无效'}).waitFor()
  assert.deepEqual(await download('#saveBook'),book)
  if (mobile) {
    await page.setViewportSize({width:320,height:625})
    await click('#playSequence')
    await page.waitForSelector('#clips', {state:'hidden'})
    await page.waitForSelector('#motionPlay[aria-label=暂停]')
  }
  await click('#sound')
  await pressed('#sound')
  await click(mobile?'#touchDrive':'#drive')
  await page.selectOption('#terrain','stairs')
  await click('#strafe')
  await pressed('#strafe')
  await click('#aboutOpen')
  await page.waitForSelector('#about[open]')
  if (mobile) await click('#aboutClose')
  else await page.keyboard.press('Escape')
  await page.waitForSelector('body.in-motion.driving #terrain')
  assert.equal(await value('#terrain'),'stairs')
  await pressed('#strafe')
  await page.selectOption('#terrain','hurdle')
  await page.waitForSelector('#track[hidden]',{state:'attached'})
  if (!mobile) {
    // Reload reopens the side view from the inspection link. With heading
    // locked, moving to screen left there means walking forward.
    await page.keyboard.down('a')
    await state('行走')
    await click('#view')
    await click('[data-view=front]')
    await state('侧移')
    await page.keyboard.up('a')
    await state('待机')
    await page.keyboard.press('b')
    await state('稳住重心')
    await page.keyboard.press('b')
  } else {
    await click('#nudge')
    await click('#nudge')
  }
  await state('失衡')
  await state('起身')
  await state('待机')
  await click('#sound')
  await click('#exitDrive')
  await click('#motionOpen')
  assert.deepEqual(errors,[])
  console.log(id, mobile?'模拟触屏':'桌面', '叠加、编排、存档、动作导入、驾驶与恢复通过')
  await page.close()
}
;(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']})
  try{ for(const mobile of [false,true]) await exercise(browser,mobile) }
  finally{ await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
