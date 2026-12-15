import {clips} from './clips.js'
import {restPose,legScale as u,adapt,sides,clamp,constrain,strideDepth,profile,mechanisms} from './rig.js'
import {stand,kneeling} from './ik.js'
import {mechanismTravel} from './mechanism.js'

const {sin,cos,PI}=Math,tau=2*PI
const ease=t=>t*t*(3-2*t)
const ramp=(t,a,b)=>ease(clamp((t-a)/(b-a),0,1))
const hold=(t,a=.04,b=.35,c=.65,d=.96)=>ramp(t,a,b)-ramp(t,c,d)
export function mix(p,q,f,keys=Object.keys(p)){
  for(const k of keys)for(let j=0;j<p[k].length;j++)p[k][j]+=(q[k][j]-p[k][j])*f
  return p
}
function arm(p,side,swing,spread,curl,twist=0,open=0){
  p['shoulder'+side]=[swing,spread,twist]
  p['elbow'+side][0]=curl
  p['fine'+side].splice(2,5,...[23,46,44,42,38].map(n=>n*open))
}

// Displacements are relative to each ankle in the assembled model. During
// contact the boot moves opposite the chosen direction, including sideways.
export function step(t,dx,dz,reach=11,height=9){
  const p=restPose(),a=t*tau,feet={}
  p.base=[4*u*sin(a-.3),(-5-1.2*cos(2*a-1))*u,strideDepth]
  p.waist=[dz*9*cos(a),4*dz,2*sin(a)+3*dx]
  p.head=[dx*21-6*dz*cos(a),-3*dz,-p.waist[2]*.7]
  for(const [side,s] of sides){
    const f=(t+(s<0?.5:0))%1,q=clamp((f-.6)/.4,0,1)
    const travel=reach*u*(1+2*(ease(q)-f)/.6),lift=sin(PI*q)**2
    feet[side]=[dx*travel,height*u*lift,dz*travel,-7*dz*lift*cos(PI*q)]
    p['fine'+side][0]=8*lift
    arm(p,side,-5-s*dz*reach*1.8*cos(a-.32),8+Math.abs(dx)*(8+s*dx*6*cos(a)),19,7)
  }
  return adapt(stand(p,feet))
}
function turn(t){
  const p=step((t*4)%1,0,0,0,7)
  p.body[0]=97*(ramp(t,0,.5)-ramp(t,.5,1))
  p.head[0]=32*sin(t*tau)
  p.waist[0]=16*sin(t*tau)
  return p
}
function brake(t){
  const p=restPose(),stop=hold(t,.29,.41,.50,.79)
  p.base=[2*u*stop,-11*u*stop,-10*u*stop]
  p.waist=[-9*stop,-11*stop+5*hold(t,.55,.65,.7,.9),0]
  p.head[1]=10*stop
  for(const [side,s] of sides)arm(p,side,(18+s*19)*stop,28*stop,22*stop)
  return mix(adapt(stand(p,{L:[0,0,10*u*stop]})),clips.run.sample(ramp(t,0,.40)),hold(t,0,.14,.28,.44))
}
function crouch(t,kind){
  const p=restPose(),seat=kind==='sit'||kind==='stand'
  const k=kind==='stand'?1-hold(t):hold(t)
  p.base=[0,-(seat?19:16)*u*k,-(seat?21:15)*u*k]
  p.waist=[0,seat?17*sin(k*PI):21*k,0]
  p.head=[0,-9*k,0]
  for(const [side] of sides)arm(p,side,k*(seat?16:32),k*17,k*(seat?42:31),8*k)
  stand(p)
  return adapt(p)
}
function flight(t,kind){
  const p=restPose(),up=hold(t,.1,.32,.69,.89),fly=kind==='fly'?up:0
  const low=hold(t,0,.07,.08,.2)+hold(t,.8,.9,.91,1)
  p.base=[0,-8*u*low,-7*u*low]
  p.air[0]=u*up*(22+3*sin(3*tau*t))
  p.body[1]=39*fly
  p.pack=[-13*up,up*(3+3*sin(t*3*tau))]
  p.mechanisms=mechanisms.map(({stow,flight})=>stow+(flight-stow)*up)
  p.waist[1]=14*low+8*fly
  p.head[1]=-13*fly
  stand(p)
  for(const [side,s] of sides){
    arm(p,side,-32*fly-19*low,(24+10*fly)*up,14*up)
    p['hip'+side][0]+=up*(9+s*6)-fly*22
    p['knee'+side][0]+=up*(28+s*8)
    p['ankle'+side][0]-=up*27
  }
  return adapt(p)
}
function leap(t,kind){
  if(kind==='drop'){
    const p=mix(restPose(),clips.jump.sample(.67+.33*ramp(t,.56,.96)),ramp(t,0,.23))
    const f=clamp((t-.23)/.33,0,1)
    p.air[0]=33*u*ramp(t,0,.23)*(1-f*f)
    for(const [side] of sides)arm(p,side,-6*p.air[0]/(33*u),68*p.air[0]/(33*u),13*p.air[0]/(33*u))
    return p
  }
  const f=t*2%1,p=clips.jump.sample(f)
  if(kind==='side'){
    const sign=t>=.5&&t<1?-1:1
    p.base[0]+=sign*(ramp(f,.34,.67)-.5)*35*u
    p.waist[2]+=sign*12*hold(f,.06,.27,.48,.72)
    p.head[0]=sign*23*hold(f,.01,.19,.57,.87)
  }
  return p
}
function fold(t,foldOut){
  const p=crouch(t,'low'),k=hold(t)
  p.head=[0,14*k,0]
  p.waist[1]=29*k
  for(const [side,s] of sides){
    const open=foldOut?hold(t,.04,.28,.29,.58)+hold(t,.58,.76,.77,.96):0
    arm(p,side,16*k,6*k+64*open,(78-34*open)*k,26*k)
    p.wristL[0]=p.wristR[0]=38*k
    p['fine'+side][1]=-9*k
  }
  p.mechanisms=mechanisms.map(({rest,stow})=>rest+(stow-rest)*k)
  if(!mechanisms.length)p.pack=[41*k,-18*k]
  if(foldOut)p.body[0]=58*k
  return adapt(p)
}
function gesture(t,id){
  const p=restPose(),a=t*tau,f=hold(t),beat=sin(a*2)*f
  const sleep=id==='wake'?1-f:id==='sleep'?f:0
  let low=sleep*8
  switch(id){
    case 'inspect':
      p.head=[28*sin(a),13*f,3*beat]
      for(const [side,s] of sides){
        const k=(1+s*sin(a))*.5*f
        arm(p,side,18*k,13*k,80*k,26*k,k)
        p['wrist'+side][0]=68*k*swivel(a)
      }
      break
    case 'look':
      p.head=[49*sin(a),8*sin(2*a),-5*sin(a)]
      p.waist[0]=23*sin(a)*f
      break
    case 'sleep':case 'wake':
      p.head[1]=13*sleep
      p.waist[1]=15*sleep
      for(const [side] of sides)arm(p,side,-8*sleep,4*sleep,12*sleep)
      break
    case 'nod':
      p.head[1]=13*beat
      p.waist[1]=4*beat
      break
    case 'shake':
      p.head=[39*beat,3*f,-4*beat]
      p.waist[0]=6*beat
      break
    case 'curious':
      p.head=[-24*f,-6*f+5*beat,12*f]
      p.waist=[-10*f,12*f,6*f]
      arm(p,'L',36*f,10*f,59*f,11*f,f)
      break
    case 'tired':
      low=6*f
      p.head=[11*f,13*f,8*beat]
      p.waist=[0,20*f+3*beat,-5*f]
      for(const [side] of sides)arm(p,side,-14*f,4*f,8*f,0,.5*f)
      break
    case 'cheer':
      low=6*(f-beat)*.5
      p.waist=[0,-6*f,7*beat]
      p.head[1]=-11*f
      for(const [side,s] of sides)arm(p,side,110*f+14*s*beat,41*f,30*f-16*s*beat)
  }
  p.base=[0,-low*u,-.72*low*u]
  if(low)stand(p)
  return adapt(p)
}
const swivel=a=>cos(3*a)

