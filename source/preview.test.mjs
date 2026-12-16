import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { once } from 'node:events'
import { chromium } from 'playwright'
import { buildSync } from 'esbuild'
import { page, fonts } from './page.cjs'
import { fleet, previewServer } from './preview.mjs'

test('机库合并同风格的机体，装配入口只跟随所属机体', async t => {
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const tab = await browser.newPage({offline:true})
  const machine = (id, style, styleName) => ({
    id, style, styleName, name:'样机', latin:'TEST', height:160, parts:30,
    image:'data:,', url:'./' + id.toLowerCase() + '.html'
  })
  const first = machine('QA-01','facet','棱甲')
  const second = machine('QA-02','custom','陶瓷 <A> @test')
  const list = [first, second, machine('QA-03','facet','棱甲'), machine('QA-04')]
  const render = () => tab.setContent(page(first, first.parts, null, list))
  await render()
  assert.equal(await tab.locator('#assemblyOpen').count(), 0)
  assert.equal(await tab.locator('.work-number').count(), 0)
  assert.deepEqual(await tab.locator('.about-machine dd').allTextContents(), ['QA-01'])
  assert.deepEqual(await tab.locator('.hangar-group').evaluateAll(groups => groups.map(group => [
    group.querySelector('h3').textContent,
    ...Array.from(group.querySelectorAll('.bay'), card => card.dataset.machine)
  ])), [
    ['棱甲 FACET','QA-01','QA-03'], ['陶瓷 <A> @test CUSTOM','QA-02'], ['未分类','QA-04']
  ])
  second.assembly = 'R01'
  second.world = 'testing'
  second.worldProfile = {id:'testing', name:'星海 <A> @test', premise:'</script><p>'}
  await render()
  assert.deepEqual(JSON.parse(await tab.locator('#hangarData').textContent()), JSON.parse(JSON.stringify(list)))
  assert.equal(await tab.locator('#assemblyOpen').count(), 1)
  assert.equal(await tab.locator('[data-machine="QA-02"] #assemblyOpen').getAttribute('href'), './qa-02.html?assembly=R01')
  assert.equal(await tab.locator('.bay-world').count(),1)
  assert.equal(await tab.locator('.bay-world').getAttribute('data-world'),'testing')
  assert.equal((await tab.locator('.bay-world').textContent()).trim(),second.worldProfile.name)
})

test('同序号的不同作者在中英文工作台和机库中保留完整作品号和机体 ID', async t => {
  const browser = await chromium.launch({channel:'chrome'})
  t.after(() => browser.close())
  const tab = await browser.newPage({offline:true})
  const source = {id:'QA-01', author:'alice', serial:1, name:'样机', latin:'TEST', height:160, parts:30, image:'data:,', url:'./qa-01.html'}
  const model = {...source, id:'M-WWWWWWWW', author:'w'.repeat(39), derivedFrom:source.id, url:'./m-wwwwwwww.html'}
  const number = model.author + '/001'
  const css = fs.readFileSync(path.join(import.meta.dirname,'app.css'),'utf8').replace(/@font(\d)/g, (_,n) =>
    'data:font/woff2;base64,' + fs.readFileSync(path.join(import.meta.dirname,'node_modules/@fontsource',fonts[n-1]+'.woff2'),'base64'))
  const js = buildSync({entryPoints:[path.join(import.meta.dirname,'templates/workbench-en.js')], globalName:'ui', bundle:true, write:false})
  const html = page(model, model.parts, null, [source,model]).replace('/*STYLE*/', () => css)
    .replace('/*APP*/', () => js.outputFiles[0].text + '\nui.workbenchLanguage(' + JSON.stringify(model) + ')')
  await tab.route('https://mechaidoll.invalid/**', route => route.fulfill({contentType:'text/html',body:html}))
  for (const [width, lang, labels] of [[1440,'',['机体 ID','作品号','源自']],[320,'?lang=en',['Model ID','Work number','Derived from']]]) {
    await tab.setViewportSize({width,height:844})
    await tab.goto(new URL(model.url + lang,'https://mechaidoll.invalid/').href)
    assert.equal((await tab.locator('.kicker').textContent()).trim(), model.id)
    assert.equal(await tab.locator('.hero .work-number').textContent(), number)
    assert.equal(await tab.locator('.hero .work-number').getAttribute('title'), labels[1])
    assert.deepEqual(await tab.locator('.about-machine dt').allTextContents(), labels)
    assert.deepEqual(await tab.locator('.about-machine dd').allTextContents(), [model.id,number,source.id])
    assert.deepEqual(await tab.locator('.bay .work-number').allTextContents(), ['alice/001',number])
    for (const dialog of ['#about','#hangar']) {
      await tab.locator(dialog).evaluate(d => d.showModal())
      await tab.evaluate(() => document.fonts.ready)
      assert.ok(await tab.locator('.model-codes:visible,.about-machine:visible').evaluateAll(rows =>
        rows.every(row => row.scrollWidth<=row.clientWidth && row.getBoundingClientRect().right<=innerWidth)))
      await tab.keyboard.press('Escape')
    }
  }
})

test('同一个机库地址跟随核验通过的合站，只提供清单内的静态文件', async t => {
  const artifacts = path.resolve(import.meta.dirname, '../artifacts')
  fs.mkdirSync(artifacts, {recursive:true})
  const dir = fs.mkdtempSync(path.join(artifacts, '.preview-'))
  const server = previewServer(dir)
  t.after(() => {
    server.close()
    fs.rmSync(dir, {recursive:true, force:true})
  })
  function publish(name, ids = fleet, browserTest = true) {
    const release = path.join(dir, name)
    const dist = path.join(release, 'dist')
    fs.mkdirSync(dist, {recursive:true})
    fs.mkdirSync(path.join(release, 'checks'))
    fs.writeFileSync(path.join(dist, 'index.html'), name)
    fs.writeFileSync(path.join(dist, 'draft.html'), 'draft')
    fs.symlinkSync('index.html', path.join(dist, 'link.html'))
    const machines = ids.map(id => ({id}))
    const sha256 = {'dist/index.html':'fixture', 'dist/link.html':'fixture'}
    fs.writeFileSync(path.join(release, 'checks/report.json'), JSON.stringify({machines, browserTest, sha256}))
    fs.symlinkSync(name, path.join(dir, 'next'), 'dir')
    fs.renameSync(path.join(dir, 'next'), path.join(dir, 'latest'))
  }
  await once(server.listen(0, '127.0.0.1'), 'listening')
  const get = (file = '', method = 'GET') => fetch(`http://127.0.0.1:${server.address().port}/${file}`, {method})
  publish('first')
  const home = await get('?test=1')
  assert.equal(home.headers.get('cache-control'), 'no-store')
  assert.equal(await home.text(), 'first')
  for (const file of ['draft.html', 'link.html', 'checks/report.json', '..%2findex.html']) {
    assert.equal((await get(file)).status, 404)
  }
  assert.equal((await get('', 'POST')).status, 405)
  publish('single', ['V4-001'])
  assert.equal((await get()).status, 503)
  publish('unchecked', fleet, false)
  assert.equal((await get()).status, 503)
  publish('second', [...fleet, 'QA-02'])
  assert.equal((await get('', 'HEAD')).headers.get('x-mechaidoll-release'), 'second')
  assert.equal(await (await get('index.html')).text(), 'second')
})
