export const limits = {
  w: ['宽度', .5, 100], h: ['高度', .5, 100], d: ['深度', .5, 100],
  x: ['左右 X', -100, 100], y: ['上下 Y', -100, 100], z: ['前后 Z', -100, 100],
  angle: ['旋转 °', -180, 180], bevel: ['倒角', 0, 10]
}
export const shapes = {box: '方块', cylinder: '圆柱', wedge: '三角棱柱'}
export const maxParts = 128
export const validName = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 24
export const validNumber = (k, value) => Number.isFinite(value) && value >= limits[k][1] && value <= limits[k][2]

export function validatedParts(parts) {
  if (!Array.isArray(parts)) throw Error('草稿零件列表格式不符')
  if (parts.length > maxParts) throw Error('草稿最多支持 ' + maxParts + ' 件')
  const fields = ['name', 'shape', 'color', 'mirror', ...Object.keys(limits)]
  return parts.map(p => {
    if (!p || !validName(p.name) || typeof p.shape !== 'string' || !Object.hasOwn(shapes, p.shape) ||
        typeof p.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(p.color) || typeof p.mirror !== 'boolean' ||
        !Object.keys(limits).every(k => validNumber(k, p[k]))) throw Error('请检查零件名称、形状、颜色与尺寸范围')
    return Object.fromEntries(fields.map(k => [k, p[k]]))
  })
}
