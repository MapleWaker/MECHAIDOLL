import {t} from '../../templates/locale.js'
import spec from '../machine.json' with {type:'json'}
import {capacity,exportSequence,importSequence,sequence} from './sequence.js'
import {bookFormat,compose,exportBook,importBook,readBvh,shelfLimit} from './compose.js'
import {$,pressed,progress} from './pose-tools.js'
import {clamp} from './rig.js'

const easing={linear:[0,0,1,1],ease:[.42,0,.58,1],custom:[.25,.1,.75,.9]}
function curveEditor(change,snapshot){
  const plot=$('curvePlot'),nodes=plot.querySelectorAll('circle'),pick=$('easing')
  let values
  function draw(){
    const [a,b,c,d]=values.map((v,i)=>100*(i%2?1-v:v))
    $('handles').setAttribute('d','M0 100L'+a+' '+b+'M100 0L'+c+' '+d)
    $('curveLine').setAttribute('d','M0 100C'+[a,b,c,d,100,0].join(' '))
    nodes.forEach((n,i)=>{
      n.setAttribute('cx',i?c:a)
      n.setAttribute('cy',i?d:b)
    })
    plot.toggleAttribute('hidden',pick.value==='auto')
  }
  pick.onchange=()=>{
    snapshot()
    values=[...(easing[pick.value]??easing.custom)]
    change(pick.value==='auto'?null:values)
    draw()
  }
  function move(i,x,y){
    for(const [j,v] of [[2*i,x],[2*i+1,y]]){
      const value=i?clamp(v,values[j-2],1):clamp(v,0,values[j+2])
      values[j]=Math.round(value*100)/100
    }
    pick.value='custom'
    change(values)
    draw()
  }
  nodes.forEach((n,i)=>{
    n.onpointerdown=e=>{snapshot();n.setPointerCapture(e.pointerId)}
    n.onpointermove=e=>{
      if(!n.hasPointerCapture(e.pointerId))return
      const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse())
      move(i,pt.x/100,1-pt.y/100)
    }
    n.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return
      e.preventDefault()
      snapshot()
      move(i,values[2*i]+(e.key==='ArrowLeft'?-.02:e.key==='ArrowRight'?.02:0),
        values[2*i+1]+(e.key==='ArrowUp'?.02:e.key==='ArrowDown'?-.02:0))
    }
  })
  return curve=>{
    values=[...(curve??easing.custom)]
    pick.value=curve?Object.keys(easing).find(k=>easing[k].join()===curve.join())??'custom':'auto'
    draw()
  }
}

