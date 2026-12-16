import {localURL,t} from '../../templates/locale.js'
import {labelFor,localizePanel} from './labels.js'
import {Vector3} from 'three'
import spec from '../machine.json' with {type:'json'}
import {imgs} from '../embedded.js'
import {duration,goal,lives} from './battle.js'
import {botTier} from './bots.js'
import {machines,gear,modules,accents,profile} from './roster.js'

const paths=[
  'M2 12h4l4-5h8l3 3h12v4H21l-2 2h-6l-2 4H7l1-6H2z M14 10h3',
  'M1 10h5l3-3h7l3 3h6v6H14l-1 4H8l1-4H4z M28 10h5m-5 3h3m-3 3h5',
  'M4 20l6-5m-3-3 6 6m-2-5 16-9 6-1-3 5-17 7'
]
const symbol=i=>'<svg viewBox="0 0 36 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const two=n=>String(n).padStart(2,'0')
const clock=t=>two(Math.floor(t/60))+':'+two(Math.floor(t%60))
const unitName=t(spec.name,spec.latin)
const names=['巡游','重卫','飞梭']
const choose=(el,on)=>el.setAttribute('aria-pressed',String(on))

export function battleHUD(panel,config,actions){
  const $=q=>panel.querySelector(q),all=q=>[...panel.querySelectorAll(q)]
  const data=document.querySelector('#hangarData')
  const fleet=data?JSON.parse(data.textContent).filter(m=>machines[m.id]):[{...spec,image:imgs.iso}]
  const cards=fleet.map(m=>{
    const current=m.id===spec.id
    return '<a '+(current?'aria-current="true"':'href="'+localURL(m.url+'#battle')+'"')+' data-unit="'+m.id+'"><img alt="" src="'+m.image+'"><span>'+t(m.name,m.latin)+'</span></a>'
  }).join('')
  const machine=machines[spec.id]
  panel.insertAdjacentHTML('beforeend',`
  <section class="fitout">
    <div id="turntable" aria-label="拖动旋转机体"></div>
    <button id="toBench">‹ &nbsp; 返回工作台</button>
    <div class="unitStrip">${cards}</div>
    <div class="config">
      <div class="caption">MECHAIDOLL　/　单人出击</div>
      <div class="unitTitle"><span>${spec.id}</span><strong>${unitName}</strong><i>${machine.role}</i></div>
      <p>${machine.trait}</p>
      <div class="specs"><span>耐久 <b id="ratedHP"></b></span><span>推进 <b>${Math.round(machine.speed*3.6)}</b> km/h</span><span>爬升 <b>${machine.lift}</b> m/s</span></div>
      <div class="configLabel">起始装备 <span>局内可切换</span></div>
      <div class="variants">${gear.map((g,i)=>'<button data-fit="'+i+'">'+symbol(i)+labelFor(g.name)+'</button>').join('')}</div>
      <p id="variantText"></p>
      <div class="configLabel">强化组件</div>
      <div class="variants">${modules.map((m,i)=>'<button data-mod="'+i+'">'+m.name+'<small>'+m.trait+'</small></button>').join('')}</div>
      <div class="glowRow">能量配色${accents.map((color,i)=>'<button aria-label="'+['冰蓝','琥珀','紫晶','薄荷'][i]+'" data-glow="'+i+'" style="--swatch:'+hex(color)+'"></button>').join('')}</div>
      <div class="dispatch">
        <button id="playMatch">AI 对战 <span>90 秒　›</span></button>
        <button id="playRange">射击练习</button>
        <button id="playFlight" title="穿环训练或自由飞行">试飞</button>
      </div>
      <p class="rule">对战限 3 次出击，击败 12 架。练习无反击，试飞可穿环。</p>
    </div>
  </section>
  <div class="fight">
    <div class="matchStatus"><div><small id="mission"></small><b id="kills"></b></div><time id="battleTime"></time><div class="points"><small>得分</small><b id="points"></b></div></div>
    <div class="targets">${names.map(name=>'<div class="track"><span>'+name+' <em></em></span><i></i><b></b></div>').join('')}</div>
    <div class="floating">${'<span hidden></span>'.repeat(9)}</div>
    <div class="cross"><i></i></div><div class="wound"></div>
    <div class="feedback" role="status"></div>
    <div class="arsenal">${gear.map((g,i)=>'<button data-slot="'+i+'">'+symbol(i)+'<span><small>'+(i+1)+'　'+labelFor(g.name)+'</small><b></b></span><i></i></button>').join('')}</div>
    <div class="fightGuide">移动鼠标转向　左键攻击　右键锁定　Q 切换目标　1–3 换装　P 暂停　Esc 释放鼠标</div>
    <div class="stateTag"></div>
  </div>
  <div class="resultScreen"><section>
    <small>MECHAIDOLL　/　${spec.id}　${unitName}</small>
    <h2 id="verdict"></h2>
    <p id="summary"></p><div class="results"></div>
    <button id="again">再来一局　›</button><button id="refit">返回整备</button>
  </section></div>`)
  $('.readings').insertAdjacentHTML('afterbegin','<div class="health"><b></b><span></span><div><i></i></div></div>')
  $('.touch').insertAdjacentHTML('beforeend','<button data-drive="attack">攻击</button><button data-drive="lock">锁定</button><button data-drive="cycle">换目标</button>')
  $('.pauseMenu dl').insertAdjacentHTML('beforebegin','<p class="keysBattle">左键或 J 攻击，右键或 E 锁定与解除，Q 切换目标。数字 1–3 或滚轮换装。按 F 切换鼠标捕获。<span>触屏点下方装备切换，按住攻击可连续出招。</span></p>')
  $('#resumeFlight').insertAdjacentHTML('afterend','<button id="backToGear">返回整备</button>')
  localizePanel(panel)
  const help=$('.pauseMenu p'),old=help.textContent
  $('#playMatch').onclick=()=>actions.start('match')
  $('#playRange').onclick=()=>actions.start('range')
  $('#playFlight').onclick=()=>actions.start('flight')
  $('#again').onclick=()=>actions.start('match')
  const refit=()=>actions.start('preview')
  $('#refit').onclick=$('#backToGear').onclick=refit
  $('#toBench').onclick=actions.close
  const preview=()=>{
    for(const btn of all('[data-fit]'))choose(btn,Number(btn.dataset.fit)===config.slot)
    for(const btn of all('[data-mod]'))choose(btn,Number(btn.dataset.mod)===config.mod)
    for(const btn of all('[data-glow]'))choose(btn,accents[btn.dataset.glow]===config.accent)
    $('#variantText').textContent=labelFor(gear[config.slot].description)
    $('#ratedHP').textContent=profile(config.id,config.mod).hp
  }
  for(const btn of all('[data-fit],[data-mod],[data-glow]'))btn.onclick=()=>{
    const {fit,mod,glow}=btn.dataset
    if(fit!=null)config.slot=Number(fit)
    if(mod!=null)config.mod=Number(mod)
    if(glow!=null)config.accent=accents[glow]
    preview()
  }
  const table=$('#turntable')
  let pointer
  table.onpointerdown=e=>{
    if(!e.isPrimary)return
    table.setPointerCapture(e.pointerId)
    pointer=e.clientX
  }
  table.onpointermove=e=>{
    if(!e.isPrimary||!table.hasPointerCapture(e.pointerId))return
    config.rotation+=(e.clientX-pointer)*.009
    pointer=e.clientX
  }
  const label=$('.pauseMenu h2'),reset=$('#flightReset')
  function mode(value){
    const play=value==='match'||value==='range'
    panel.dataset.mode=value
    panel.classList.toggle('combat',play)
    panel.classList.remove('finished')
    panel.classList.toggle('fitting',value==='preview')
    help.textContent=play?labelFor(value==='match'?'90 秒内击败 12 架训练机，失去 3 条命则失败。每击败 4 架提升一次难度。':'练习模式无时间限制，训练机不会还击。'):old
    label.textContent=labelFor(play?'战斗暂停':'训练暂停')
    $('#resumeFlight').firstChild.textContent=labelFor(play?'继续战斗':'继续试飞')+' '
    const exit=$('#flightExit')
    const direct=value==='flight'&&location.hash==='#flight'
    $('#backToGear').hidden=direct
    exit.onclick=direct?actions.close:refit
    exit.title=labelFor(direct?'返回工作台':'返回整备')
    exit.setAttribute('aria-label',exit.title)
    all('.pauseMenu dd')[5].textContent=labelFor(play?'重新开始 / 暂停或继续':'回到起点 / 暂停或继续')
    reset.title=labelFor(play?'重新开始 · R':'回到起点 · R')
    reset.setAttribute('aria-label',reset.title)
    preview()
  }
  function results(b){
    panel.classList.add('finished')
    $('#verdict').textContent=labelFor(b.result)
    $('#summary').textContent=labelFor(b.kills>=goal?'已完成全部三阶段挑战':b.deaths>=lives?'出击次数用尽':'时间到')
    const stats=[['击败',b.kills+' / '+goal],['得分',b.score],['用时',clock(b.elapsed)],['命中率',(b.attacks?Math.min(100,Math.round(100*b.hitCount/b.attacks)):0)+'%']]
    $('.results').innerHTML=stats.map(([label,v])=>'<span>'+labelFor(label)+'<b>'+v+'</b></span>').join('')
    $('#again').focus()
  }
  return {mode,results,draw:indicators(panel)}
}

