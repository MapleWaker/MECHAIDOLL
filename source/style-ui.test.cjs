const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { createHash } = require('node:crypto')
const { pathToFileURL } = require('node:url')
const url = process.env.MECHAIDOLL_URL || pathToFileURL(__dirname + '/../MECHAIDOLL.html').href
const presets = ['facet','glaze','qingfeng','streamline','cangxiang','aureon'].map(id=>require('./templates/styles/'+id+'.json'))

async function openWorkbench(browser, width) {
  const mobile = width === 390, errors = []
  const page = await browser.newPage({
    viewport: {width, height: mobile ? 844 : 900}, hasTouch: mobile, isMobile: mobile,
    reducedMotion: 'reduce', acceptDownloads: true, offline: url.startsWith('file:')
  })
  page.setDefaultTimeout(15000)
  page.on('pageerror', e => errors.push(e.message))
  page.on('requestfailed', r => errors.push([r.failure()?.errorText, r.url().slice(0, 120)]))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status()+' '+r.url().slice(0, 120)) })
  const el = s => page.locator(s), hit = s => mobile ? el(s).tap() : el(s).click()
  const panel = el('dialog#stylePanel'), select = el('#styleSelect')
  const checkRules = async () => {
    await el('#design').waitFor()
    assert.equal(await el('#refTitle').textContent(),await select.inputValue())
    assert.equal(await el('#ref img').count(),0)
    assert.doesNotMatch(await panel.locator('aside').textContent(),/参照/)
  }
  await page.goto(url)
  const close=async()=>{
    assert.deepEqual(errors,[])
    await page.close()
  }
  return {mobile,page,el,hit,panel,select,checkRules,close}
}

// Keep the ten preset downloads separate from custom-style exports. Chrome
// can throttle further downloads from the same page.
async function checkPresets(browser, width) {
  const {page,hit,el,select,checkRules,panel,close}=await openWorkbench(browser,width)
  await hit('#styleOpen')
  for(const style of presets.filter(p=>p.id!=='aureon')){
    await select.selectOption(style.id)
    await checkRules()
    await hit('.metric:has-text("头壳高度")')
    const hint=await el('#rule').textContent()
    assert.match(hint,/全高包含最高附件/)
    assert.equal(hint.includes('SD 比例'),style.id!=='cangxiang')
    assert.equal(await panel.locator('#summary').textContent(),style.description)
    assert.equal(await el('#referencePath').textContent(),'')
    const [preset]=await Promise.all([page.waitForEvent('download'),hit('#exportStyle')])
    const data=JSON.parse(fs.readFileSync(await preset.path(),'utf8'))
    assert.equal(data.reference,null)
    assert.deepEqual(data.ranges,{head:null,shoulders:null,stance:null})
    assert.deepEqual(data,style)
    const [draft]=await Promise.all([page.waitForEvent('download'),hit('#brief')])
    const text=fs.readFileSync(await draft.path(),'utf8')
    assert.ok(text.includes(style.armor)&&text.includes(style.finish))
    assert.doesNotMatch(text,/supplied style reference|KX-07-Concept|\bSD\b|大头短身|Helmet shell from crown|Shoulder armor width|Outer foot span/)
    assert.deepEqual(await el('.metric strong').allTextContents(),['不限','不限','不限'])
  }
  await close()
}

