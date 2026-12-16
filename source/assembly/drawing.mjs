import {chromium} from 'playwright'
import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import {compile} from './compile.mjs'

export async function drawings(dir,pkg){
  const src=await build({stdin:{contents:"import {sheets} from './drawing-client.js';window.sheets=sheets",resolveDir:import.meta.dirname},bundle:true,minify:true,write:false})
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage({offline:true})
    const problems=[]
    page.on('pageerror',e=>problems.push(e.message))
    page.on('console',m=>{if(m.type()==='error')problems.push(m.text())})
    await page.addScriptTag({content:src.outputFiles[0].text})
    await page.evaluate(data=>{window.lab=window.sheets(data)},pkg)
    for(const [fn,name] of [['overview','Reference'],['detail','Interfaces'],['follower','Contact'],['trial','Trial']]){
      const url=await page.evaluate(fn=>window.lab[fn](),fn)
      const bytes=Buffer.from(url.split(',')[1],'base64')
      if(bytes.length<80000||problems.length)throw Error('R03 图纸渲染失败 '+name+' '+problems.join(' '))
      fs.writeFileSync(path.join(dir,'V4-001-R03-'+name+'.png'),bytes)
    }
  }finally{await browser.close()}
}

if(import.meta.main){
  const dir=path.resolve(import.meta.dirname,'../../artifacts/assembly/work')
  fs.mkdirSync(dir,{recursive:true})
  await drawings(dir,compile())
}
