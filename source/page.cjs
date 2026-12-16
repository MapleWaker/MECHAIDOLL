// 独立工作台与多机库都从同一份页面模板生成，离线版在打包时直接嵌入样式和脚本。
const fs = require('node:fs')
const path = require('node:path')
const { workNumber } = require('./templates/identity.mjs')
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8')
const icon = key => read('node_modules/lucide-static/icons/' + key + '.svg').replace(/<!--[\s\S]*?-->/, '').trim()
const template = read('index.html')
const logo = template.match(/class="brand">(<svg.*?<\/svg>)/)[1].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" color="#20232b" ')
const fonts = ['barlow/files/barlow-latin-900-italic','barlow-condensed/files/barlow-condensed-latin-800-italic','ibm-plex-mono/files/ibm-plex-mono-latin-500-normal','space-grotesk/files/space-grotesk-latin-600-normal']
const { version } = require('./package.json')
const leaf = `<img alt="" class="maple" src="data:image/svg+xml;base64,${Buffer.from(read('templates/maplewaker.svg')).toString('base64')}">`
// Profile names can contain markup or icon tokens. Use them only in text nodes.
const profileName = name => name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('@', '&#64;')
const workTag = number => number ? `<small class="work-number" title="作品号">${number}</small>` : ''

function bay(m, id) {
  const current = m.id === id
  const tag = current ? 'button' : 'a'
  const action = current ? '@check 当前机体' : '切换 @arrow-up-right'
  return `<article class="bay" data-machine="${m.id}" aria-labelledby="bay-${m.id}">
    <div class="bay-view"><img src="${m.image}" loading="lazy" alt=""></div>
    <div class="bay-info">
      <div class="model-codes"><span class="bay-id" title="机体 ID">${m.id}</span>${workTag(workNumber(m))}</div>
      <strong id="bay-${m.id}">${m.name} <i lang="en">${m.latin}</i></strong>
      <span class="bay-meta">${m.height} mm <b>·</b> ${m.parts} 组零件</span>
      ${m.worldProfile ? `<button class="bay-world" data-world="${m.world}" aria-haspopup="dialog" aria-controls="stylePanel">@orbit ${profileName(m.worldProfile.name)}</button>` : ''}
    </div>
    <div class="bay-actions">
      <${tag} class="bay-select" ${current ? 'aria-current="page"' : 'href="' + m.url + '"'}
        aria-label="${current ? '当前机体' : '切换到'}${m.name}">${action}</${tag}>
      ${m.assembly ? `<a id="assemblyOpen" class="bay-assembly" href="${m.url}?assembly=${m.assembly}"
        aria-label="${m.name} 实体装配 · ${m.assembly}">@blocks 实体装配 · ${m.assembly}</a>` : ''}
    </div>
  </article>`
}

function hangar(machines, id) {
  const groups = Map.groupBy(machines, m => m.style)
  const sections = Array.from(groups, ([style, items]) => {
    const name = profileName(items[0].styleName || style || '未分类')
    const heading = 'style-' + items[0].id
    return `<section class="hangar-group" data-style="${style || ''}" aria-labelledby="${heading}">
      <h3 id="${heading}">${name}${style ? ` <span lang="en">${style.toUpperCase()}</span>` : ''}</h3>
      <div class="bays">${items.map(m => bay(m, id)).join('')}</div>
    </section>`
  })
  const data = JSON.stringify(machines).replace(/</g,'\\u003c').replace(/@/g,'\\u0040')
  return `<dialog id="hangar" aria-labelledby="hangarTitle">
    <script type="application/json" id="hangarData">${data}</script>
    <div class="hangar-bar">
      <nav aria-label="创作平台">
        <h2 id="hangarTitle" aria-current="page">机库 <span>${machines.length}</span></h2>
        <button id="hangarStyle" aria-controls="stylePanel">风格</button>
        <button id="hangarWorld" aria-controls="stylePanel">世界观</button>
      </nav>
      <b class="hangar-org" lang="en">${leaf} MapleWaker</b>
      <button class="ic" id="hangarClose" aria-label="关闭机库" autofocus>@x</button>
    </div>
    <div class="hangar-groups">${sections.join('')}</div>
  </dialog>`
}

