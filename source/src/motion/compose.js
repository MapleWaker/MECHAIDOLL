import {t} from '../../templates/locale.js'
import {clipNames} from './labels.js'
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js'
import {T} from '../kit.js'
import {layer} from './library.js'
import {capacity,exportSequence,importSequence} from './sequence.js'
import {adapt,constrain,restPose} from './rig.js'

export const shelfLimit=12
export const bookFormat='MECHAIDOLL.MotionBook'
export function exportBook(frames,collection){
  return {format:bookFormat,version:1,draft:frames.length?exportSequence(frames):null,
    clips:collection.map(({name,frames})=>({name,motion:exportSequence(frames)}))}
}
export function importBook(book){
  if(book?.format!==bookFormat||book.version!==1||!Array.isArray(book.clips)||book.clips.length>shelfLimit)
    throw Error(t('动作收藏文件无效','Invalid motion backup.'))
  const collection=book.clips.map(item=>{
    if(typeof item?.name!=='string'||!item.name.trim()||item.name.length>32)throw Error(t('动作名称无效','Invalid motion name.'))
    return {name:item.name,frames:importSequence(item.motion)}
  })
  return {frames:book.draft===null?[]:importSequence(book.draft),collection}
}

const aliases={行走:'walk',走路:'walk',走:'walk',跑步:'run',奔跑:'run',跑:'run',跳跃:'jump',跳:'jump',挥手:'wave',待机:'idle',
  侧移:'left',蹲下:'squat',跪下:'kneel',转身:'turn',转头观察:'look',转头:'look',休眠:'sleep',唤醒:'wake',起身:'stand',
  变形:'transform',后撤:'back',推:'push',拉:'pull',抓:'grasp',连续跳:'bounce',侧跳:'side',搬箱子:'carry'}
function segment(c,limit){
  const n=Math.min(limit,Math.max(2,Math.floor(c.seconds/.2)))
  return Array.from({length:n},(_,i)=>({ms:Math.min(3000,Math.max(200,Math.round(10*c.seconds/n)*100)),pose:c.sample(i/n)}))
}
// A small, deterministic vocabulary. Unknown words fail before any edit.
// A clause may have one main action, one arm layer and one head layer.
export function compose(text,clips){
  const dictionary=new Map(Object.entries(aliases))
  for(const [id,c] of Object.entries(clips))if(c?.group){
    dictionary.set(c.name,id)
    dictionary.set(id.toLowerCase(),id)
    if(clipNames[id])dictionary.set(clipNames[id].toLowerCase().replaceAll(' ',''),id)
  }
  const names=[...dictionary.keys()].sort((a,b)=>b.length-a.length)
  const clauses=text.trim().toLowerCase().replace(/，?同时/g,'+').split(/然后|之后|接着|再|\bthen\b|[→，,、。.\n]/).filter(s=>s.trim())
  if(!clauses.length||clauses.length>6)throw Error(t('请输入 1 至 6 段动作','Enter one to six motions separated by “then”.'))
  return clauses.flatMap(raw=>{
    let phrase=raw.replace(/一边|边|先|并且|和|\b(?:and|while)\b|\s|\+/g,'')
    const ids=[]
    while(phrase){
      const name=names.find(n=>phrase.startsWith(n))
      if(!name)throw Error(t('未识别「'+phrase.slice(0,10)+'」，请使用动作库里的名称','Unknown “'+phrase.slice(0,16)+'”. Use a motion from the library.'))
      ids.push(dictionary.get(name))
      phrase=phrase.slice(name.length)
    }
    const main=clips[ids.shift()]
    let arms,head
    for(const id of ids){
      if(!head&&['look','nod','shake','curious','tired'].includes(id))head=clips[id]
      else if(!arms&&['wave','inspect','cheer','reach','handshake','tired'].includes(id))arms=clips[id]
      else throw Error(t('每段可叠加一个手臂和一个头部动作，请用“然后”分段','Use one arm and one head layer per motion. Separate motions with “then”.'))
    }
    if(!main)throw Error(t('请写出要播放的主动作','Enter a base motion.'))
    return segment({seconds:Math.max(main.seconds,arms?.seconds??0,head?.seconds??0),
      sample:t=>layer(main.sample(t),arms?.sample(t),head?.sample(t))},Math.floor(capacity/clauses.length))
  })
}

