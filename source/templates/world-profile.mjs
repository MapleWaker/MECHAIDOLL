// Browser and CLI share the same schema. Narrative examples stay out of new machine prompts.
import {canonicalStyleId,requireStyleId} from './profiles.mjs'

export const worldFields = {
  theme:'主题', premise:'故事背景', rules:'世界规则', factions:'势力与机体', design:'设计线索', example:'代表机体'
}
export const worldReady = world => !!(world?.theme && world.premise)
export function requireWorldId(id) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,31}$/.test(id)) {
    throw Error('世界观 ID 用 2 至 32 位小写英文字母、数字或短横线，首位为字母')
  }
}

export function validateWorld(data, requireReady = false) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('请使用世界观 JSON 对象')
  requireWorldId(data.id)
  if (!Object.hasOwn(data,'theme') || !Object.hasOwn(data,'premise')) throw Error('世界观 JSON 需要 theme 和 premise 字段')
  function field(key, max, label) {
    const text = data[key] === undefined ? '' : data[key]
    if (typeof text !== 'string' || [...text].length > max || (max <= 100 && /[\r\n]/.test(text))) {
      throw Error(label + '须为' + max + '字以内的' + (max <= 100 ? '单行' : '') + '文本')
    }
    return text.trim()
  }
  const world = {id:data.id, name:field('name',40,'名称'), era:field('era',80,'年代')}
  if (!world.name) throw Error('请填写世界观名称')
  for (const [key, label] of Object.entries(worldFields)) world[key] = field(key, key==='theme' ? 100 : 4000, label)
  if (requireReady && !worldReady(world)) throw Error('世界观仍为草稿，请补全主题和故事背景')
  world.style = canonicalStyleId(data.style ?? null)
  if (world.style !== null) requireStyleId(world.style)
  return world
}

export function worldBrief(world) {
  const w = validateWorld(world, true)
  return [
    'WORLD / '+w.name+' ('+w.id+')', w.era, '主题 — '+w.theme, '背景 — '+w.premise,
    ...['rules','factions','design'].map(key => w[key] && worldFields[key]+' — '+w[key]),
    'Use this setting to motivate the machine’s role and construction. Keep story text and scenery off the design sheet.'
  ].filter(Boolean).join('\n')
}
