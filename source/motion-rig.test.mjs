import {test} from 'node:test'
import assert from 'node:assert/strict'
import {T,parts} from './src/kit.js'
import {setup,refs} from './src/model.js'
import {createRig,joints,limits,restPose} from './src/motion/rig.js'
import {clips} from './src/motion/clips.js'

setup()
const original=parts.map(p=>p.position.clone())
const rig=createRig(parts)
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-5, label+' '+a+' ≠ '+b)

test('白隼的 96 组零件均有关节归属，循环摆动后仍能精确回到装配位',()=>{
  assert.equal(parts.length,96)
  assert.deepEqual(new Set(parts.map(rig.jointFor)),new Set(Object.keys(joints)))
  for(let i=0;i<40;i++)rig.apply(clips.run.sample(i/40))
  rig.apply(restPose())
  parts.forEach((p,i)=>{
    near(p.position.distanceTo(original[i]),0,p.idCode)
    near(p.quaternion.angleTo(new T.Quaternion()),0,p.idCode)
  })
})

test('屈左肘时前臂和手随铰链运动，转腰带动双臂但不带动腿',()=>{
  rig.apply({...restPose(),waist:[25,0,0],elbowL:[70]})
  const pivot=new T.Vector3(35.7,73.82,-6.23)
  for(const p of [refs.E07,refs.E08,refs.E12,refs.F12]){
    const target=p.rest.clone()
    if(p===refs.E08||p===refs.E12)target.sub(pivot).applyEuler(new T.Euler(-70*Math.PI/180,0,0)).add(pivot)
    target.applyEuler(new T.Euler(0,25*Math.PI/180,0))
    near(p.position.distanceTo(target),0,p.idCode)
  }
  near(refs.G02.position.distanceTo(refs.G02.rest),0,'左膝')
})

// 精确遍历组装后的鞋底和护甲顶点，独立核对关节系统报告的触地高度。
const boots=['legL','legR'].map(mod=>parts.filter(p=>p.mod===mod&&Number(p.idCode.slice(1))>=7))
const box=new T.Box3()
function ground(pose){
  rig.apply(pose)
  const heights=boots.map((boot,i)=>{
    const low=Math.min(...boot.map(p=>box.setFromObject(p,true).min.y))
    near(low,rig.feet[i].height,boot[0].mod)
    return low
  })
  near(Math.min(...heights),pose.air[0],'最低点')
  return heights
}

test('每个动作循环平滑衔接，各轴在限位内，脚底与地面或腾空高度相符',()=>{
  for(const [key,{sample}] of Object.entries(clips)){
    const start=Object.values(sample(0)).flat()
    Object.values(sample(1)).flat().forEach((v,i)=>near(v,start[i],key))
    let prev=start
    for(let i=0;i<=200;i++){
      const pose=sample(i/200)
      for(const id in joints)limits(id).forEach(([name,min,max],j)=>{
        const value=pose[id][j]
        assert.ok(value>=min-1e-5&&value<=max+1e-5,[key,i,id,name,value].join(' '))
      })
      const frame=Object.values(pose).flat()
      assert.ok(frame.every((v,j)=>Math.abs(v-prev[j])<10),key+' 第 '+i+' 帧跳变')
      prev=frame
      ground(pose)
    }
  }
  ground({...restPose(),ankleL:[25,10],ankleR:[-17,3]})
  assert.ok(ground(clips.jump.sample(.5)).every(y=>y>20))
  assert.ok(ground(clips.jump.sample(.75)).every(y=>y<1e-5))
})

test('行走时双脚轮流支撑，承重脚贴地、无横滑且沿纵向匀速后移',()=>{
  for(const [i,p] of [refs.G09,refs.H09].entries()){
    for(let step=0;step<=60;step++){
      const heights=ground(clips.walk.sample((step/100+i*.5)%1))
      near(heights[i],0,p.idCode)
      near(p.position.x,p.rest.x,p.idCode)
      near(p.position.z-p.rest.z,12.5-25*step/60,p.idCode)
      if(step===30)assert.ok(heights[1-i]>8)
    }
  }
})