// 学习版只内嵌本机资源，不提供在线入口。误用静态服务器打开时不启动工作台。
function localPage(html) {
  const policy = "default-src 'none'; connect-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'"
  return html
    .replace('<title>', `<meta http-equiv="Content-Security-Policy" content="${policy}"><title>仅本地学习 · `)
    .replace('/*STYLE*/', `/*STYLE*/
      #localOnly{display:flex;align-items:center;gap:6px;white-space:nowrap;background:var(--soft);color:#a43510;padding:7px 10px;border-radius:8px;font-size:12px;font-weight:600}
      #localOnly svg{width:15px;height:15px}
      @media(max-width:480px),(min-width:676px) and (max-width:860px){
        #aboutOpen{padding:0}.brand{font-size:0;letter-spacing:0}.byline{display:none}
      }
      @media(max-width:409px){#localOnly{font-size:11px;padding:6px 7px}#localOnly svg{display:none}}`)
    .replace('/*APP*/', `if(location.protocol === 'file:'){/*APP*/}else{
      document.body.textContent='仅本地学习。请在电脑上直接打开 MECHAIDOLL.html。'
    }`)
}

function page(spec, count, assets, machines) {
  const local = spec.localOnly === true
  if (local && (assets || machines)) throw Error('仅本地学习的机体不能生成站点或加入机库')
  const revision = assets?.lab && spec.assembly
  const number = workNumber(spec)
  const labels = {
    ...spec, count, version, leaf, spaced: [...spec.name].join(' '),
    workTag: workTag(number),
    aboutNumber: number ? `<dt>作品号</dt><dd>${number}</dd>` : '',
    aboutSource: spec.derivedFrom ? `<dt>源自</dt><dd>${spec.derivedFrom}</dd>` : '',
    repository: local ? '' : '<a class="about-source" href="https://github.com/MapleWaker/MECHAIDOLL" target="_blank" rel="noopener noreferrer">GitHub · MapleWaker/MECHAIDOLL @arrow-up-right</a>',
    website: local ? '' : '<a itemprop="url" href="https://www.maplewaker.com/" target="_blank" rel="noopener noreferrer" aria-label="访问枫唤 MapleWaker 官网（新标签页）">访问官网 @arrow-up-right</a>',
    switcher: local ? '<span id="localOnly">@lock-keyhole 仅本地学习</span>'
      : machines ? '<a id="homeOpen" href="./">@house 首页</a><button id="hangarOpen" aria-haspopup="dialog" aria-controls="hangar">@layout-grid 机库</button>' : '',
    assemblyLink: revision ? `<a id="machineAssembly" class="outline" href="?assembly=${revision}" title="${spec.name} 实体装配 · ${revision}">@blocks<span>实体装配</span></a>` : '',
    hangar: machines ? hangar(machines, spec.id) : ''
  }
  const meta = `<meta name="description" content="MECHAIDOLL 机偶工坊是枫唤 MapleWaker 的开源原创机甲创作平台。探索机库、造型风格与世界观，在三维工作台拆解 ${spec.id} ${spec.name} 的 ${count} 组零件，设计涂装并导出模型。">`
  const html = template.replace(/{{(\w+)}}/g, (_, k) => String(labels[k]))
    .replace(/@([a-z0-9-]+)/g, (_, k) => icon(k))
    .replace('<title>', meta + '<title>')
  if (local) return localPage(html)
  if (!assets) return html
  // 换机时等脚本完成首帧初始化，避免 #battle 整备页中途露出浅色工作台。
  const script = revision ? '' : `<script defer blocking="render" src="${assets.js}"></script>`
  // Put the selected classic bundle in the document load lifecycle. A dynamic
  // import can complete after navigation has already reported the page ready.
  const entry = revision ? `<script>{
    const app=document.createElement('script')
    app.async=false
    app.setAttribute('blocking','render')
    app.src=new URLSearchParams(location.search).get('assembly')==='${revision}'?'${assets.lab}':'${assets.js}'
    document.head.append(app)
  }</script>` : ''
  const head = `<link rel="icon" type="image/svg+xml" href="${assets.logo}"><link rel="stylesheet" href="${assets.css}"><link rel="license" href="./licenses.txt">
    ${script}`
  return html.replace('<style>/*STYLE*/</style>', head).replace('<script>/*APP*/</script>', entry)
}

module.exports = { page, logo, icon, fonts }
