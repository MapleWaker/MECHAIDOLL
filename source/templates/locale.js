// Keep language in the link, independent of model saves and browser storage.
// This module also runs in Node when motion and profile helpers are tested.
export const en = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lang') === 'en'
export const t = (zh, english) => en ? english : zh

export function localURL(path) {
  if (!en || !path || path.startsWith('#')) return path
  const url = new URL(path, location.href)
  if (url.origin !== location.origin || url.protocol !== location.protocol) return path
  url.searchParams.set('lang', 'en')
  return url.href
}

// Translate static controls as they are mounted. Never rewrite innerHTML,
// model data, file contents, form values or user-entered text.
export function translate(root, dictionary) {
  if (!en || !root) return
  const attributes = ['title','aria-label','placeholder','alt']
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, node => {
    if (node.nodeType === 1 && node.matches('script,style,template,[translate=no]')) return NodeFilter.FILTER_REJECT
    return NodeFilter.FILTER_ACCEPT
  })
  for (let node = root; node; node = walk.nextNode()) {
    if (node.nodeType === 3) {
      const key = node.data.trim()
      if (key && Object.hasOwn(dictionary, key)) node.data = node.data.replace(key, () => dictionary[key])
    } else if (node.nodeType === 1) {
      for (const name of attributes) {
        const key = node.getAttribute(name)
        if (key && Object.hasOwn(dictionary, key)) node.setAttribute(name, dictionary[key])
      }
    }
  }
}

export function initLanguage() {
  document.documentElement.lang = t('zh-CN', 'en')
  const button = document.getElementById('language')
  button.lang = t('en', 'zh-CN')
  button.textContent = t('EN', '中文')
  button.title = t('Switch to English', '切换至中文')
  button.setAttribute('aria-label', button.title)
  button.onclick = () => {
    const next = new URL(location.href)
    if (en) next.searchParams.delete('lang')
    else next.searchParams.set('lang','en')
    location.assign(next.href)
  }
  if (en) {
    for (const link of document.querySelectorAll('a[href]')) {
      const path = link.getAttribute('href')
      if (path.startsWith('./') || path.startsWith('?')) link.href = localURL(path)
    }
  }
}
