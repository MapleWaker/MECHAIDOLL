// The same rules and prompt format are used by MECHAIDOLL and the generator.
import {t} from './locale.js'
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
  if(typeof id!=='string'||!idPattern.test(id)) throw Error(t('风格 ID 用 2 至 32 位小写英文字母、数字或短横线，首位为字母','Use 2–32 lowercase letters, digits or hyphens for the style ID. Start with a letter.'))
}
export function ready(p){
  return visualKeys.every(k=>p[k].trim().length>0)
}
export function validateProfile(p,requireReady=false){
  if(!p||typeof p!=='object'||Array.isArray(p)) throw Error(t('请使用风格 JSON 对象','Choose a style JSON object.'))
  requireStyleId(p.id)
  if(typeof p.name!=='string'||!p.name.trim()||[...p.name].length>40||/[\r\n]/.test(p.name)) throw Error(t('风格名称需要 1 至 40 个字符','Enter a style name of 1–40 characters on a single line.'))
  for(const key of [...visualKeys,'avoid']){
    if(typeof p[key]!=='string') throw Error(t('风格缺少文本字段 ','Missing style text field ')+key)
    if(requireReady&&key!=='avoid'&&!p[key].trim()) throw Error(t('风格仍为草稿，请先填写 ','This style is a draft. Complete the field ')+key)
  }
  if(!p.ranges||typeof p.ranges!=='object') throw Error(t('请提供 ranges','Add the ranges object.'))
  for(const k of ratioKeys){
    const r=p.ranges[k]
    if(r!==null&&(!Array.isArray(r)||r.length!==2||!r.every(Number.isFinite)||r[0]<=0||r[0]>r[1]||(k==='head'&&r[1]>1))) throw Error(t('无效比例 ranges.'+k+'，需要正数区间或 null','Use a positive range or null for ranges.'+k+'.'+(k==='head'?' Head height cannot exceed 100%.':'')))
  }
  const ref=p.reference
  if(ref!==null&&(typeof ref!=='string'||!ref.trim()||/[:\\?#\x00-\x1f]/.test(ref)||ref.split('/').some(v=>['','.','..'].includes(v))||!/[.](png|jpe?g|webp)$/i.test(ref))) throw Error(t('参考图须为工程内的 JPG、PNG 或 WebP 相对路径，或 null','Use a relative path to a JPG, PNG or WebP in the project, or null.'))
  if(new TextEncoder().encode(JSON.stringify(p,null,2)).length>=256*1024) throw Error(t('风格文件过大','The style file is too large.'))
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

// The browser sees the hangar, not every project ID. Leave new identities for the creator.
export function workbenchPrompt(template,spec,style,worldText,mode){
  const source=spec.id+' / '+spec.latin
  const target=mode==='revise'?spec:{id:'[NEW-ID]',latin:'[NEW-NAME]',height:'[HEIGHT]'}
  const notes=[]
  if(mode==='revise'){
    // Only replace the opening brief. Keep the shared modeling and sheet instructions.
    template='Revise the existing mecha {{id}} / {{latin}}, {{height}} mm overall. Preserve its identity and recognizable features. Keep the machine ID, part IDs and compatibility with saved paint schemes. Exclude franchise emblems, weapons and handheld props.\n'+template.slice(template.indexOf('\n'))
  }else{
    notes.push(t('请在项目中核对未占用的新编号。填写 [NEW-ID]、[NEW-NAME] 和毫米高度 [HEIGHT]，保留已有机体。',
      'Check the project for an unused ID. Fill in [NEW-ID], [NEW-NAME] and [HEIGHT] in millimeters. Keep existing models intact.'))
    if(mode==='variant')notes.push(t('为 '+source+' 设计衍生机体。原编号仅标明来源。','Design a variant of '+source+'. Use that ID only to identify the source.'))
  }
  notes.push(t('先展示带版号的概念图，等我明确选定后再创建或修改机体文件。','Show numbered concepts and wait for my choice before creating or editing machine files.'))
  return notes.join('\n')+'\n\n'+composePrompt(template,target,style,false,worldText)
}
