import {T} from '../kit.js'

const paired=['shaft','shield','upper','fore','hand','front','rear','skirt','thigh','guard','shin','foot']
const center=['base','centerFront','centerRear']
const arms=['shaft','shoulder','elbow','wrist']
const legs=['hip','knee','ankle']
const skirts=['front','rear','skirt']
const mirror=id=>id.replace(/^E/,'F').replace(/^G/,'H')
const check=(ok,label)=>{if(!ok)throw Error('动作标定无效 · '+label)}

// 设计稿和实物尺寸使用同一比例。三轴坐标都以装配态为准，右侧覆盖值为带符号的绝对坐标。
export function calibrate({height,motion:m}){
  check(m&&Number.isFinite(m.height)&&m.height>0&&m.pivots&&m.bindings,'height / pivots / bindings')
  const scale=height/m.height,points={},groups={}
  const allowed=['waist','head',...center.slice(1),...arms,...legs,...skirts,...arms.map(k=>k+'R')]
  for(const [key,v] of Object.entries(m.pivots)){
    check(allowed.includes(key)&&Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),'pivots.'+key)
    points[key]=new T.Vector3(...v).multiplyScalar(scale)
  }
  for(const key of ['waist','head',...arms,...legs])check(points[key],'缺少轴心 '+key)
  const {hip,knee,ankle}=points
  check(height>points.head.y&&points.head.y>points.waist.y&&points.waist.y>hip.y&&
    hip.y>knee.y&&knee.y>ankle.y&&ankle.y>0&&hip.x>0&&knee.x>0&&ankle.x>0,'检查头、腰、髋、膝、踝坐标和方向')
  for(const [key,ids] of Object.entries(m.bindings)){
    const role=key.replace(/R$/,'')
    const prefix=center.includes(key)||skirts.includes(role)?'D':
      ['shaft','shield','upper','fore','hand'].includes(role)?(key.endsWith('R')?'F':'E'):(key.endsWith('R')?'H':'G')
    check((center.includes(key)||paired.includes(role))&&Array.isArray(ids)&&
      ids.every(id=>typeof id==='string'&&id.startsWith(prefix)&&/^[D-H]\d\d$/.test(id)),'bindings.'+key)
    groups[key]=ids
  }
  for(const key of [...arms,...legs,...skirts]){
    if(points[key]&&!points[key+'R'])points[key+'R']=points[key].clone().setX(-points[key].x)
  }
  for(const key of paired){
    groups[key]??=[]
    groups[key+'R']??=skirts.includes(key)?[]:groups[key].map(mirror)
  }
  for(const side of ['','R']){
    for(const key of ['upper','fore','hand','thigh','shin','foot'])check(groups[key+side].length,'缺少绑定 '+key+side)
    const sole=side?(m.soleR??groups.sole.map(mirror)):m.sole
    check(Array.isArray(sole)&&sole.length&&sole.every(id=>groups['foot'+side].includes(id)),'sole'+side+' 必须属于足部')
    groups['sole'+side]=sole
    for(const key of skirts)if(groups[key+side].length)check(points[key+side],'缺少轴心 '+key)
  }
  for(const key of center.slice(1))if(groups[key]?.length)check(points[key],'缺少轴心 '+key)
  const thigh=hip.clone().sub(knee),shin=knee.clone().sub(ankle)
  const segment=v=>Math.hypot(v.y,v.z)
  const pitch=v=>Math.atan2(-v.z,v.y)
  const leg={a:segment(thigh),b:segment(shin),u:pitch(thigh),v:pitch(shin),
    width:ankle.x-hip.x,drop:hip.y-ankle.y,depth:ankle.z-hip.z}
  return {groups,points,leg}
}
