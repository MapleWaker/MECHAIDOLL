import {validateWorld, worldFields, worldReady} from './world-profile.mjs'
import {ready} from './profiles.mjs'
import {en,t,localURL} from './locale.js'
import {displayWorld} from './catalog-en.js'

// Original orbital diagram. Kept inline so even a local study needs no remote artwork.
export const orbit = `<svg class="orbit" viewBox="-310 -160 620 320" aria-hidden="true">
<defs>
 <radialGradient id="aura">
  <stop offset=".44" stop-color="#ffdb91" stop-opacity=".9"/><stop offset=".5" stop-color="#ffe3a3" stop-opacity=".4"/>
  <stop offset=".62" stop-color="#9a895a" stop-opacity=".16"/><stop offset="1" stop-color="#e0ab6a" stop-opacity="0"/>
 </radialGradient>
 <radialGradient id="flare"><stop stop-color="#fff"/><stop offset=".14" stop-color="#ffe8ae"/><stop offset="1" stop-color="#ffc068" stop-opacity="0"/></radialGradient>
 <linearGradient id="rim" x1="0" x2=".9" y1="0" y2=".8">
  <stop stop-color="#fffbe3"/><stop offset=".36" stop-color="#fbd18c"/><stop offset=".72" stop-color="#896d46"/><stop offset="1" stop-color="#96e2ef"/>
 </linearGradient>
 <linearGradient id="night" x1=".22" y1="0" x2=".9" y2="1">
  <stop stop-color="#212c3d"/><stop offset=".45" stop-color="#0c121e"/><stop offset="1" stop-color="#151e2e"/>
 </linearGradient>
 <g id="jewel" stroke="#ddf7fb" stroke-width=".7">
  <path fill="#88cfd8" d="M-5 0 0-14 5 0 0 14Z"/><path fill="#347b99" d="M0-14 5 0 0 14Z"/><path fill="#f8d78f" d="M-5 0H5L0 14Z"/>
 </g>
</defs>
<g fill="none">
 <circle r="169" fill="url(#aura)"/>
 <g stroke="#becdda" opacity=".33" stroke-width=".7">
  <path d="M-310 0H310M0-160V160" stroke-dasharray="3 5"/>
  <circle r="145"/><circle r="138" stroke-dasharray="1 7"/><circle r="114" stroke-dasharray="40 8 3 7"/>
  <circle r="216" stroke-dasharray="2 6"/><path d="M-223-134 223 134M-223 134 223-134"/>
 </g>
 <g stroke="url(#rim)">
  <circle r="128" stroke-width="2.5" stroke-dasharray="108 12 24 6 45 6"/>
  <circle r="100" stroke-width="4" stroke-dasharray="1 4"/>
  <ellipse rx="264" ry="56" transform="rotate(23)"/><ellipse rx="264" ry="56" transform="rotate(-23)"/>
  <circle r="81" stroke-width="3" fill="url(#night)"/>
  <circle r="86" opacity=".84"/>
 </g>
 <path d="M-48-64A80 80 0 0 1 54-59" stroke="#fff9df" stroke-width="3"/>
 <g stroke="url(#rim)" stroke-width="1.8">
  <path d="M-264 0A264 56 0 0 0 264 0" transform="rotate(23)"/>
  <path d="M-264 0A264 56 0 0 0 264 0" transform="rotate(-23)"/>
 </g>
 <g stroke="#9bd2e3" stroke-width=".6">
  <path d="M-264 0A264 60 0 0 0 264 0" transform="rotate(23)"/>
  <path d="M-264 0A264 60 0 0 0 264 0" transform="rotate(-23)"/>
 </g>
 <path d="M0-160V-42M0 42V160" stroke="#d4b576" stroke-width="1.2"/>
 <g transform="translate(-29 -76)">
  <circle r="46" fill="url(#flare)" opacity=".75"/><ellipse rx="96" ry="3" fill="url(#flare)"/>
  <path d="M-21 0H21M0-11V11" stroke="#fff" stroke-width=".8"/>
 </g>
 <circle r="13" stroke="#e9ca8d"/><circle r="8" stroke="#92e8f1" stroke-dasharray="6 1"/>
 <circle r="4" fill="#fff5c6"/>
 <use href="#jewel" transform="translate(181 -24) rotate(23)"/><use href="#jewel" transform="translate(-181 24) rotate(23)"/>
 <circle cx="118" cy="51" r="4" fill="#fff6d1"/><circle cx="-118" cy="-51" r="4" fill="#fff6d1"/>
</g></svg>`

