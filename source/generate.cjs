const spec=require('./src/machine.json')
const {modelAssets}=require('./model-assets.mjs')
const files=modelAssets(spec)
const {chromium}=require('playwright'),esbuild=require('esbuild'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-sandbox','--ignore-gpu-blocklist']})
try{
const page=await browser.newPage({viewport:{width:1150,height:840},offline:spec.localOnly===true})
page.on('console',m=>console.log(m.text().slice(0,400)))
page.on('pageerror',e=>console.error(e))
await page.setContent('<canvas></canvas>')
await page.addScriptTag({content:esbuild.buildSync({entryPoints:['src/generate.js'],bundle:true,write:false}).outputFiles[0].text})
let info=await page.evaluate(()=>window.info)
console.log(info.min,info.max,info.parts.length)
fs.writeFileSync(files.parts,await page.evaluate(()=>window.csv))
const raw=await page.evaluate(()=>window.glb())
fs.writeFileSync(files.glb,Buffer.from(raw.split(',')[1],'base64'))
let opts={
 'drawing/front':['',2400,0,0,1.04,0,.73],
 'drawing/side':['',2400,Math.PI/2,0,1.04,0,.55],
 'drawing/back':['',2400,Math.PI,0,1.04,0,.73],
 'drawing/iso':['',1680,.53,.205,1.05,0,.78],
 'drawing/exploded':['',2120,.48,.25,1.05,1,1]}
fs.mkdirSync('assets',{recursive:true})
for(let m of info.modules)opts['assets/'+m.id]=[m.id,180,m.id==='pack'?2.65:m.id.endsWith('R')?-.68:.68,.295,1.06]
for(let [k,opt] of Object.entries(opts)){
 if(process.argv[2]&&!k.includes(process.argv[2]))continue
 console.log(k)
 let data=await page.evaluate(a=>window.shot(a),opt)
 if(k==='drawing/front')info.front=await page.evaluate(()=>window.info.front)
 fs.writeFileSync(k+'.png',Buffer.from(data.split(',')[1],'base64'))
}
fs.writeFileSync('drawing/measure.json',JSON.stringify(info,null,2))
}finally{await browser.close()}
})()
