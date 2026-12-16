import {t} from '../../templates/locale.js'
import {labelFor} from './labels.js'
import {T} from '../kit.js'
import {joints,limits,clamp,constrain,legScale as u,profile,sides} from './rig.js'
import {reach,stand} from './ik.js'
import {guardPose} from './body.js'

export const $=id=>document.getElementById(id)
export const pressed=(el,value)=>el.setAttribute('aria-pressed',value)
export function progress(input,value){
  input.value=value
  input.style.setProperty('--value',100*(input.value-input.min)/(input.max-input.min)+'%')
}
const opposite=id=>id.slice(0,-1)+(id.endsWith('L')?'R':'L')
const baseLimits=[['左右',-10,10],['下压',-20,0],['前后',-16,10]]
const pins={head:[100,31],waist:[100,94],shoulder:[60,61],elbow:[53,88],wrist:[45,114],
  hip:[85,114],knee:[76,141],ankle:[68,170]}

function mechanismTools(mechanisms,read,apply){
  if(!mechanisms.length)return
  const pick=$('mechanismPick'),input=$('mechanismValue'),percent=$('mechanismPercent')
  const buttons=[...$('mechanismPresets').children]
  for(const {id,name} of mechanisms)pick.add(new Option(labelFor(name),id))
  pick.disabled=mechanisms.length===1
  $('mechanismTools').hidden=false
  function update(pose){
    const value=Math.round(pose.mechanisms[pick.selectedIndex])
    if(percent.textContent===value+'%'&&input.valueAsNumber===value)return
    progress(input,value)
    percent.textContent=value+'%'
    input.setAttribute('aria-valuetext',percent.textContent)
    for(const b of buttons)pressed(b,Number(b.dataset.value)===value)
  }
  function set(value){
    const p=structuredClone(read())
    p.mechanisms[pick.selectedIndex]=value
    apply(p)
  }
  function select(){
    const {name,labels}=mechanisms[pick.selectedIndex]
    input.setAttribute('aria-label',t(name+'进度',labelFor(name)+' progress'))
    buttons.forEach((b,i)=>{b.textContent=labelFor(labels[i])})
    update(read())
  }
  for(const b of buttons)b.onclick=()=>set(Number(b.dataset.value))
  input.oninput=()=>set(input.valueAsNumber)
  pick.onchange=select
  select()
  return update
}

