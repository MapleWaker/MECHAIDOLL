import {chromium} from 'playwright'
import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import {compile} from './compile.mjs'

export async function review(dir,jobs,pkg=compile()){
  fs.mkdirSync(dir,{recursive:true})
  const src=await build({stdin:{contents:"import {rig} from './render.js';window.render=rig",resolveDir:import.meta.dirname},bundle:true,minify:true,write:false})
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage({offline:true})
    page.on('pageerror',e=>console.error(e.message))
    page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
    await page.setContent('<canvas></canvas>')
    await page.addScriptTag({content:src.outputFiles[0].text})
    await page.evaluate(parts=>{window.rig=window.render(document.querySelector('canvas'),parts)},pkg.parts)
    for(const [key,yaw=.42,pitch=.17,span=176,center=[0,80,0],filter,angles={},w=780,h=960] of jobs){
      const src=await page.evaluate(({yaw,pitch,span,center,ids,angles,w,h})=>{
        const r=window.rig
        r.size(w*2,h*2)
        r.place(ids?new Set(ids):null,angles)
        r.view(yaw,pitch,span,center)
        r.draw()
        const out=document.createElement('canvas')
        out.width=w;out.height=h
        const ctx=out.getContext('2d')
        ctx.fillStyle='#e8e8e7';ctx.fillRect(0,0,w,h)
        ctx.imageSmoothingQuality="high";ctx.drawImage(r.renderer.domElement,0,0,w,h)
        return out.toDataURL()
      },{yaw,pitch,span,center,ids:filter&&pkg.parts.filter(filter).map(p=>p.id),angles,w,h})
      fs.writeFileSync(path.join(dir,key+'.png'),Buffer.from(src.split(',')[1],'base64'))
    }
  }finally{await browser.close()}
}
if(import.meta.main){
  const group=part=>part.kind==='frame'
  await review(path.resolve(import.meta.dirname,'../../artifacts/assembly/work'),[
    ['iso'],['front',0,0],['back',Math.PI-.39,.17],['side',Math.PI/2,.03],['frame',.44,.12,176,[0,80,0],group],
    ['head',.52,.16,69,[0,133,0],null,{},860,750]
  ])
}
