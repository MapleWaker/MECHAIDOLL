// 独立工作台与多机库都从同一份页面模板生成，离线版在打包时直接嵌入样式和脚本。
const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8')
const icon = key => read('node_modules/lucide-static/icons/' + key + '.svg').replace(/<!--[\s\S]*?-->/, '').trim()
const template = read('index.html')
const logo = template.match(/class="brand">(<svg.*?<\/svg>)/)[1].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" color="#20232b" ')
const { version } = require('./package.json')
const leaf = `<img alt="" class="maple" src="data:image/svg+xml;base64,${Buffer.from(read('templates/maplewaker.svg')).toString('base64')}">`

function hangar(machines, id) {
  const cards = machines.map(m => {
    const current = m.id === id
    const tag = current ? 'button' : 'a'
    return `<${tag} class="bay" data-machine="${m.id}" ${current ? 'aria-current="page"' : 'href="' + m.url + '"'}>
      <span class="bay-view"><img src="${m.image}" loading="lazy" alt=""></span>
      <span class="bay-info">
        <span class="bay-id">${m.id}</span>
        <strong>${m.name} <i lang="en">${m.latin}</i></strong>
        <span class="bay-meta">${m.height} mm <b>·</b> ${m.parts} 组零件</span>
        <span class="bay-status">${current ? '@check 当前机体' : '切换 @arrow-up-right'}</span>
      </span>
    </${tag}>`
  })
  return `<dialog id="hangar" aria-labelledby="hangarTitle">
    <script type="application/json" id="hangarData">${JSON.stringify(machines).replace(/</g,'\\u003c')}</script>
    <div class="hangar-bar">@warehouse<h2 id="hangarTitle">机库</h2><span>${machines.length}</span>
      <b class="hangar-org" lang="en">${leaf} MapleWaker</b>
      <button class="ic" id="hangarClose" aria-label="关闭机库" autofocus>@x</button>
    </div>
    <div class="bays">${cards.join('')}</div>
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
  const labels = {
    ...spec, count, version, leaf, spaced: [...spec.name].join(' '),
    website: local ? '' : '<a itemprop="url" href="https://www.maplewaker.com/" target="_blank" rel="noopener noreferrer" aria-label="访问枫唤 MapleWaker 官网（新标签页）">访问官网 @arrow-up-right</a>',
    switcher: local ? '<span id="localOnly">@lock-keyhole 仅本地学习</span>'
      : machines ? '<button id="hangarOpen" aria-haspopup="dialog" aria-controls="hangar">@layout-grid 机库 @chevron-down</button>' : '',
    hangar: machines ? hangar(machines, spec.id) : ''
  }
  const meta = `<meta name="description" content="在枫唤 MapleWaker 的开源机偶工坊里，拆解 ${spec.id} ${spec.name}的 ${count} 组零件，自由涂装，查看装配尺寸与三视图，导出你的 3D 模型。">`
  const html = template.replace(/{{(\w+)}}/g, (_, k) => String(labels[k]))
    .replace(/@([a-z0-9-]+)/g, (_, k) => icon(k))
    .replace('<title>', meta + '<title>')
  if (local) return localPage(html)
  if (!assets) return html
  // 换机时等脚本完成首帧初始化，避免 #battle 整备页中途露出浅色工作台。
  const head = `<link rel="icon" type="image/svg+xml" href="${assets.logo}"><link rel="stylesheet" href="${assets.css}"><link rel="license" href="./licenses.txt">
    <script defer blocking="render" src="${assets.js}"></script>`
  return html.replace('<style>/*STYLE*/</style>', head).replace('<script>/*APP*/</script>', '')
}

module.exports = { page, logo, icon }
