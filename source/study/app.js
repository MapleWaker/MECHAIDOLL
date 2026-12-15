import { createEditor } from './editor.js'
import { limits, shapes, maxParts, validName, validNumber, validatedParts } from './schema.js'

const $ = id => document.getElementById(id)
const lessons = JSON.parse($('lessons').textContent)
const sessions = new Map()
let lesson, session, editing, referenceRevision = 0

const editor = createEditor($('scene'), select)
const status = message => { $('status').textContent = message }
const key = () => 'mechaidoll.study.v1.' + lesson.id
const json = () => JSON.stringify({version: 1, lesson: lesson.id, parts: session.parts})
function read(text) {
  let data
  try { data = JSON.parse(text) } catch { throw Error('无法解析草稿 JSON') }
  if (data?.version !== 1) throw Error('草稿格式或版本不符')
  if (data.lesson !== lesson.id) throw Error('这份草稿属于其他课程')
  return validatedParts(data.parts)
}

function block(shape) {
  return {name: shapes[shape], shape, x: 0, y: 0, z: 0, w: 14, h: 14, d: 10, angle: 0, bevel: .6, mirror: false, color: '#ced6df'}
}

function restore() {
  let parts = lesson.parts || [{...block('box'), w: 26, h: 20, d: 18, bevel: 2}]
  try {
    const saved = localStorage.getItem(key())
    if (saved) {
      parts = read(saved)
      status('已恢复本机草稿')
    }
  } catch {
    status('未读取到本机草稿，请用 JSON 备份')
  }
  return { parts, index: parts.length ? 0 : -1, undo: [], redo: [] }
}

// 不直接修改历史零件。滑动一次只保留一条记录。
function snapshot() {
  return {parts: session.parts, index: session.index}
}

function update(parts, index, control) {
  if (!control || editing !== control) {
    session.undo.push(snapshot())
    if (session.undo.length > 60) session.undo.shift()
    session.redo.length = 0
  }
  editing = control
  Object.assign(session, {parts, index})
  persist()
}

function travel(from, to) {
  if (!from.length) return
  editing = null
  to.push(snapshot())
  Object.assign(session, from.pop())
  persist()
  editor.view('fit')
}

function persist() {
  try {
    localStorage.setItem(key(), json())
    status('已保存到本机')
  } catch {
    status('仅保留本页，请导出 JSON')
  }
  refresh()
}

function select(index) {
  editing = null
  session.index = index
  refresh()
}

function patch(values, control) {
  const {parts, index} = session
  if (!parts[index] || Object.keys(values).every(k => parts[index][k] === values[k])) return
  const next = parts.slice()
  next[index] = {...next[index], ...values}
  update(next, index, control)
}

function append(part) {
  if (session.parts.length >= maxParts) return status('最多支持 ' + maxParts + ' 件')
  const {parts, index} = session
  const active = parts[index]
  if (active) {
    const offset = (active.w + part.w) / 2 + 1
    part.x = active.x + (active.x > 0 ? -offset : offset)
    part.y = active.y
    part.z = active.z
    part.x = Math.max(-100, Math.min(100, Math.round(part.x * 10) / 10))
  }
  update([...parts, part], parts.length)
  editor.view('fit')
}

function refresh() {
  const { parts, index } = session
  const p = parts[index]
  $('undo').disabled = !session.undo.length
  $('redo').disabled = !session.redo.length
  $('duplicate').disabled = !p || parts.length >= maxParts
  $('remove').disabled = $('fields').disabled = $('parts').disabled = !p
  if (!editing || editing === $('partName')) {
    $('parts').replaceChildren(...parts.map((item, i) => new Option((i + 1) + ' · ' + item.name, i)))
    if (!p) $('parts').add(new Option('请添加零件', ''))
    else $('parts').selectedIndex = index
  }
  if (editing !== $('partName')) $('partName').value = p?.name || ''
  $('mirror').checked = !!p?.mirror
  $('color').value = p?.color || '#ffffff'
  for (const input of $('controls').querySelectorAll('input')) {
    if (input !== editing) input.value = p ? p[input.dataset.key] : input.min
    if (input.type === 'range') input.style.setProperty('--fill', (input.value - input.min) * 100 / (input.max - input.min) + '%')
  }
  for (const btn of $('colors').children) {
    btn.setAttribute('aria-pressed', btn.title.toLowerCase() === p?.color.toLowerCase())
    btn.disabled = !p
  }
  editor.set(parts, index)
}

function button(label, action) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.onclick = action
  return b
}

function showReference(i) {
  referenceRevision++
  const ref = lesson.refs[i]
  $('ref').hidden = !ref
  if (ref) {
    $('ref').alt = ref.name
    $('ref').src = ref.src
  } else $('ref').removeAttribute('src')
  $('refs').hidden = lesson.refs.length < 2
  Array.from($('refs').children).forEach((b, j) => b.setAttribute('aria-pressed', i === j))
}

