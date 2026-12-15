// Game rules run on the same fixed clock as flight, independent of WebGL.
import {advance,spawn,step,clamp} from './simulation.js'
import {botTier,tickBots,createBots,rangeToWall} from './bots.js'
import {gear,profile} from './roster.js'

export const goal=12, duration=90, lives=3
const {cos,sin,atan2,hypot,min,max,abs}=Math
const delta=(a,b)=>atan2(sin(a-b),cos(a-b))
const core=s=>({x:s.x,y:s.y+1.25,z:s.z})
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
function along(p,v,d){
  return {x:p.x+v.x*d,y:p.y+v.y*d,z:p.z+v.z*d}
}
function unit(x,y,z){
  const n=hypot(x,y,z)||1
  return {x:x/n,y:y/n,z:z/n}
}
const toward=(p,q)=>unit(q.x-p.x,q.y-p.y,q.z-p.z)
function intersect(o,v,p,r){
  const x=p.x-o.x,y=p.y-o.y,z=p.z-o.z
  const projection=x*v.x+y*v.y+z*v.z
  const disc=r*r-x*x-y*y-z*z+projection*projection
  if(disc<0||projection+Math.sqrt(disc)<0)return Infinity
  return max(0,projection-Math.sqrt(disc))
}

function supply(tune){
  return gear.map((g,i)=>{
    const capacity=i===2?0:g.capacity*(i===1?tune.clip||1:1)
    return {capacity,count:capacity,wait:0,refill:0,interval:(g.reload||1)*(tune.reload||1)}
  })
}
export function sortie({id,mod=0,accent=0x2be8ff,slot=0},practice=false,preview=false){
  const s=spawn(),tune=profile(id,mod)
  s.tune=tune
  s.battle={practice,preview,elapsed:0,result:'',kills:0,deaths:0,score:0,hitCount:0,attacks:0,chain:0,chainTime:0,
    hp:tune.hp,respawn:0,invuln:0,stagger:0,stun:0,down:0,hit:0,aim:0,kick:0,slash:0,hitMark:0,killMark:0,
    slot,accent,ammo:supply(tune),queue:0,windup:0,lunge:false,locked:null,hidden:0,miss:0,damageLabels:[],
    shots:[],bots:preview?[]:createBots(),events:[]}
  return s
}

function select(s,cycle){
  const b=s.battle,p=core(s)
  if(!cycle&&b.locked){b.locked=null;return}
  const targets=b.bots.filter(t=>t.hp>0&&t.visible&&distance(p,t)<145)
  if(!targets.length){b.locked=null;b.miss=.65;return}
  if(cycle&&b.locked)b.locked=targets[(targets.indexOf(b.locked)+1)%targets.length]
  else{
    const cost=t=>abs(delta(atan2(t.x-p.x,p.z-t.z),s.yaw))*25+distance(t,p)*.26
    b.locked=targets.sort((a,b)=>cost(a)-cost(b))[0]
  }
  b.hidden=b.miss=0
}

function steer(s,c){
  const b=s.battle,p=core(s)
  if(c.lock||c.cycle)select(s,c.cycle)
  if(b.locked){
    const target=b.locked,d=distance(p,target)
    b.hidden=target.visible?0:b.hidden+step
    if(!target.hp||d>158||b.hidden>.48)b.locked=null
    else{
      const dx=target.x-p.x,dz=p.z-target.z
      const angle=delta(atan2(dx,dz),s.yaw)
      c.yaw=s.yaw+clamp(angle,-8*step,8*step)
      const aim=clamp(atan2(target.y-p.y,hypot(dx,dz)),-1.17,1.17)
      b.aim+=clamp(aim-b.aim,-6*step,6*step)
      return
    }
  }
  b.aim=-c.pitch
}

function event(b,type,p,extra){
  b.events.push({type,x:p.x,y:p.y,z:p.z,...extra})
}
function hit(s,t,amount,kind,point){
  const b=s.battle
  if(kind!==2)b.hitCount++
  b.hitMark=.16
  amount=min(t.hp,amount)
  t.flash=1
  t.hp-=amount
  if(kind===2)t.stun=.55
  else if((t.kind!=='guard'||!botTier(b))&&(kind===0||t.hp%3===0))t.stun=.115
  event(b,'hit',point)
  b.damageLabels.push({...point,amount,age:0})
  if(t.hp)return
  event(b,'kill',t)
  t.respawn=3-.43*botTier(b)
  t.charge=0
  if(b.locked===t)b.locked=null
  b.kills++
  b.chain=1+(b.chainTime>0?b.chain:0)
  b.chainTime=4
  b.bonus=100+min(5,b.chain-1)*20
  b.score+=b.bonus
  b.killMark=.85
}
function hurt(s,shot){
  const b=s.battle
  if(b.invuln>0||b.respawn>0||b.practice)return
  b.hp=max(0,b.hp-shot.damage)
  b.hit=1
  b.incoming=atan2(-shot.vx,shot.vz)
  b.stagger++
  event(b,'hurt',core(s))
  if(!b.hp){
    b.deaths++
    b.respawn=2.4
    b.locked=null
    b.windup=b.chainTime=0
    event(b,'death',core(s))
  }else if(b.stagger>=(s.tune.poise||3)){
    b.stagger=0
    b.stun=.86
    b.invuln=1.15
    b.windup=0
  }else b.invuln=.19
}

