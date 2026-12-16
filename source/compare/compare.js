const path = require('node:path')
const fs = require('node:fs')
const {modelAssets} = require('../model-assets.mjs')
const {createHash} = require('node:crypto')
const read = name => fs.readFileSync(path.resolve(__dirname,name))
const machine = JSON.parse(read('../src/machine.json'))
const cal = machine.calibration
if (!cal || machine.concept === null) {
  console.log('跳过轮廓比较，当前机体未配置概念图或像素标定。')
  process.exit(0)
}
if (typeof machine.id!=="string" || !/^[a-z0-9_-]{1,10}$/i.test(machine.id) || !(Number.isFinite(machine.height) && machine.height > 0)) {
  throw Error('Invalid machine ID or height in src/machine.json.')
}
const ext = machine.concept ?? 'jpg'
if (!['jpg','png'].includes(ext)) throw Error('concept must be "jpg", "png" or null.')
const {PNG} = require('pngjs')
const source = read(modelAssets(machine).concept)
const ref = ext==='png' ? PNG.sync.read(source) : require('jpeg-js').decode(source,{useTArray:true})
// Crop ranges are in source pixels. The right edge and baseline are exclusive.
// Calibration x origins project the actual model origin, not the silhouette midpoint.
const {top,baseline}=cal
if (![top,baseline].every(Number.isInteger) || top<0 || top>=baseline || baseline>ref.height) {
  throw Error('calibration requires 0 ≤ top < baseline ≤ reference height.')
}
const views=['front','side','back'].filter(v=>cal[v]!=null).map(v=>{
  const a=cal[v]
  if(!Array.isArray(a)||a.length!==3||!Number.isInteger(a[0])||!Number.isInteger(a[1])||
     !Number.isFinite(a[2])||a[0]<0||a[1]>ref.width||a[0]>=a[1]||a[2]<a[0]||a[2]>=a[1]) {
    throw Error('Invalid calibration.'+v+' — expected [left, right, xOrigin] within the image.')
  }
  return [v,...a]
})
if(!views.length) throw Error('Specify at least one calibrated view or omit calibration.')
// These stroke repairs belong to one exact scan. A different sheet with the same model ID must not inherit them.
const original=machine.id==='V4-001' &&
  createHash('sha256').update(source).digest('hex')==='2a72bbdbd8311a46a100f59e36d30e5fce42130d34fcd35c1741998b8c61fedc'
