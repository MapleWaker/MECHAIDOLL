import {Kit} from './solid.mjs'
import {skeleton} from './frame.mjs'
import {skirts} from './waist.mjs'
import {torso} from './trunk.mjs'
import {arms} from './arms.mjs'
import {legs} from './legs.mjs'
import {head} from './head.mjs'

export function gyrfalcon(){
  const kit=new Kit()
  skeleton(kit)
  skirts(kit)
  torso(kit)
  arms(kit)
  legs(kit)
  head(kit)
  return kit
}
