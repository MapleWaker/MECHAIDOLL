import {buildings} from './field-layout.js'

const {abs,sin,cos,hypot,atan2,min,max}=Math
const clamp=(v,lo,hi)=>max(lo,min(hi,v))
const walls=buildings.map(({x,z,w,d,h})=>({
  left:x-w/2,right:x+w/2,back:z-d/2,front:z+d/2,h
}))

// Intersect a unit ray with each solid hangar and the deck. Parallel rays
// on a wall are valid intersections, so avoid division by zero on each axis.
export function rangeToWall(origin,dir,maxDist){
  const {x,y,z}=origin
  let nearest=dir.y<0?min(maxDist,max(0,-y/dir.y)):maxDist
  for(const b of walls){
    let lo=0,hi=nearest
    if(dir.x){
      const a=(b.left-x)/dir.x,c=(b.right-x)/dir.x
      lo=max(lo,min(a,c));hi=min(hi,max(a,c))
      if(lo>hi)continue
    }else if(x<b.left||x>b.right)continue
    if(dir.z){
      const a=(b.back-z)/dir.z,c=(b.front-z)/dir.z
      lo=max(lo,min(a,c));hi=min(hi,max(a,c))
      if(lo>hi)continue
    }else if(z<b.back||z>b.front)continue
    if(dir.y){
      const a=-y/dir.y,c=(b.h-y)/dir.y
      lo=max(lo,min(a,c));hi=min(hi,max(a,c))
      if(lo>hi)continue
    }else if(y<0||y>b.h)continue
    nearest=lo
  }
  return nearest
}

const profiles=[
  {kind:'scout',hp:70,radius:1.75,range:19,lift:1.7,pace:23,strafe:5,damage:10,windup:.75,recovery:2.6},
  {kind:'guard',hp:125,radius:2,range:36,lift:3.4,pace:18,strafe:2.6,damage:15,windup:1.1,recovery:2.45},
  {kind:'ace',hp:95,radius:1.65,range:28,lift:6,pace:29,strafe:9,damage:11,windup:.8,recovery:2.6}
]

export const botTier=battle=>battle.practice?0:min(2,Math.floor((battle.kills||0)/4))

export function createBots(){
  return [[0,3,128],[-10,5,108],[13,8,84]].map(([x,y,z],id)=>{
    const {kind,hp,radius}=profiles[id]
    return {id,kind,radius,hp,maxHp:hp,x,y,z,yaw:atan2(-x,z-148),
      vx:0,vy:0,vz:0,flash:0,charge:0,stun:0,respawn:0,visible:true,age:0,crossing:0,cooldown:[1,1.3,2.45][id]}
  })
}

// Keep the whole drone clear of edges even when it banks past a roof.
function minHeight(x,z,r){
  let floor=0
  for(const b of walls){
    if(x>b.left-r&&x<b.right+r&&z>b.back-r&&z<b.front+r)floor=max(floor,b.h)
  }
  return floor+r+.35
}

function sight(b,s){
  const x=s.x-b.x,y=s.y+1.25-b.y,z=s.z-b.z
  const dist=hypot(x,y,z)||.001
  const dir={x:x/dist,y:y/dist,z:z/dist}
  b.visible=rangeToWall(b,dir,dist)>=dist
  return {dir,dist}
}

function respawn(b,s){
  const {events,bots}=s.battle
  // Look for open space near the current player, preferring the forward arc.
  const distance=profiles[b.id].range+12
  let fallback
  for(let i=0;i<12;i++){
    const angle=s.yaw+[0,-.55,.55][b.id]+i*2.4
    b.x=clamp(s.x+sin(angle)*distance,-132,132)
    b.z=clamp(s.z-cos(angle)*distance,-177,177)
    b.y=max(minHeight(b.x,b.z,b.radius),min(47,s.y+4+b.id*2))
    if(hypot(s.x-b.x,s.z-b.z)<15)continue
    if(bots.some(a=>a!==b&&!a.respawn&&hypot(a.x-b.x,a.y-b.y,a.z-b.z)<8))continue
    if(!fallback)fallback={x:b.x,y:b.y,z:b.z}
    sight(b,s)
    if(b.visible){fallback=null;break}
  }
  if(fallback)Object.assign(b,fallback)
  b.yaw=atan2(s.x-b.x,b.z-s.z)
  b.maxHp=Math.round(profiles[b.id].hp*(1+.15*botTier(s.battle)))
  b.hp=b.maxHp
  b.age=b.flash=b.stun=b.charge=b.crossing=0
  b.cooldown=1.1-.24*botTier(s.battle)
  events.push({type:'spawn',x:b.x,y:b.y,z:b.z})
}

