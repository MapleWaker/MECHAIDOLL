import fs from 'node:fs'
import path from 'node:path'
import {buildSync} from 'esbuild'
import {fonts, icon, logo} from '../page.cjs'
import {library} from '../templates/styles.mjs'
import {repository} from '../templates/brief.mjs'
import {ready} from '../templates/profiles.mjs'
import {worldLibrary} from '../templates/worlds.mjs'
import {worldReady} from '../templates/world-profile.mjs'

const read = file => fs.readFileSync(new URL(file,import.meta.url),'utf8')
const icons = 'plus arrow-right arrow-left arrow-up-right chevron-left chevron-right book-open x copy check history download git-branch search'.split(' ')

// The home page only needs catalog metadata and the verified images from each build.
export function buildHome(builds, {version,sha256}, write, sha) {
  function asset(type, bytes) {
    const file = 'home-' + sha(bytes).slice(0,12) + '.' + type
    write(file,bytes)
    return './' + file
  }
  const fleet = builds.map(({item,assets}) => {
    const {id,author,serial,derivedFrom,name,latin,style,world,parts,height,url,image,assembly,motion} = item
    return {id,author,serial,derivedFrom,name,latin,style,world,parts,height,url,image,cover:assets.cover,assembly,motion}
  })
  const data = {
    fleet,
    styles: library().filter(ready).map(({ranges,reference,...text}) => text),
    worlds: worldLibrary().filter(worldReady),
    icons: Object.fromEntries(icons.map(key => [key,icon(key)]))
  }
  const css = read('home.css').replace(/@font(\d+)/g, (_,n) => {
    const prefix = 'dist/' + path.basename(fonts[n-1]) + '-'
    const file = Object.keys(sha256).find(f => f.startsWith(prefix) && f.endsWith('.woff2'))
    if (!file) throw Error('缺少首页字体 ' + prefix)
    return './' + file.slice(5)
  })
  const js = buildSync({
    entryPoints:[path.join(import.meta.dirname,'home.js')], bundle:true, minify:true, write:false,
    define:{HOME_DATA:JSON.stringify(data)}
  }).outputFiles[0].contents
  const labels = {version,repository,logo,leaf:read('../templates/maplewaker.svg'),logoUrl:builds[0].assets.logo,
    css:asset('css',css),js:asset('js',js)}
  write('index.html',read('home.html').replace(/{{(\w+)}}/g,(_,key) => labels[key]))
}