function openLesson(item) {
  lesson = item
  status('仅本地学习')
  if (!sessions.has(item.id)) sessions.set(item.id, restore())
  session = sessions.get(item.id)
  for (const b of $('subjects').children) b.setAttribute('aria-pressed', b.dataset.id === item.id)
  $('code').textContent = item.id
  $('title').textContent = item.name
  $('focus').textContent = item.title
  $('steps').replaceChildren(...item.steps.map(text => {
    const step = document.createElement('li')
    step.textContent = text
    return step
  }))
  $('refs').replaceChildren(...item.refs.map((ref, i) => button(ref.name, () => showReference(i))))
  showReference(0)
  const localModel = item.model && new URL(item.model, location.href)
  $('modelLink').hidden = localModel?.protocol !== 'file:' || !!localModel.host
  if (!$('modelLink').hidden) $('modelLink').href = item.model
  else $('modelLink').removeAttribute('href')
  $('colors').replaceChildren(...item.colors.map(color => {
    const swatch = button('', () => patch({color}))
    swatch.title = color
    swatch.setAttribute('aria-label', color)
    swatch.style.backgroundColor = color
    return swatch
  }))
  select(session.index)
  editor.view('iso')
  editor.view('fit')
}

for (const [k, [label, min, max]] of Object.entries(limits)) {
  const row = document.createElement('label')
  const name = document.createElement('span')
  name.textContent = label
  row.append(name)
  for (const type of ['range', 'number']) {
    const input = document.createElement('input')
    Object.assign(input, {type, min, max, step: .1})
    input.dataset.key = k
    input.setAttribute('aria-label', label + (type === 'range' ? '滑块' : '数值'))
    input.oninput = () => {
      if (validNumber(k, input.valueAsNumber)) patch({[k]: input.valueAsNumber}, input)
    }
    row.append(input)
  }
  $('controls').append(row)
}
$('partName').maxLength = 24
$('partName').oninput = e => { if (validName(e.target.value)) patch({name: e.target.value}, e.target) }
$('color').oninput = e => patch({color: e.target.value}, e.target)
$('mirror').onchange = e => patch({mirror: e.target.checked})
$('parts').onchange = e => select(e.target.selectedIndex)
$('undo').onclick = () => travel(session.undo, session.redo)
$('redo').onclick = () => travel(session.redo, session.undo)
document.addEventListener('keydown', event => {
  if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== 'z' ||
      event.target.matches('input[type=number], #partName')) return
  event.preventDefault()
  $(event.shiftKey ? 'redo' : 'undo').click()
})
$('duplicate').onclick = () => append({...session.parts[session.index]})
$('remove').onclick = () => {
  const parts = session.parts.filter((_, i) => i !== session.index)
  update(parts, Math.min(parts.length - 1, session.index))
}
for (const b of document.querySelectorAll('[data-add]')) b.onclick = () => append(block(b.dataset.add))
for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => editor.view(b.dataset.view)
for (const input of document.querySelectorAll('#partName, #color, #controls input')) {
  input.onchange = input.onblur = () => {
    if (editing === input || input.type === 'number' || input === $('partName')) {
      editing = null
      refresh()
    }
  }
}
$('importDraft').onclick = () => $('load').click()
$('usePicture').onclick = () => $('reference').click()
$('save').onclick = () => {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([json()], {type:'application/json'}))
  link.download = lesson.id + '-study.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
$('load').onchange = async event => {
  const [file] = event.target.files
  event.target.value = ''
  if (!file) return
  if (file.size > 256 * 1024) return status('草稿超过 256 KB')
  const active = session
  try {
    const text = await file.text()
    if (session !== active) return
    const parts = read(text)
    update(parts, parts.length ? 0 : -1)
    editor.view('fit')
  } catch (error) { status(error.message) }
}
$('reference').onchange = async event => {
  const [file] = event.target.files
  event.target.value = ''
  if (!file) return
  if (file.size > 20 * 1024 * 1024 || !/^image\/(png|jpeg|webp)$/.test(file.type)) return status('请选择 20 MB 以内的 PNG、JPG 或 WebP')
  const current = ++referenceRevision
  const reader = new FileReader()
  reader.onerror = () => { if (current === referenceRevision) status('无法读取图片') }
  reader.onload = async () => {
    const image = new Image()
    image.src = reader.result
    try { await image.decode() } catch { return reader.onerror() }
    if (current !== referenceRevision) return
    $('ref').src = image.src
    $('ref').alt = '临时参考图'
    $('ref').hidden = false
    $('refs').hidden = !lesson.refs.length
    for (const b of $('refs').children) b.setAttribute('aria-pressed', false)
    status('临时参考图，切课后恢复')
  }
  reader.readAsDataURL(file)
}
$('subjects').replaceChildren(...lessons.map(item => {
  const b = button(item.name, () => openLesson(item))
  b.dataset.id = item.id
  return b
}))
openLesson(lessons[0])
