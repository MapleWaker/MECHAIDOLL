import * as T from 'three'
import spec from '../machine.json' with {type:'json'}
import {buildings} from './field-layout.js'
import {clamp,gates} from './simulation.js'

const svg=path=>'<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>'
const wing=svg('M2 5h20l-10 15L2 5Zm5 0 5 8 5-8M4 9h16')
const reset=svg('M3 10a9 9 0 1 1 2 8M3 4v6h6')
const sound=svg('M11 4 5 9H2v6h3l6 5V4M16 8q4 4 0 8M19 5q7 7 0 14')
const mute=svg('M11 4 5 9H2v6h3l6 5V4m5 5 6 6m0-6-6 6')
const back=svg('M19 12H4m7 7-7-7 7-7')
const pause=svg('M8 5v14m8-14v14')
const dash=svg('M5 6l6 6-6 6m8-12 6 6-6 6')
const up=svg('M6 17l6-6 6 6M6 11l6-6 6 6')
const two=n=>String(n).padStart(2,'0')
const clock=t=>two(Math.floor(t/60))+':'+two(Math.floor(t%60))+'.'+two(Math.floor(t*100)%100)
const iconButton=(id,label,image)=>'<button id="'+id+'" title="'+label+'" aria-label="'+label+'">'+image+'</button>'
export function interfaceFor(stage){
  const launch=document.createElement('button')
  launch.id='flightOpen'
  launch.innerHTML=wing+'试飞'
  launch.title='进入穿环训练场'
  const combat=document.createElement('button')
  combat.id='battleOpen'
  combat.innerHTML=svg('M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5M12 9a3 3 0 1 0 .01 0')+'战斗试玩'
  const modes=document.createElement('div')
  modes.id='gameModes'
  modes.append(combat,launch)
  stage.append(modes)
  const panel=document.createElement('dialog')
  panel.id='flight'
  panel.setAttribute('aria-label',spec.name+'训练场')
  panel.innerHTML=`
    <div class="pan" tabindex="-1" autofocus></div>
    <div class="course">
      <div class="insignia">${wing}</div>
      <div><div class="ident">${spec.id} &nbsp; ${spec.name}</div><strong>穿环训练</strong> <b id="gateCount">00</b><span> / 08</span></div>
      <time id="flightTime">00:00.00</time>
    </div>
    <div class="tools">
      ${iconButton('flightSound','开启声音',mute)}
      ${iconButton('flightReset','回到起点 · R',reset)}
      ${iconButton('flightPause','暂停与操作说明 · P',pause)}
      ${iconButton('flightExit','返回工作台',back)}
    </div>
    <div class="marker"><span></span><i></i></div>
    <div class="readings">
      <div class="speed"><b id="speed">0</b> KM/H <strong id="flyState"></strong></div>
      <div class="energy"><i></i></div>
      <div class="levels"><span>推进 <b id="fuel"></b>%</span><span>高度 <b id="altitude"></b> M</span></div>
    </div>
    <canvas class="radar" width="300" height="300" aria-label="航环与平台方位图"></canvas>
    <div class="guide"><kbd>WASD</kbd> 移动 <kbd>Shift</kbd> 推进 <kbd>空格</kbd> 按住升空 <kbd>C</kbd> 下降 <kbd>拖动</kbd> 转向</div>
    <div class="touch"><div class="stick" aria-label="移动摇杆"><i></i></div>
      <button data-drive="up">${up}升空</button><button data-drive="down">${up}下降</button><button data-drive="boost">${dash}推进</button>
    </div>
    <div class="notice" role="status"></div>
    <div class="pauseMenu"><div>
      <small>${spec.id} &nbsp; / &nbsp; ${spec.name}</small><h2>训练暂停</h2>
      <p>依次穿过 8 道橙色航环，或在场内自由试飞。穿环补充推进能量，落地后自动回充。</p>
      <dl>
        <dt>WASD</dt><dd>移动，连按两次短冲</dd>
        <dt>Shift</dt><dd>轻点短冲，按住持续推进</dd>
        <dt>空格</dt><dd>轻点跳跃，长按升空，松开悬停</dd>
        <dt>C</dt><dd>取消悬停，按住快速下降</dd>
        <dt>鼠标 / 方向键</dt><dd>拖动转向，单击锁定鼠标，Esc 解锁</dd>
        <dt>R &nbsp; / &nbsp; P</dt><dd>回到起点 / 暂停或继续</dd>
      </dl>
      <p class="mobileHelp">左手摇杆移动，右手拖动转向。按住升空再松开即可悬停，左手推动摇杆时可同时按住推进。</p>
      <button id="resumeFlight">继续试飞 ${dash}</button>
      <button id="leaveFlight">返回工作台</button>
    </div></div>`
  document.body.append(panel)
  function audio(on){
    const b=panel.querySelector('#flightSound')
    b.innerHTML=on?sound:mute
    b.title=on?'关闭声音':'开启声音'
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-pressed',on)
  }
  return {panel,launch,combat,audio}
}

