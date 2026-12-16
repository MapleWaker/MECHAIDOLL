// Browser and CLI share the same schema. Narrative examples stay out of new machine prompts.
import {canonicalStyleId,requireStyleId} from './profiles.mjs'
import {t} from './locale.js'

export const worldFields = {
  theme:t('主题','Theme'), premise:t('故事背景','Background'), rules:t('世界规则','World rules'),
  factions:t('势力与机体','Factions and mecha'), design:t('设计线索','Design cues'), example:t('代表机体','Featured mecha')
}
export const worldReady = world => !!(world?.theme && world.premise)
export function requireWorldId(id) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,31}$/.test(id)) {
    throw Error(t('世界观 ID 用 2 至 32 位小写英文字母、数字或短横线，首位为字母','Use 2–32 lowercase letters, digits or hyphens for the world ID. Start with a letter.'))
  }
}

export function validateWorld(data, requireReady = false) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error(t('请使用世界观 JSON 对象','Choose a world JSON object.'))
  requireWorldId(data.id)
  if (!Object.hasOwn(data,'theme') || !Object.hasOwn(data,'premise')) throw Error(t('世界观 JSON 需要 theme 和 premise 字段','World JSON needs both theme and premise fields.'))
  function field(key, max, label) {
    const text = data[key] === undefined ? '' : data[key]
    if (typeof text !== 'string' || [...text].length > max || (max <= 100 && /[\r\n]/.test(text))) {
      throw Error(t(label + '须为' + max + '字以内的' + (max <= 100 ? '单行' : '') + '文本',
        'Enter up to '+max+' characters for '+label.toLowerCase()+(max <= 100 ? ' on a single line.' : '.')))
    }
    return text.trim()
  }
  const world = {id:data.id, name:field('name',40,t('名称','world name')), era:field('era',80,t('年代','era'))}
  if (!world.name) throw Error(t('请填写世界观名称','Enter a world name.'))
  for (const [key, label] of Object.entries(worldFields)) world[key] = field(key, key==='theme' ? 100 : 4000, label)
  if (requireReady && !worldReady(world)) throw Error(t('世界观仍为草稿，请补全主题和故事背景','Complete the theme and background before using this world.'))
  world.style = canonicalStyleId(data.style ?? null)
  if (world.style !== null) requireStyleId(world.style)
  return world
}

export function worldBrief(world) {
  const w = validateWorld(world, true)
  return [
    'WORLD / '+w.name+' ('+w.id+')', w.era, worldFields.theme+' — '+w.theme, t('背景','Background')+' — '+w.premise,
    ...['rules','factions','design'].map(key => w[key] && worldFields[key]+' — '+w[key]),
    'Use this setting to motivate the machine’s role and construction. Keep story text and scenery off the design sheet.'
  ].filter(Boolean).join('\n')
}