export function poseTools(rig,body,{read,commit,pause,heading,clank}){
  const pick=$('jointPick')
  const updateMechanism=mechanismTools(rig.mechanisms,read,apply)
  let joint,mirror=false,locked=false,anchors={},hands={},sliders=[]
  function update(){
    const p=read()
    updateMechanism?.(p)
    for(const {input,key,i,scale} of sliders){
      const angle=Math.round(p[key][i]/scale)
      const text=key==='base'?Number(p[key][i].toFixed(1))+' mm':angle+'°'
      if(input.nextElementSibling.textContent!==text||input.valueAsNumber!==angle){
        progress(input,angle)
        input.nextElementSibling.textContent=text
      }
    }
  }
  function locks(){
    pressed($('lockFeet'),locked)
    for(const [side] of sides)pressed($('pin'+side),!!hands[side])
  }
  function release(){
    locked=false
    hands={}
    anchors={}
    locks()
    $('clearance').textContent=''
  }
  function apply(p,from=read(),grabbed){
    pause()
    if(locked)stand(p,anchors)
    const errors=[]
    for(const [s] of sides){
      const goal=grabbed?.[s]??hands[s]
      if(goal&&reach(rig,p,s,goal)>u)errors.push(t('手掌已到极限','Hand at maximum reach'))
    }
    const hit=guardPose(rig,body,from,constrain(p))
    if(hit&&!$('clearance').textContent)clank()
    $('clearance').textContent=hit?hit.a.idCode+t(' 与 ',' and ')+hit.b.idCode+t(' 接近限位',' near contact'):errors[0]??''
    commit(p)
    update()
  }
  function adjust(p,key,i,value){
    const [,lo,hi]=key==='base'?baseLimits[i]:limits(key)[i]
    const v=clamp(Math.round(value),lo,hi)*(key==='base'?u:1)
    function set(id){
      const s=id.at(-1),suffix=s==='L'?'':'R'
      const delta=v-p[id][i]
      p[id][i]=v
      if(id.startsWith('elbow')&&profile.points['wrist'+suffix].y>profile.points['elbow'+suffix].y){
        // Counter-rotate the folded shoulder so the fist clears the chest.
        const shoulder=p['shoulder'+s]
        shoulder[0]-=.2*delta
        shoulder[1]-=.2*delta
        shoulder[2]-=.4*delta
        p['wrist'+s][1]-=.25*delta
      }
    }
    set(key)
    if(mirror&&/[LR]$/.test(key))set(opposite(key))
  }
  function row(key,i,container='jointAxes'){
    const [name,min,max]=key==='base'?baseLimits[i]:limits(key)[i]
    const label=labelFor(name)
    const line=document.createElement('label'),input=document.createElement('input')
    input.type='range'
    input.min=min
    input.max=max
    input.setAttribute('aria-label',label)
    input.oninput=()=>{
      const p=structuredClone(read())
      if(key==='base'&&!locked)lock(p)
      adjust(p,key,i,input.valueAsNumber)
      apply(p)
    }
    line.append(label,input,document.createElement('output'))
    $(container).append(line)
    sliders.push({input,key,i,scale:key==='base'?u:1})
  }
  function select(id){
    joint=pick.value=id
    $('showJoints').querySelector('span').textContent=t('关节 · ','')+labelFor(joints[id])
    $('mirror').disabled=!/[LR]$/.test(id)
    for(const b of $('jointMap').querySelectorAll('button'))pressed(b,b.dataset.joint===id)
    $('jointAxes').replaceChildren()
    $('fineAxes').replaceChildren()
    sliders=[]
    limits(id).forEach((_,i)=>row(id,i))
    const s=id.at(-1)
    const add=(key,indices)=>indices.forEach(i=>row(key,i,'fineAxes'))
    if(id.startsWith('wrist')){
      const hand=rig.limbs[s==='L'?0:1].hand
      if(hand.groups.some(p=>/指/.test(p.label)||p.children.some(m=>m.digit!==undefined)))add('fine'+s,[2,3,4,5,6])
    }
    if(id.startsWith('shoulder'))add('fine'+s,[1])
    if(id.startsWith('ankle')&&rig.limbs[s==='L'?0:1].foot.hasToe)add('fine'+s,[0])
    if(id==='waist'){
      add('base',[0,1,2])
      add('body',[0])
      if(rig.hasPackAxes)add('pack',[0,1])
    }
    $('fineTools').hidden=!$('fineAxes').children.length
    $('fineTools').open=false
    $('fineTitle').textContent=id==='waist'?t('移动身体','Move body'):id.startsWith('wrist')?t('调节手指','Fingers'):t('精细调节','Fine controls')
    $('clearance').textContent=''
    update()
  }
  Object.entries(joints).forEach(([id,name])=>{
    const label=labelFor(name)
    pick.add(new Option(label.replace(/^Left /,'L ').replace(/^Right /,'R '),id))
    const button=document.createElement('button'),[x,y]=pins[id.replace(/[LR]$/,'')]
    button.dataset.joint=id
    button.title=label
    button.setAttribute('aria-label',button.title)
    button.style.left=(id.endsWith('L')?200-x:x)/2+'%'
    button.style.top=y/2+'%'
    button.onclick=()=>{pause();select(id)}
    $('jointMap').append(button)
  })
  pick.onchange=()=>{pause();select(pick.value)}
  $('mirror').onclick=()=>{mirror=!mirror;pressed($('mirror'),mirror)}
  $('resetJoint').onclick=()=>{
    const p=structuredClone(read())
    for(const {key,i} of sliders)adjust(p,key,i,0)
    apply(p)
  }
  function lock(p){
    p.air[0]=0
    p.body=[0,0,0]
    rig.forward(p)
    for(const [s] of sides){
      const a=rig.pivots['ankle'+s].clone().sub(profile.points[s==='L'?'ankle':'ankleR'])
      anchors[s]=[clamp(a.x,-8*u,8*u),0,clamp(a.z,-16*u,16*u)]
    }
    locked=true
    locks()
  }
  $('lockFeet').onclick=()=>{
    pause()
    if(locked){locked=false;locks();return}
    const p=structuredClone(read())
    lock(p)
    select('waist')
    apply(p)
  }
  for(const [s] of sides)$('pin'+s).onclick=()=>{
    pause()
    if(hands[s])delete hands[s]
    else{
      rig.forward(read())
      hands[s]=rig.hands[s].clone()
    }
    locks()
  }
  function grab(part){
    pause()
    select(rig.jointFor(part))
    const from=structuredClone(read()),s=joint.at(-1),sign=s==='R'?-1:1
    rig.forward(from)
    const hand=rig.hands[s]?.clone(),foot=joint.startsWith('ankle')&&rig.pivots[joint].clone()
    return (dx,dy,displacement)=>{
      const p=structuredClone(from),d=displacement.applyAxisAngle(T.Object3D.DEFAULT_UP,-heading())
      const axis=(i,n)=>adjust(p,joint,i,from[joint][i]+n)
      if(joint.startsWith('wrist')){
        const targets={[s]:hand.clone().add(d)}
        if(mirror)targets[opposite(joint).at(-1)]=targets[s].clone().setX(-targets[s].x)
        if(hands[s])hands[s]=targets[s]
        return apply(p,from,targets)
      }
      if(foot&&!locked){
        const v=foot.clone().add(d).sub(profile.points[s==='L'?'ankle':'ankleR'])
        const targets={[s]:[clamp(v.x,-10*u,10*u),clamp(v.y,0,18*u),clamp(v.z,-20*u,19*u)]}
        if(mirror)targets[opposite(joint).at(-1)]=[-targets[s][0],...targets[s].slice(1)]
        stand(p,targets)
      }else if(locked&&/^(waist|hip|knee|ankle)/.test(joint)){
        d.toArray().forEach((n,i)=>adjust(p,'base',i,(p.base[i]+n)/u))
      }else if(/^(shoulder|hip)/.test(joint)){
        axis(0,-dy);axis(1,dx*sign)
      }else if(/^(knee|elbow)/.test(joint))axis(0,-dy+dx*sign*.45)
      else{axis(0,dx);axis(1,dy*.45)}
      apply(p,from)
    }
  }
  return {select,grab,release,update,get joint(){return joint}}
}
