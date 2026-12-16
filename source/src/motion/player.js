import {t} from '../../templates/locale.js'
import {clipName,labelFor,localizeMotion} from './labels.js'
import {createRig,restPose,clamp,constrain} from './rig.js'
import {actions,layer,mix} from './library.js'
import {props,touch} from './props.js'
import {effects} from './effects.js'
import {animatedGlb} from './export.js'
import {editor} from './editor.js'
import {course,followTerrain,terrainView} from './terrain.js'
import {driver} from './driver.js'
import {bodyModel,clearArms} from './body.js'
import {balance,servos} from './dynamics.js'
import {poseTools,$,pressed,progress} from './pose-tools.js'

function libraryPanel(clips,choose,change){
  const category=$('category'),list=$('clipList')
  const icons=$('clipIcons').content.querySelectorAll('svg')
  const groups=[...new Set(Object.values(clips).map(c=>c.group))]
  for(const g of groups){
    const count=Object.values(clips).filter(c=>c.group===g).length
    category.add(new Option(labelFor(g)+' · '+count+t(' 组',''),g))
  }
  const buttons=Object.entries(clips).map(([key,c],i)=>{
    const b=document.createElement('button'),name=document.createElement('span'),time=document.createElement('small')
    b.dataset.clip=key
    name.textContent=clipName(key,c)
    time.textContent=c.seconds.toFixed(2)+' s'
    name.append(time)
    b.append(icons[i<5?i:4+groups.indexOf(c.group)].cloneNode(true),name)
    if(i<5){
      const kbd=document.createElement('kbd')
      kbd.textContent=i+1
      b.append(kbd)
    }
    b.onclick=()=>choose(key,true)
    list.append(b)
    return b
  })
  function filter(){
    for(const b of buttons)b.hidden=clips[b.dataset.clip].group!==category.value
    list.scrollTop=0
  }
  category.onchange=filter
  for(const [id,keys] of [['armLayer',['wave','inspect','cheer','reach','handshake','tired']],['headLayer',['look','nod','shake','curious','tired']]]){
    const select=$(id)
    for(const key of keys)select.add(new Option(clipName(key,clips[key]),key))
    select.onchange=change
  }
  return key=>{
    if(clips[key]?.group)category.value=clips[key].group
    filter()
    for(const b of buttons)pressed(b,b.dataset.clip===key)
  }
}

