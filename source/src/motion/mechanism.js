import {Vector3,Quaternion,Matrix3} from 'three'

export const validMechanismId=id=>typeof id==='string'&&/^[a-z][a-zA-Z0-9_-]{0,31}$/.test(id)
const percent=v=>Number.isFinite(v)&&v>=0&&v<=100
const label=s=>typeof s==='string'&&!!s.trim()
const vector=v=>Array.isArray(v)&&v.length===3&&[...v].every(Number.isFinite)
export const mechanismTravel=(controls,t)=>controls.map(({rest})=>rest+(rest>50?-rest:100-rest)*t)
function check(ok,msg){
  if(!ok)throw Error('机械关节标定无效 · '+msg)
}

// Bind while modelling. Resolve before model.setup flattens the mesh hierarchy.
// A parent must already exist in this assembly, so a linkage cannot form a cycle.
export function mechanismRegistry(){
  const controls=[],links=[],pending=[]
  function mechanism({id,name,rest=0,stow=rest,flight=rest,labels=['收起','半展','展开']}){
    check(validMechanismId(id)&&!controls.some(c=>c.id===id),'机构编号无效或重复 '+id)
    check(label(name)&&percent(rest)&&Array.isArray(labels)&&labels.length===3&&[...labels].every(label),id+' 名称、装配位置或按钮')
    check(percent(stow)&&percent(flight),id+' 收纳或飞行位置')
    controls.push({id,name,rest,stow,flight,labels})
    return function joint({parts=[],frame=parts[0],parent,pivot,axis,degrees=0,slide=[0,0,0],phase=[0,100]}){
      const parentIndex=parent===undefined?null:pending.indexOf(parent)
      check(parentIndex!==-1,id+' 需要本机已声明的父关节')
      check(Array.isArray(parts)&&frame?.isObject3D,id+' 缺少局部坐标系或零件清单')
      check(Array.isArray(phase)&&phase.length===2&&phase.every(percent)&&phase[0]<phase[1],id+' 行程区间')
      check(Number.isFinite(degrees)&&vector(slide)&&(degrees||slide.some(v=>v!==0)),id+' 转角或滑移量')
      if(degrees){
        check(vector(axis)&&axis.some(v=>v!==0),id+' 缺少非零转轴')
        check(pivot?.isObject3D||vector(pivot),id+' 旋转需要轴件或局部轴心')
      }
      const entry=Object.freeze({id,parts:[...parts],frame,parent:parentIndex,pivot,axis,degrees,slide,phase})
      pending.push(entry)
      return entry
    }
  }
  function resolve(root,parts){
    const used=new Set(),owners=new Set(parts)
    function owner(node){
      while(node&&node!==root&&!owners.has(node))node=node.parent
      check(owners.has(node),'零件或轴件不属于当前机体')
      return node.idCode
    }
    for(const c of controls)check(pending.some(j=>j.id===c.id),c.id+' 没有绑定关节')
    for(const [i,j] of pending.entries()){
      const {id,frame,parent,degrees,phase}=j
      owner(frame)
      const ids=j.parts.map(p=>{
        const code=owner(p)
        check(!used.has(code),'重复驱动零件 '+code)
        used.add(code)
        return code
      })
      check(ids.length||pending.some(child=>child.parent===i),id+' 末端关节没有零件')
      const basis=new Matrix3().setFromMatrix4(frame.matrixWorld)
      const det=basis.determinant()
      check(Number.isFinite(det)&&det!==0,id+' 局部坐标系退化')
      const pivot=new Vector3(),axis=new Vector3()
      if(degrees){
        if(j.pivot.isObject3D){
          owner(j.pivot)
          pivot.setFromMatrixPosition(j.pivot.matrixWorld)
        }else pivot.fromArray(j.pivot).applyMatrix4(frame.matrixWorld)
        // Reflections invert the sense of rotation, but not linear travel.
        axis.fromArray(j.axis).applyMatrix3(basis).normalize().multiplyScalar(Math.sign(det))
        check(Math.abs(axis.lengthSq()-1)<1e-8,id+' 转轴无法归一化')
      }
      const slide=new Vector3(...j.slide).applyMatrix3(basis)
      check([pivot,axis,slide].every(v=>vector(v.toArray())),id+' 非有限坐标')
      links.push({id,parent,parts:ids,phase,degrees,pivot:pivot.toArray(),axis:axis.toArray(),slide:slide.toArray()})
    }
    pending.length=0
  }
  return {mechanism,controls,links,resolve}
}

// All pivots are measured in the original assembly. Compose the parent's
// rigid transform with the local one, then carry it along with the body.
export function mechanismDriver({controls,links},parts,nodes){
  const byId=new Map(parts.map(p=>[p.idCode,p]))
  const carrier=new Map(nodes.flatMap(n=>n.groups.map(p=>[p,n])))
  const chain=[],bases=new Map()
  for(const link of links){
    const index=controls.findIndex(c=>c.id===link.id)
    const parent=link.parent===null?null:chain[link.parent]
    const base=parent?.base??link
    const groups=link.parts.map(code=>{
      const p=byId.get(code),node=carrier.get(p)
      check(node,'缺少零件或主关节 '+code)
      check(!bases.has(base)||bases.get(base)===node,'同一条链跨越独立主关节 '+code)
      bases.set(base,node)
      return p
    })
    const [start,end]=link.phase
    const fraction=value=>Math.max(0,Math.min(1,(value-start)/(end-start)))
    chain.push({index,parent,base,groups,fraction,rest:fraction(controls[index].rest),
      angle:link.degrees*(Math.PI/180),axis:new Vector3(...link.axis),
      pivot:new Vector3(...link.pivot),slide:new Vector3(...link.slide),
      rotation:new Quaternion(),offset:new Vector3()})
  }
  const delta=new Vector3()
  return values=>{
    for(const j of chain){
      const {rotation,offset,pivot,parent}=j
      const f=j.fraction(values[j.index])-j.rest
      rotation.setFromAxisAngle(j.axis,j.angle*f)
      offset.copy(pivot).applyQuaternion(rotation).negate().add(pivot).addScaledVector(j.slide,f)
      if(parent){
        offset.applyQuaternion(parent.rotation).add(parent.offset)
        rotation.premultiply(parent.rotation)
      }
      for(const p of j.groups){
        delta.copy(p.rest).applyQuaternion(rotation).add(offset).sub(p.rest)
        p.position.add(delta.applyQuaternion(p.quaternion))
        p.quaternion.multiply(rotation)
      }
    }
  }
}
