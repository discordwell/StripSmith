import { bg, p, l, g, at, op, linear as L, glow } from '../paint.mjs'
import { bank, rain } from '../sea.mjs'
import { panel, outerSill, wetGlass, mullion, downward, restingHand, mint } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(586,476,374,meta,()=>{
  let s=bg(L(0,15,235,470,'#091531','#10335a','#336d88'))+
   op(.39,bank(-151,161,1.17,'#1f4e72')+bank(45,256,1.31,'#10284d'))+
   rain(586,476,120)+mullion(19,436,2.1,13)+mullion(639,430,1.85,-10,-1)+
   glow(175,432,258,'#ffd655',.44)
  s+=downward(365,183,1.84,-34)+glow(237,410,221,'#ffda4b',.32)+outerSill()+
    restingHand(122,395,1.94,-10,true)+restingHand(480,375,1.99,4,false)+
    glow(175,520,294,'#ffe76b',.45)+glow(40,453,206,'#ffb932',.18)
  s+=op(.22,p('M162-67H205L-14 331L-33 298ZM215-45L230-51L-41 412L-41 393Z','#688f98'))+
   wetGlass(155,370,17)+g(at(565,48),wetGlass(81,321,15))+
   op(.45,l('M152 138L100 228M209 77L183 121M589 223L568 254M52 301L12 374M301 4L270 63',mint,1.8))
  return s
 })
}
