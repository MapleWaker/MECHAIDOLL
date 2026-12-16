import * as T from 'three'
import {flightSound} from './sound.js'
import {maxSpeed} from './simulation.js'

const V=T.Vector3
const saturate=n=>Math.min(1,Math.max(0,n))
const historySize=48

// Join all the plumes, wakes and streaks into a single dynamic draw.
function ribbons(){
  const geometry=new T.BufferGeometry()
  const buffer=()=>new T.BufferAttribute(new Float32Array(1024*3),3).setUsage(T.DynamicDrawUsage)
  const position=buffer(),tint=buffer()
  const index=new T.BufferAttribute(new Uint16Array(1024*3),1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',position)
  geometry.setAttribute('tint',tint)
  geometry.setIndex(index)
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      attribute vec3 tint;
      varying vec3 fx;
      void main(){
        fx=tint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 fx;
      void main(){
        float r=abs(fx.x);
        float core=1.-smoothstep(.06,.38,r);
        vec3 blue=mix(vec3(.015,.28,1.),vec3(.09,.85,1.),1.-smoothstep(.24,.75,r));
        vec3 color=mix(blue,vec3(1.),max(fx.z,core));
        float alpha=mix(1.-smoothstep(.0,.97,r),1.,core);
        gl_FragColor=vec4(color,alpha*fx.y);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  let vertices=0,indices=0
  function pair(first,p,dir,radius,opacity,white=0){
    const n=vertices
    for(const side of [-1,1]){
      const w=radius*side
      position.setXYZ(vertices,p.x+dir.x*w,p.y+dir.y*w,p.z+dir.z*w)
      tint.setXYZ(vertices++,side,opacity,white)
    }
    if(!first){
      index.setXYZ(indices,n-2,n-1,n)
      index.setXYZ(indices+3,n,n-1,n+1)
      indices+=6
    }
  }
  function finish(){
    // With an empty draw range Three can still compile the shader before
    // the first boost, rather than stalling the first burst of acceleration.
    geometry.setDrawRange(0,indices)
    if(indices)position.needsUpdate=tint.needsUpdate=index.needsUpdate=true
    vertices=indices=0
  }
  return {mesh,pair,finish,dispose(){geometry.dispose();material.dispose();mesh.removeFromParent()}}
}

// V4-003 anchors live on the moving part, in its own millimetre coordinates.
// Sample the outermost vertex once so each ribbon tracks its feather's sweep.
function wing(part){
  const attr=part.children[0].geometry.attributes.position
  const tip=new V()
  for(let i=0;i<attr.count;i++){
    if((attr.getX(i)-tip.x)*part.rest.x>0)tip.fromBufferAttribute(attr,i)
  }
  const samples=Array.from({length:historySize},()=>({p:new V(),opacity:0,time:-1}))
  return {part,tip,samples,head:0}
}

export function createFX(scene,craft,parts,camera){
  const audio=flightSound()
  const {pair,mesh,finish,dispose}=ribbons()
  scene.add(mesh)
  const tips=parts.filter(p=>/翼长翎白尖$|上翼彗弧主甲$|下翼彗尾后掠甲$/.test(p.label)).map(wing)
  const vents=parts.filter(p=>/背包风栅$|背包风道$|推进器外壳$/.test(p.label)).map(p=>({
    node:p,side:Math.sign(p.rest.x),offset:/风栅$/.test(p.label)?new V(0,-9.43,-5.75):new V(0,0,-p.dims.z*.52)
  }))
  if(!vents.length){
    const pack=parts.filter(p=>p.mod==='pack')
    const depth=Math.min(...pack.map(p=>p.rest.z-p.dims.z/2))
    for(const side of [-1,1])vents.push({node:craft,side,offset:new V(side*12,74,Math.max(-50,depth))})
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  const point=new V(),origin=new V(),dir=new V(),width=new V(),eye=new V()
  const up=new V(0,1,0),ring=new V()
  let time=0,grounded=true,boost=false,power=0,flash=0,ripple=0,force=0,passed=0
  function reset(){
    for(const {samples} of tips)for(const sample of samples)sample.time=-1
    power=flash=ripple=time=passed=0
    grounded=true
    boost=false
    finish()
    audio.update(0,0)
  }
  function billboard(p,axis){
    width.crossVectors(eye.subVectors(camera.position,p),axis).normalize()
  }
  function trail(tip,opacity,right){
    const {part,samples}=tip
    tip.head=(tip.head+1)%historySize
    const latest=samples[tip.head]
    latest.p.copy(tip.tip).applyMatrix4(part.matrixWorld)
    latest.time=time
    latest.opacity=opacity
    const lower=part.label.includes('下')
    // Shorten the upwind wake in a strafe before it sweeps across the pilot.
    const leading=saturate(-Math.sign(part.rest.x)*right/46)
    const duration=(lower?.105:.18)*(1-.87*leading)
    let prev=latest
    for(let i=1;i<historySize;i++){
      const sample=samples[(tip.head+historySize-i)%historySize]
      const age=(time-sample.time)/duration
      if(sample.time<0||prev.opacity+sample.opacity===0)break
      dir.subVectors(prev.p,sample.p)
      billboard(prev.p,dir)
      if(i===1)pair(true,prev.p,width,.065,prev.opacity)
      const fade=saturate(1-age)
      pair(false,sample.p,width,(lower?.046:.081)*(.32+.68*fade),fade*sample.opacity)
      if(age>=1)break
      prev=sample
    }
  }
  function plume(part,lift,right){
    origin.copy(part.offset).applyMatrix4(part.node.matrixWorld)
    dir.set(part.side*.42+right/50,-.38-lift,-1).transformDirection(craft.matrixWorld)
    billboard(origin,dir)
    const f=power*(1+.046*Math.sin(113*time))+.34*flash
    const r=.055+.128*f
    pair(true,origin,width,.091,power)
    pair(false,point.copy(origin).addScaledVector(dir,.14*f),width,r,power)
    pair(false,point.copy(origin).addScaledVector(dir,.79*f),width,r*.62,power*.83)
    pair(false,point.copy(origin).addScaledVector(dir,1.65*f),width,.012,0)
    // A soft halo stays visible when looking straight into the plume.
    dir.copy(camera.position).sub(origin).normalize()
    width.crossVectors(dir,up).normalize()
    dir.cross(width).normalize()
    pair(true,point.copy(origin).addScaledVector(dir,-1.7*r),width,r,0)
    pair(false,origin,width,r*1.88,power*.68)
    pair(false,point.copy(origin).addScaledVector(dir,1.7*r),width,r,0)
  }
  function wash(){
    const radius=.45+(1-ripple*ripple)*2.25
    for(let i=0;i<=48;i++){
      const a=i*Math.PI/24
      width.set(Math.cos(a),0,Math.sin(a))
      point.copy(ring).addScaledVector(width,radius)
      pair(i===0,point,width,.15+.15*ripple,force*ripple*.62,.68)
    }
  }
  // Sparse, brief streaks at the periphery, travelling opposite the velocity.
  function wind(s,speed){
    const spread=Math.tan(camera.fov*Math.PI/360)
    dir.set(-s.vx,-s.vy,-s.vz).normalize()
    for(let i=0;i<28;i++){
      const phase=(time*3.4+.618*i)%1,a=i*2.4,z=1.6+(i%5)*.4
      const d=z*spread*(.75+.34*phase)
      origin.set(Math.cos(a)*camera.aspect*d,Math.sin(a)*d,-z)
        .applyQuaternion(camera.quaternion).add(camera.position)
      billboard(origin,dir)
      const alpha=Math.sin(phase*Math.PI)*(.26*speed+.32*flash)
      const len=(.45+.38*phase)*(speed+.5*flash)
      pair(true,origin,width,.001,0)
      pair(false,point.copy(origin).addScaledVector(dir,.54*len),width,.0046,alpha,1)
      pair(false,point.copy(origin).addScaledVector(dir,len),width,.0005,0)
    }
  }
  function update(s,dt){
    time+=dt
    const speed=saturate(Math.hypot(s.vx,s.vy,s.vz)/maxSpeed)
    const liftOff=grounded&&!s.grounded&&s.vy>0
    const impact=!grounded&&s.grounded?s.landing:0
    const ignition=s.boost&&!boost||liftOff
    grounded=s.grounded
    boost=s.boost
    const throttle=boost?1:s.lift?.78:s.hover?.43:0
    power=T.MathUtils.damp(power,throttle,throttle>power?38:13,dt)
    flash=ignition?1:Math.max(0,flash-dt*4.6)
    if(liftOff||impact||ignition&&grounded){
      ring.set(s.x,s.y+.055,s.z)
      ripple=1
      force=impact||1
    }else ripple=Math.max(0,ripple-dt*3.1)
    const wake=saturate((speed-.31)*1.5)*.84
    for(const tip of tips)trail(tip,wake,s.right)
    if(power>.01)for(const part of vents)plume(part,s.boost?.10:s.lift||s.hover?1.6:0,s.right)
    if(ripple>0)wash()
    if(!reduce&&speed>.51)wind(s,(speed-.51)*2)
    finish()
    audio.update(speed,power,ignition,impact,s.passed>passed)
    passed=s.passed
  }
  return {update,reset,enable:audio.enable,dispose(){dispose();audio.dispose()}}
}