export const worldPage = `
<style>
#studioTabs{display:flex;align-self:stretch;gap:22px;align-items:stretch}
#studioTabs button{border:0;border-radius:0;padding:0 2px;font-size:16px;background:none;color:#5e697a;box-shadow:inset 0 -3px transparent}
#studioTabs button[aria-pressed=true]{box-shadow:inset 0 -3px #fa5422;color:#19222c}
#studioTabs button:hover{color:#c24112}#machineName{margin-left:0;margin-right:auto}
header>div>.group{margin-left:auto}
#stylePage .toolbar select{width:clamp(147px,14vw,223px)}
#stylePage .toolbar{justify-content:flex-start;gap:12px 20px}
#stylePage .toolbar .group{margin-left:auto}
#worldPage{max-width:1190px}
#worldPage .toolbar{border:0;background:none;padding:0;margin:0 0 14px}
#worldBrowse{width:clamp(186px,24vw,320px)}
#worldNotice{margin-bottom:14px;color:#9d4119}#worldNotice:empty,#worldError:empty{display:none}
#worldCover{position:relative;isolation:isolate;overflow:hidden;background:radial-gradient(ellipse at 77% 50%,#29394f 0,transparent 50%),linear-gradient(110deg,#141e31,#0d1421);color:#fff;border-radius:15px;padding:clamp(24px,3.3vw,50px);min-height:265px;display:flex;align-items:center}
#worldCover:before{content:"";position:absolute;inset:0;opacity:.27;z-index:-2;background-image:radial-gradient(1px 1px at 70% 30%,white,transparent),radial-gradient(1.3px 1.3px at 89% 20%,#faeac8,transparent),radial-gradient(1px 1px at 41% 53%,white,transparent);background-size:43px 91px,113px 71px,61px 53px;mask-image:linear-gradient(90deg,transparent,#000)}
.orbit{position:absolute;z-index:-1;right:-1%;top:50%;transform:translateY(-50%);width:53%;pointer-events:none}
#worldIntro{width:53%;overflow-wrap:anywhere}
#worldMeta{font:500 12px/1.6 var(--mono);letter-spacing:1.9px;color:#b4cfdf;display:flex;flex-wrap:wrap;align-items:center;gap:4px 18px}
#worldID{text-transform:uppercase;color:#f5d79b;letter-spacing:3px}
#worldName{font-size:clamp(32px,3.6vw,50px);line-height:1.22;letter-spacing:.09em;margin:15px 0 10px;font-weight:630}
#worldTheme{color:#e1e8f1;font-size:clamp(15px,1.35vw,19px);letter-spacing:.04em}
#worldActions{margin-top:25px;gap:10px}
#worldActions button{color:white;background:#1e2b40;border-color:#617187;padding:9px 16px;overflow-wrap:anywhere;max-width:100%}
#worldActions #worldPair{background:#f4d59f;color:#29251e;border-color:transparent}
#worldActions button:hover{filter:brightness(1.14)}
#worldNotes{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:5%;padding:0 clamp(6px,1.7vw,26px)}
#worldNotes section{padding:22px 0;border-bottom:1px solid #d6dee7;min-width:0}
#worldNotes h2{font-size:16px;display:flex;align-items:center;gap:10px;margin:0 0 9px}
#worldNotes h2:before{content:"";display:block;width:4px;height:15px;background:#cc8344;border-radius:1px}
#worldNotes p{color:#384759;line-height:1.86;white-space:pre-line;overflow-wrap:anywhere}
#worldNotes #worldModels{grid-column:1/-1;display:flex;align-items:center;gap:12px;flex-wrap:wrap;border:0}
#worldModels h2{margin:0}#worldModels a{color:#a53711;font-weight:600;text-decoration:none}#worldModels a:hover{text-decoration:underline}
#worldEditor{padding:0;width:min(94vw,770px);max-height:92dvh}
#worldForm .top,#worldForm .bottom{position:sticky;background:white;z-index:1;left:0;padding:14px 22px}
#worldForm .top{top:0;border-bottom:1px solid #e1e6ed}#worldForm .bottom{bottom:0;border-top:1px solid #e1e6ed}
#worldForm .fields select{width:100%;font-size:14px;font-weight:400}
#worldError{color:#ad390e;margin:0 0 8px}#worldForm .bottom p{font-size:12px;flex:1}
@media(max-width:840px){
  #worldCover{padding:24px}.orbit{width:54%}#worldIntro{width:54%}
  #worldNotes section{padding:16px 0}#worldNotes p{font-size:13px}
}
@media(max-width:650px){
 #studioTabs{gap:14px}#studioTabs button{font-size:14px}
 #stylePage .toolbar{gap:8px}#stylePage .toolbar select,#worldBrowse{width:auto;max-width:none}
 #stylePage .picker:first-child{padding-left:1em}
 #worldPage{padding:12px 3.5vw}
 #worldPage .toolbar .group{display:flex;flex-wrap:wrap;gap:6px}
 #worldPage .toolbar button{flex:1;min-width:max-content;padding:6px 10px}
 #worldCover{padding:19px 18px 21px;display:block;min-height:0}
 .orbit{width:93%;max-width:355px;right:50%;top:0;transform:translateX(50%)}
 #worldIntro{width:100%;padding-top:min(43vw,165px);text-align:center}
 #worldMeta{justify-content:center;font-size:10px;gap:2px 10px}
 #worldName{margin:9px 0 7px;font-size:30px}
 #worldTheme{font-size:14px}
 #worldActions{justify-content:center;gap:8px;margin-top:18px}
 #worldActions button{font-size:12px;padding:9px 11px}
 #worldNotes{grid-template-columns:minmax(0,1fr)}
 #worldNotes h2{font-size:15px}#worldForm .top,#worldForm .bottom{padding:10px 12px}
}
</style>
<main id="worldPage" hidden>
 <section class="toolbar" aria-label="世界观库">
  <label class="picker">世界观<select id="worldBrowse"></select><span class="tag" id="worldTag"></span></label>
  <div class="group">
   <button id="worldNew" class="accent">＋ 新建</button><button id="worldCopy">复制</button><button id="worldEdit">编辑</button>
   <button id="worldImport">导入 JSON</button><button id="worldExport">导出 JSON</button>
   <input hidden type="file" accept=".json,application/json" id="worldFile">
  </div>
 </section>
 <p id="worldNotice" role="status"></p>
 <div id="worldCover">
  ${orbit}
  <div id="worldIntro">
   <div id="worldMeta"><span id="worldID"></span><span id="worldEra"></span></div>
   <h1 id="worldName"></h1><p id="worldTheme"></p>
   <div id="worldActions" class="group"><button id="worldPair"></button><button id="worldUse">选用世界观</button></div>
  </div>
 </div>
 <div id="worldNotes">
  ${['premise','rules','factions','example','design'].map(key=>`<section data-note="${key}"><h2>${worldFields[key]}</h2><p></p></section>`).join('')}
  <section id="worldModels"><h2>机库收录</h2><div class="group"></div></section>
 </div>
</main>
<dialog id="worldEditor" aria-labelledby="worldEditorTitle">
 <form id="worldForm">
  <div class="line top"><h2 id="worldEditorTitle"></h2><button type="button" id="worldCancel">取消</button></div>
  <div class="fields">
   <label>世界观名称<input name="name" maxlength="40" required></label>
   <label>世界观 ID<input name="id" placeholder="例如　orbit" autocomplete="off" required></label>
   <label>年代（可选）<input name="era" maxlength="80"></label>
   <label>推荐风格（可选）<select name="style"></select></label>
   <label class="fullRow">主题<input name="theme" maxlength="100" placeholder="这个世界最重要的问题是什么？"></label>
   ${['premise','rules','factions','design','example'].map(key=>`<label class="${key==='premise'?'fullRow':''}">${worldFields[key]}${key==='premise'?'':key==='example'?t('（仅供阅读）',' (excluded from prompts)'):t('（可选）',' (optional)')}<textarea rows="3" maxlength="4000" name="${key}"></textarea></label>`).join('')}
  </div>
  <div class="bottom"><p role="alert" id="worldError"></p>
   <div class="line"><p>ID 用 2 至 32 位小写字母、数字或短横线，以字母开头。填好主题和故事背景后可用于提示词。</p><button type="submit" id="worldSave" class="primary">保存世界观</button></div>
  </div>
 </form>
</dialog>`

