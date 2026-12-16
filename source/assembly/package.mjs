import fs from 'node:fs'
import path from 'node:path'
import {build} from 'esbuild'
import {icon} from '../page.cjs'
import {compile} from './compile.mjs'
import {drawings} from './drawing.mjs'
import {saveSolids} from './pack.mjs'
import {table} from './export.js'

const names=`blocks scan orbit shield-check download arrow-left box table-2 component save folder-open x
search home square focus plus minus rotate-ccw bone undo-2 redo-2 skip-back skip-forward slice list
rotate-3d chevron-right chevron-up pause play arrow-down-to-line arrow-up-from-line arrow-right
move-horizontal repeat`.split(/\s+/)

export async function bundleLab(pkg=compile(undefined,{motion:true})){
  const icons=Object.fromEntries(names.map(k=>[k,icon(k)]))
  const {outputFiles}=await build({
    stdin:{contents:"import {openAssembly} from './app.js';openAssembly("+JSON.stringify(pkg)+")",resolveDir:import.meta.dirname},
    bundle:true,minify:true,write:false,loader:{'.css':'text'},define:{LAB_ICONS:JSON.stringify(icons)}
  })
  return {bytes:outputFiles[0].contents,pkg}
}

// This module is loaded only for the opt-in hangar. The CAD kernel stays in Node.
export async function prepareLab(checks){
  const {bytes,pkg}=await bundleLab()
  const {parts,feet,...stats}=pkg
  const summary={id:'V4-001',revision:'R03',parts:parts.length,frame:pkg.count,axes:parts.filter(p=>p.joint).length}
  if(!checks)return {bytes,summary}
  const metadata={...stats,parts:parts.map(({data,indices,...p})=>p)}
  const dir=path.join(checks,'assembly')
  fs.mkdirSync(dir,{recursive:true})
  metadata.reassembledMaxErrorMM=saveSolids(dir,parts)
  await drawings(dir,pkg)
  fs.writeFileSync(path.join(dir,'V4-001-R03.csv'),table(parts))
  fs.writeFileSync(path.join(dir,'assessment.json'),JSON.stringify(metadata,null,2)+'\n')
  return {bytes,summary:{...summary,
    maxErrorMM:metadata.reassembledMaxErrorMM,size:pkg.size,seats:pkg.seats,poses:pkg.sweep.samples,blockers:pkg.pairs}}
}
