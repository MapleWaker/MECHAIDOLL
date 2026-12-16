const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {machines}=require('./src/flight/roster.js')

const dir=fs.realpathSync(process.argv[2]||path.resolve(__dirname,'../artifacts/hangar/latest'))
const report=JSON.parse(fs.readFileSync(path.join(dir,'checks/report.json')))
const fleet=report.machines?.filter(m=>machines[m.id])||[]
assert.deepEqual(fleet.map(m=>m.id).sort(),Object.keys(machines).sort(),'请指定完整机库的本次构建目录')
const out=fs.mkdtempSync(path.resolve(__dirname,'../artifacts/battle-check-'))
const site=process.env.MECHAIDOLL_URL||pathToFileURL(path.join(dir,'dist')+path.sep).href

async function play(browser,mobile){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},
    hasTouch:mobile,isMobile:mobile,offline:site.startsWith('file:')})
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  const click=q=>page.locator(q)[mobile?'tap':'click']()
  const text=q=>page.locator(q).textContent()
  const key=page.keyboard
  const snap=name=>page.screenshot({path:path.join(out,(mobile?'touch-':'desktop-')+name+'.png')})
  const selected=n=>page.waitForSelector('[data-slot="'+n+'"].selected')
  const kills=()=>page.waitForFunction(()=>parseInt(document.querySelector('#kills').textContent)>0)
  const unit=id=>'[data-unit="'+id+'"]'
  const captured=()=>page.waitForFunction(()=>document.pointerLockElement===document.querySelector('#flight .pan')&&
    getComputedStyle(document.pointerLockElement).cursor==='none')
  async function release(){
    await captured()
    await key.press('f')
    await page.waitForSelector('#flight.released')
    assert.equal(await page.evaluate(()=>document.pointerLockElement),null)
  }
  async function checkFlight(id){
    await click('#playFlight')
    await page.waitForSelector('.course')
    assert.ok((await text('.course .ident')).startsWith(id))
    assert.equal(await page.isVisible('.arsenal'),false)
    if(!mobile)await release()
    await click('#flightExit')
    await page.waitForSelector(unit(id)+'[aria-current]')
  }
  async function checkMouseLook(button){
    const box=await page.locator(button).boundingBox()
    const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2)
    await page.mouse.click(x,y)
    await captured()
    // The nearby drone starts straight ahead. Looking up and right shifts it down and left.
    const target=page.locator('.track').first()
    const start=await target.boundingBox()
    await page.mouse.move(x+80,y-55,{steps:5})
    await page.waitForFunction(({x,y})=>{
      const drone=document.querySelector('.track').getBoundingClientRect()
      return drone.x<x-75&&drone.y>y+45
    },start,{timeout:2000})
    await key.press('r')
    await captured()
  }
  await page.goto(new URL('v4-003.html#battle',site).href)
  await page.waitForSelector('#playMatch')
  try{
    if(!mobile){
      // Simulate a slow first switch so an early workbench paint is observable.
      await page.route('**/*.js',async route=>{
        await new Promise(resolve=>setTimeout(resolve,350))
        await route.continue()
      },{times:1})
      for(const {id} of fleet.filter(m=>m.id!=='V4-003').concat({id:'V4-003'})){
        await click(unit(id))
        await page.waitForSelector(unit(id)+'[aria-current]')
        await page.waitForFunction(()=>performance.getEntriesByType('paint').length>0)
        assert.ok(await page.evaluate(()=>performance.getEntriesByType('paint')[0].startTime>=
          performance.getEntriesByType('navigation')[0].domContentLoadedEventStart),id+' 换机先显示了未初始化的工作台')
        assert.equal(await text('.unitTitle span'),id)
        assert.equal(await page.locator('[data-unit]').count(),fleet.length)
        assert.equal(await page.locator('.unitStrip img').evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0)),true)
        await snap(id)
        await checkMouseLook('#playRange')
        await selected(machines[id].slot)
        await key.press('e')
        await page.waitForSelector('.track.focused')
        await key.down('j')
        await kills()
        await key.up('j')
        await release()
        await click('#flightExit')
      }
    }
    await click('[data-fit="1"]')
    await click('[data-mod="2"]')
    await click('[data-glow="1"]')
    assert.equal(await text('#ratedHP'),'145')
    assert.equal(await page.locator('[data-glow="1"]').getAttribute('aria-pressed'),'true')
    await snap('fit')
    await checkFlight('V4-003')
    await click('#playRange')
    await selected(1)
    assert.equal(await text('.health b'),'HP 145 / 145')
    if(mobile){
      assert.equal(await page.evaluate(()=>document.pointerLockElement),null)
      await click('[data-drive=lock]')
      await page.waitForSelector('.track.focused')
      const client=await page.context().newCDPSession(page)
      const points=await Promise.all(['up','attack'].map(async(drive,id)=>{
        const b=await page.locator('[data-drive='+drive+']').boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id}
      }))
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
      await kills()
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      assert.ok(Number(await text('#altitude'))>2)
      await click('[data-drive=cycle]')
      await click('[data-slot="2"]')
      await selected(2)
      await snap('combat')
      await page.setViewportSize({width:844,height:390})
      await click('[data-slot="0"]')
      await selected(0)
      await click('#flightPause')
      await click('#backToGear')
      await snap('landscape')
      await click(unit('V4-001'))
      await page.waitForSelector(unit('V4-001')+'[aria-current]')
      await checkFlight('V4-001')
      await click('[data-fit="2"]')
      await click('#playMatch')
      await selected(2)
      await click('[data-drive=lock]')
      await click('[data-drive=attack]')
      await page.waitForFunction(()=>document.querySelector('[data-slot="2"] b').textContent.endsWith('s'))
      await page.waitForFunction(()=>document.querySelector('[data-slot="2"] b').textContent==='就绪')
      await click('#flightExit')
    }else{
      const m=page.mouse
      await release()
      await click('#flightSound')
      await page.waitForSelector('#flightSound[aria-pressed=true]')
      await key.press('f')
      await captured()
      await m.down({button:'right'})
      await m.up({button:'right'})
      await page.waitForSelector('.track.focused')
      await m.down()
      await kills()
      await m.up()
      assert.ok(Number(await text('#points'))>=100)
      await key.press('q')
      await page.waitForSelector('.track.focused')
      await key.press('e')
      await page.waitForSelector('.track.focused',{state:'detached'})
      await m.wheel(0,100)
      await selected(2)
      await key.press('1')
      await selected(0)
      await key.press('p')
      await page.waitForSelector('#resumeFlight')
      await page.waitForFunction(()=>!document.pointerLockElement)
      const clock=await text('#battleTime')
      await page.waitForTimeout(1100)
      assert.equal(await text('#battleTime'),clock)
      await click('#resumeFlight')
      await captured()
      await key.press('r')
      await selected(1)
      assert.equal(await text('#points'),'0')
      await release()
      await click('#flightExit')
      await click('[data-fit="0"]')
      await click('[data-mod="0"]')
      await checkMouseLook('#playMatch')
      await selected(0)
      await key.down('d')
      await key.down('j')
      // Reacquire targets using only the same lock key and HUD available to a player.
      const deadline=Date.now()+145000
      while(!await page.isVisible('#verdict')&&Date.now()<deadline){
        if(!await page.isVisible('.cross.aimed'))await key.press('e')
        await page.waitForTimeout(180)
      }
      await key.up('j')
      await key.up('d')
      await page.waitForSelector('#again')
      await page.waitForFunction(()=>!document.pointerLockElement)
      await snap('victory')
      assert.equal(await text('#verdict'),'胜利')
      assert.equal(await text('.results span:first-child b'),'12 / 12')
      await click('#again')
      assert.equal(await text('#kills'),'0 / 12')
      await page.waitForFunction(()=>document.querySelector('.health b').textContent!=='HP 105 / 105')
      await snap('hurt')
      await page.waitForSelector('#refit',{timeout:145000})
      assert.equal(await text('#verdict'),'挑战失败')
      assert.equal(await text('#summary'),'出击次数用尽')
      await click('#refit')
    }
    await click('#toBench')
    await page.waitForSelector('#stage #model')
    await snap('bench')
    await click('#battleOpen')
    await page.waitForSelector('#playFlight')
    await click('#toBench')
    await page.waitForSelector('#stage #model')
    assert.deepEqual(errors,[])
    console.log(mobile?'触屏锁定、升空攻击、横屏切机和近战通过':'全机换装、键鼠战斗、胜负结算、重开与返回工作台通过')
  }catch(e){
    console.error(errors)
    await snap('error')
    throw e
  }finally{await page.close()}
}

;(async()=>{
  console.log(out)
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try{
    await play(browser,true)
    await play(browser,false)
  }finally{await browser.close()}
})()
