import {viewer} from './viewer.js'
import {markup,icon} from './interface.js'
import {Assembly,approach,fitText,stageNames,trialProgress} from './sequence.js'
import {camSection,camState,skirtFor,onset} from './cam.js'
import {hinge,sampleRate} from './gravity.js'
import {allowances} from './clearance.js'
import {balance} from './balance.js'
import {gesture,jointAngles,fitting} from './kinematics.js'
import {materials} from '../src/materials.js'
import {palette,substrate} from './palette.js'
import {model,table,single,download} from './export.js'
import css from './lab.css'

const names={
  B01:'颈部回转',D01:'腰部回转',B06:'动力舱检修盖',
  D05:'左前裙',D08:'右前裙',D07:'左侧裙',D10:'右侧裙',D06:'左后裙',D09:'右后裙',
  'E01.U':'左肩前摆','F01.U':'右肩前摆',E07:'左肘屈伸',F07:'右肘屈伸',E11:'左腕翻转',F11:'右腕翻转',
  'G02.T':'左髋抬腿','H02.T':'右髋抬腿',G02:'左膝屈伸',H02:'右膝屈伸',G07:'左踝俯仰',H07:'右踝俯仰'
}
const dims=p=>p.metric.size.map(v=>Number(v.toFixed(2))).join(' × ')+' mm'
const fmt=(x,n=2)=>Number(x.toFixed(n))
const prop=(k,v)=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>'
const slider=(el,value)=>{
  el.value=value
  el.style.setProperty('--value',(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))*100+'%')
}
const toggle=(button,value)=>button.setAttribute('aria-pressed',String(value))
const prefersReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches

