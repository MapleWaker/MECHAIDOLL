import {setup} from './src/model.js'
import {parts} from './src/kit.js'
import offsets from './src/layout.json' with {type:'json'}
import {checkLayout} from './layout.mjs'

setup(offsets)
for (const view of checkLayout(parts,{gap:2.5}).views) {
  console.log('yaw',view.yaw,'pitch',view.pitch,'min',view.minGap,'conflicts',view.overlaps)
  if(view.overlaps.length)process.exitCode=1
}
