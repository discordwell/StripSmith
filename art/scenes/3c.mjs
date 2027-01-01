import { p, e, op, linear as L, glow, ink as b } from '../paint.mjs'
import { panel, cloudOpening, gallery, mullion, rearPip, lantern, night, gold } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(586,440,98,meta,()=>cloudOpening()+
   gallery(312,345,1.94)+
   op(.086,p('M118-72L-98 342V418L145-66ZM448-97L199 440H230L507-86ZM522-72L269 403H282L538-72Z','#d9fae6'))+
   mullion(58,419,1.5,-3)+mullion(510,417,1.6,7,-1)+
   p('M-80 400Q275 380 720 391V512H-80Z','#0d1e38',night,5)+
   p('M-72 401Q200 383 670 391L674 425Q174 410-77 431Z',L(0,395,260,404,'#33577a','#355c73',night))+
   e(91,409,70,8,night)+b(gold,[-43,427,1],[114,421,3],[314,416,0])+
   glow(90,376,194,'#ffb217',.3)+lantern(85,257,1.12,-1)+
   glow(267,424,132,'#ffa728',.19)+rearPip(411,336,1.15))
}