// Palm and object contacts are resolved from these poses after mixing.
export function interaction(t,kind){
  const p=restPose(),f=hold(t),grip=hold(t,.29,.37,.65,.73)
  const push=kind==='push',pull=kind==='pull',shake=kind==='handshake'
  const both=push||pull||kind==='carry'
  const effort=hold(t,.34,.54,.61,.74)
  p.head=[both?0:13*f,8*f,0]
  p.base=[0,-u*(4*f+4*effort),u*((push?1:-1)*6*effort-4*f)]
  p.waist=[both?0:-13*f,9*f+(push?12:pull?-16:0)*effort,0]
  stand(p)
  for(const [side] of sides){
    if(!both&&side==='R')continue
    arm(p,side,(shake?34+7*sin(3*tau*t):push?56:36)*f,3*f,(push?12:38)*f,
      (both?28:12)*f,f-(push||kind==='reach'?0:grip))
    p['wrist'+side]=[(shake?8:22)*f,-8*f]
  }
  adapt(p)
  if(kind==='carry'){
    const walk=step(ramp(t,.3,.71),0,1,6,6)
    mix(p,walk,hold(t,.26,.36,.65,.76),lower)
  }
  return p
}

const lower=['base','air','body','hipL','kneeL','ankleL','hipR','kneeR','ankleR']
const upper=['shoulderL','elbowL','wristL','shoulderR','elbowR','wristR']
export function layer(base,arms,look){
  if(arms){
    mix(base,arms,1,upper)
    for(const side of ['L','R'])base['fine'+side].splice(1,6,...arms['fine'+side].slice(1))
  }
  if(look)base.head=[...look.head]
  return base
}