function steer(b,p,s,dt){
  const dx=s.x-b.x,dz=s.z-b.z,d=hypot(dx,dz)
  const yaw=d>.01?atan2(dx,-dz):b.yaw,delta=yaw-b.yaw
  b.yaw+=atan2(sin(delta),cos(delta))*(1-Math.exp(-12*dt))
  const phase=b.age*(.95+b.id*.32)+b.id*2
  const pace=p.pace+clamp((d-48)*.55,0,20)
  // Continue past the lip of a roof after reacquiring sight. Reversing
  // immediately would strand a drone on the edge, unable to finish a warning.
  b.crossing=b.visible?max(0,b.crossing-dt):.65
  const advance=b.crossing?min(pace,d*2):clamp((d-p.range)*1.8,-p.pace*.6,pace)
  let side=p.strafe*(1+.25*botTier(s.battle))*sin(phase)
  if(b.flash>0)side+=Math.sign(cos(phase))*p.pace*.66
  if(b.charge>0)side*=.4
  let vx=sin(yaw)*advance+cos(yaw)*side,vz=-cos(yaw)*advance+sin(yaw)*side
  for(const other of s.battle.bots){
    if(b===other||other.respawn)continue
    const x=b.x-other.x,z=b.z-other.z,r=hypot(x,z)
    if(r>0&&r<9){vx+=x/r*(9-r)*2;vz+=z/r*(9-r)*2}
  }
  // Give the near target a short settling period in the initial framing.
  const gain=clamp((b.age-.45)*2,0,1)
  vx*=gain;vz*=gain
  const x=clamp(b.x+vx*dt,-132,132),z=clamp(b.z+vz*dt,-177,177)
  const next=minHeight(x,z,b.radius)
  const ahead=minHeight(b.x+vx*.45,b.z+vz*.45,b.radius)
  const aimHeight=max(next,ahead,min(47,s.y+1.25+p.lift+sin(phase*.8)*.7))
  const speed=next>b.y?22:clamp((aimHeight-b.y)*5,-18,22)
  b.y+=speed*dt
  if(b.y>=next){b.x=x;b.z=z}
}

function fire(b,p,s,dt){
  const {dir,dist}=sight(b,s)
  const {practice,respawn,invuln,shots,events}=s.battle
  if(practice||respawn>0||!b.visible||dist>62){
    b.charge=0
    return
  }
  b.cooldown=max(0,b.cooldown-dt)
  if(b.cooldown>0||invuln>0)return
  b.charge+=dt/p.windup
  if(b.charge<1)return
  const {x,y,z}=b
  // A straight, non-tracking pulse. The pilot can evade after the warning.
  const speed=39
  shots.push({x,y,z,vx:dir.x*speed,vy:dir.y*speed,vz:dir.z*speed,enemy:true,damage:p.damage+4*botTier(s.battle),life:2})
  events.push({type:'enemy',x,y,z})
  b.charge=0
  b.cooldown=p.recovery*(1-.14*botTier(s.battle))
}

export function tickBots(s,dt){
  if(dt<=0)return
  for(const b of s.battle.bots){
    b.vx=b.vy=b.vz=0
    if(b.respawn>0){
      b.visible=false
      b.charge=b.flash=b.stun=0
      b.respawn=max(0,b.respawn-dt)
      if(b.respawn>1e-8)continue
      b.respawn=0
      respawn(b,s)
      sight(b,s)
      continue
    }
    const p=profiles[b.id]
    b.age+=dt
    b.flash=max(0,b.flash-dt*4)
    if(b.stun>0){
      b.stun=max(0,b.stun-dt)
      b.charge=0
      sight(b,s)
      continue
    }
    const {x,y,z}=b
    steer(b,p,s,dt)
    b.vx=(b.x-x)/dt
    b.vy=(b.y-y)/dt
    b.vz=(b.z-z)/dt
    fire(b,p,s,dt)
  }
}
