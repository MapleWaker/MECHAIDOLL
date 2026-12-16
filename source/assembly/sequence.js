// Installation dependencies include the carrier, retaining fasteners and every
// volume crossed in transit. A legal partial assembly is closed under this graph.
export class Assembly{
  constructor(parts){
    this.parts=parts
    this.index=new Map(parts.map(p=>[p.id,p]))
    this.before=new Map(parts.map(p=>[p.id,[]]))
    for(const p of parts)for(const id of p.requires){
      if(!(this.index.get(id)?.index<p.index))throw Error('装配路径互锁 '+p.id+' / '+id)
      this.before.get(id).push(p.id)
    }
    this.installed=new Set(this.index.keys())
  }
  prefix(n){
    return new Set(this.parts.slice(0,Math.max(1,Math.min(n,this.parts.length))).map(p=>p.id))
  }
  blockers(id,install=!this.installed.has(id)){
    const links=install?this.index.get(id).requires:this.before.get(id)
    return links.filter(link=>this.installed.has(link)!==install)
  }
  // The returning sequence includes the requested item. Unrelated work is retained.
  route(id,install=!this.installed.has(id)){
    const seen=new Set()
    const visit=key=>{
      if(seen.has(key)||this.installed.has(key)===install)return
      seen.add(key)
      this.blockers(key,install).forEach(visit)
    }
    visit(id)
    const items=this.parts.filter(p=>seen.has(p.id)&&p.parent)
    return install?items:items.reverse()
  }
  supportedRoute(id){
    const p=this.index.get(id)
    const pin=p.sites.find(s=>s.pin)?.pin
    return this.route(!this.installed.has(id)&&pin?pin:id)
  }
  loose(){
    return this.parts.find(p=>this.installed.has(p.id)&&p.sites.some(s=>s.pin&&!this.installed.has(s.pin)))
  }
  move(p,install){
    if(!p.parent||install===this.installed.has(p.id)||this.blockers(p.id,install).length)throw Error('无法移动 '+p.id)
    if(install)this.installed.add(p.id)
    else this.installed.delete(p.id)
  }
  next(install=true){
    if(install){
      const pin=this.loose()?.sites.find(s=>s.pin)?.pin
      if(pin&&!this.blockers(pin).length)return this.index.get(pin)
      return this.parts.find(p=>!this.installed.has(p.id))
    }
    return this.parts.findLast(p=>p.parent&&this.installed.has(p.id))
  }
  restore(ids){
    if(!Array.isArray(ids)||!ids.includes(this.parts[0].id)||new Set(ids).size!==ids.length||
       ids.some(id=>!this.index.has(id)||this.index.get(id).requires.some(x=>!ids.includes(x))))throw Error('零件清单缺少前置件，未更改装配。')
    this.installed=new Set(ids)
  }
  export(){
    return {format:'MECHAIDOLL.Assembly',version:1,model:'V4-001',revision:'R03',installed:[...this.installed]}
  }
  load(data){
    if(data?.format!=='MECHAIDOLL.Assembly'||data.version!==1||data.model!=='V4-001'||data.revision!=='R03')throw Error('需要白隼 R03 试装进度文件。')
    this.restore(data.installed)
  }
}

export const direction=d=>d[0]?(d[0]===1?'机体左侧':'机体右侧'):d[1]?(d[1]===1?'上方':'下方'):d[2]===1?'前方':'后方'
export function approach(p){
  if(!p.parent)return '作为总装基准固定在工装上。'
  const first=p.exit?'先从'+direction(p.exit)+'送入对位区，再从':'从'
  return first+direction(p.dir)+'推入。'
}
export function fitText(p){
  const s=p.sites[0]
  if(!s)return '固定主梁'
  const n=v=>String(+v.toFixed(3))
  if(s.type==='key')return '榫深 '+n(s.depth)+' mm · 单边 '+n(s.side)+' mm'
  if(['pivot','pin','journal'].includes(s.type))return 'Ø '+n(2*s.r)+' mm · 径向 '+n(s.side)+' mm'
  if(s.type==='hex')return '平面隙 '+n(s.side*Math.cos(Math.PI/6))+' mm · 底隙 '+n(s.end)+' mm'
  return '嵌入 '+n(s.depth)+' mm · 单边 '+n(s.side)+' mm'
}
export const stageNames={A:'头部',B:'胸腹',C:'背包',D:'骨盆',E:'左臂',F:'右臂',G:'左腿',H:'右腿'}

// The smallest pin-complete branch for the two interfaces under review.
// Build it through the same dependency checks used by manual installation.
export function trialProgress(parts){
  const a=new Assembly(parts)
  a.installed=a.prefix(1)
  for(const id of ['E06','D05']){
    for(const p of a.supportedRoute(id))a.move(p,true)
  }
  if(a.loose())throw Error('试合件缺少轴销')
  a.restore(parts.filter(p=>a.installed.has(p.id)).map(p=>p.id))
  return a.export()
}
