import { begin, finish, glow } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { cocoaClose, bathTowel, asking, woolly } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(900,300,820)
 const s=cocoaClose()+asking(193,199,1.33,-22)+
  moon({name:'moon',x:774,y:173,s:2.59,flip:true,tilt:-9,gaze:[1,.86]})+
  bathTowel(774,173,2.59)+woolly(661,53,1.18,-21)+glow(322,220,166,'#ffde68',.16)
 return finish(s,.157,metadata)
}