const G=(x,y)=>{const i=(y*ref.width+x)*4;return ref.data[i]*.299+ref.data[i+1]*.587+ref.data[i+2]*.114}
function comps(data,w,value,diagonals){
 let n=data.length, seen=new Uint8Array(n),dr=[-w,w,-1,1,...(diagonals?[-w-1,-w+1,w-1,w+1]:[])],all=[]
 for(let i=0;i<n;i++)if(!seen[i]&&data[i]===value){
  seen[i]=1
  let pp=[i],x0=i%w,y0=i/w|0,x1=x0,y1=y0
  for(let k=0;k<pp.length;k++){
    const id=pp[k],x=id%w,y=id/w|0
    x0=Math.min(x,x0); x1=Math.max(x,x1); y0=Math.min(y,y0); y1=Math.max(y,y1)
    for(let d of dr){
      let nx=id+d
      if(!seen[nx]&&data[nx]===value&&Math.abs(nx%w-x)<2){seen[nx]=1;pp.push(nx)}
    }
  }
  all.push({count:pp.length,x0,y0,x1,y1,pp})
 }
 return all.sort((a,b)=>b.count-a.count)
}
function fg(view,cut=208){
 const [v,l,r]=view,t=original?Math.max(0,top-9):top,b=baseline,w=r-l,h=b-t
 const fixCrown=original&&v==='front'&&l<=201&&r>320&&t<=174&&b>=211
 let data=new Uint8Array(w*h)
 if(ext==='png'){
   let transparent=0
   for(let y=t;y<b;y++)for(let x=l;x<r;x++) {
     if(ref.data[(y*ref.width+x)*4+3]>=128)data[(y-t)*w+x-l]=1
     else transparent++
   }
   if(transparent>w*h*.01){
     if(transparent===w*h)throw Error(v+': no visible foreground in the calibrated PNG region.')
     return {w,h,data,l,t,bg:[],alpha:true}
   }
   data.fill(0)
 }
 for(let x=l;x<r;x++)for(let y=t;y<b;y++){
   if(fixCrown&&y<180&&x<168)continue
   if(fixCrown&&y>=165&&y<=177&&x>183&&x<245)continue
   if(G(x,y)<cut)data[(y-t)*w+x-l]=1
 }
 let components=comps(data,w,1,true)
 if(!components.length)throw Error(v+': no foreground in the calibrated region. Check bounds and paper contrast.')
 data.fill(0); for(const p of components[0].pp)data[p]=1
 // Close one-pixel breaks in antialiased pen strokes.
 const expanded=data.slice(), eroded=data.slice()
 const neighbours=[-1,1,-w,w]
 for(let i=w+1;i<data.length-w-1;i++){
   if(data[i])for(const d of neighbours)expanded[i+d]=1
 }
 for(let i=w+1;i<data.length-w-1;i++){
   if(expanded[i]&&neighbours.every(d=>expanded[i+d]))eroded[i]=1
 }
 data=eroded
 // The front crown's fine outline has a gap to the paper background.
 // Fill only between its left and right strokes, excluding the fins.
 if(fixCrown)for(let y=174;y<211;y++){
   const row=(y-t)*w
   let a=201-l,b=320-l
   while(a<b&&!data[row+a])a++
   while(a<b&&!data[row+b])b--
   for(let i=a;i<b;i++)data[row+i]=1
 }
 let bg=comps(data,w,0,false)
 return {w,h,data,l,t,bg}
}
function rendered(view){
 const {width:w,height:h,data}=PNG.sync.read(read('../drawing/'+view+'.png'))
 let minx=w,maxx=0,miny=h,maxy=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(data[(y*w+x)*4+3]<128)continue
  minx=Math.min(x,minx);maxx=Math.max(x,maxx);miny=Math.min(y,miny);maxy=Math.max(y,maxy)
 }
 if(maxx<minx||maxy<miny)throw Error(view+': empty model projection.')
 return {w,h,data,minx,maxx,miny,maxy}
}
function prepare(ref){
 const {w,h,data,bg}=ref
 for(const {x0,y0,x1,y1,pp} of bg)if(y1<h-1&&x0>0&&x1<w-1&&y0>0)for(const i of pp)data[i]=1
 return ref
}
function sample(r,c,cs,span,dy=0){
 const {w,h,l}=c
 let s=(r.maxy-r.miny+1)/span
 let x0=(r.minx+r.maxx+1)/2, y0=r.maxy+1
 let mask=new Uint8Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let mx=Math.floor((x+l+.5-cs)*s+x0), my=Math.floor((y-h+.5-dy)*s+y0)
  mask[y*w+x]=+(mx>=0&&mx<r.w&&my>=0&&my<r.h&&r.data[(my*r.w+mx)*4+3]>=128)
 }
 return mask
}
function evaluate(c,m,y0=0,y1=Infinity){
 let hit=0,union=0,model=0,target=0
 for(let i=Math.max(0,y0-c.t)*c.w;i<Math.min(c.h,y1-c.t)*c.w;i++){
  hit+=+(c.data[i]&&m[i]); union+=+(c.data[i]||m[i]); target+=c.data[i];model+=m[i]
 }
 return {iou:union?+(100*hit/union).toFixed(2):null,model,target}
}
// Use document registration. No search for the best fit, and no per-axis stretching.
// The side camera looks down -X, so larger z projects farther left.
const meta=JSON.parse(read('../drawing/measure.json'))
const centers=meta.min.map((x,k)=>(x+meta.max[k])*.5)
const pxPerMM=(baseline-top)/machine.height
const span=pxPerMM*(meta.max[1]-meta.min[1])
if(!(span>0) || !centers.every(Number.isFinite))throw Error('Invalid model bounds in drawing/measure.json.')
const offsets={front:centers[0],side:-centers[2],back:-centers[0]}
for(const view of views){
 const [name,,,origin]=view
 const r=rendered(name),cc=origin+offsets[name]*pxPerMM
 const c=prepare(fg(view)),m=sample(r,c,cc,span)
 console.log(name, 'center x', +cc.toFixed(2),evaluate(c,m))
 if(process.argv.includes('--details')){
   const bands=original ? [c.t,320,439,511,580,baseline] : Array.from({length:6},(_,i)=>top+Math.round(i*(baseline-top)/5))
   for(let i=1;i<bands.length;i++){
     const start=bands[i-1],end=bands[i]
     console.log('  rows',start,end,evaluate(c,m,start,end))
   }
   if(!c.alpha)console.log('  luma <194,202,208,212,216', [194,202,208,212,216].map(cut=>evaluate(prepare(fg(view,cut)),m).iou))
   console.log('  dx= -2,-1,0,1,2',[-2,-1,0,1,2].map(dx=>evaluate(c,sample(r,c,cc+dx,span)).iou))
   console.log('  dy= -2,-1,0,1,2',[-2,-1,0,1,2].map(dy=>evaluate(c,sample(r,c,cc,span,dy)).iou))
 }
}