export function motionPlayer(parts,schedule,save,msg,studio){
  localizeMotion()
  const rig=createRig(parts),body=bodyModel(rig),clips=actions(rig)
  const control=driver(clamp((360000/body.mass)**.1,.9,1.13)),servo=servos(body)
  const terrain=terrainView(studio.scene)
  const objects=props(studio.scene,rig,clips)
  const fx=effects(studio.scene,rig,$('sound'))
  let surface,shake=0
  let stability=balance(rig,body)
  let clip='walk',phase=0,playing=false,rate=1,last=0
  let pose=restPose(),blend=null,edited=false,driving=false,heading=0
  const play=$('motionPlay'),time=$('motionTime')
  const tools=poseTools(rig,body,{clank:()=>fx.hit('clank'),read:()=>pose,heading:()=>heading,pause,
    commit(p){pose=p;edited=true;schedule()}
  })
  const highlight=libraryPanel(clips,choose,()=>{
    if(!driving){pose=sample(phase);edited=false}
    schedule()
  })
  const timeline=editor({save,msg,clips,capture:()=>pose,preview:track=>{clips.custom={...track,name:'自编动作'};choose('custom',true)},
    cue(track,progress,retime){
      const keepEdit=retime&&edited&&clip==='custom'
      pause()
      clips.custom=track&&{...track,name:'自编动作'}
      clip=track?'custom':'walk'
      heading=0
      phase=progress
      edited=!track||keepEdit
      if(track&&!keepEdit)pose=track.sample(progress)
      $('showClips').querySelector('span').textContent=track?clipName('custom',clips.custom):t('动作库','Motions')
      highlight('')
    }
  })
  for(const button of $('rates').children)button.onclick=()=>{
    rate=Number(button.dataset.rate)
    for(const b of $('rates').children)pressed(b,b===button)
  }
  function drive(enable){
    if(driving===enable)return
    driving=enable
    document.body.classList.toggle('driving',enable)
    $('showClips').querySelector('span').textContent=enable?t('动作库','Motions'):clipName(clip,clips[clip])
    control.reset()
    surface=null
    terrain(null)
    stability=balance(rig,body)
    highlight(enable?'':clip)
    if(enable){
      timeline.tab(false)
      $('clips').classList.remove('visible')
      $('joints').classList.remove('visible')
      start()
      $('model').focus({preventScroll:true})
    }
  }
  $('drive').onclick=$('touchDrive').onclick=()=>drive(true)
  $('exitDrive').onclick=()=>choose(clip,true)
  $('nudge').onclick=()=>stability.push(stability.state?4:1)
  $('terrain').onchange=()=>$('model').focus({preventScroll:true})
  function pause(){
    if(driving){drive(false);edited=true}
    playing=false
    fx.mute()
    blend=null
    play.removeAttribute('data-playing')
    play.setAttribute('aria-label',t('播放','Play'))
    play.title=t('播放 · 空格','Play · Space')
    schedule()
  }
  function start(transition=true){
    tools.release()
    servo.reset()
    playing=true
    last=0
    blend=transition?{from:pose,heading,duration:0}:null
    edited=false
    play.setAttribute('data-playing','')
    play.setAttribute('aria-label',t('暂停','Pause'))
    play.title=t('暂停 · 空格','Pause · Space')
    schedule()
  }
  play.onclick=()=>playing?pause():start(edited)
  function choose(id,transition){
    drive(false)
    timeline.tab(id==='custom')
    $('clips').classList.remove('visible')
    if(!transition)heading=0
    clip=id
    phase=0
    $('showClips').querySelector('span').textContent=clipName(id,clips[id])
    highlight(id)
    if(!transition)pose=sample(phase)
    start(transition)
  }
  function overlay(base,t){
    const extra=id=>clips[$(id).value]?.sample(t)
    return layer(base,extra('armLayer'),extra('headLayer'))
  }
  function sample(t,contact=true){
    const p=clips[clip].sample(t)
    if(clip!=='custom'){
      overlay(p,t)
      clearArms(rig,body,p)
      if(contact&&!$('armLayer').value)touch(rig,p,clip,t)
    }
    return p
  }
  time.oninput=()=>{
    pause()
    tools.release()
    heading=0
    phase=Number(time.value)/1000
    pose=sample(phase)
    edited=false
  }
  const exportButton=$('saveAnimation')
  exportButton.onclick=async()=>{
    if(driving)return msg(t('请退出驾驶并选择要导出的动作','Exit free drive and select a motion to export.'))
    const id=clip,source=clips[id],custom=id==='custom'
    if(custom&&source.times.length<2)return msg(t('请至少记录两帧','Add at least two frames.'))
    const a=clips[$('armLayer').value],h=clips[$('headLayer').value]
    const track=custom?source:{...source,contact:a?'':id,sample:t=>layer(source.sample(t),a?.sample(t),h?.sample(t))}
    exportButton.disabled=true
    msg(t('正在生成动画模型','Preparing animated model…'))
    try{
      const data=await animatedGlb(track,source.name,custom)
      save(data,'model/gltf-binary',id+'-Animated.glb')
      msg(t('已导出「'+source.name+'」动画','Exported '+clipName(id,source)+' animation.'))
    }catch(e){msg(e.message)}
    finally{exportButton.disabled=false}
  }
  $('restPose').onclick=()=>{
    pause()
    tools.release()
    heading=0
    if(clip!=='custom')phase=0
    pose=restPose()
    edited=true
    tools.update()
  }
  const marker=document.createElement('div')
  marker.className='motion-only joint-marker'
  $('model').after(marker)
  const shadows=rig.feet.map(()=>{
    const el=document.createElement('div')
    el.className='contact motion-only'
    $('model').before(el)
    return el
  })
  function ground(screen,scale,pitch,yaw){
    marker.hidden=playing
    if(!playing){
      const [x,y]=screen(rig.pivots[tools.joint])
      marker.style.transform='translate('+x+'px,'+y+'px)'
    }
    if(driving)control.floor(scale,pitch,yaw)
    rig.feet.forEach((foot,i)=>{
      const [x,y]=screen(foot.center.clone().setY(foot.ground??0))
      const light=1/(1+Math.max(0,foot.height/foot.scale)*.13)
      const angle=yaw-heading-(i===0?.35:-.35)
      Object.assign(shadows[i].style,{
        left:x+'px',top:y+'px',width:scale*foot.scale*(62-14*light)+'px',height:scale*foot.scale*(87-18*light)+'px',
        opacity:pitch>0?light:0,transform:'translate(-50%,-50%) scaleY('+Math.sin(pitch)+') rotate('+angle+'rad)'
      })
    })
  }
  function frame(now,yaw){
    const dt=playing&&last?clamp((now-last)/1000,0,.10):0
    if(playing){
      last=now
      if(driving){
        phase=(phase+dt/4)%1
        pose=overlay(control.sample(stability.fallen?0:dt,yaw),phase)
        heading=control.heading
        const kind=$('terrain').value
        surface=kind==='flat'?null:course(kind,control.motion.z)
        $('track').hidden=!!surface
        followTerrain(rig,pose,heading,surface)
        terrain(surface)
        clearArms(rig,body,pose)
        pose=stability.correct(pose,dt,heading)
        if(stability.state)$('locomotion').textContent=labelFor(stability.state)
      }else{
        phase=(phase+dt*rate/clips[clip].seconds)%1
        // During playback solve the hand contact once, after the servo lag.
        pose=sample(phase,false)
        heading=0
      }
      if(blend){
        blend.duration+=dt
        const t=Math.min(1,blend.duration/.24),weight=t*t*(3-2*t)
        mix(pose,blend.from,1-weight)
        const delta=blend.heading-heading
        heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-weight)
        if(t===1)blend=null
      }
      if(driving||clip!=='custom')servo.track(pose,dt)
      constrain(pose)
    }
    if(!driving&&!edited&&clip==='custom')timeline.follow(phase)
    const interaction=driving||edited||$('armLayer').value?'':clip
    if(playing&&!blend)touch(rig,pose,interaction,phase)
    rig.apply(pose,heading,surface?.floor,phase,driving?4:clips[clip].seconds)
    objects(interaction,phase)
    shake=fx.frame(dt,pose,edited||driving?'':clip,phase,surface?.kind,playing)
    progress(time,phase*1000)
    $('motionStamp').textContent=edited?t('手动','Manual'):(phase*clips[clip].seconds).toFixed(2)+' s'
    tools.update()
    if(playing)schedule()
  }
  function keydown(e){
    if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&!$('timeline').hidden&&!e.target.matches('input[type=text],#takeName')){
      e.preventDefault()
      timeline.travel(!e.shiftKey)
      return
    }
    if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('select,input:not([type=range]),textarea'))return
    if(e.target.closest('#timeline,.pose-tools,#clipTabs,details')&&e.code==='Space')return
    control.keydown(e,()=>drive(true))
    if(e.code==='Space'){
      e.preventDefault()
      if(!e.repeat)(driving?$('leap'):play).click()
    }
    if(driving&&e.code==='KeyB'&&!e.repeat)$('nudge').click()
    if(/^[1-5]$/.test(e.key)&&!e.repeat)choose(Object.keys(clips)[Number(e.key)-1],true)
  }
  function open(animate){
    const params=new URLSearchParams(location.hash.split('?')[1])
    const name=params.get('clip'),t=Number(params.get('t'))
    if(name)$('armLayer').value=$('headLayer').value=''
    choose(Object.hasOwn(clips,name)&&clips[name]?.group?name:'walk',false)
    tools.select('head')
    if(params.has('t')&&Number.isFinite(t)){
      time.value=clamp(t,0,1)*1000
      time.oninput()
    }else if(!animate)pause()
  }
  function close(){
    pause()
    fx.close()
    objects('',0)
    rig.apply(restPose())
  }
  return {frame,ground,grab:tools.grab,keydown,open,pause,close,get shake(){return shake},get playing(){return playing}}
}