const library={}
function add(group,id,name,seconds,sample){
  library[id]={group,name,seconds,sample:t=>constrain(sample(t,id))}
}
for(const [id,c] of Object.entries(clips)){
  library[id]={...c,group:'常用',name:({walk:'重步行走',run:'加速奔跑',jump:'蓄力跳跃',wave:'挥手致意',idle:'待机巡视'})[id]}
}
add('移动','back','后退',1.8,t=>step(t,0,-1))
add('移动','left','左侧移',1.6,t=>step(t,1,0,6))
add('移动','right','右侧移',1.6,t=>step(t,-1,0,6))
add('移动','shuffle','小碎步',.82,t=>step(t,0,1,4,4))
add('移动','brake','急停',2.4,brake)
add('移动','turn','原地转身',3.4,turn)
add('移动','stepOver','跨步越障',2.7,t=>step(t,0,1,13,19))
add('姿态','mechanisms','机构联动',4,t=>{
  const p=restPose()
  p.mechanisms=mechanismTravel(mechanisms,hold(t,.04,.44,.56,.96))
  return p
})
for(const [id,name] of Object.entries({squat:'下蹲',sit:'坐下',stand:'起立'}))add('姿态',id,name,3.6,crouch)
export function actions(rig){
  const presets={...library}
  if(!rig.mechanisms.length)delete presets.mechanisms
  const target=kneeling(rig)
  target.waist=[8,16,0]
  target.head=[0,9,0]
  arm(target,'L',20,15,33,10)
  arm(target,'R',-12,19,20)
  adapt(target)
  return {...presets,kneel:{name:'单膝跪地',group:'姿态',seconds:3.8,sample(t){
    const k=hold(t),p=mix(restPose(),target,k)
    const {a,b,u,v,depth}=profile.leg,rad=PI/180
    p.base[2]=depth-a*sin(u+p.hipL[0]*rad)-b*sin(v+(p.hipL[0]-p.kneeL[0])*rad)
    p.kneeR[0]+=33*sin(k*PI)
    p.hipR[0]-=5*sin(k*PI)
    p.ankleR[0]+=46*sin(k*PI)
    return constrain(p)
  }}}
}
add('姿态','fold','收纳',3.8,t=>fold(t,false))
add('姿态','transform','展开变形',4.2,t=>fold(t,true))
add('腾空','bounce','连续跳跃',3.2,leap)
add('腾空','side','左右侧跳',3.6,leap)
add('腾空','drop','高处落地',2.7,leap)
add('腾空','hover','悬停',4.2,flight)
add('腾空','fly','飞行',4.4,flight)
for(const [id,name] of Object.entries({reach:'伸手',grasp:'抓取',carry:'搬运',push:'推开',pull:'拉回',handshake:'握手'}))
  add('互动',id,name,id==='carry'?5:3.8,interaction)
for(const [id,name] of Object.entries({inspect:'自检',look:'观察',sleep:'低功耗休眠',wake:'启动唤醒',nod:'点头',shake:'摇头',cheer:'庆祝',curious:'好奇',tired:'疲惫'}))
  add('神态',id,name,id==='nod'||id==='shake'?2:4.2,gesture)
