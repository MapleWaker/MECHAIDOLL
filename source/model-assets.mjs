import path from 'node:path'

export function modelAssets({ id, concept = 'jpg' }, root = path.dirname(import.meta.dirname)) {
  const dir = path.join(root, 'models', id)
  const base = path.join(dir, id)
  return {
    dir,
    concept: concept ? base + '-Concept.' + concept : null,
    sheet: base + '-Reference.png',
    parts: base + '-Parts.csv',
    glb: base + '.glb'
  }
}