function travel(s){
  const b=s.battle,p=core(s)
  for(let i=b.shots.length-1;i>=0;i--){
    const q=b.shots[i],v=unit(q.vx,q.vy,q.vz)
    const length=hypot(q.vx,q.vy,q.vz)*step
    const wall=rangeToWall(q,v,length)
    let nearest=wall,target=null
    if(q.enemy){
      if(intersect(q,v,p,1.27)<wall)target=s
    }else{
      for(const t of b.bots)if(t.hp){
        const d=intersect(q,v,t,t.radius+.23)
        if(d<nearest){nearest=d;target=t}
      }
    }
    if(target===s)hurt(s,q)
    else if(target)hit(s,target,q.damage,1,along(q,v,nearest))
    q.life-=step
    if(target||wall<length||q.life<=0)b.shots.splice(i,1)
    else{q.x+=q.vx*step;q.y+=q.vy*step;q.z+=q.vz*step}
  }
}

// The centre reticle and the player's position have different lines of sight.
// Resolve the camera cursor first. Cover is checked again from the pilot.
function cursor(s,p,range){
  const b=s.battle,t=b.locked
  if(t&&t.visible&&abs(delta(atan2(t.x-p.x,p.z-t.z),s.yaw))<.23){
    const lead=b.slot===1?min(.35,distance(p,t)/122):0
    return {x:t.x+(t.vx||0)*lead,y:t.y+(t.vy||0)*lead,z:t.z+(t.vz||0)*lead}
  }
  if(!b.ray){
    return along(p,{x:sin(s.yaw)*cos(b.aim),y:sin(b.aim),z:-cos(s.yaw)*cos(b.aim)},range)
  }
  const {origin,dir}=b.ray
  let d=rangeToWall(origin,dir,range+12)
  for(const t of b.bots)if(t.hp)d=min(d,intersect(origin,dir,t,t.radius))
  return along(origin,dir,d)
}

function attack(s){
  const b=s.battle,i=b.slot,g=gear[i],a=b.ammo[i],p=core(s)
  b.attacks++
  b.queue=0
  a.wait=g.cooldown
  if(i===2){
    b.lunge=b.locked?.visible&&distance(p,b.locked)<(s.tune.blade?24:19)
    b.windup=b.lunge?min(.48,max(.1,(distance(p,b.locked)-4)/s.tune.speed+.065)):.1
    return
  }
  b.kick=1
  if(!--a.count)a.refill=a.interval
  const v=toward(p,cursor(s,p,g.range)),damage=Math.round(g.damage*s.tune.attack)
  if(i===0){
    let nearest=rangeToWall(p,v,g.range),target
    for(const t of b.bots)if(t.hp){
      const d=intersect(p,v,t,t.radius+.045)
      if(d<nearest){nearest=d;target=t}
    }
    const to=along(p,v,nearest)
    event(b,'beam',p,{to})
    if(target)hit(s,target,damage,i,to)
  }else{
    event(b,'pulse',p)
    b.shots.push({...p,vx:v.x*122,vy:v.y*122,vz:v.z*122,life:g.range/122,enemy:false,damage})
  }
}
function sweep(s){
  const b=s.battle,p=core(s),g=gear[2]
  let landed=false
  event(b,'slash',p)
  for(const t of b.bots)if(t.hp&&t.visible){
    const d=distance(t,p)
    if(d>g.range||abs(delta(atan2(t.x-p.x,p.z-t.z),s.yaw))>1.22)continue
    if(rangeToWall(p,toward(p,t),d)<d)continue
    if(!landed)b.hitCount++
    landed=true
    hit(s,t,Math.round(g.damage*s.tune.attack*(s.tune.blade||1)),2,{x:t.x,y:t.y,z:t.z})
  }
}
export function tickBattle(s,c){
  const b=s.battle
  if(b.result||b.preview)return
  b.elapsed+=step
  for(const key of ['chainTime','hitMark','killMark','stun','miss','invuln','queue'])b[key]=max(0,b[key]-step)
  for(const [key,rate] of [['hit',3],['kick',6],['slash',2.75]])b[key]=max(0,b[key]-step*rate)
  for(const label of b.damageLabels)label.age+=step
  while(b.damageLabels[0]?.age>.56)b.damageLabels.shift()
  for(const a of b.ammo){
    a.wait=max(0,a.wait-step)
    if(a.refill>0){
      a.refill=max(0,a.refill-step)
      if(!a.refill)a.count=a.capacity
    }
  }
  if(b.respawn>0){
    b.respawn=max(0,b.respawn-step)
    if(!b.respawn){
      Object.assign(s,spawn())
      b.hp=s.tune.hp
      b.invuln=2
      b.stun=b.stagger=b.hit=b.down=b.aim=0
      b.ammo=supply(s.tune)
      b.reborn=true
      b.shots.length=0
      event(b,'spawn',core(s))
    }
  }
  tickBots(s,step)
  const disabled=b.respawn>0||b.stun>0
  b.down=clamp(b.down+(disabled?5:-6)*step,0,1)
  if(disabled){
    s.burst=0
    advance(s,{yaw:s.yaw,forward:0,right:0,down:true})
  }else{
    steer(s,c)
    if(!b.windup){
      const previous=b.slot
      if(c.slot!=null)b.slot=c.slot
      if(c.switch)b.slot=(b.slot+c.switch+3)%3
      if(previous!==b.slot)b.queue=0
    }
    if(c.fire)b.queue=.12
    const a=b.ammo[b.slot]
    if(b.queue&&!b.windup&&!a.wait&&!a.refill)attack(s)
    if(b.windup){
      if(b.lunge&&b.locked?.visible&&distance(core(s),b.locked)>4){
        c.forward=1;c.right=0;c.boost=true
      }
      b.windup=max(0,b.windup-step)
      if(b.windup<=.1)b.slash=.725+b.windup*2.75
      if(!b.windup)sweep(s)
    }
    advance(s,c)
  }
  travel(s)
  if(!b.practice){
    if(b.kills>=goal)b.result='胜利'
    else if(b.deaths>=lives||b.elapsed>=duration)b.result='挑战失败'
  }
}
