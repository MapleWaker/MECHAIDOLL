// A brief is plain text. Only the skill with access to the project can assign a free ID.
export function makeBrief({kind, idea, mode='new', source, keep='', style, world, english=false}) {
  const t=(zh,en)=>english?en:zh
  const request=idea.trim()
  if (!request) throw Error(t('请填写你的想法','Enter your idea'))
  if (kind==='style') return [
    t('用 $mechaidoll 创作原创风格。','Use $mechaidoll to create an original style. ')+request,
    t('请提炼轮廓、面部、分件和材质规则，给出独立的风格 JSON 和示例提示词。',
      'Define the silhouette, face, panel divisions and materials. Return a standalone style JSON file and a sample prompt.')
  ].join('\n')
  if (kind==='world') return [
    t('用 $mechaidoll 创作原创世界观。','Use $mechaidoll to create an original world. ')+request,
    t('请梳理主题、年代、阵营与技术规则，给出独立的世界观 JSON 和示例提示词。',
      'Describe the theme, era, factions and rules of technology. Return a standalone world JSON file and a sample prompt.')
  ].join('\n')
  if (kind!=='machine'||!['new','revise','variant'].includes(mode)) throw Error(t('未知任务类型','Unknown brief type'))
  if (mode!=='new'&&!source?.id) throw Error(t('请选择来源机体','Choose a source mecha'))
  const action={
    new:t('创作原创机体','design a new original mecha'),
    revise:t('为已有机体改稿','revise an existing design'),
    variant:t('设计衍生机体','design a variant')
  }[mode]
  const lines=[
    t('用 $mechaidoll '+action+'。','Use $mechaidoll to '+action+'. ')+request,
    (style?t(`造型风格选用「${style.name}」（${style.id}）。`,`Use the ${style.name} style (${style.id}). `):t('造型风格自由探索。','Explore styles freely. '))+
    (world?t(`世界观选用《${world.name}》（${world.id}）。`,`Set the design in ${world.name} (${world.id}).`):t('世界观不限定。','No specific world is required.'))
  ]
  if (mode!=='new') {
    lines.push(t(`来源机体为 ${source.id} ${source.name}。`,`Base the design on ${source.id} ${source.latin}.`))
    if (keep.trim()) lines.push(t('请保留','Keep ')+keep.trim())
  }
  if (mode==='revise') lines.push(t('保留原机体编号、已有零件编号与涂装兼容性。',
    'Keep the original machine ID and part IDs. Preserve compatibility with saved paint schemes.'))
  else lines.push(t('请在项目中核对并分配未使用的新编号，保留已有机体。',
    'Check the project for an unused machine ID and assign it to the new design. Keep existing machines intact.'))
  lines.push(
    t('先展示带版号的概念图，说明各版差异。等我明确选定后再建模，选稿前不要创建或修改机体文件。',
      'Show numbered concept images and explain the differences. Wait for me to choose a concept. Do not start modeling or create or edit machine files before approval.'),
    t('选定后请制作可拆解、可涂装的分件模型，返回本地机库链接、GLB、基准图与零件尺寸表。',
      'After approval, build a model with detachable, paintable parts. Return a local hangar link, GLB, reference drawing and parts table with dimensions.')
  )
  return lines.join('\n')
}