export function editor({capture,cue,preview,save,msg,clips}){
  const rail=$('frameRail'),duration=$('frameDuration')
  const key='mechaidoll_motion_'+spec.id
  let frames=[],collection=[],selected=-1,track,stored=true
  const undo=[],redo=[]
  const state=()=>({frames:structuredClone(frames),collection:[...collection],selected})
  function snapshot(){
    undo.push(state())
    if(undo.length>50)undo.shift()
    redo.length=0
    historyButtons()
  }
  function historyButtons(){
    $('undoFrame').disabled=!undo.length
    $('redoFrame').disabled=!redo.length
  }
  function travel(back){
    const [from,to]=back?[undo,redo]:[redo,undo]
    if(!from.length)return
    to.push(state())
    ;({frames,collection,selected}=from.pop())
    rebuild(selected)
  }
  $('undoFrame').onclick=()=>travel(true)
  $('redoFrame').onclick=()=>travel(false)
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(exportBook(frames,collection)));stored=true}
    catch{stored=false}
    const drag=matchMedia('(pointer:coarse)').matches?t('滑动看帧，长按拖动排序','Hold and drag to reorder'):t('拖动帧号调整顺序','Drag to reorder')
    $('frameHint').textContent=!stored?t('浏览器未能保存，请备份全部。','Save failed. Back up all motions.'):
      !frames.length?t('暂停动作记一帧，或上方输入动作名称。','Pause to add a frame or type a motion above.'):
      frames.length===1?t('已自动保存。再记一帧即可试播。','Saved. Add another frame to preview.'):t('已自动保存 · ','Saved · ')+drag
  }
  function tab(custom){
    $('timeline').hidden=!custom
    $('libraryPane').hidden=custom
    pressed($('myClips'),custom)
    pressed($('presetsTab'),!custom)
  }
  $('presetsTab').onclick=()=>tab(false)
  $('myClips').onclick=()=>tab(true)
  const showCurve=curveEditor(values=>{
    if(values)frames[selected].curve=[...values]
    else delete frames[selected].curve
    cue(track,track.times[selected],true)
    persist()
  },snapshot)
  function select(i){
    selected=i
    for(const [j,k] of [...rail.children].entries())pressed(k,i===j)
    progress(duration,frames[i]?.ms??800)
    $('durationValue').value=(duration.value/1000).toFixed(1)+' s'
    $('curveTools').hidden=!frames.length
    showCurve(frames[i]?.curve)
  }
  function reorder(from,to){
    if(from===to)return
    snapshot()
    frames.splice(to,0,...frames.splice(from,1))
    rebuild(to)
    rail.children[to].focus({preventScroll:true})
    rail.children[to].scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function frameKey({ms},j){
    const b=document.createElement('button')
    b.textContent=String(j+1).padStart(2,'0')
    b.title=t('第 ','Frame ')+(j+1)+t(' 帧 · ',' · ')+(ms/1000).toFixed(1)+t(' 秒',' s')
    b.style.flexGrow=ms
    let start=null,destination=j,dragged=false,pan=false
    b.onclick=()=>{if(!dragged){select(j);cue(track,track.times[j])}}
    b.onpointerdown=e=>{
      start={x:e.clientX,time:e.timeStamp,scroll:rail.scrollLeft}
      destination=j
      dragged=false
      b.setPointerCapture(e.pointerId)
    }
    b.onpointermove=e=>{
      if(!start||Math.abs(e.clientX-start.x)<5&&!dragged)return
      if(!dragged)pan=e.pointerType==='touch'&&e.timeStamp-start.time<240
      dragged=true
      if(pan){
        rail.scrollLeft=start.scroll+start.x-e.clientX
        return
      }
      const box=rail.getBoundingClientRect()
      rail.scrollLeft+=e.clientX<box.left+12?-12:e.clientX>box.right-12?12:0
      const keys=[...rail.children]
      const k=keys.findIndex(n=>n.getBoundingClientRect().right>=e.clientX)
      destination=k<0?keys.length-1:k
      for(const n of keys)n.classList.toggle('target',n===keys[destination])
    }
    b.onpointercancel=b.onpointerup=e=>{
      if(start===null)return
      start=null
      rail.querySelector('.target')?.classList.remove('target')
      if(e.type==='pointerup'&&dragged&&!pan)reorder(j,destination)
    }
    b.onkeydown=e=>{
      dragged=false
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
      e.preventDefault()
      reorder(j,clamp(j+(e.key==='ArrowRight'?1:-1),0,frames.length-1))
    }
    return b
  }
  function shelf(){
    $('takes').replaceChildren(...collection.map(({name,frames:saved},j)=>{
      const line=document.createElement('div'),load=document.createElement('button'),del=document.createElement('button')
      line.className='shelf-row'
      load.textContent=name
      load.title=t('载入 ','Load ')+name+' · '+saved.length+t(' 帧',saved.length===1?' frame':' frames')
      load.onclick=()=>{
        snapshot()
        frames=structuredClone(saved)
        rebuild(0)
      }
      del.textContent=t('移除','Remove')
      del.setAttribute('aria-label',del.textContent+' '+name)
      del.onclick=()=>{snapshot();collection.splice(j,1);rebuild(selected,true)}
      line.append(load,del)
      return line
    }))
  }
  function rebuild(i,retime=false,initialize=false){
    const n=frames.length
    track=n?sequence(frames):null
    $('frameCount').textContent=String(n).padStart(2,'0')
    $('sequenceLength').textContent=n?track.seconds.toFixed(1)+' s':''
    for(const id of ['frameDuration','replaceFrame','deleteFrame','exportMotion','keepTake','clearTake'])$(id).disabled=!n
    $('playSequence').disabled=n<2
    $('addFrame').disabled=$('captureFrame').disabled=n>=capacity
    rail.replaceChildren(...frames.map(frameKey))
    select(i)
    shelf()
    historyButtons()
    if(!initialize){
      cue(track,n?track.times[i]:0,retime)
      persist()
    }
  }
  function append(incoming){
    if(frames.length+incoming.length>capacity)throw Error(t('最多记录 '+capacity+' 帧，未追加','Nothing added. Limit of '+capacity+' frames.'))
    snapshot()
    const start=frames.length
    frames.push(...incoming)
    rebuild(start)
    msg(t('已追加 '+incoming.length+' 帧','Added '+incoming.length+(incoming.length===1?' frame':' frames')))
  }
  function record(replace){
    snapshot()
    const pose=structuredClone(capture())
    if(replace)frames[selected].pose=pose
    else frames.push({pose,ms:800})
    tab(true)
    rebuild(replace?selected:frames.length-1)
    rail.children[selected]?.scrollIntoView({block:'nearest',inline:'nearest'})
    msg(t('已'+(replace?'更新':'记录')+'第 '+(selected+1)+' 帧',(replace?'Updated':'Added')+' frame '+(selected+1)))
  }
  $('addFrame').onclick=$('captureFrame').onclick=()=>record(false)
  $('replaceFrame').onclick=()=>record(true)
  $('deleteFrame').onclick=()=>{
    snapshot()
    frames.splice(selected,1)
    rebuild(Math.min(selected,frames.length-1))
  }
  $('clearTake').onclick=()=>{snapshot();frames=[];rebuild(-1)}
  $('keepTake').onclick=()=>{
    if(collection.length>=shelfLimit)return msg(t('最多收藏 '+shelfLimit+' 组，请先备份并移除一组','Limit of '+shelfLimit+' motions. Back up and remove one first.'))
    const name=$('takeName').value.trim()||t('动作 ','Motion ')+(collection.length+1)
    snapshot()
    collection.push({name,frames:structuredClone(frames)})
    $('takeName').value=''
    shelf()
    persist()
    msg(t('已收藏「'+name+'」','Saved “'+name+'”'))
  }
  let retiming=false
  duration.oninput=()=>{
    if(!retiming)snapshot()
    retiming=true
    frames[selected].ms=Number(duration.value)
    rebuild(selected,true)
  }
  duration.onchange=()=>{retiming=false}
  $('playSequence').onclick=()=>preview(track)
  const json=(data,file)=>save(JSON.stringify(data,null,2),'application/json',file+'.json')
  $('exportMotion').onclick=()=>json(exportSequence(frames),'Motion')
  $('saveBook').onclick=()=>json(exportBook(frames,collection),'MotionBook')
  $('phrase').onsubmit=e=>{
    e.preventDefault()
    try{append(compose($('words').value,clips));$('words').value=''}
    catch(e){msg(e.message)}
  }
  const file=$('motionFile')
  $('importMotion').onclick=()=>file.click()
  file.onchange=async()=>{
    const input=file.files[0]
    file.value=''
    if(!input)return
    try{
      if(input.size>4*1024*1024)throw Error(t('动作文件不能超过 4 MB','Motion files must be 4 MB or smaller.'))
      const text=await input.text()
      if(/\.bvh$/i.test(input.name))return append(readBvh(text))
      const data=JSON.parse(text)
      if(data?.format===bookFormat){
        const incoming=importBook(data)
        snapshot()
        ;({frames,collection}=incoming)
        rebuild(frames.length?0:-1)
        msg(t('已载入收藏与草稿，可撤销','Loaded saved motions and draft. You can undo this.'))
      }else append(importSequence(data))
    }catch(e){msg(e instanceof SyntaxError?t('请选择有效的动作 JSON','Choose a valid motion JSON file.'):e.message)}
  }
  try{
    const saved=localStorage.getItem(key)
    if(saved)({frames,collection}=importBook(JSON.parse(saved)))
    if(frames.length)$('frameHint').textContent=t('已恢复本机草稿','Draft restored')
  }catch{$('frameHint').textContent=t('未能恢复草稿，可手动载入备份。','Could not restore draft. Import a backup instead.')}
  rebuild(frames.length?0:-1,false,true)
  return {tab,travel,follow(t){
    const i=track?.at(t)
    if(i!==undefined&&i!==selected)select(i)
  }}
}
