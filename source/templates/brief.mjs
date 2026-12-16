import {workNumber} from './identity.mjs'

// Prompts must also work before an agent has the repository or its local Skill.
export const repository='https://github.com/MapleWaker/MECHAIDOLL'
const skill='.agents/skills/mechaidoll/SKILL.md'

function prepare(english){
  return english
    ? `Reuse my local MECHAIDOLL project or clone ${repository} into a new directory. Preserve my existing work. Read AGENTS.md and ${skill} in the project. Follow the same $mechaidoll workflow as the maintainer and install missing dependencies.`
    : `请复用我本地的 MECHAIDOLL 项目，若没有就将 ${repository} 克隆到新目录。保留已有改动。阅读项目中的 AGENTS.md 和 ${skill}，按维护者使用的 $mechaidoll 流程补齐开发环境和依赖。`
}

export function setupPrompt(english=false){
  return prepare(english)+'\n'+(english
    ? 'Start or reuse the full local hangar, verify it and send me a working link in English. Keep it running. Set up the environment only. Do not create a model, push or publish.'
    : '启动或复用本地完整机库，验证后把可点击的链接发给我，保持服务运行。这次只准备环境，不创建机体、不推送、不发布。')
}

// Only the author sends this separate prompt, in the project where the work was made.
export function submissionPrompt(english=false){
  return english
    ? `Please submit the work we just finished for inclusion on the official MECHAIDOLL site. Follow the contribution steps in ${skill} in this project. If the scope is unclear, ask me which work to submit. Check the changes and asset rights. For a mecha, verify the public credit and work number, preserve its model ID and lineage, and run node source/mech.mjs catalog ID with the actual model ID to check for duplicates. Commit only this work, push it to my own branch and open or update a pull request against main at ${repository}. Send me the PR link. Leave merging and publication to the upstream maintainer.`
    : `请把我们刚完成的作品提交给 MECHAIDOLL 官网申请收录。按当前项目 ${skill} 中的投稿流程操作。作品范围不明确时先问我。核对改动和素材授权。若投稿机体，请核实公开署名与作品号，保留机体 ID 和来源记录，用实际机体 ID 替换 node source/mech.mjs catalog ID 中的 ID 并运行查重。只提交这件作品，推送到我的个人分支，向 ${repository} 的 main 分支发起或更新 Pull Request，返回 PR 链接。合并与发布由主仓库维护者决定，请勿代为执行。`
}

export function makeBrief({kind, idea, mode='new', source, keep='', style, world, english=false}) {
  const t=(zh,en)=>english?en:zh
  const finish=lines=>[prepare(english),...lines,t(
    '在本地完成创作，按 Skill 验证后把预览链接发给我。未经我另行要求，不要推送、投稿或发布。',
    'Work locally. Follow the Skill to verify the result and send me the preview link. Do not push, submit or publish unless I ask separately.'
  )].join('\n')
  const request=idea.trim()
  if (!request) throw Error(t('请填写你的想法','Enter your idea'))
  if (kind==='style') return finish([
    t('用 $mechaidoll 创作原创风格。','Use $mechaidoll to create an original style. ')+request,
    t('请提炼轮廓、面部、分件和材质规则，给出独立的风格 JSON 和示例提示词。',
      'Define the silhouette, face, panel divisions and materials. Return a standalone style JSON file and a sample prompt.')
  ])
  if (kind==='world') return finish([
    t('用 $mechaidoll 创作原创世界观。','Use $mechaidoll to create an original world. ')+request,
    t('请梳理主题、年代、阵营与技术规则，给出独立的世界观 JSON 和示例提示词。',
      'Describe the theme, era, factions and rules of technology. Return a standalone world JSON file and a sample prompt.')
  ])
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
    const number=workNumber(source)
    lines.push(t(`来源机体为 ${source.id} ${source.name}。`,`Base the design on ${source.id} ${source.latin}.`)+
      (number?t(`来源作品号为 ${number}。`,` The source work number is ${number}.`):''))
    if (keep.trim()) lines.push(t('请保留','Keep ')+keep.trim())
  }
  if (mode==='revise') lines.push(t('保留原机体 ID、已有署名、作品号和零件编号，兼容旧涂装。',
    'Keep the original model ID and part IDs. Preserve any existing credit, work number and saved paint schemes.'))
  else {
    lines.push(t('请先在本地运行 node source/mech.mjs id，取得未使用的新机体 ID。提案与选稿后建模都沿用该 ID。',
      'First run node source/mech.mjs id locally to get an unused model ID. Use it for both the concept and the approved model.'))
    if(mode==='variant') lines.push(t(
      `保留来源机体，在 prompt 和选稿后的 new 命令中都使用 --from ${source.id} 记录来源。请勿沿用来源作品号。`,
      `Keep the source intact. Use --from ${source.id} with prompt and, after approval, with new to record the lineage. Do not reuse the source work number.`
    ))
  }
  lines.push(
    t('先展示带版号的概念图，说明各版差异。等我明确选定后再建模，选稿前不要创建或修改机体文件。',
      'Show numbered concept images and explain the differences. Wait for me to choose a concept. Do not start modeling or create or edit machine files before approval.'),
    t('选定后请按项目规范建模，支持拆解与涂装。给我可编辑的源码、本地机库链接、GLB、基准图与零件尺寸表。',
      'After approval, build a detachable, paintable model. Return editable sources, a local hangar link, GLB, reference drawing and parts table with dimensions.')
  )
  return finish(lines)
}
