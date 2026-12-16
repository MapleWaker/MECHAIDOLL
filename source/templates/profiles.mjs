// The same rules and prompt format are used by MECHAIDOLL and the generator.
export const defaultStyle='facet'
// Only these built-ins had earlier IDs. Custom IDs may have the same suffix.
const legacyStyles=new Map(['facet','streamline','glaze','qingfeng'].map(id=>[id+'-sd',id]))
export function canonicalStyleId(id){
  return legacyStyles.get(id)??id
}
export function normalizeBuiltinStyle(profile){
  const id=canonicalStyleId(profile.id)
  return id===profile.id?profile:{...profile,id,name:profile.name.replace(/ SD$/,'')}
}
export const visualKeys=['description','silhouette','face','armor','finish']
const ratioKeys=['shoulders','head','stance']
const idPattern=/^[a-z][a-z0-9-]{1,31}$/
export function requireStyleId(id){
  if(typeof id!=='string'||!idPattern.test(id)) throw Error('风格 ID 用 2 至 32 位小写英文字母、数字或短横线，首位为字母')
}
export function ready(p){
  return visualKeys.every(k=>p[k].trim().length>0)
}
export function validateProfile(p,requireReady=false){
  if(!p||typeof p!=='object'||Array.isArray(p)) throw Error('请使用风格 JSON 对象')
  requireStyleId(p.id)
  if(typeof p.name!=='string'||!p.name.trim()||[...p.name].length>40||/[\r\n]/.test(p.name)) throw Error('风格名称需要 1 至 40 个字符')
  for(const key of [...visualKeys,'avoid']){
    if(typeof p[key]!=='string') throw Error('风格缺少文本字段 '+key)
    if(requireReady&&key!=='avoid'&&!p[key].trim()) throw Error('风格仍为草稿，请先填写 '+key)
  }
  if(!p.ranges||typeof p.ranges!=='object') throw Error('请提供 ranges')
  for(const k of ratioKeys){
    const r=p.ranges[k]
    if(r!==null&&(!Array.isArray(r)||r.length!==2||!r.every(Number.isFinite)||r[0]<=0||r[0]>r[1]||(k==='head'&&r[1]>1))) throw Error('无效比例 ranges.'+k+'，需要正数区间或 null')
  }
  const ref=p.reference
  if(ref!==null&&(typeof ref!=='string'||!ref.trim()||/[:\\?#\x00-\x1f]/.test(ref)||ref.split('/').some(v=>['','.','..'].includes(v))||!/[.](png|jpe?g|webp)$/i.test(ref))) throw Error('参考图须为工程内的 JPG、PNG 或 WebP 相对路径，或 null')
  if(new TextEncoder().encode(JSON.stringify(p,null,2)).length>=256*1024) throw Error('风格文件过大')
  return {id:p.id,name:p.name.trim(),...Object.fromEntries([...visualKeys,'avoid'].map(k=>[k,p[k].trim()])),
    ranges:Object.fromEntries(ratioKeys.map(k=>[k,p.ranges[k]])),reference:ref}
}

function range(a,percent=false){
  return a.map(n=>percent?Number((n*100).toPrecision(12))+'%':String(n)).join('–')
}
export function composePrompt(template,spec,p,hasReference=false,worldText=''){
  const r=p.ranges
  const styleBrief=[
    'DESIGN STYLE / '+p.name+' ('+p.id.toUpperCase().replaceAll('-',' ')+')',p.description,
    hasReference?'Use the supplied style reference only for the visual qualities described here. Preserve the new machine’s own identity.':'',
    'Silhouette — '+p.silhouette,
    r.shoulders&&'Shoulder armor width / head width including side pods, excluding aerials, '+range(r.shoulders)+'.',
    r.head&&'Helmet shell from crown to chin, excluding aerials and neck, '+range(r.head,true)+' of total standing height.',
    r.stance&&'Outer foot span / shoulder armor width, '+range(r.stance,true)+'.',
    'Face and sensors — '+p.face,'Construction — '+p.armor,'Material and finish — '+p.finish,
    p.avoid&&'Avoid — '+p.avoid
  ].filter(Boolean).join('\n')
  const fields={...spec,styleBrief:[styleBrief,worldText].filter(Boolean).join('\n\n')}
  return template.replace(/{{(\w+)}}/g,(_,key)=>fields[key])
}
