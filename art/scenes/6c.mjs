import { bg, p, l, e, g, at, op, linear as L, rad, glow, ink as b, times, rand, specks } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { drop } from '../sea.mjs'
import { panel, stairWell, shove, night, mint, gold, sun } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(396,450,614,meta,()=>{
  let [steps,rail]=stairWell()
  let s=steps+glow(137,155,257,'#ffc23f',.57)+glow(148,146,165,'#fffc88',.77)+
   e(124,241,101,15,'#423748',16)+glow(128,249,110,'#ffad42',.55,42)+
   moon({name:'moon',x:148,y:139,s:1.142,tilt:-37,eyes:'worried',brows:'worried',gaze:[.39,-1],mouth:'oh',blush:true})+
   b('#71b7aa',[113,214,0],[114,232,2],[118,245,4],[120,247,0])+drop(120,247,.58)+drop(125,268,.43)+
   b('#fff9bf',[238,193,0],[258,161,3],[260,145,0])+
   b(sun,[201,26,0],[242,56,2.3],[260,90,0])+b(gold,[228,32,0],[244,45,2],[253,55,0])+
   p('M41 206L22 215L41 217L29 235L51 213L41 212Z',gold)+
   b(sun,[36,237,0],[44,249,2],[65,264,0])+
   shove()+rail
  return s
 },60)
}