export function openAssembly(pkg){
  const style=document.createElement('style')
  style.textContent=css
  document.head.append(style)
  document.title='红隼 R03 · 实体装配实验 | MECHAIDOLL'
  const brand=document.querySelector('.brand').outerHTML
  const lab=document.createElement('div')
  lab.id='r03'
  document.body.replaceChildren(lab)
  lab.innerHTML=markup(brand,pkg)
  const $=id=>lab.querySelector('#r-'+id),all=q=>[...lab.querySelectorAll(q)]
  const {parts,count,rest,sweep,seats}=pkg,N=parts.length
  const assembly=new Assembly(parts),index=assembly.index,complete=assembly.prefix(N)
  const trial=trialProgress(parts)
  const pressure=new Map()
  const axes=new Map(parts.filter(p=>p.joint).map(p=>[p.id,hinge(parts,p.id)]))
  const history=[],future=[],expanded=new Set(['E'])
  const state=p=>assembly.installed.has(p.id)?'in':assembly.blockers(p.id).length?'locked':'ready'
  let selected=index.get('E06'),mode='assemble',scope='all',query='',clip=false
  let slide=.67,drag=null,angle=0,pose={},toastTimer,tween=0,playing='',candidate=false
  let savedSelected=selected,showMass=false,showSites=false,removed=null
  const view=viewer(lab,parts,{pick,drag:dragged})
  function toast(s){
    $('toast').textContent=s;clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>$('toast').textContent='',2300)
  }
  function link(id){
    return '<button data-pick="'+id+'">'+id+'</button>'
  }
  function setSheet(key){
    for(const k of ['left','right'])$(k).classList.toggle('open',key===k)
    $('shade').hidden=!key
  }
  function tree(reveal=false){
    const root=$('tree'),pos=root.scrollTop
    let content=''
    const exercise=mode==='exercise'
    const found=parts.filter(p=>(exercise?p.joint:scope==='all'||p.kind===scope)&&
      (p.id+p.name+(names[p.id]||'')+p.seat).toLowerCase().includes(query))
    for(const group of ['A','B','C','D','E','F','G','H']){
      const subset=found.filter(p=>p.id.startsWith(group))
      if(!subset.length)continue
      subset.sort((a,b)=>a.id.localeCompare(b.id,'en'))
      const n=subset.filter(p=>assembly.installed.has(p.id)).length
      const open=Boolean(query)||expanded.has(group)
      content+='<button class="r-module" data-group="'+group+'" aria-expanded="'+open+'">'+icon('chevron-right')+stageNames[group]+'<small>'+(exercise?'':n+' / ')+subset.length+'</small></button>'
      if(!open)continue
      content+=subset.map(p=>'<button class="r-entry" data-entry="'+p.id+'" data-state="'+state(p)+'" aria-current="'+(p===selected)+'"><code>'+p.id+'</code><span>'+(exercise?names[p.id]:p.name)+'</span>'+(exercise?'':'<i></i>')+'</button>').join('')
    }
    root.innerHTML=content||'<p class="r-empty">没有匹配的'+(exercise?'关节':'零件')+'</p>'
    root.scrollTop=pos
    const active=root.querySelector('[aria-current=true]')
    if(reveal&&active){
      const r=root.getBoundingClientRect(),b=active.getBoundingClientRect()
      if(b.top<r.top||b.bottom>r.bottom)root.scrollTop+=b.top-r.top-r.height*.4
    }
    $('total').textContent=exercise?axes.size+' 轴':assembly.installed.size+' / '+N
    toggleFilters()
  }
  function toggleFilters(){
    all('[data-filter]').forEach(b=>toggle(b,scope===b.dataset.filter))
    lab.querySelector('.r-filters').hidden=mode==='exercise'
    lab.querySelector('.r-legend').hidden=mode==='exercise'
  }
  function syncList(){
    for(const el of all('[data-entry]')){
      const p=index.get(el.dataset.entry)
      el.dataset.state=state(p)
      el.setAttribute('aria-current',selected===p)
    }
    for(const el of all('[data-group]')){
      const ps=parts.filter(p=>p.id[0]===el.dataset.group&&(scope==='all'||p.kind===scope)&&(p.id+p.name+(names[p.id]||'')+p.seat).toLowerCase().includes(query))
      el.querySelector('small').textContent=ps.filter(p=>assembly.installed.has(p.id)).length+' / '+ps.length
    }
    $('total').textContent=assembly.installed.size+' / '+N
  }
  function draw(fast=false,reset=false,t){
    const inspection=mode==='inspect'
    const eligible=mode==='assemble'&&candidate&&state(selected)==='ready'
    const offset=t??(inspection?slide:eligible?drag??1:0)
    const targets=mode==='assemble'&&showSites&&!playing&&!eligible?parts.filter(p=>state(p)==='ready'):[]
    const sample=mode==='assemble'&&!playing&&assembly.installed.size===trial.installed.length&&trial.installed.every(id=>assembly.installed.has(id))&&trial.installed.includes(selected.id)
    view.set({mode,sample,targets,part:selected,installed:mode==='exercise'?complete:assembly.installed,pose,t:offset,guide:inspection||eligible||t!==undefined,fast,reset,clip})
  }
  const preload=()=>pressure.get(selected.id)||0
  const hipFor=id=>({D05:'G02.T',D08:'H02.T',G01:'G02.T',H01:'H02.T','D05.P':'G02.T','D08.P':'H02.T'})[id]
  function stats(){
    if(mode!=='exercise')return
    const b=balance(parts,pkg.feet,pose)
    $('stat-tip').textContent=b.tip===null?'点线支承':b.tip>0?fmt(b.tip,1)+' mm':'越界 '+fmt(-b.tip,1)+' mm'
    const follower=skirtFor(selected.id)
    const single=Object.keys(pose).length<=(follower?2:1)
    const moment=axes.get(selected.id).torque(angle,pose[follower])
    $('torque').textContent=single?fmt(moment,3)+' N·mm':'联动中'
    if(selected.joint.brake){
      const force=preload(),physics=axes.get(selected.id)
      const nominal=physics.capacity(force)
      const needed=Math.abs(moment)/physics.capacity(1)
      const brake=selected.joint.brake
      slider($('preload'),force)
      $('force').textContent=force.toFixed(1)+' N'
      $('friction').textContent=!single?'联动演示由工装驱动':
        '静止所需约 '+needed.toFixed(2)+' N / 面'
      $('capacity').textContent='双垫 · μ = '+brake.mu+' · 阻力矩 '+nominal.toFixed(2)+' N·mm'
    }
    $('load').hidden=!showMass&&!clip
    if(follower){
      const state=camState(selected.id,angle,pose[follower]||0)
      const status=state.engaged?'滑靴接触':'间隔 '+fmt(state.gap,3)+' mm'
      const panel=follower+'　'+fmt(state.panel,2)+'°'
      $('panel-angle').textContent=panel+'　'+status
      if(clip){
        $('load').textContent='前裙 '+panel+'　·　'+status
        $('load').classList.remove('warn')
      }
    }
    if(showMass&&!clip){
      $('load').textContent='重心投影　'+(b.tip===null?'点线支承':b.tip>0?'距边界 '+fmt(b.tip,1)+' mm':'越界 '+fmt(-b.tip,1)+' mm')
      $('load').classList.toggle('warn',!(b.tip>0))
    }
    view.support(showMass&&!clip?b:null)
    $('stat-xz').textContent=[b.centre[0],b.centre[2]].map(x=>fmt(x,1)).join(' / ')+' mm'
  }
  function panel(){
    const p=selected,exercise=mode==='exercise',inspect=mode==='inspect',status=state(p)
    const [finish,color]=palette[p.finish]
    const action=$('action'),mobile=$('mobile-act')
    $('refit').hidden=Boolean(playing)||mode!=='assemble'||removed?.id!==p.id||removed.items.some(q=>assembly.installed.has(q.id))
    if(!$('refit').hidden)$('refit').textContent='连同拆下的零件装回 · '+removed.items.length+' 件'
    $('name').textContent=exercise?names[p.id]:p.name
    $('code').textContent=p.id
    $('status').textContent=exercise?'试动预览':inspect?'接口预览':{in:'已装入',ready:'可装入',locked:'待前置件'}[status]
    $('status').dataset.state=exercise||inspect?'ready':status
    $('picked').innerHTML='<code>'+p.id+'</code><span>'+(exercise?names[p.id]:p.name)+'</span>'+icon('chevron-up')
    const parent=p.parent?index.get(p.parent):null
    const friction=exercise&&Boolean(p.joint.brake)
    lab.querySelector('.r-thumb').hidden=friction
    $('brake').hidden=!friction
    $('follow').hidden=exercise||!hipFor(p.id)
    let details=friction?'':'<p>'+p.use+'。</p>'
    let top='',message='',label='',glyph='plus',short=''
    if(exercise){
      const j=p.joint,physics=axes.get(p.id)
      details+='<dl>'+prop('转轴所在',p.name)+prop('行程',j.min+'° 至 '+j.max+'°')+prop('轴心坐标',j.at.map(v=>fmt(v)).join(' / ')+' mm')+
        (skirtFor(p.id)?prop('前裙随动','<b id="r-panel-angle"></b>'):'')+
        prop('随动质量',fmt(physics.mass)+' g')+prop('重力矩','<b id="r-torque"></b>')+
        prop('重心 X / Z','<b id="r-stat-xz"></b>')+prop('静态余量','<b id="r-stat-tip"></b>')+'</dl>'
      top=playing==='release'?'重力试验 · 1/8 倍速':friction?'双面摩擦垫 · 工装固定胸梁':'整机试动'
      message=j.catch?'闭合时两道止挡贴住盖板，磁吸按理想锁定处理。点「解锁」观察自重翻开，归零后重新吸合。':skirtFor(p.id)?'抬至约 '+fmt(onset())+'° 后，大腿甲的滑靴顶开前裙。打开剖面，松手看前裙自行回落。':
        physics.vertical?'轴线与重力平行，松手不会自行回转。':friction?'选定角度后调节压紧力，再点松手。压紧力设为零可观察无干摩擦的回落。':'调角度后松手，观察自重下的转动。按黏性阻尼估算，其他轴固定。'
      label=playing==='demo'?'暂停联动':'联动演示';glyph=playing==='demo'?'pause':'play';short=label
    }else{
      details+='<dl>'+prop('承接件',parent?'<button data-pick="'+parent.id+'">'+parent.id+' '+parent.name+icon('chevron-right')+'</button>':'装配基准')+
        prop('连接',p.fit)+prop('基材与表面','<i style="background:'+color+'"></i>'+substrate(p.finish)+' · '+(finish==='glass'?'光学抛光':materials[finish].name))+prop('外形尺寸','<span id="r-size">'+dims(p)+'</span>')+'</dl>'
      top=inspect?fitText(p):p.seat
      message=approach(p)+(p.guide&&p.parent?p.guide:'')
      if(p.sites[0]?.type==='key'&&inspect){
        const area=p.sites.reduce((sum,s)=>sum+s.landMM2,0)
        details=details.replace('</dl>',prop('台肩贴合',p.sites.length+' 处共 '+fmt(area,3)+' mm²')+'</dl>')
        message+=' 榫端与孔底预埋磁吸件，留隙 '+fmt(p.sites[0].end)+' mm。贴合面积按就位后的台肩平面计算。'
      }
      if(inspect){
        const pin=p.sites.find(s=>s.pin)?.pin
        if(p.joint?.brake)message+=' 叉耳内侧两片环垫分别贴住轴眼端面，负责保持角度。'
        if(pin)details=details.replace('</dl>',prop('配对轴销',link(pin))+'</dl>')
        label='返回组装台';glyph='arrow-left';short='返回组装'
      }else{
        const route=assembly.supportedRoute(p.id)
        const installing=status!=='in'
        const op=installing?'装入':'取下'
        const blockers=route.at(-1)===p?route.slice(0,-1):route
        glyph=installing?'arrow-down-to-line':'arrow-up-from-line'
        short=route.length>1?op+' '+route.length+' 件':op+p.id
        label=route.length>1?'依序'+op+' '+route.length+' 件':op+' '+p.id
        $('reasons').innerHTML=blockers.length?
          (route.at(-1)===p?'需先'+op+' ':'装配顺序 ')+blockers.slice(0,6).map(q=>link(q.id)).join(' → ')+(blockers.length>6?' 等 '+blockers.length+' 件':''):
          installing?candidate?'沿引导线拖动，或点下方按钮装入。':'点选清单中的编号可拖动试装。':p.parent?'可沿原路径单独取下。':'主架固定在工装上。'
        if(!p.parent){label='选择下一件';short='下一件';glyph='arrow-right'}
      }
    }
    if(mode!=='assemble')$('reasons').textContent=inspect?'局部试合不影响组装台进度。':'联动演示使用整机。'
    $('description').innerHTML=details+'<div class="r-note"><strong>'+top+'</strong>'+message+'</div>'
    action.innerHTML=icon(glyph)+label
    mobile.textContent=short
    if(p===parts[0]&&mode==='assemble')action.disabled=mobile.disabled=!assembly.next()
    else action.disabled=mobile.disabled=false
    stats()
  }
  function dock(){
    $('section-key').hidden=!clip
    lab.querySelector('.r-mark').hidden=!$('section-key').hidden
    if(!$('section-key').hidden){
      const cam=mode==='exercise'&&camSection(selected.id)
      $('section-key').innerHTML=cam?'<span class="shell">'+cam.panel+' 前裙</span><span class="pad">'+cam.pad+' 大腿甲</span><span>骨架</span>':[...fitting(selected,index).ids].map(id=>{
        const style=id.endsWith('.P')?'steel':id===selected.id?'shell':'carrier'
        return '<span class="'+style+'">'+id+'</span>'
      }).join('')
      if(!cam&&selected.joint?.brake)$('section-key').innerHTML+='<span class="pad">摩擦垫</span>'
    }
    if(mode!=='exercise'){$('load').hidden=true;view.support(null)}
    for(const m of ['assemble','inspect','exercise'])$(m==='assemble'?'assembly':m).hidden=mode!==m
    for(const b of all('[data-mode]'))toggle(b,b.dataset.mode===mode)
    if(mode==='assemble'){
      const n=assembly.installed.size
      for(const b of all('[data-preset]')){
        const v=b.dataset.preset
        toggle(b,v==='all'?n===N:v==='frame'?n===count&&parts.slice(0,count).every(p=>assembly.installed.has(p.id)):n===1)
      }
      $('sites').disabled=n===N
      toggle($('sites'),showSites&&n!==N&&!(candidate&&state(selected)==='ready'))
      $('play').innerHTML=icon(playing?'pause':'play')
      $('play').title=playing?'暂停装配':n===N?'从头播放装配':'继续播放装配'
      $('counter').textContent=n+' / '+N
      $('prev').disabled=n===1
      $('next').disabled=n===N
      $('undo').disabled=!history.length;$('redo').disabled=!future.length
      slider($('range'),n)
    }else if(mode==='inspect'){
      toggle($('section'),clip)
      $('insert').innerHTML=icon(playing?'pause':'move-horizontal')+(playing?'暂停':slide>.01?'试合':'抽出')
      $('insert').disabled=!selected.parent
      $('travel').disabled=!selected.parent
      updateTravel()
    }else{
      $('axis-title').textContent=selected.id+' · '+names[selected.id]
      const j=selected.joint
      $('release').hidden=axes.get(selected.id).vertical
      $('release').textContent=playing==='release'?'暂停':'松手'
      $('cam').hidden=!skirtFor(selected.id)
      toggle($('cam'),clip)
      toggle($('weight'),showMass&&!clip)
      $('angle').min=j.min;$('angle').max=j.max
      $('low').textContent=j.min+'°';$('high').textContent=j.max+'°'
      $('cycle').innerHTML=icon(playing==='joint'?'pause':'repeat')+(playing==='joint'?'暂停':'往复')
      updateAngle()
    }
    const loose=assembly.loose()
    $('fixture').hidden=mode!=='assemble'||!loose||Boolean(playing)
    if(loose)$('fixture').textContent='工装暂托 '+loose.id+' · 安装 '+loose.sites.find(s=>s.pin).pin
    $('progress').hidden=mode!=='assemble'||!playing
    if(!$('progress').hidden)$('progress').textContent=selected.id+'  '+selected.name
    $('find').disabled=mode==='assemble'&&state(selected)==='locked'
  }
  function updateTravel(){
    slider($('travel'),Math.round((1-slide)*100))
    const p=selected
    const {item,distance}=fitting(p,index).at(slide)
    $('fit-title').textContent=item.id+' · '+item.fit
    $('gap').textContent=slide&&p.parent?fmt(distance,1)+' mm':'已就位'
  }
  function updateAngle(){
    slider($('angle'),angle)
    $('deg').textContent=fmt(angle,1)+'°'
    if(selected.joint.catch&&playing!=='release')$('release').textContent=angle===0?'解锁':'松手'
    stats()
  }
  function refresh({reveal=false,reset=false}={}){
    panel();dock();tree(reveal);draw(false,reset)
  }
  function stop(){
    cancelAnimationFrame(tween)
    tween=0;playing='';drag=null
    $('progress').hidden=true
  }
  function pick(id){
    let p=index.get(id)
    if(!p)return
    if(mode==='exercise'&&!p.joint){
      while(p&&!p.joint)p=index.get(p.parent)
      if(!p){toast('请选择清单中的活动关节');return}
    }
    stop()
    toast('')
    selected=p;slide=p.parent ? .68 : 0;candidate=true
    clip=false;angle=0;pose={}
    if(mode==='assemble')savedSelected=p
    if(query||scope!=='all'&&scope!==p.kind){query='';$('query').value='';scope='all'}
    expanded.add(p.id[0])
    $('info').scrollTop=0
    refresh({reveal:true})
    if(mode==='assemble'&&state(p)==='locked')toast('需先装入 '+assembly.blockers(p.id).join('、'))
  }
  function change(next){
    if(mode===next)return
    toast('')
    stop()
    if(mode==='assemble')savedSelected=selected
    if(next==='exercise'){
      let pivot=selected
      while(pivot&&!pivot.joint)pivot=index.get(pivot.parent)
      selected=pivot||index.get('E07')
    }
    if(mode==='exercise'&&next==='assemble')selected=savedSelected
    mode=next
    clip=false;angle=0;pose={};slide=selected.parent ? .68 : 0
    query='';$('query').value='';scope='all'
    expanded.clear();expanded.add(selected.id[0])
    if(mode==='exercise')for(const key of Object.keys(stageNames))expanded.add(key)
    setSheet(null)
    refresh({reveal:true,reset:true})
  }
  function snapshot(){return {items:[...assembly.installed],id:selected.id}}
  function remember(){
    removed=null
    const prior=snapshot()
    if(!history.length||history.at(-1).items.join()!==prior.items.join())history.push(prior)
    if(history.length>140)history.shift()
    future.length=0
  }
  function undo(from,to){
    if(!from.length)return
    stop()
    removed=null
    to.push(snapshot())
    const snap=from.pop()
    assembly.restore(snap.items)
    pick(snap.id)
  }
  function prefix(n){
    stop()
    candidate=false
    assembly.installed=assembly.prefix(n)
    selected=assembly.next()??index.get('E06')
    expanded.add(selected.id[0])
    refresh({reveal:true})
  }
  function preset(n){
    remember()
    scope='all';query='';$('query').value=''
    showSites=n===count
    prefix(n);view.fit()
  }
  function animate(length,tick,end){
    let start
    function frame(ts){
      start??=ts
      const t=length?Math.min(1,(ts-start)/length):1
      tick(t)
      if(t<1)tween=requestAnimationFrame(frame)
      else{tween=0;end?.()}
    }
    tween=requestAnimationFrame(frame)
  }
  function run(queue,install,autoplay=false){
    stop()
    if(!queue.length)return
    playing=autoplay?'auto':'step'
    function next(){
      const p=queue.shift()
      if(!p){
        stop()
        if(autoplay&&assembly.installed.size===N)toast('119 件已全部就位')
        expanded.add(selected.id[0])
        refresh({reveal:true})
        return
      }
      selected=p;candidate=false
      expanded.add(p.id[0])
      panel();dock()
      if(lab.querySelector('[data-entry="'+p.id+'"]'))syncList()
      else tree(true)
      const duration=autoplay?415:queue.length>4?258:620
      animate(prefersReduced()&&!autoplay?0:duration,t=>{
        const f=t*t*(3-2*t)
        draw(true,false,install?1-f:f)
      },()=>{
        assembly.move(p,install)
        next()
      })
    }
    next()
  }
  function step(install){
    stop()
    const p=assembly.next(install)
    if(p){remember();run([p],install)}
  }
  function play(){
    if(playing){stop();refresh();return}
    remember()
    if(!assembly.next())prefix(1)
    run(parts.filter(p=>!assembly.installed.has(p.id)),true,true)
  }
  function action(){
    setSheet(null)
    if(mode==='exercise')return exercise(true)
    if(mode==='inspect')return change('assemble')
    stop()
    if(!selected.parent){const p=assembly.next();if(p)pick(p.id);return}
    const install=!assembly.installed.has(selected.id)
    const route=assembly.supportedRoute(selected.id)
    remember()
    if(!install&&route.length>1)removed={id:selected.id,items:route.slice().reverse()}
    run(route,install)
  }
  function dragged(t,end){
    if(playing)return
    if(mode==='inspect'){
      slide=t
      if(end&&t<.09)slide=0
      updateTravel();draw(!end)
    }else if(mode==='assemble'&&state(selected)==='ready'){
      drag=t
      if(end){
        if(drag<.13){
          remember();assembly.move(selected,true)
          toast(selected.id+' 已就位')
        }
        drag=null;refresh()
      }else draw(true)
    }
  }
  function insert(){
    if(playing){stop();dock();return}
    const from=slide,to=slide>.01?0:1
    playing='fit';dock()
    animate(prefersReduced()?0:selected.sites[0]?.pin?2300:1360,t=>{
      slide=from+(to-from)*(t*t*(3-2*t))
      updateTravel();draw(true)
    },()=>{stop();dock();draw()})
  }
  function exercise(demo){
    const type=demo?'demo':'joint'
    if(playing===type){stop();panel();dock();draw();return}
    stop()
    const {min,max}=selected.joint
    playing=type
    if(demo)clip=false
    panel();dock()
    animate(demo?5850:3650,t=>{
      if(demo){
        pose=gesture(t);angle=pose[selected.id]||0
      }else{
        const c=Math.sin(Math.PI*2*t)
        angle=min<0?(c<0?-min:max)*c:max*Math.sin(t*Math.PI)**2
        pose=jointAngles(selected.id,angle)
      }
      updateAngle();draw(true)
    },()=>{stop();pose={};angle=0;refresh()})
  }
  function release(){
    if(playing==='release'){stop();refresh();return}
    stop()
    const physics=axes.get(selected.id)
    const apron=skirtFor(selected.id)
    const series=physics.trace(angle,{panel:pose[apron],preload:preload(),unlatched:true})
    let end=series.length-1
    const settled=(a,b)=>Math.abs(a.angle-b.angle)<.004&&(!apron||Math.abs(a.panel-b.panel)<.004)
    while(end>0&&settled(series[end-1],series.at(-1)))end--
    pose=jointAngles(selected.id,angle,series[0].panel)
    if(!end){refresh();toast(preload()>0&&physics.capacity(preload())>=Math.abs(physics.torque(angle))?'当前压紧力能保持姿态。调低后再松手。':'关节已停稳，请先拖动角度');return}
    playing='release';panel();dock()
    animate(end*8000/sampleRate,t=>{
      const frame=t===1?series.at(-1):series[Math.round(t*end)]
      angle=frame.angle
      pose=jointAngles(selected.id,angle,frame.panel)
      updateAngle();draw(true)
    },()=>{stop();refresh()})
  }
  function tolerance(){
    const el=$('deviation')
    slider(el,el.value)
    const estimate=allowances(parts,Number(el.value))
    const {bottom,failed,ids,sections}=estimate
    $('assumed').textContent=Number(el.value).toFixed(3)+' mm'
    $('sensitivity').classList.toggle('warn',failed.length>0)
    $('sensitivity').innerHTML='<div>最小剩余间隙 <b>'+bottom.remaining.toFixed(3)+' mm</b>　'+link(bottom.id)+'</div>'+
      (failed.length?failed.length+' / '+sections.length+' 处间隙耗尽　'+ids.slice(0,5).map(link).join(' ')+(ids.length>5?' 等 '+ids.length+' 件':''):sections.length+' 处受检间隙均为正')
  }
  function report(){
    if(playing){stop();refresh()}
    const axis=parts.filter(p=>p.joint).length
    const cam=sweep.followers[0]
    $('report-body').innerHTML='<p>红隼 R03　·　'+pkg.size.join(' × ')+' mm</p><dl>'+
      prop('封闭实体',N+' 件 / 96 组')+prop('骨架与外装',count+' + '+(N-count)+' 件')+
      prop('装配态体积干涉','0 对')+prop('路径阻挡关系',pkg.pairs+' 对，已纳入顺序')+
      prop('截面复核',seats.keys+' 个榫位 · '+seats.pins+' 组销孔')+
      prop('其他接口',seats.bushings+' 个轴套 · '+seats.grips+' 个衬圈 · '+seats.rails+' 条滑轨 · '+seats.flanges+' 个法兰 · '+seats.caps+' 个轴帽')+
      prop('双面摩擦垫',parts.filter(p=>p.joint?.brake).length+' 轴 · 压紧力可调')+
      prop('试动采样',axis+' 轴 / '+sweep.samples+' 个姿态')+
      prop('双侧前裙接触',sweep.followers.reduce((n,c)=>n+c.samples,0)+' 次复核')+
      prop('抬腿 '+cam.max+'°','前裙 '+fmt(cam.open)+'° · 膝甲间隙 '+fmt(cam.kneeGap,3)+' mm')+
      prop('名义质量',fmt(rest.mass,1)+' g')+prop('站姿重心投影余量',fmt(rest.tip)+' mm')+
      '</dl><button id="r-trial">载入上臂与前裙试合组 · '+trial.installed.length+' 件</button><div class="r-sim"><label for="r-deviation">配合试算　单面偏差 <output id="r-assumed"></output></label>'+
      '<input type="range" id="r-deviation" min="0" max="0.1" step="0.005" value="0.02"><div id="r-sensitivity"></div>'+
      '<small>假设两侧配合面等量挤占间隙。按定位榫侧隙、销孔与轴套径向间隙、滑轨与法兰侧隙及六角平面核算。排除止推面与弹性衬圈的设计接触。点击编号查看剖面。</small></div>'+
      '<p>装入与退出沿相同的路径。检测平移时的三角面遮挡与装配态实体交叠。关节逐轴和联动分段取样，未覆盖任意组合姿态。</p>'+
      '<p>重心与转动惯量按封闭体积和主材料密度估算。松手时固定胸梁，施加重力、黏性阻尼、可调干摩擦和非弹性限位，不计地面反力。磁吸、衬圈、垫片压紧力、摩擦、变形与强度仍需试制验证。</p>'+
      '<small>© 2026 vv4k3r · KX-07 KESTREL · R03 装配改稿 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></small>'
    $('trial').onclick=()=>{
      $('report').close()
      change('assemble');remember();showSites=false
      assembly.load(trial);pick('E06')
      toast('已载入试合组，可撤销或继续装成整机')
    }
    $('deviation').oninput=tolerance
    tolerance()
    $('report').showModal()
    $('report').scrollTop=0
  }
  async function save(type){
    closeMenu()
    try{
      if(type==='load')$('file').click()
      if(type==='json')download('进度.json',JSON.stringify(assembly.export(),null,2),'application/json')
      if(type==='glb')download('完整模型.glb',await model(parts,view.meshes),'model/gltf-binary')
      if(type==='csv')download('装配表.csv',table(parts),'text/csv;charset=utf-8')
      if(type==='stl')download(selected.id+'.stl',single(view.meshes.get(selected.id)),'model/stl')
    }catch(e){toast('导出失败，请重新尝试');console.error(e)}
  }
  $('file').onchange=async()=>{
    const f=$('file').files[0]
    if(!f)return
    try{
      if(f.size>65536)throw Error('试装文件过大')
      const data=JSON.parse(await f.text())
      const copy=new Assembly(parts)
      copy.load(data)
      stop();change('assemble');remember()
      assembly.load(data)
      pick(assembly.next()?.id??'E06')
      toast('试装进度已载入')
    }catch{toast('试装文件无效或缺少前置件，进度未变。')}
    finally{$('file').value=''}
  }
  function closeMenu(){$('menu').hidden=true;$('export').setAttribute('aria-expanded','false')}
  function click(id,fn){$(id).onclick=fn}
  click('export',()=>{$('menu').hidden=!$('menu').hidden;$('export').setAttribute('aria-expanded',String(!$('menu').hidden))})
  click('sites',()=>{
    if(candidate&&state(selected)==='ready')showSites=true
    else showSites=!showSites
    stop();candidate=false;refresh()
    if(showSites)toast('点橙色安装位取件，转动机体查看背面')
  })
  click('fixture',()=>{
    const pin=assembly.loose()?.sites.find(s=>s.pin)?.pin
    if(pin){pick(pin);action()}
  })
  click('refit',()=>{
    if(!removed)return
    const {items}=removed
    setSheet(null)
    remember()
    run(items,true)
  })
  click('check',report)
  click('play',play)
  click('prev',()=>step(false));click('next',()=>step(true))
  click('undo',()=>undo(history,future));click('redo',()=>undo(future,history))
  click('action',action);click('mobile-act',action)
  click('find',()=>{
    if(mode==='assemble'&&state(selected)==='ready'){candidate=true;refresh()}
    view.detailZoom()
  })
  click('in',()=>view.magnify(1.25));click('out',()=>view.magnify(.8));click('flip',()=>view.flip())
  click('shade',()=>setSheet(null))
  click('section',()=>{clip=!clip;dock();draw()})
  click('insert',insert)
  click('cycle',()=>exercise(false))
  click('release',release)
  click('weight',()=>{showMass=clip||!showMass;clip=false;dock();draw()})
  click('cam',()=>{clip=!clip;dock();draw()})
  click('follow',()=>{
    const hip=hipFor(selected.id)
    if(!hip)return
    change('exercise');pick(hip)
    clip=true
    angle=selected.joint.max
    pose=jointAngles(hip,angle)
    setSheet(null);refresh({reveal:true,reset:true})
  })
  $('preload').oninput=e=>{
    stop();toast('')
    pressure.set(selected.id,+e.target.value)
    panel();dock();draw()
  }
  click('neutral',()=>{stop();angle=0;pose={};refresh()})
  let scrubbing=false
  $('range').oninput=e=>{
    if(!scrubbing)remember()
    scrubbing=true;prefix(+e.target.value)
  }
  $('range').onchange=()=>{scrubbing=false}
  $('angle').oninput=e=>{stop();angle=+e.target.value;pose=jointAngles(selected.id,angle);panel();dock();draw(true)}
  $('travel').oninput=e=>{stop();slide=1-e.target.value/100;dock();draw(true)}
  $('query').oninput=e=>{query=e.target.value.trim().toLowerCase();tree()}
  lab.addEventListener('click',e=>{
    if(!e.target.closest('#r-export,#r-menu'))closeMenu()
    const b=e.target.closest('button')
    if(!b)return
    const d=b.dataset
    if(d.mode)change(d.mode)
    if(d.view)view.fit(d.view)
    if(d.save)save(d.save)
    if(d.preset)preset({start:1,frame:count,all:N}[d.preset])
    if(d.filter){scope=d.filter;tree(true)}
    if(d.group){expanded.has(d.group)?expanded.delete(d.group):expanded.add(d.group);tree()}
    if(d.entry){pick(d.entry);setSheet(null)}
    if(d.pick){
      if($('report').open){
        $('report').close()
        change('inspect');pick(d.pick)
        clip=true;slide=0;refresh()
      }else pick(d.pick)
    }
    if(d.sheet){setSheet(d.sheet);if(d.sheet==='left')tree(true)}
    if(b.classList.contains('r-close'))setSheet(null)
  })
  document.addEventListener('keydown',e=>{
    if($('report').open||e.target.matches('input'))return
    if(e.key==='Escape'){
      closeMenu();setSheet(null);stop();candidate=false;refresh()
    }
    if(e.key==='0')view.fit()
    if(mode==='assemble'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
      e.preventDefault()
      if(e.shiftKey)undo(future,history);else undo(history,future)
    }
    if(e.code==='Space'&&!e.target.closest('button,a')){
      e.preventDefault()
      if(mode==='assemble')play()
      if(mode==='inspect')insert()
      if(mode==='exercise')exercise(false)
    }
  })
  // Deep links select a review state only. No kit or paint storage is touched.
  const entry=new URLSearchParams(location.search)
  const stage=entry.get('stage'),requested=entry.get('mode')
  if(stage==='trial')assembly.load(trial)
  if(stage==='start'||stage==='frame'){
    showSites=stage==='frame'
    assembly.installed=assembly.prefix(showSites?count:1)
    selected=assembly.next()
  }
  const requestedPart=index.get(entry.get('part'))
  if(requestedPart){
    selected=requestedPart
    candidate=true
  }
  savedSelected=selected
  if(requested==='inspect'){
    mode='inspect'
    clip=entry.get('section')==='1'
    slide=clip||!selected.parent?0:.86
  }else if(requested==='exercise'){
    mode='exercise'
    if(!selected.joint)selected=index.get('E07')
    const start=Number(entry.get('angle'))
    if(Number.isFinite(start)){
      angle=Math.max(selected.joint.min,Math.min(selected.joint.max,start))
      pose=jointAngles(selected.id,angle)
    }
    clip=Boolean(skirtFor(selected.id)&&entry.get('section')==='1')
    showMass=!clip
    const force=Number(entry.get('preload'))
    if(selected.joint.brake&&Number.isFinite(force))pressure.set(selected.id,Math.max(0,Math.min(6,Math.round(force*10)/10)))
  }
  expanded.clear()
  if(mode==='exercise')for(const key of Object.keys(stageNames))expanded.add(key)
  expanded.add(selected.id[0])
  refresh({reveal:true,reset:true})
  lab.dataset.ready='true'
}