const boneNames={
  head:'head',neck:'head',spine:'waist',spine1:'waist',chest:'waist',
  arm:'shoulder',upperarm:'shoulder',forearm:'elbow',lowerarm:'elbow',hand:'wrist',
  upleg:'hip',thigh:'hip',leg:'knee',shin:'knee',lowerleg:'knee',foot:'ankle'
}
function boneId(name){
  const n=name.toLowerCase().replace(/^.*:|[_. -]/g,'')
  const side=/^left|^l(?=upper|fore|hand|arm|foot|leg|thigh)/.test(n)?'L':
    /^right|^r(?=upper|fore|hand|arm|foot|leg|thigh)/.test(n)?'R':''
  const key=side?n.replace(/^(left|right|l|r)/,''):n
  if(!Object.hasOwn(boneNames,key))return null
  const part=boneNames[key]
  if(['head','waist'].includes(part))return part
  return side?part+side:null
}

// A BVH has no standard source units. Retarget local angular changes from
// the first frame. Root travel, scale and the source rest stance stay out.
export function readBvh(text){
  const invalid=()=>{throw Error(t('BVH 无效，请检查骨架、通道和帧数','Invalid BVH. Check the rig, channels and frame count.'))}
  if(text.length>4*1024*1024)invalid()
  const lines=text.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  const motion=lines.indexOf('MOTION')
  const num=Number(lines[motion+1]?.match(/^Frames:\s*(\d+)$/)?.[1])
  const dt=Number(lines[motion+2]?.match(/^Frame Time:\s*([\d.eE+-]+)$/)?.[1])
  if(lines[0]!=='HIERARCHY'||!lines[1]?.startsWith('ROOT ')||motion<6||motion>1800||
    !Number.isInteger(num)||num<2||num>12000||num!==lines.length-motion-3||!(dt>0&&dt<=1)||num*dt>96)invalid()
  let channels=0,depth=0
  for(const line of lines.slice(2,motion)){
    if(line==='{')depth++
    else if(line==='}')depth--
    else if(line.startsWith('CHANNELS ')){
      const [,n,...ids]=line.split(/\s+/)
      if(Number(n)!==ids.length||!ids.every(id=>/^[XYZ](rotation|position)$/.test(id)))invalid()
      channels+=ids.length
    }else if(!/^(?:JOINT |End Site|OFFSET )/.test(line))invalid()
    if(depth<0||depth>64)invalid()
  }
  if(depth!==0||!channels||channels>720)invalid()
  for(const line of lines.slice(motion+3)){
    const data=line.split(/\s+/)
    if(data.length!==channels||!data.every(x=>Number.isFinite(Number(x))&&Math.abs(Number(x))<1e7))invalid()
  }
  const count=Math.min(num,capacity,Math.max(2,Math.round(dt*num/.2)))
  const sampled=Array.from({length:count},(_,i)=>lines[motion+3+Math.round(i*(num-1)/(count-1))])
  const loader=new BVHLoader()
  loader.animateBonePositions=false
  let tracks
  try{
    tracks=loader.parse([...lines.slice(0,motion+1),'Frames: '+count,lines[motion+2],...sampled].join('\n')).clip.tracks
  }catch{invalid()}
  const data=new Map()
  for(const track of tracks){
    const id=boneId(track.name.replace(/\.quaternion$/,''))
    if(!id)continue
    const start=new T.Quaternion().fromArray(track.values).invert()
    data.set(id,i=>new T.Quaternion().fromArray(track.values,i*4).premultiply(start))
  }
  if(!data.size)throw Error(t('没有可映射的 BVH 关节，请使用 Head、LeftArm 等骨骼名','No matching BVH joints. Use bone names such as Head or LeftArm.'))
  return Array.from({length:count},(_,i)=>{
    const p=restPose()
    for(const [id,get] of data){
      const q=get(i),a=new T.Euler().setFromQuaternion(q,'YXZ'),s=id.endsWith('R')?-1:1
      const [x,y,z]=[a.x,a.y,a.z].map(v=>v*180/Math.PI)
      const bend=2*Math.acos(Math.min(1,Math.abs(q.w)))*180/Math.PI
      p[id]=id==='head'||id==='waist'?[y,x,z]:
        id.startsWith('shoulder')?[-x,s*z,-s*y]:id.startsWith('hip')?[-x,s*z,s*y]:
        id.startsWith('wrist')?[-s*y,-x]:id.startsWith('ankle')?[-x,s*z]:[bend]
      if(!p[id].every(Number.isFinite))invalid()
    }
    return {ms:Math.min(3000,Math.max(200,Math.round(dt*num*10/count)*100)),pose:constrain(adapt(p))}
  })
}
