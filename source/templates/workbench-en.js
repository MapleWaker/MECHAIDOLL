import {en,initLanguage,translate} from './locale.js'
import {displayStyle,displayWorld} from './catalog-en.js'

const controls={
  '关于 MECHAIDOLL 机偶工坊 · 枫唤 MapleWaker':'About MECHAIDOLL by MapleWaker','关于机偶工坊':'About MECHAIDOLL',
  '机体 ID':'Model ID',作品号:'Work number',源自:'Derived from',
  创作平台:'Explore',首页:'Home',机库:'Hangar',风格:'Styles',世界观:'Worlds',
  组装视图:'Assembled view',拆解视图:'Exploded view',动作试玩:'Motion',战斗试玩:'Battle',
  组装:'Assembled',拆解:'Exploded',视图:'',动作:'Motion',战斗:'Battle',试玩:'',
  '选择机体，试飞、射击练习或 AI 对战':'Choose a mecha for flight, target practice or an AI battle',
  设计图:'Drawings',查看设计图:'View drawings',实体装配:'Assembly',导出:'Export',坐标轴:'Orientation',
  返回整机:'Show model',拆解度:'Explode',拆解程度:'Explosion distance',缩小:'Zoom out',放大:'Zoom in',
  '放大 · 右键拖动可平移':'Zoom in · Right-drag to pan','重置视角 · 快捷键 0':'Reset view · 0',
  自动旋转:'Auto-rotate',正交视图与视角:'Camera views',拖动旋转:'Drag to rotate',滚轮缩放:'Scroll to zoom',点击选件:'Click a part',
  零件:'Parts',涂装:'Paint',零件列表:'Parts',显示全部零件:'Show all parts',零件涂装:'Part paint',涂装历史:'Paint history',
  '撤销涂装  ⌘ Z':'Undo paint  ⌘ Z','重做涂装  ⇧ ⌘ Z':'Redo paint  ⇧ ⌘ Z',恢复所选零件的原始涂装:'Restore original paint on this part',
  关闭涂装:'Close paint panel',单独查看当前零件:'Isolate part',查看安装件:'Inspect mount',涂装颜色:'Color',
  同时更改原始主色相同的零件:'Edit all parts with the same factory color',同色联动:'Link colors',
  自定义颜色:'Custom color',十六进制色值:'Hex color',选择颜色:'Pick a color',表面处理:'Finish',
  '保留当前颜色，恢复零件的出厂材质':'Restore the factory finish and keep the current color',
  原厂:'Factory',哑光:'Matte',亮光:'Gloss',金属:'Metal',整机配色:'Palettes',恢复整机出厂涂装:'Restore all factory colors',恢复原色:'Reset all',
  当前视图:'Current view',三维模型:'3D model',带动画的模型:'Animated model',零件尺寸表:'Parts list',保存涂装:'Save paint',载入涂装:'Load paint',
  默认视角:'Default view',正视图:'Front',侧视图:'Side',后视图:'Back',俯视图:'Top',关闭关于机偶工坊:'Close about dialog',
  机偶工坊:'Mecha Workshop','我们希望机甲之于 3D 游戏，':'We want mecha to do for 3D games','就像像素画之于 2D 游戏。':'what pixel art does for 2D games.',
  开源的原创机甲创作平台:'An open-source platform for original mecha',
  '在机库探索作品，用风格定义造型，用世界观讲述机甲的来历。你可以请 AI 协助设计，再到三维工作台拆看结构、设计涂装、编排动作。':'Explore the hangar, define a style or write a world. Design with an AI assistant, then inspect the parts, paint your mecha and animate it in the 3D workbench.',
  项目组织:'Created by',枫唤:'',访问官网:'Visit website','访问枫唤 MapleWaker 官网（新标签页）':'Visit MapleWaker in a new tab',
  当前机体:'Current',切换:'Open',关闭机库:'Close hangar',未分类:'Uncategorized',造型风格与世界观:'Styles and worlds',
  建模基准图:'Reference',概念设定图:'Concept',零件详图:'Part details',切换零件详图:'Choose a part',适合窗口:'Fit to window',下载原图:'Download image',关闭:'Close',
  仅本地学习:'Local study'
}

export function workbenchLanguage(spec) {
  initLanguage()
  if (!en) return
  const {id,latin,name}=spec
  document.title='MECHAIDOLL · '+id+' '+latin+' | MapleWaker'
  document.querySelector('meta[name="description"]').content='Inspect, paint and animate '+id+' '+latin+' in the MECHAIDOLL 3D workbench.'
  translate(document.body,{...controls,
    [name+'视图与试玩']:latin+' views and play modes',
    [name+'资料与导出']:latin+' resources and exports',
    ['可旋转的 '+id+' '+name+'三维模型']:'Interactive 3D model of '+id+' '+latin,
    [name+'建模基准图']:latin+' reference drawing'
  })
  document.querySelector('.hero>span').textContent='HEIGHT'
  const assembly=document.getElementById('machineAssembly')
  if(assembly){
    assembly.title=latin+' assembly · '+new URL(assembly.href).searchParams.get('assembly')
    assembly.setAttribute('aria-label',assembly.title)
  }
  const data=document.getElementById('hangarData')
  if(!data)return
  const machines=JSON.parse(data.textContent)
  for(const m of machines) {
    const card=document.querySelector('.bay[data-machine="'+m.id+'"]')
    card.querySelector('strong').textContent=m.latin
    card.querySelector('.bay-meta').lastChild.textContent=' '+m.parts+' parts'
    card.querySelector('.bay-select').setAttribute('aria-label',(m.id===id?'Current model · ':'Open ')+m.latin)
    const lab=card.querySelector('.bay-assembly')
    if(lab){
      lab.lastChild.textContent=' Assembly · '+m.assembly
      lab.setAttribute('aria-label',m.latin+' assembly · '+m.assembly)
    }
    if(m.worldProfile)card.querySelector('.bay-world').lastChild.textContent=' '+displayWorld(m.worldProfile).name
  }
  for(const group of document.querySelectorAll('.hangar-group')){
    const heading=group.querySelector('h3')
    heading.textContent=displayStyle({id:group.dataset.style,name:heading.firstChild.textContent.trim()}).name
  }
}
