import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {setupPrompt,submissionPrompt} from './templates/brief.mjs'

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
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
    writeText:async value=>{if(window.denyCopy)throw Error('clipboard blocked');window.copied=value}
  }}))
  page.on('pageerror',e=>errors.push(e.message))
  const tap=q=>mobile?page.tap(q):page.click(q)
  const text=async q=>(await page.locator(q).textContent()).trim()
  const copied=()=>page.evaluate(()=>window.copied)
  const checkGuide=async english=>{
    await tap('#guide')
    assert.match(await text('#sheet'),english?/Submit to the site/:/申请官网收录/)
    assert.equal(await page.locator('#sheet a[href$="/fork"],#sheet a[href$="/compare"]').count(),0)
    await tap('#copySetup')
    assert.equal(await copied(),setupPrompt(english))
    await tap('#copySubmission')
    assert.equal(await copied(),submissionPrompt(english))
    assert.match(await text('#copySetup'),english?/Copy setup prompt/:/复制环境提示词/)
    await page.evaluate(()=>{window.denyCopy=true})
    await tap('#copySetup')
    const selected=await page.evaluate(()=>{
      const f=document.activeElement
      return f.value?.slice(f.selectionStart,f.selectionEnd)
    })
    assert.equal(selected,setupPrompt(english),'Blocked clipboard should leave the prompt selected')
    await page.evaluate(()=>{window.denyCopy=false})
  }
  await page.goto(root.href)
  assert.equal(await text('main h1'),'机偶工坊')
  assert.equal(await text('.hero-label .code'),'V4-003')
  assert.equal(await text('.hero-label strong'),'青鸾')
  assert.equal(await text('.hero-label .work-number'),'vv4k3r/003')
  assert.match(await text('footer'),/首批四台机体设计 © vv4k3r/)
  const repo='https://github.com/MapleWaker/MECHAIDOLL'
  assert.equal(await page.getAttribute('#repository','href'),repo)
  await checkGuide(false)
  await tap('#guideStart')
  await page.fill('#idea','竹编的装甲')
  await tap('#copy')
  assert.equal(await copied(),await page.inputValue('#out'))
  assert.match(await copied(),/竹编的装甲/)
  assert.match(await copied(),/node source\/mech\.mjs id/)
  assert.doesNotMatch(await copied(),/Pull Request|vv4k3r|--from/)
  await tap('#close')
  await tap('#language')
  await page.waitForURL(url('?lang=en'))
  assert.equal(await page.getAttribute('html','lang'),'en')
  assert.equal(await text('nav a[href="#hangar"]'),'Hangar')
  assert.equal(await text('.hero-label strong'),'AZUREWING')
  assert.match(await text('footer'),/Original four mecha designs © vv4k3r/)
  await checkHeader(page)

  await checkGuide(true)
  await tap('#guideStart')
  assert.equal(await page.isVisible('#download'),false)
  assert.equal(await page.getAttribute('.project a','href'),repo)
  await page.selectOption('#mode','variant')
  await page.selectOption('#source','V4-001')
  assert.match(await text('#source option:checked'),/V4-001.*GYRFALCON.*vv4k3r\/001/)
  await page.fill('#idea','Survey tidal pools.')
  await page.fill('#keep','the helmet outline.')
  await page.selectOption('#sty','facet')
  await page.selectOption('#uni','aureon')
  await tap('#sheet button[type=submit]')
  const brief=await page.inputValue('#out')
  assert.equal(await copied(),brief)
  assert.ok(brief.includes(repo))
  assert.ok(brief.includes('.agents/skills/mechaidoll/SKILL.md'))
  assert.doesNotMatch(brief,/pull request/i)
  for(const phrase of ['$mechaidoll','variant','V4-001 GYRFALCON','Survey tidal pools.','Keep the helmet outline.',
    '(facet)','(aureon)','unused model ID','node source/mech.mjs id','vv4k3r/001','--from V4-001','before approval','local hangar link']){
    assert.ok(brief.includes(phrase),'Missing brief field '+phrase)
  }
  const [file]=await Promise.all([page.waitForEvent('download'),tap('#download')])
  assert.equal(file.suggestedFilename(),'MECHAIDOLL-V4-001-variant-brief.txt')
  assert.equal(await readFile(await file.path(),'utf8'),brief)
  await page.selectOption('#mode','revise')
  assert.equal(await text('#copy'),'Copy creation prompt')
  assert.match(await page.inputValue('#out'),/Keep the original model ID and part IDs/)
  assert.doesNotMatch(await page.inputValue('#out'),/mech\.mjs id|--from/)
  await tap('#copy')
  assert.equal(await copied(),await page.inputValue('#out'))
  for(const [i,kind] of [[1,'style'],[2,'world']]){
    await tap('#sheet input[name=kind][value="'+i+'"] + span')
    assert.equal(await page.isVisible('#source'),false)
    assert.ok((await page.inputValue('#out')).includes('standalone '+kind+' JSON'))
    await page.fill('#idea','Bamboo panels')
    await tap('#sheet button[type=submit]')
    const profileBrief=await page.inputValue('#out')
    assert.equal(await copied(),profileBrief)
    assert.ok(profileBrief.includes('standalone '+kind+' JSON'))
    assert.doesNotMatch(profileBrief,/V4-001|facet|aureon|helmet|GLB|vv4k3r|mech\.mjs/)
  }
  await page.fill('#idea','  ')
  assert.equal(await page.inputValue('#out'),'')
  assert.equal(await page.isVisible('#download'),false)
  await tap('#close')

  await tap('nav a[href="#hangar"]')
  await page.locator('#machineSearch').waitFor()
  const visibleIDs=()=>page.locator('.fleet .view:visible').evaluateAll(links=>links.map(a=>a.dataset.machine))
  const all=await visibleIDs()
  const originals=[
    ['V4-001','白隼','Gyrfalcon'],
    ['V4-002','渊鲸','Leviathan'],
    ['V4-003','青鸾','Azurewing'],
    ['V4-004','赤凰','Firebird']
  ]
  for(const [id,name,latin] of originals){
    const number='vv4k3r/'+id.slice(3)
    await page.fill('#machineSearch',number)
    assert.deepEqual(await visibleIDs(),[id])
    for(const query of [' '+id.toLowerCase()+' ',name,latin]){
      await page.fill('#machineSearch',query)
      assert.ok((await visibleIDs()).includes(id),'Missing '+id+' for '+query)
    }
    const card=page.locator('.tile:visible').filter({has:page.locator('[data-machine="'+id+'"]')})
    assert.equal(await card.locator('.work-number').textContent(),number)
    assert.equal(await card.locator('h2').textContent(),latin.toUpperCase())
    assert.equal(await card.locator('.view').getAttribute('href'),url(id.toLowerCase()+'.html?lang=en'))
  }
  await page.fill('#machineSearch','@VV4K3R')
  assert.ok((await visibleIDs()).includes('V4-003'))
  await page.fill('#machineSearch','no_such_model')
  assert.deepEqual(await visibleIDs(),[])
  assert.match(await text('.search-result'),/No matching designs/)
  await page.fill('#machineSearch','')
  assert.deepEqual(await visibleIDs(),all)
  await tap('.action[data-machine="V4-001"]')
  await page.waitForURL(url('v4-001.html?lang=en'))
  await checkHeader(page)
  if(await page.locator('#machineAssembly').count()){
    await tap('#machineAssembly')
    await page.locator('#r03[data-ready=true]').waitFor()
    assert.equal(new URL(page.url()).searchParams.get('lang'),'en')
    assert.equal(await text('[data-mode=inspect]'),'Inspect fit')
    assert.match(await page.title(),/Assembly Lab/)
    await tap('a.r-return')
    await page.waitForURL(url('v4-001.html?lang=en'))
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
  await tap('[data-machine="V4-003"] .bay-select')
  await page.waitForURL(url('v4-003.html?lang=en'))
  assert.equal(await text('#motionOpen'),'Motion')
  await tap('#hangarOpen')
  await tap('[data-machine="V4-001"] .bay-select')
  await page.waitForURL(url('v4-001.html?lang=en'))
  await tap('#language')
  await page.waitForURL(url('v4-001.html'))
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
