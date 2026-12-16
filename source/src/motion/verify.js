import {createRig,joints,limits,restPose,legScale,extras} from './rig.js'
import {actions} from './library.js'
import {bodyModel,clearArms} from './body.js'
import {targets,touch} from './props.js'
import {lowest} from './detail.js'
import {mechanical} from '../kit.js'
import {mechanismClearance} from './clearance.js'

function checkMechanisms(rig,require){
  const {controls,links}=mechanical
  const pose=restPose(),moving=rig.parts.filter(p=>links.some(link=>link.parts.includes(p.idCode)))
  for(const [i,control] of controls.entries()){
    let responds=false
    for(let n=0;n<=100;n++){
      pose.mechanisms[i]=n
      rig.apply(pose)
      for(const p of moving){
        require(Number.isFinite(p.position.lengthSq())&&Math.abs(p.quaternion.lengthSq()-1)<1e-6,
          control.id+' '+n+'% '+p.idCode+' 变换无效')
        if(p.position.distanceTo(p.rest)>1e-5||Math.abs(p.quaternion.w)<.99999999)responds=true
      }
    }
    require(responds,control.id+' 在整个行程中没有带动零件')
    pose.mechanisms[i]=control.rest
  }
  const crossings=mechanismClearance(rig,links)
  console.log('机械机构',controls.map(c=>c.name).join('、'),links.length,'个关节，',moving.length,'组零件')
  for(const hit of crossings)console.log('建议复核新增相交',hit.parts.join(' / '),hit.id??'机构联动行程',hit.percent+'%')
  return {controls,links,crossings}
}

// Node check/build only. Use the same profiles, anatomic limits, contact
// volumes and motion library as the page. Never adjust the source model.
export function verifyMotion(parts){
  const rig=createRig(parts)
  const require=(ok,message)=>{if(!ok)throw Error('动作核验失败 · '+message)}
  const names=Object.keys(joints),keys=[...names,...extras]
  require(new Set(parts.map(rig.jointFor)).size===names.length,'关节缺少零件')
  const steps=240,tolerance=1e-4*legScale,contacts={}
  const body=bodyModel(rig),clips=actions(rig)
  rig.apply(restPose())
  const anchors=rig.feet.map(f=>f.center.clone())
  const knee=rig.nodes.filter(n=>n.id==='kneeR').flatMap(n=>n.groups)
  for(const [name,clip] of Object.entries(clips)){
    const sample=t=>{
      const p=clip.sample(t)
      clearArms(rig,body,p)
      touch(rig,p,name,t)
      return p
    }
    let prev=sample(1)
    for(let i=0;i<=steps;i++){
      const t=i/steps,pose=sample(t)
      for(const id of keys)limits(id).forEach(([label,min,max],k)=>{
        const v=pose[id][k]
        require(v>=min-.0001&&v<=max+.0001,name+' '+i+' '+id+label+' 越界 '+v)
        require(Math.abs(v-prev[id][k])<(i?18:.0001),name+' '+i+' '+id+' 衔接跳变')
      })
      prev=pose
      rig.apply(pose,0,undefined,t,clip.seconds)
      const target=targets(name,t)
      if(target?.grip===1)for(const [s,point] of Object.entries(target.goals)){
        const gap=rig.hands[s].distanceTo(point)
        require(gap<.25*legScale,name+' 手掌未碰到把手 '+s+' '+gap.toFixed(2)+' mm')
      }
      for(const [j,foot] of rig.feet.entries()){
        require(Number.isFinite(foot.height)&&foot.height>=-tolerance,name+' 足底高度')
        const phase=(t+j*.5)%1
        if(name==='walk'&&phase<clip.stance){
          const travel=(clip.stance/2-phase)*clip.velocity*clip.seconds
          require(Math.abs(foot.height)<tolerance,'行走支撑脚悬空 '+i+' '+foot.height)
          require(Math.abs(foot.center.x-anchors[j].x)<tolerance&&
            Math.abs(foot.center.z-anchors[j].z-travel)<tolerance,'行走支撑脚滑动 '+i)
        }
      }
      if(name==='kneel'&&i===steps/2){
        require(Math.abs(lowest(knee))<.1*legScale&&rig.feet.every(f=>f.height<.1*legScale),'单膝跪地未落稳，请核对膝轴和足尖')
      }
      // Boxes overestimate thin, curved and hollow pieces. Record the strongest
      // signal per clip for visual inspection rather than rejecting the model.
      const hit=body.contacts()[0]
      if(hit&&hit.depth>(contacts[name]?.mm??legScale*2)){
        contacts[name]={parts:[hit.a.idCode,hit.b.idCode],phase:+t.toFixed(4),mm:+hit.depth.toFixed(3)}
      }
    }
  }
  const report={joints:names.length,axes:names.reduce((n,id)=>n+limits(id).length,0),clips:Object.keys(clips).length,samples:steps+1,contacts}
  if(rig.mechanisms.length)report.mechanisms=checkMechanisms(rig,require)
  rig.apply(restPose())
  for(const p of parts){
    require(p.position.distanceTo(p.rest)<tolerance&&Math.abs(p.quaternion.w-1)<1e-6,p.idCode+' 未复位')
    for(const m of p.children)require(m.position.length()<tolerance&&Math.abs(m.quaternion.w-1)<1e-6,p.idCode+' 子件未复位')
  }
  return report
}
