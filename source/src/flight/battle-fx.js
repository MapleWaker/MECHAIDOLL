import * as T from 'three'
import {drones} from './drones.js'
import {battleSound} from './battle-sound.js'
import {floorAt} from './simulation.js'

const V=T.Vector3
const {PI,sin,cos,min,max}=Math
const hostile=0xff1843,hot=0xff8624
const lifetime={beam:.165,pulse:.076,slash:.14,enemy:.18,hit:.27,hurt:.25,kill:.75,death:.81,spawn:.44}

// One draw for all streaks, radial flares, arcs and shock fronts. Keep the
// coloured fringe opaque enough to read against a sunlit roof.
function lightBatch(parent,camera){
  const limit=1024
  const geometry=new T.BufferGeometry()
  const data=new T.InterleavedBuffer(new Float32Array(limit*4*9),9).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
  geometry.setAttribute('tint',new T.InterleavedBufferAttribute(data,4,3))
  geometry.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,7))
  const indices=[]
  for(let i=0;i<limit*4;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3)
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute vec4 tint;
      varying vec4 light;
      varying vec2 v;
      void main(){
        v=uv;
        light=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 light;
      varying vec2 v;
      void main(){
        float d=length(v);
        float core=1.-smoothstep(.05,.28,d);
        vec3 c=mix(light.rgb,vec3(1.),core*step(0.,light.a));
        float alpha=abs(light.a)*(1.-smoothstep(.18,1.,d));
        gl_FragColor=vec4(c,alpha);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.renderOrder=4
  parent.add(mesh)
  const right=new V(),up=new V(),width=new V(),eye=new V(),axis=new V(),a=new V(),b=new V()
  const color=new T.Color()
  let count=0
  function begin(){
    right.setFromMatrixColumn(camera.matrixWorld,0)
    up.setFromMatrixColumn(camera.matrixWorld,1)
    count=0
  }
  function pair(p,n,w,opacity,v){
    const d=data.array
    let i=count
    for(let sign=-1;sign<=1;sign+=2){
      d[i++]=p.x+n.x*w*sign
      d[i++]=p.y+n.y*w*sign
      d[i++]=p.z+n.z*w*sign
      d[i++]=color.r
      d[i++]=color.g
      d[i++]=color.b
      d[i++]=opacity
      d[i++]=sign
      d[i++]=v
    }
    count=i
  }
  function streak(start,end,w,hex,power,tail=1,fade=1){
    if(count>=data.array.length)return
    color.setHex(hex)
    width.crossVectors(eye.subVectors(camera.position,start),axis.subVectors(end,start)).normalize()
    pair(start,width,w,power,0)
    pair(end,width,w*tail,power*fade,0)
  }
  function flare(p,r,hex,opacity,aspect=1){
    if(count>=data.array.length)return
    color.setHex(hex)
    pair(a.copy(p).addScaledVector(up,-r),right,r*aspect,opacity,-1)
    pair(b.copy(p).addScaledVector(up,r),right,r*aspect,opacity,1)
  }
  function arc(newer,older,hex,opacity){
    if(count>=data.array.length)return
    color.setHex(hex)
    function edge({tip,root}){
      width.subVectors(tip,root)
      a.copy(tip).addScaledVector(width,-.23)
      pair(a,width,.254,opacity,0)
    }
    edge(newer)
    edge(older)
  }
  function shadow(bot){
    if(count>=data.array.length)return
    const y=floorAt(bot.x,bot.z)+.058
    const opacity=-.46/(1+.21*max(0,bot.y-y))
    color.setHex(0x152039)
    width.set(1,0,0)
    pair(a.set(bot.x,y,bot.z-bot.radius),width,bot.radius*1.65,opacity,-1)
    pair(b.set(bot.x,y,bot.z+bot.radius),width,bot.radius*1.65,opacity,1)
  }
  function ring(p,r,w,hex,opacity){
    const segments=36
    color.setHex(hex)
    for(let i=0;i<segments&&count<data.array.length;i++){
      for(let j=i;j<=i+1;j++){
        const angle=j*2*PI/segments
        width.copy(right).multiplyScalar(cos(angle)).addScaledVector(up,sin(angle))
        pair(a.copy(p).addScaledVector(width,r),width,w,opacity,0)
      }
    }
  }
  function finish(){
    geometry.setDrawRange(0,count/6)
    if(count){
      data.clearUpdateRanges()
      data.addUpdateRange(0,count)
      data.needsUpdate=true
    }
  }
  return {begin,finish,streak,flare,ring,shadow,arc}
}

// A second draw handles actual faceted crystal fragments and their rotation.
function fragments(parent){
  const mesh=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshLambertMaterial(),192)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  parent.add(mesh)
  const shard=new T.Object3D(),color=new T.Color()
  mesh.setColorAt(0,color)
  return {
    begin(){mesh.count=0},
    add(p,r,hex,angle){
      if(mesh.count>=mesh.instanceMatrix.count)return
      shard.position.copy(p)
      shard.scale.set(r,r*1.76,r*.69)
      shard.rotation.set(angle*1.4,angle*.84,angle)
      shard.updateMatrix()
      mesh.setMatrixAt(mesh.count,shard.matrix)
      mesh.setColorAt(mesh.count++,color.setHex(hex))
    },
    finish(){
      if(mesh.count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
    }
  }
}

export function createBattleFX(scene,camera){
  const stage=new T.Group()
  stage.visible=false
  scene.add(stage)
  const drawDrones=drones(stage),audio=battleSound()
  const light=lightBatch(stage,camera),chips=fragments(stage)
  const bursts=[],blade=[],played=new Set()
  const anchors=new WeakMap()
  const tipPath=new T.CatmullRomCurve3(),gripPath=new T.CatmullRomCurve3()
  const edges=Array.from({length:2},()=>({tip:new V(),root:new V()}))
  const a=new V(),b=new V(),dir=new V(),eye=new V()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let time=0
  function reset(){
    time=0
    stage.visible=false
    bursts.length=blade.length=0
    audio.reset()
  }
  function warn(p,charge,r){
    const t=charge*charge
    const pulse=(reduced?1:.92+.08*cos(20*time))*r
    light.flare(p,pulse*(.22+.54*t),hostile,.65+.35*t)
    light.flare(p,pulse*.119,hot,charge,2+7*t)
    light.ring(p,r*(1.28-.95*charge),.107*r,hostile,.9*charge)
  }
  function bolt(shot,battle){
    const color=shot.enemy?hostile:battle.accent,size=shot.enemy?.44:.32
    dir.set(-shot.vx,-shot.vy,-shot.vz).normalize()
    b.copy(shot).addScaledVector(dir,shot.enemy?2.1:4.5)
    // For a brief moment, connect the tail to the actual emitter instead of
    // the centre of the avatar. The glowing head always stays on the shot.
    if(!shot.enemy&&battle.muzzle){
      if(!anchors.has(shot))anchors.set(shot,{at:time,p:new V().copy(battle.muzzle)})
      const anchor=anchors.get(shot)
      b.lerp(anchor.p,max(0,1-(time-anchor.at)/.114)**2)
    }
    light.streak(shot,b,size*.86,color,.96,.06,0)
    chips.add(shot,size*.56,color,time*7)
    a.copy(shot).addScaledVector(eye.subVectors(camera.position,shot).normalize(),size)
    light.flare(a,size*1.35,color,1)
  }
  function shatter(p,t,age,color,large){
    const count=large?26:8
    for(let i=0;i<count;i++){
      const h=2*(i+.5)/count-1,k=Math.sqrt(1-h*h)
      const angle=i*2.4+p.x
      dir.set(k*cos(angle),h,k*sin(angle))
      const speed=(large?8:6)*(1+.52*cos(i*32))
      a.copy(p).addScaledVector(dir,(large?.49:.1)+speed*age)
      a.y+=(large?3:1)*age-10*age*age
      b.copy(a).addScaledVector(dir,-.09*speed*(1-t))
      light.streak(a,b,large?.104:.068,i%2?hot:color,1-t,.18,0)
      if(large&&i%2===0)chips.add(a,(1-t)*.21,i%4?0x293141:color,i+age*9)
    }
  }
  function burst(e){
    const {type,p,to,age,color}=e
    const t=age/lifetime[type],f=1-t
    if(type==='beam'){
      light.streak(p,to,.16*f+.05,color,1-t*t,1.48)
      light.flare(to,.48*f,color,f)
    }
    if(type==='kill'||type==='death'){
      light.flare(p,2.95*f,hot,min(1,2*f*f))
      light.ring(p,.4+4.1*(1-f*f),f*.29,color,f)
      shatter(p,t,age,color,true)
    }else if(type==='hit'||type==='hurt'){
      light.flare(p,1.42*f,color,f)
      light.ring(p,.38+1.03*t,.12*f,color,f)
      shatter(p,t,age,color,false)
    }else if(type==='spawn'){
      light.ring(p,1.12+1.82*f,.14,0x85ebff,f)
    }else{
      const size=type==='enemy'?1.48:type==='pulse'?.37:.72
      light.flare(p,size*f,color,f)
      light.flare(p,.11*f,color,.86*f,8*size)
    }
  }
  function slash(s){
    const {slash,muzzle,accent}=s.battle
    // Sample the real hand-to-tip segment. This works for either handedness
    // and follows a moving player through a dash without a canned arc.
    if(s.battle.slot===2&&slash>.26&&muzzle&&blade[0]?.time!==time){
      const grip=muzzle.grip??a.set(s.x,s.y+1.33,s.z)
      blade.unshift({tip:new V().copy(muzzle),root:new V().copy(grip),time})
      light.flare(muzzle,.28,accent,.92)
    }
    while(blade.length&&time-blade.at(-1).time>.16)blade.pop()
    if(blade.length<2)return
    tipPath.points=blade.map(e=>e.tip)
    gripPath.points=blade.map(e=>e.root)
    const divisions=max(20,blade.length-1)
    const age=time-blade[0].time,duration=blade[0].time-blade.at(-1).time
    for(let i=0;i<=divisions;i++){
      const u=i/divisions,edge=edges[i%2],prev=edges[1-i%2]
      tipPath.getPoint(u,edge.tip)
      gripPath.getPoint(u,edge.root)
      if(!i)continue
      const f=1-(age+duration*u)/.16
      light.arc(prev,edge,accent,.63*f)
      light.streak(prev.tip,edge.tip,.152*f,accent,f)
    }
  }
  function update(s,dt){
    const battle=s.battle
    if(!battle||battle.preview){
      if(stage.visible)reset()
      return
    }
    stage.visible=true
    time+=dt
    light.begin()
    chips.begin()
    drawDrones(battle.bots,time,warn)
    for(const bot of battle.bots)if(bot.hp>0)light.shadow(bot)
    for(const shot of battle.shots)bolt(shot,battle)
    for(let i=bursts.length-1;i>=0;i--){
      const e=bursts[i]
      e.age+=dt
      if(e.age>=lifetime[e.type])bursts.splice(i,1)
    }
    played.clear()
    for(const e of battle.events){
      if(!lifetime[e.type])continue
      if(!played.has(e.type))audio.play(e.type)
      played.add(e.type)
      const own=e.type==='beam'||e.type==='pulse'||e.type==='slash'
      const p=new V().copy(own&&battle.muzzle?battle.muzzle:e)
      const color=own||e.type==='hit'?battle.accent:hostile
      bursts.push({type:e.type,p,to:e.to,age:0,color})
    }
    for(const e of bursts)burst(e)
    slash(s)
    light.finish()
    chips.finish()
  }
  return {update,reset,enable:audio.enable}
}
