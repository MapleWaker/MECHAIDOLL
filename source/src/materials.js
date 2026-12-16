import {MeshStandardMaterial,MeshPhysicalMaterial} from 'three'

// Optical presets for the miniature. Color, surface and attachment are independent.
export const materials={
  armor:   {name:'缎面装甲漆',response:'宽而柔和的高光',roughness:.43,metalness:.025},
  enamel:  {name:'亮面烤漆',response:'漆层映出明亮的窄边',roughness:.28,metalness:.02,clearcoat:.48,clearcoatRoughness:.19},
  frame:   {name:'喷砂合金',response:'细散的金属反光',roughness:.48,metalness:.68,envMapIntensity:1.55},
  steel:   {name:'精加工金属',response:'清晰的明暗反射带',roughness:.24,metalness:.92,envMapIntensity:2.1},
  rubber:  {name:'防滑橡胶',response:'漫反射为主，高光很弱',roughness:.92,metalness:0,envMapIntensity:.48},
  glass:   {name:'光学玻璃',response:'锐利的镜面高光',roughness:.115,metalness:0,clearcoat:.6,clearcoatRoughness:.09,envMapIntensity:.65},
  emitter: {name:'发光器件',response:'背光处仍显色',roughness:.2,metalness:0,emissiveIntensity:.85},
  ceramic: {name:'陶瓷釉',response:'柔白底色上叠加釉面亮斑',roughness:.29,metalness:0,clearcoat:.78,clearcoatRoughness:.17},
  crystal: {name:'晶体',response:'透出衬底，棱边高光清晰',roughness:.19,metalness:.04,transparent:true,opacity:.84,envMapIntensity:.65},
  jade:    {name:'玉石',response:'柔和底色与抛光反光',roughness:.32,metalness:0,clearcoat:.55,clearcoatRoughness:.21},
  fiber:   {name:'编织纤维',response:'低光泽，亮部散开',roughness:.82,metalness:0,envMapIntensity:.7},
  polymer: {name:'消光树脂',response:'均匀柔暗的反光',roughness:.69,metalness:0}
}

// Old models and fixed details may only specify a palette slot.
export const defaults={white:'armor',shade:'armor',dark:'frame',joint:'frame',ink:'polymer',orange:'enamel',light:'emitter',steel:'steel',glass:'glass'}

export function surface(id,color){
  if(typeof id!=='string'||!Object.hasOwn(materials,id))throw Error('未知材质 '+id)
  const {name,response,...properties}=materials[id]
  const Type=properties.clearcoat?MeshPhysicalMaterial:MeshStandardMaterial
  const m=new Type({color,...properties})
  if(id==='emitter')m.emissive.copy(m.color)
  m.userData.materialId=id
  return m
}

export const finishes={
  matte:{roughness:.68,metalness:.045,envMapIntensity:1},
  gloss:{roughness:.18,metalness:.14,envMapIntensity:1},
  metal:{roughness:.27,metalness:.86,envMapIntensity:2.26}
}

// Capture the author's final tuning, including local overrides, after assembly.
export function factorySurface(m){
  const {roughness,metalness,envMapIntensity,clearcoat}=m
  return {roughness,metalness,envMapIntensity,clearcoat,emits:m.userData.materialId==='emitter'||m.emissive.getHex()!==0}
}

export function paintSurface(m,factory,color,finish){
  m.color.set(color)
  if(factory.emits)m.emissive.copy(m.color)
  const original=finish==='factory'
  const settings=original?factory:finishes[finish]
  m.roughness=settings.roughness
  m.metalness=settings.metalness
  m.envMapIntensity=settings.envMapIntensity
  if(m.isMeshPhysicalMaterial)m.clearcoat=original?factory.clearcoat:0
  m.userData.finish=finish
}

// Version 1 used one of the three finish codes to mean "factory" for each
// palette slot. Keep the pairs readable by old builds. Only an explicit
// override matching that code needs a disambiguating ID in the side list.
const legacy=p=>p.key==='steel'?'metal':p.key==='glass'||p.key==='light'?'gloss':'matte'
export function savePaint(model,parts,state){
  const data={model,version:1,parts:{}}
  for(const [i,p] of parts.entries()){
    const [color,finish]=state[i]
    if(finish===legacy(p))(data.finishOverrides??=[]).push(p.idCode)
    data.parts[p.idCode]=[color,finish==='factory'?legacy(p):finish]
  }
  return data
}
export function loadPaint(model,parts,data){
  if(data?.model!==model||data.version!==1||!data.parts)return
  const overrides=data.finishOverrides??[]
  if(!Array.isArray(overrides)||!overrides.every(id=>typeof id==='string'&&Object.hasOwn(data.parts,id)))return
  const explicit=new Set(overrides),state=[]
  for(const p of parts){
    const pair=data.parts[p.idCode]
    if(!Array.isArray(pair)||typeof pair[0]!=='string'||!/^#[a-f0-9]{6}$/i.test(pair[0])
       ||typeof pair[1]!=='string'||!Object.hasOwn(finishes,pair[1]))return
    const [color,finish]=pair
    state.push([color,finish===legacy(p)&&!explicit.has(p.idCode)?'factory':finish])
  }
  return state
}
