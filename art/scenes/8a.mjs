import { begin, finish, glow } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { cocoaRoom, stool, bathTowel, grandadGiving, woolly, fittingHat, pipDrinking, cocoaTable } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(900,470,810)
 const s=cocoaRoom()+stool(459,428,.76)+grandadGiving()+
  moon({name:'moon',x:459,y:287,s:1.41,flip:true,tilt:8,eyes:'closed',blush:true})+
  bathTowel(459,287,1.41)+woolly(402,188,.61,-21)+fittingHat()+
  pipDrinking(740,307,.72,9)+cocoaTable()+
  glow(315,306,111,'#ffdd52',.15)
 return finish(s,.157,metadata)
}