function radar(ctx,s,g){
  ctx.setTransform(1,0,0,1,150,150)
  ctx.clearRect(-150,-150,300,300)
  ctx.save()
  ctx.rotate(-s.yaw)
  ctx.scale(1.12,1.12)
  ctx.translate(-s.x,-s.z)
  ctx.fillStyle='#9cc6d42a'
  ctx.strokeStyle='#d7ecff88'
  ctx.lineWidth=2
  ctx.strokeRect(-135,-180,270,360)
  for(const b of buildings){
    ctx.fillStyle='rgba(189,222,247,'+(.17+.009*b.h)+')'
    ctx.fillRect(b.x-b.w/2,b.z-b.d/2,b.w,b.d)
  }
  if(g){
    const dx=g.x-s.x,dz=g.z-s.z,k=Math.min(1,117/Math.hypot(dx,dz))
    const x=s.x+k*dx,z=s.z+k*dz
    ctx.strokeStyle='#ff993d'
    ctx.setLineDash([5,7])
    ctx.beginPath()
    ctx.moveTo(s.x,s.z)
    ctx.lineTo(x,z)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.lineWidth=5
    ctx.beginPath()
    ctx.arc(x,z,9,0,2*Math.PI)
    ctx.stroke()
  }
  for(const bot of s.battle?.bots??[]){
    if(!bot.hp)continue
    const dx=bot.x-s.x,dz=bot.z-s.z,k=Math.min(1,117/Math.hypot(dx,dz))
    ctx.beginPath()
    ctx.arc(s.x+k*dx,s.z+k*dz,bot===s.battle.locked?10:7,0,2*Math.PI)
    ctx.fillStyle=bot.charge?'#ffcc40':bot.visible?'#ff5761':'#a96f83'
    ctx.fill()
    if(bot===s.battle.locked){ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke()}
  }
  ctx.restore()
  ctx.fillStyle='#72fbff'
  ctx.beginPath()
  ctx.moveTo(0,-17)
  ctx.lineTo(13,14)
  ctx.lineTo(0,8)
  ctx.lineTo(-13,14)
  ctx.fill()
}

export function instruments(panel){
  const $=q=>panel.querySelector(q)
  const speed=$('#speed'),alt=$('#altitude'),state=$('#flyState'),fuel=$('#fuel'),bar=$('.energy i')
  const marker=$('.marker'),label=$('.marker span'),pointer=$('.marker i'),target=new T.Vector3()
  const elapsed=$('#flightTime'),count=$('#gateCount'),notice=$('.notice'),ctx=$('.radar').getContext('2d')
  let last=0
  function text(el,value){if(el.textContent!==value)el.textContent=value}
  return (s,camera)=>{
    const g=!s.battle&&gates[s.passed]
    const v=Math.hypot(s.vx,s.vy,s.vz)
    text(speed,String(Math.round(v*3.6)))
    text(alt,s.y.toFixed(1))
    text(fuel,String(Math.ceil(s.energy)))
    text(state,s.empty?(s.grounded?'回充中':'能量耗尽'):s.dive?'俯冲':s.lift?'爬升':s.boost?'高速推进':s.hover?(v>1?'巡航':'悬停'):!s.grounded?'腾空':v>.5?'移动':'待机')
    bar.style.transform='scaleX('+s.energy/100+')'
    bar.style.background=s.energy<22?'#ff8146':'#59f4ff'
    text(elapsed,clock(s.elapsed))
    text(count,two(s.passed))
    panel.classList.toggle('started',(s.battle?.elapsed??s.elapsed)>5)
    marker.hidden=!g
    if(g){
      target.set(g.x,g.y+g.radius+.6,g.z).applyMatrix4(camera.matrixWorldInverse)
      const behind=target.z>-.1
      if(behind)target.set(target.x>=0?2:-2,0,0)
      else target.applyMatrix4(camera.projectionMatrix)
      const x=target.x*.5+.5,y=.5-target.y*.5
      const left=clamp(x,.14,.86),top=clamp(y,.18,.79)
      marker.style.left=(left*100)+'%'
      marker.style.top=(top*100)+'%'
      const angle=left===x&&top===y?0:Math.atan2(left-x,y-top)
      pointer.style.transform='rotate('+angle+'rad)'
      const meters=Math.round(Math.hypot(g.x-s.x,g.z-s.z,g.y-s.y-1.2))
      text(label,two(s.passed+1)+'　'+meters+' m')
      marker.hidden=meters<6
    }
    radar(ctx,s,g)
    if(last!==s.passed){
      for(const animation of notice.getAnimations())animation.cancel()
      last=s.passed
      text(notice,!last?'':g?'通过 '+two(last)+'　推进补给':'全环通过　'+clock(s.elapsed)+'　峰值 '+Math.round(s.peak*3.6)+' km/h')
      notice.classList.toggle('finish',!g)
      if(last)notice.animate([{opacity:1,transform:'translate(-50%,8px)'},{opacity:1,offset:.6},{opacity:0,transform:'translate(-50%,-10px)'}],{duration:g?850:4200})
    }
  }
}