async function check(browser, width) {
  const {mobile,page,el,hit,panel,select,checkRules,close}=await openWorkbench(browser,width)
  const front = async () => {
    await el('#candidate img').waitFor()
    await el('#candidate img').evaluate(img => img.decode())
    await el('#candidate circle').nth(3).waitFor({state:'attached'})
    assert.equal(await el('#candidate circle').count(), 4)
    return createHash('sha256').update(await el('#candidate img').getAttribute('src')).digest('hex')
  }
  const escapeInner = async selector => {
    await el(selector).waitFor()
    await page.keyboard.press('Escape')
    await el(selector).waitFor({state:'hidden'})
    assert.ok(await panel.isVisible(), '关闭子对话框时主面板应保持打开')
  }
  if (mobile) await hit('#showPaint')
  await el('#hex').fill('#38AFC1')
  await el('#hex').press('Enter')
  if (mobile) await hit('.right .close')
  await hit('#explode')
  await page.waitForFunction(() => document.querySelector('#range').value === '100')
  await hit('#styleOpen')
  await checkRules()
  const original=await front()
  const measurements=await el('.datum').allTextContents()
  const machine=(await el('.kicker').textContent()).trim()
  assert.ok((await el('#target').textContent()).startsWith(machine))
  const initialStyle = await select.inputValue()
  assert.equal(await el('#styleModels').getAttribute('aria-pressed'),'true')
  if(initialStyle!=='streamline'&&!await el('#hangar').count()){
    await select.selectOption('streamline')
    assert.match(await el('#candidate .empty').textContent(),/暂无对应机体/)
    assert.ok(await el('#candidate .empty').isVisible())
    assert.ok(await el('#candidate img').isHidden())
    assert.deepEqual(await el('.datum').allTextContents(),['—','—','—'])
    assert.ok(await el('#copy').isDisabled())
    await hit('#tryEmpty')
  }else await hit('#tryStyle')
  const renders=new Set([original])
  for(const {id} of presets){
    if(id===initialStyle)continue
    await select.selectOption(id)
    const preview=await front()
    assert.ok(!renders.has(preview),id+' 应显示独立的正视预览')
    assert.deepEqual(await el('.datum').allTextContents(),measurements,id+' 试装应保留本机比例')
    renders.add(preview)
    assert.equal(await el('#frontTag').textContent(),'试装')
    await hit('#modelFront')
    assert.equal(await front(),original)
    await hit('#tryStyle')
    assert.equal(await front(),preview)
  }
  await select.selectOption(initialStyle)
  await checkRules()
  assert.equal(await front(),original)
  await hit('#markPoints')
  await escapeInner('#dialog')
  await hit('#modelFront')
  await front()
  await hit('#tryStyle')
  await hit('#forkStyle')
  await escapeInner('#profileEditor')
  await hit('#newStyle')
  const profile = {name:'测试风格',id:'ui-test',description:'深海巡检',silhouette:'圆顶',face:'声呐窗',armor:'分片护甲',finish:'缎面'}
  for (const [key,value] of Object.entries(profile)) await el('#profileForm [name='+key+']').fill(value)
  await hit('#saveStyle')
  assert.equal(await select.inputValue(), profile.id)
  assert.equal(await front(),original,'纯文字风格不应沿用上一张预览')
  assert.match(await el('#previewHint').textContent(),/暂无可预览/)
  const [brief]=await Promise.all([page.waitForEvent('download'),hit('#brief')])
  const prompt=fs.readFileSync(await brief.path(),'utf8')
  assert.ok(prompt.includes(machine)&&prompt.includes(profile.finish)&&prompt.includes(profile.face))
  assert.doesNotMatch(prompt,/棱甲|1\.35–1\.65/)
  const [download] = await Promise.all([page.waitForEvent('download'), hit('#exportStyle')])
  assert.equal(download.suggestedFilename(), profile.id+'.json')
  const saved = JSON.parse(fs.readFileSync(await download.path(),'utf8'))
  for (const key in profile) assert.equal(saved[key], profile[key])
  await el('#profileFile').setInputFiles({name:'old.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({...saved,id:'facet-sd'}))})
  await el('#notice').filter({hasText:'已在风格库中'}).waitFor()
  assert.equal(await select.inputValue(),profile.id)
  const custom={...saved,id:'ui-copy',name:'导入测试',ranges:{...saved.ranges,shoulders:[1.23,1.25]}}
  await el('#profileFile').setInputFiles({name:'ui-copy.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify(custom))})
  await select.locator('option[value="ui-copy"]').waitFor({state:'attached'})
  const before=await front()
  assert.notEqual(before,original)
  assert.notDeepEqual(await el('.datum').allTextContents(),measurements,'自定义比例应改变试装读数')
  await hit('#editStyle')
  for(const key of ['shoulders0','shoulders1'])await el('#profileForm [name='+key+']').fill('1.65')
  await hit('#saveStyle')
  assert.notEqual(await front(),before,'更改比例应重绘自定义预览')
  await el('#file').setInputFiles(__dirname+'/fallback.png')
  await el('#dialog').waitFor()
  const box=await el('#full').boundingBox()
  for(const [x,y] of [[.5,.05],[.5,.95],[.5,.12],[.5,.4],[.3,.3],[.7,.3],[.2,.5],[.8,.5],[.23,.9],[.77,.9]]){
    await el('#full').click({position:{x:x*box.width,y:y*box.height}})
  }
  await hit('#finish')
  const imported=await front()
  await select.selectOption('streamline')
  assert.equal(await front(),imported,'切换标准应保留已标点的导入图')
  assert.equal(await el('#target').textContent(),'fallback.png')
  await hit('#modelFront')
  assert.equal(await front(),original)
  await hit('#fileFront')
  assert.equal(await front(),imported)
  await hit('#styleClose')
  await panel.waitFor({state:'hidden'})
  assert.equal(await el('#hex').inputValue(),'#38AFC1')
  assert.equal(await el('#range').inputValue(),'100')
  // A custom profile may share an ID with a preset.
  const existing={...saved,id:'facet',name:'同名自选',ranges:{...saved.ranges,head:[.16,.18]}}
  const styleKey='mechaidoll_style_v1_facet'
  await page.evaluate(([k,p])=>localStorage.setItem(k,JSON.stringify(p)),[styleKey,existing])
  await page.reload()
  await hit('#styleOpen')
  await checkRules()
  for (const id of [profile.id,'ui-copy']) {
    await select.selectOption(id)
    assert.equal(await el('#faceNote').textContent(),profile.face)
  }
  await select.selectOption('facet')
  assert.equal(await el('#design h2').textContent(),'棱甲')
  await select.selectOption({label:'同名自选 · facet（自定义）'})
  assert.equal(await el('#design h2').textContent(),existing.name)
  await hit('.metric:has-text("头壳高度")')
  assert.doesNotMatch(await el('#rule').textContent(),/SD 比例/)
  await hit('#tryStyle')
  assert.notEqual(await front(),original)
  const [exported]=await Promise.all([page.waitForEvent('download'),hit('#exportStyle')])
  assert.deepEqual(JSON.parse(fs.readFileSync(await exported.path(),'utf8')),existing)
  await hit('#editStyle')
  await el('#profileForm [name=name]').fill('保留原编号')
  await hit('#saveStyle')
  assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),styleKey),{...existing,name:'保留原编号'})
  await page.reload()
  await hit('#styleOpen')
  await checkRules()
  assert.equal(await select.locator('option').filter({hasText:' · facet（自定义）'}).count(),1)
  await select.selectOption({label:'保留原编号 · facet（自定义）'})
  assert.equal(await el('#design h2').textContent(),'保留原编号')
  await select.selectOption('facet')
  assert.equal(await el('#design h2').textContent(),'棱甲')
  await page.keyboard.press('Escape')
  await panel.waitFor({state:'hidden'})
  assert.equal(await el('#hex').inputValue(),'#38AFC1')
  await close()
  console.log(width+'px 风格预览、标点、编辑、导入导出、持久化和工作台状态通过')
}

;(async()=>{
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try {
    for (const width of [1440,390]) {
      await checkPresets(browser,width)
      await check(browser,width)
    }
  }
  finally { await browser.close() }
})().catch(error=>{console.error(error);process.exitCode=1})
