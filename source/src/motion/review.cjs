// Build-only inspection sheet. Take pixels from the same WebGL canvas as
// the user, excluding the surrounding workbench and selection marker.
const fs=require('node:fs')
const path=require('node:path')
module.exports=async function review(page,folder,id){
  const file=path.join(folder,'motion-review.json')
  if(!fs.existsSync(file))return
  const contacts=JSON.parse(fs.readFileSync(file,'utf8'))
  const poses=[['walk',.23,'side'],['wave',.44,'front'],['kneel',.5,'iso'],['carry',.51,'iso']]
  const seen=new Set()
  for(const [name,hit] of Object.entries(contacts).sort((a,b)=>b[1].mm-a[1].mm)){
    const pair=hit.parts.join(' / ')
    if(seen.has(pair))continue
    poses.push([name,hit.phase,poses.length%2?'side':'iso',pair])
    seen.add(pair)
    if(poses.length===8)break
  }
  poses.push(['run',.28,'side'],['jump',.5,'iso'],['fly',.53,'front'],['fold',.5,'iso'])
  const result=await page.evaluate(async({poses,id})=>{
    const canvas=document.querySelector('#model'),sheet=document.createElement('canvas')
    if(document.querySelector('[data-clip=mechanisms]')){
      poses.push(['mechanisms',0,'back'],['mechanisms',.24,'back'],['mechanisms',.5,'back'],['mechanisms',.5,'side'])
    }
    sheet.width=1600;sheet.height=72+452*Math.ceil(poses.length/4)
    const ctx=sheet.getContext('2d')
    ctx.fillStyle='#f0f3f7';ctx.fillRect(0,0,sheet.width,sheet.height)
    ctx.fillStyle='#20232b';ctx.font='bold 24px sans-serif';ctx.fillText(id+'    /    动作检查',24,44)
    ctx.font='18px sans-serif';ctx.fillText('橙色编号标出需目视复核的装甲组合',1240,44)
    const slider=document.querySelector('#motionTime')
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    for(const [i,[name,t,view,pair]] of poses.entries()){
      const button=document.querySelector('[data-clip="'+name+'"]')
      button.click()
      slider.value=Math.round(t*1000)
      slider.dispatchEvent(new Event('input'))
      document.querySelector('[data-view="'+view+'"]').click()
      await frame();await frame()
      const small=document.createElement('canvas')
      small.width=360;small.height=Math.round(360*canvas.height/canvas.width)
      const c=small.getContext('2d')
      c.drawImage(canvas,0,0,small.width,small.height)
      const pixels=c.getImageData(0,0,small.width,small.height).data
      let x0=360,x1=0,y0=small.height,y1=0
      for(let j=0;j<pixels.length;j+=4){
        if(pixels[j+3]<100)continue
        const x=(j/4)%360,y=Math.floor(j/1440)
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
      }
      if(x0>=x1||y0>=y1)throw Error('未绘制动作 '+name)
      const x=12+397*(i%4),y=70+452*Math.floor(i/4)
      ctx.fillStyle='white';ctx.fillRect(x,y,385,438)
      const ratio=canvas.width/360,w=x1-x0+6,h=y1-y0+6,k=Math.min(368/w,356/h)
      ctx.drawImage(canvas,(x0-2)*ratio,(y0-2)*ratio,w*ratio,h*ratio,x+(385-w*k)/2,y+(367-h*k)/2,w*k,h*k)
      ctx.fillStyle='#20232b';ctx.font='bold 18px sans-serif'
      ctx.fillText(button.querySelector('span').firstChild.textContent+'   '+(100*t).toFixed(1)+'%',x+18,y+390)
      ctx.fillStyle=pair?'#c34c14':'#596271';ctx.font='16px monospace'
      ctx.fillText(name+' · '+view+(pair?'    '+pair:''),x+18,y+417)
    }
    return sheet.toDataURL()
  },{poses:poses.slice(0,8),id})
  fs.writeFileSync(path.join(folder,'motion.png'),Buffer.from(result.split(',')[1],'base64'))
}
