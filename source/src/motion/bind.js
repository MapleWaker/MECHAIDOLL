// Build only. Resolve the actual paint groups after assembly, before rig validation.
// Use the centre of a named bearing, or the seam between neighbouring shells,
// when no local pivot was marked. Never guess the owner of an unknown limb.
import {T} from '../kit.js'
const arms={shaft:'shaft',shield:null,upper:'shoulder',fore:'elbow',hand:'wrist'}
const legs={thigh:'hip',guard:null,shin:'knee',foot:'ankle'}
const waist={base:'waist',front:'front',rear:'rear',skirt:'skirt',centerFront:'centerFront',centerRear:'centerRear'}
const rules={
  arm:[[/肩.*[座轴窝]/,'shaft'],[/肩/,'shield'],[/上臂|大臂/,'upper'],[/前臂|护臂|小臂|肘|腕/,'fore'],[/手|指|掌/,'hand']],
  leg:[[/大腿|髋/,'thigh'],[/膝/,'guard'],[/小腿|胫/,'shin'],[/足|靴|脚|跟|踝|前掌/,'foot']]
}
const bearings={head:/颈.*[轴台]/,waist:/腰.*轴/,elbow:/肘.*[轴链]/,wrist:/腕轴/,hip:/髋.*[座轴球]/,knee:/膝.*[轴链节]/,ankle:/踝.*[轴节]/}
const V=T.Vector3
const mirrored=a=>a.clone().setX(-a.x)
const box=parts=>{
  const b=new T.Box3()
  for(const p of parts)b.union(new T.Box3().setFromCenterAndSize(p.rest,p.dims))
  return b
}
function seam(above,below){
  const a=box(above),b=box(below)
  return new V(...['x','y','z'].map(k=>(Math.max(a.min[k],b.min[k])+Math.min(a.max[k],b.max[k]))/2))
}
export function inferMotion(parts,height){
  const tagged={},buckets={},pivots={},bindings={}
  for(const p of parts){
    const kind=p.mod.replace(/[LR]$/,'')
    const allowed=kind==='arm'?arms:kind==='leg'?legs:kind==='waist'?waist:{[kind]:kind}
    const role=p.binding?.role??(rules[kind]?rules[kind].find(([rx])=>rx.test(p.label))?.[1]:kind==='waist'?'base':kind)
    if(!Object.hasOwn(allowed,role))throw Error(p.name+' 缺少明确的关节，请用 bind 指定 '+Object.keys(allowed).join(' / '))
    const side=p.mod.endsWith('R')||(['front','rear','skirt'].includes(role)&&p.rest.x<0)?'R':''
    const key=role+side
    ;(buckets[key]??=[]).push(p)
    if(p.binding?.point){
      const axis=allowed[role]+side
      if(!allowed[role]||['chest','pack'].includes(role)||tagged[axis])throw Error(p.name+' 轴心重复或不适用 '+role)
      tagged[axis]=p.binding.point
    }
  }
  for(const [k,group] of Object.entries(buckets)){
    if(!['head','chest','pack'].includes(k))bindings[k]=group.map(p=>p.idCode)
  }
  for(const key of ['head','chest','base',...['','R'].flatMap(s=>['upper','fore','hand','thigh','shin','foot'].map(k=>k+s))]){
    if(!buckets[key])throw Error('缺少 '+key+'，请检查分件和 bind 归属')
  }
  const inferred=[]
  function locate(axis,above,below,side=''){
    const key=axis+side
    let point=tagged[key]
    if(!point){
      const adjacent=[...above,...below]
      // A combined “上臂与肘轴” part has its centre on the arm, not the pin.
      const bearing=adjacent.find(p=>bearings[axis]?.test(p.label)&&!/[与及和+、]/.test(p.label))
      point=bearing?.rest??seam(above,below)
      inferred.push(key)
    }
    if(side&&['hip','knee','ankle','front','rear','skirt'].includes(axis)){
      if(mirrored(point).distanceTo(new V(...pivots[axis]))>height*.001)
        throw Error('左右轴心不对称 '+axis+'，请核对局部坐标')
    }else pivots[key]=point.toArray()
  }
  locate('head',buckets.head,buckets.chest)
  locate('waist',buckets.chest,buckets.base)
  const result={height,bindings,pivots}
  for(const s of ['','R']){
    const get=role=>buckets[role+s]
    locate('shaft',buckets.chest,get('shaft')??get('upper'),s)
    locate('shoulder',get('shaft')??get('shield')??buckets.chest,get('upper'),s)
    locate('elbow',get('upper'),get('fore'),s)
    locate('wrist',get('fore'),get('hand'),s)
    locate('hip',buckets.base,get('thigh'),s)
    locate('knee',get('thigh'),[...get('shin'),...get('guard')??[]],s)
    locate('ankle',get('shin'),get('foot'),s)
    for(const role of ['front','rear','skirt',...s?[]:['centerFront','centerRear']]){
      if(get(role))locate(role,buckets.base,get(role),s)
    }
    result['sole'+s]=get('foot').filter(p=>Math.abs(p.rest.y-p.dims.y/2)<1e-4).map(p=>p.idCode)
    if(!result['sole'+s].length)throw Error('足底未接触 Y=0，请核对 '+bindings['foot'+s].join(' '))
  }
  if(inferred.length)console.log('请在动作试玩中核对按几何推算的轴心',inferred.join(' '))
  return result
}