function indicators(panel){
  const $=q=>panel.querySelector(q)
  const v=new Vector3(),targets=[...panel.querySelectorAll('.track')],float=[...panel.querySelectorAll('.floating span')]
  const slots=[...panel.querySelectorAll('[data-slot]')]
  const health=$('.health'),cross=$('.cross'),message=$('.feedback'),hurt=$('.wound')
  const el=Object.fromEntries(['kills','points','mission','battleTime'].map(k=>[k,$('#'+k)]))
  const write=(node,txt)=>{if(node.textContent!==String(txt))node.textContent=txt}
  function place(node,t,camera){
    v.set(t.x,t.y,t.z).project(camera)
    if(v.z>1||v.z<0||Math.abs(v.x)>1.12||Math.abs(v.y)>1.1){node.hidden=true;return false}
    node.hidden=false
    node.style.left=(50+v.x*50)+'%'
    node.style.top=(50-v.y*50)+'%'
    return true
  }
  return (s,camera)=>{
    const b=s.battle
    if(!b||b.preview)return
    const time=b.practice?b.elapsed:Math.max(0,Math.ceil(duration-b.elapsed))
    write(el.battleTime,clock(time))
    write(el.kills,b.kills+(b.practice?t(' 架',''):' / '+goal))
    write(el.points,b.score)
    write(el.mission,b.practice?labelFor('射击练习'):t('阶段 ','Stage ')+(botTier(b)+1)+t(' ・ 击败',' · KOs'))
    write(health.firstElementChild,'HP '+b.hp+' / '+s.tune.hp)
    write(health.querySelector('span'),b.practice?unitName:'◆ '.repeat(lives-b.deaths))
    health.querySelector('i').style.transform='scaleX('+b.hp/s.tune.hp+')'
    health.classList.toggle('critical',b.hp<s.tune.hp*.3)
    const selected=b.locked
    const scale=panel.clientHeight/(2*Math.tan(camera.fov*Math.PI/360))
    for(const t of b.bots){
      const node=targets[t.id]
      node.classList.toggle('focused',t===selected)
      if(!t.hp||!t.visible){node.hidden=true;continue}
      if(!place(node,t,camera))continue
      const locked=t===selected,d=Math.hypot(s.x-t.x,s.y+1.25-t.y,s.z-t.z)
      const size=Math.max(38,Math.min(200,scale*t.radius*2.45/camera.position.distanceTo(t)))
      node.style.setProperty('--size',size+'px')
      node.classList.toggle('incoming',t.charge>0)
      node.querySelector('i').style.transform='scaleX('+t.hp/t.maxHp+')'
      write(node.querySelector('em'),(t.charge?labelFor('蓄力')+' ':locked?labelFor('锁定')+' ':'')+Math.round(d)+'m')
    }
    float.forEach((node,i)=>{
      const t=b.damageLabels.at(-1-i)
      if(!t){node.hidden=true;return}
      if(!place(node,t,camera))return
      write(node,'−'+t.amount)
      node.style.transform='translate('+(22+t.age*75)+'px,'+(-18-t.age*124)+'px)'
      node.style.opacity=Math.min(1,(.56-t.age)*5)
    })
    slots.forEach((slot,i)=>{
      const a=b.ammo[i]
      slot.classList.toggle('selected',b.slot===i)
      write(slot.querySelector('b'),a.refill?t('恢复 ','Wait ')+a.refill.toFixed(1):i===2?a.wait?a.wait.toFixed(1)+'s':t('就绪','Ready'):a.count+' / '+a.capacity)
      slot.querySelector('i').style.transform='scaleX('+(a.refill?1-a.refill/a.interval:1-a.wait/gear[i].cooldown)+')'
    })
    cross.classList.toggle('strike',b.hitMark>0)
    cross.classList.toggle('aimed',!!selected)
    hurt.style.opacity=b.hit
    hurt.style.setProperty('--angle',((b.incoming||0)-s.yaw)+'rad')
    write(message,b.respawn?t('重新出击　','Respawn in ')+Math.ceil(b.respawn):b.stun?labelFor('失衡 · 恢复中'):b.invuln>.3?labelFor('保护中'):
      b.killMark?(b.chain>1?b.chain+t(' 连击',' combo'):labelFor('击破'))+'　+'+b.bonus:b.miss?labelFor('未发现目标'):'')
    write($('.stateTag'),labelFor(selected?b.hidden?'目标被遮挡':b.slot===2&&Math.hypot(s.x-selected.x,s.z-selected.z)>19?'靠近目标后突进':'已锁定　·　Q 切换':'自由瞄准　·　右键锁定'))
  }
}
