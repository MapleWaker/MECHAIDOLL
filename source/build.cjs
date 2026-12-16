const fs = require('node:fs')
const path = require('node:path')
const { modelAssets } = require('./model-assets.mjs')
const esbuild = require('esbuild')
const {createHash} = require('node:crypto')
const read = file => fs.readFileSync(file, 'utf8')
const dataURI = (file, type='image/png') => 'data:' + type + ';base64,' + fs.readFileSync(file).toString('base64')
const { page, logo, icon } = require('./page.cjs')
const icons = Object.fromEntries(['check','eye','eye-off','chevron-right'].map(k=>[k,icon(k)]))
const fonts = ['barlow/files/barlow-latin-900-italic','barlow-condensed/files/barlow-condensed-latin-800-italic','ibm-plex-mono/files/ibm-plex-mono-latin-500-normal','space-grotesk/files/space-grotesk-latin-600-normal']
const dependencies = ['three','n8ao','postprocessing','lucide-static',...fonts.map(f=>'@fontsource/'+f.split('/')[0])].map(k=>k+'\n'+read('node_modules/'+k+(k==='postprocessing'?'/LICENSE.md':'/LICENSE'))).join('\n')
const license = [read('../LICENSE'), read('../ASSETS.md'), dependencies, read('templates/licenses/three-notices.txt')].join('\n\n')
const spec = require('./src/machine.json')
const files = modelAssets(spec)
const count = require('./drawing/measure.json').parts.length
const target='../dist'
function writeAsset(name,contents){
  const hash=createHash('sha256').update(contents).digest('hex').slice(0,12)
  const url=name.replace(/(\.[^.]+)$/,'-'+hash+'$1')
  fs.writeFileSync(target+'/'+url,contents)
  return './'+url
}
function build(offline){
  const asset=(file,type)=>offline?dataURI(file,type):writeAsset(path.basename(file),fs.readFileSync(file))
  const imgs=Object.fromEntries(fs.readdirSync('assets').filter(file=>file.endsWith('.png')).sort().map(p=>[p.split('.')[0],asset('assets/'+p)]))
  imgs.iso=asset('fallback.png')
  const data={imgs,icons,sheet:asset(files.sheet),concept:spec.concept?asset(files.concept,spec.concept==='jpg'?'image/jpeg':'image/png'):null}
  const {library}=require('./templates/styles.mjs')
  data.styleProfiles=library()
  const {worldLibrary,readWorld}=require('./templates/worlds.mjs')
  data.worldProfiles=worldLibrary()
  data.machineWorld=spec.world ? readWorld('src/world.json') : null
  if(data.machineWorld?.id!==spec.world)throw Error('机体与世界观快照不匹配')
  data.designTemplate=read('templates/prompt.txt')
  fs.writeFileSync('src/embedded.js',Object.entries(data).map(([k,v])=>'export const '+k+'='+JSON.stringify(v)).join('\n'))
  let css=read('app.css')
  const flight=!spec.localOnly&&Object.hasOwn(require('./src/flight/roster.js').machines,spec.id)
  if(flight)css+='\n'+read('src/flight/flight.css')+'\n'+read('src/flight/battle.css')
  fonts.forEach((p,i)=>css=css.replace('@font'+(i+1),asset('node_modules/@fontsource/'+p+'.woff2','font/woff2')))
  const app=esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,legalComments:'inline',write:false,
    define:{MECHAIDOLL_FLIGHT:String(flight)}}).outputFiles[0].text
  let html
  if(offline){
    html=page(spec,count).replace('/*STYLE*/',()=>css).replace('/*APP*/',()=>app.replace(/<\/script/gi,'<\\/script')).replace('</body>',()=>'<script type="text/plain" id="licenses">'+license+'</script></body>')
  }else{
    fs.writeFileSync(target+'/licenses.txt',license)
    html=page(spec,count,{
      logo:writeAsset('mechaidoll.svg',logo),
      css:writeAsset('mechaidoll.css',css),
      js:writeAsset('mechaidoll.js',app)
    })
  }
  const file = offline?'../MECHAIDOLL.html':target+'/index.html'
  fs.writeFileSync(file,html)
  console.log(file,Buffer.byteLength(html),'bytes')
}
build(true)
if (spec.localOnly !== true) {
  fs.mkdirSync(target,{recursive:true})
  build(false)
}
