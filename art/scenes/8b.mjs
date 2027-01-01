import { begin, finish, glow } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { cocoaClose, bathTowel, asking, woolly } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(900,300,820)
 const s=cocoaClose()+asking(198,177,1.22,-19)+
  moon({name:'moon',x:798,y:152,s:2.89,flip:true,tilt:-7,gaze:[1.08,.42]})+
  bathTowel(798,152,2.89)+woolly(655,55,1.27,-20)+glow(302,140,131,'#ffde68',.19)
 return finish(s,.157,metadata)
}