// Browsing is separate from applying a setting. The selector in the style page
// is the only source for prompt exports and never changes a machine's membership.
export function mountWorlds($, {spec,worldProfiles,machineWorld,machines}, styles, download, apply) {
  const catalog = machines.length ? machines : [spec]
  const worlds = new Map(worldProfiles.map(w=>[w.id,w]))
  for (const m of catalog) if (m.worldProfile && !worlds.has(m.world)) worlds.set(m.world,m.worldProfile)
  if (machineWorld) worlds.set(machineWorld.id,machineWorld)
  const builtins = new Set(worlds.keys())
  const keyFor = id => builtins.has(id) ? 'custom:'+id : id
  const storage = 'mechaidoll_world_v1_'
  const browse = $('#worldBrowse'), select = $('#worldSelect')
  const notice = $('#worldNotice'), editor = $('#worldEditor'), form = $('#worldForm')
  const view = key => builtins.has(key) ? displayWorld(worlds.get(key)) : worlds.get(key)
  const selected = () => view(select.value)
  const current = () => view(browse.value)
  let mode

  function refresh() {
    const active = select.value, visible = browse.value
    const entries = Array.from(worlds.keys(), key => {
      const w = view(key)
      const label = w.name+' · '+w.id+(key!==w.id?t('（自定义）',' (custom)'):'')+(worldReady(w)?'':t('（草稿）',' (draft)'))
      return new Option(label,key)
    })
    browse.replaceChildren(...entries)
    if (worlds.has(visible)) browse.value = visible
    select.replaceChildren(new Option(t('不限定','Any world'),''),...entries.filter(o=>worldReady(worlds.get(o.value))).map(o=>o.cloneNode(true)))
    if (active && worldReady(worlds.get(active))) select.value = active
  }
  function readSaved() {
    try {
      for (const key of Object.keys(localStorage).filter(k=>k.startsWith(storage))) {
        try {
          const w = validateWorld(JSON.parse(localStorage.getItem(key)))
          if (key===storage+w.id) worlds.set(keyFor(w.id),w)
        } catch {}
      }
    } catch {}
    refresh()
  }
  function render(key, message='') {
    if (key && worlds.has(key)) browse.value = key
    const w = current()
    notice.textContent = message
    $('#worldNotes').hidden = $('#worldCover').hidden = !w
    for (const id of ['#worldCopy','#worldExport','#worldEdit']) $(id).disabled = !w
    if (!w) { notice.textContent = message || t('创建或导入一份世界观。','Create or import a world.'); return }
    const preset = builtins.has(browse.value), complete = worldReady(w)
    $('#worldEdit').hidden = preset
    $('#worldTag').textContent = (preset ? w.id===spec.world?t('本机快照','Saved with model'):t('预设','Preset') : t('自定义','Custom'))+(complete?'':t(' · 草稿',' · Draft'))
    $('#worldID').textContent = w.id
    $('#worldEra').textContent = w.era
    $('#worldName').textContent = w.name
    $('#worldTheme').textContent = w.theme || t('待补充主题','Add a theme')
    const pair = $('#worldPair'), style = styles.get(w.style)
    pair.hidden = !style || !ready(style)
    pair.disabled = $('#worldUse').disabled = !complete
    pair.textContent = style ? t('搭配「'+style.name+'」风格','Pair with '+style.name) : ''
    $('#worldUse').textContent = complete ? style?t('仅选用世界观','Use world only'):t('选用世界观','Use world') : t('补全草稿后可选用','Complete draft to use')
    for (const key of ['premise','rules','factions','example','design']) {
      const section = $('[data-note="'+key+'"]')
      section.hidden = !w[key]
      section.querySelector('p').textContent = w[key]
    }
    const list = $('#worldModels .group')
    list.replaceChildren()
    for (const m of catalog) {
      if (!preset || m.world!==w.id) continue
      const here = m.id===spec.id
      const link = document.createElement(here?'span':'a')
      link.textContent = m.id+' '+t(m.name,m.latin)+(here?t('（本机）',' (current)'):'')
      if (!here) link.href = localURL(m.url)
      list.append(link)
    }
    if (!list.childElementCount) list.textContent = t('当前机库暂无该世界观的机体','No models in this hangar belong to this world yet.')
  }

  function remember(w) {
    let message = t('已保存到本浏览器，换设备前请导出世界观 JSON。','Saved in this browser. Export the world JSON before switching devices.')
    try { localStorage.setItem(storage+w.id,JSON.stringify(w)) }
    catch { message = t('浏览器无法保存，请在关闭前导出世界观 JSON。','This browser could not save your world. Export the JSON before closing.') }
    const key = keyFor(w.id)
    worlds.set(key,w)
    refresh()
    render(key,message)
  }
  function edit(action) {
    mode = action
    const field = name => form.elements.namedItem(name)
    const base = mode==='new' ? {} : current()
    $('#worldEditorTitle').textContent = {new:t('新建世界观','New world'),copy:t('复制为新世界观','Copy as new world'),edit:t('编辑世界观','Edit world')}[mode]
    $('#worldError').textContent = ''
    for (const key of ['id','name','era',...Object.keys(worldFields)]) field(key).value = base[key] || ''
    field('id').readOnly = mode==='edit'
    if (mode==='copy') {
      field('id').value = ''
      field('name').value = [...base.name].slice(0,en?35:37).join('')+t(' 副本',' copy')
    }
    const style = field('style')
    style.replaceChildren(new Option(t('不指定','None'),''))
    for (const [key,p] of styles) if (key===p.id && ready(p)) style.add(new Option(p.name+' · '+p.id,p.id))
    if (base.style && ![...style.options].some(o=>o.value===base.style)) style.add(new Option(base.style+t('（未安装）',' (missing)'),base.style))
    style.value = base.style || ''
    editor.showModal()
    editor.scrollTop = 0
    field('name').focus()
  }
  form.onsubmit = e => {
    e.preventDefault()
    try {
      const data = Object.fromEntries(new FormData(form))
      if (!data.style) data.style = null
      if (mode==='edit') data.id = current().id
      else if (worlds.has(data.id)) throw Error(t('这个世界观 ID 已在使用，请更换 ID。','This world ID is in use. Choose a different ID.'))
      const w = validateWorld(data)
      editor.close()
      remember(w)
    } catch (error) { $('#worldError').textContent = error.message }
  }
  $('#worldNew').onclick = () => edit('new')
  $('#worldCopy').onclick = () => edit('copy')
  $('#worldEdit').onclick = () => edit('edit')
  $('#worldCancel').onclick = () => editor.close()
  $('#worldImport').onclick = () => $('#worldFile').click()
  $('#worldFile').onchange = async e => {
    const file = e.target.files[0]
    if (!file) return
    e.target.value = ''
    try {
      if (file.size>256*1024) throw Error(t('世界观 JSON 不能超过 256 KB。','World JSON must be 256 KB or smaller.'))
      const w = validateWorld(JSON.parse(await file.text()))
      if (worlds.has(w.id)) throw Error(t('这个 ID 已在世界观库中，请更换 ID 后再导入。','A world with this ID already exists. Change its ID before importing.'))
      remember(w)
    } catch (err) { notice.textContent = err instanceof SyntaxError ? t('请选择有效的世界观 JSON。','Choose a valid world JSON file.') : err.message }
  }
  $('#worldExport').onclick = () => download(JSON.stringify(worlds.get(browse.value),null,2)+'\n','application/json',current().id+'.world.json')
  $('#worldPair').onclick = () => { select.value = browse.value; apply(current().style) }
  $('#worldUse').onclick = () => { select.value = browse.value; apply() }
  browse.onchange = () => render()
  return {
    selected,
    load() {
      const first = !select.options.length
      readSaved()
      if (first && machineWorld) select.value = machineWorld.id
    },
    show(id) {
      const key = id || select.value || browse.value
      render(key, key && !worlds.has(key) ? t('找不到指定的世界观，当前显示库中已有的设定。','World not found. Showing another world from this library.') : '')
    }
  }
}
