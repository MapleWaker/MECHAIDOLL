import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const root=new URL('./',process.env.MECHAIDOLL_URL||'http://127.0.0.1:8788/')
const url=path=>new URL(path,root).href

async function checkHeader(page){
  const clipped=await page.locator('header').evaluate(async header=>{
    await document.fonts.ready
    return [header,...header.querySelectorAll('a,button')].filter(el=>{
      const box=el.getBoundingClientRect()
      return box.width&&(box.left<0||box.right>innerWidth||el.scrollWidth>el.clientWidth+1)
    }).map(el=>el.id||el.textContent.trim())
  })
  assert.deepEqual(clipped,[],'Header overflow at '+page.url())
}

async function check(browser,mobile){
  const page=await browser.newPage({
    viewport:mobile?{width:390,height:844}:{width:1440,height:900},
    isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=q=>mobile?page.tap(q):page.click(q)
  const text=async q=>(await page.locator(q).textContent()).trim()
  await page.goto(root.href)
  assert.equal(await text('main h1'),'机偶工坊')
  await tap('#language')
  await page.waitForURL(url('?lang=en'))
  assert.equal(await page.getAttribute('html','lang'),'en')
  assert.equal(await text('nav a[href="#hangar"]'),'Hangar')
  await checkHeader(page)

  await tap('#create')
  await page.selectOption('#mode','variant')
  await page.selectOption('#source','KX-07')
  await page.fill('#idea','Survey tidal pools.')
  await page.fill('#keep','the helmet outline.')
  await page.selectOption('#sty','facet')
  await page.selectOption('#uni','aureon')
  await tap('#sheet button[type=submit]')
  const brief=await page.inputValue('#out')
  for(const phrase of ['$mechaidoll','variant','KX-07 KESTREL','Survey tidal pools.','Keep the helmet outline.',
    '(facet)','(aureon)','unused machine ID','before approval','local hangar link']){
    assert.ok(brief.includes(phrase),'Missing brief field '+phrase)
  }
  const [file]=await Promise.all([page.waitForEvent('download'),tap('#download')])
  assert.equal(file.suggestedFilename(),'MECHAIDOLL-KX-07-variant-brief.txt')
  assert.equal(await readFile(await file.path(),'utf8'),brief)
  await page.selectOption('#mode','revise')
  assert.equal(await page.isVisible('#download'),false,'Editing must invalidate the brief')
  await tap('#sheet button[type=submit]')
  assert.match(await page.inputValue('#out'),/Keep the original machine ID and part IDs/)
  for(const [i,kind] of [[1,'style'],[2,'world']]){
    await tap('#sheet input[name=kind][value="'+i+'"] + span')
    assert.equal(await page.isVisible('#source'),false)
    assert.equal(await page.isVisible('#download'),false)
    await page.fill('#idea','Bamboo panels')
    await tap('#sheet button[type=submit]')
    const profileBrief=await page.inputValue('#out')
    assert.ok(profileBrief.includes('standalone '+kind+' JSON'))
    assert.doesNotMatch(profileBrief,/KX-07|facet|aureon|helmet|GLB/)
  }
  await tap('#close')

  await tap('nav a[href="#hangar"]')
  await tap('.action[data-machine="KX-07"]')
  await page.waitForURL(url('kx-07.html?lang=en'))
  await checkHeader(page)
  if(await page.locator('#machineAssembly').count()){
    await tap('#machineAssembly')
    await page.locator('#r03[data-ready=true]').waitFor()
    assert.equal(new URL(page.url()).searchParams.get('lang'),'en')
    assert.equal(await text('[data-mode=inspect]'),'Inspect fit')
    assert.match(await page.title(),/Assembly Lab/)
    await tap('a.r-return')
    await page.waitForURL(url('kx-07.html?lang=en'))
  }
  assert.match(await text('#partName'),/front shoulder plate/i)
  assert.equal(await text('#partCode'),'Left arm / E04')
  if(mobile)await tap('#showPaint')
  await page.fill('#hex','#134B76')
  await page.press('#hex','Enter')
  if(mobile)await tap('.right .close')
  await tap('#motionOpen')
  assert.match(await text('[data-clip=walk]'),/Walk/)
  if(mobile)await tap('#showClips')
  await tap('#myClips')
  await page.fill('#words','Walk + wave, then nod')
  await tap('#phrase button')
  assert.ok(await page.locator('#frameRail button').count()>2)
  if(mobile)await tap('#clips .close')
  await tap('#motionOpen')
  await tap('#hangarOpen')
  await tap('[data-machine="AY-05"] .bay-select')
  await page.waitForURL(url('ay-05.html?lang=en'))
  assert.equal(await text('#motionOpen'),'Motion')
  await tap('#hangarOpen')
  await tap('[data-machine="KX-07"] .bay-select')
  await page.waitForURL(url('kx-07.html?lang=en'))
  await tap('#language')
  await page.waitForURL(url('kx-07.html'))
  assert.equal(await page.getAttribute('html','lang'),'zh-CN')
  assert.match(await text('#partName'),/肩甲前板/)
  assert.equal(await page.inputValue('#hex'),'#134B76')
  assert.deepEqual(errors,[])
  await page.close()
  console.log(mobile?'模拟触屏':'桌面','中英文导航、创作任务、换机与存档通过')
}

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']})
try{for(const mobile of [false,true])await check(browser,mobile)}
finally{await browser.close()}
