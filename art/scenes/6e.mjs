import { bg, p, l, e, g, at, op, linear as L, glow, ink as b } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { breaker, spray, ripple } from '../sea.mjs'
import { panel, weather, panes, plinth, pointing, night, sun, mint, gold } from '../extra-2.mjs'

function shoal(){
 return p('M669 216L702 185L720 189L760 138L765 177L784 162L801 200L815 190L838 217Z',night)+
   p('M706 202L719 188L761 138L745 177L731 183L736 180Z','#4d90a0')+
   p('M760 198L782 162L771 185L780 184Z','#366f8b')+
   breaker(755,195,.55,'#2c778b','#123458',mint,.36)+
   breaker(825,212,.48,'#1f5576','#102649','#66b8b4',.39)+spray(749,188,42,27,mint,12,.65)
}
export default function draw(meta={}){
 return panel(900,290,606,meta,()=>{
  let s=weather(900,299,.39)+op(.71,ripple(706,176,61,mint,.27)+ripple(839,187,64,mint,.36)+ripple(842,201,38,mint,.21))+shoal()+
   panes(438,229,.85,[-524,-64,230,559],-55)+
   glow(259,205,311,'#ffbf49',.54)+glow(352,296,304,'#ffc447',.56,56)+
   e(485,276,99,10,night)+g(at(245,246,1,0,.67),plinth(0,0,.82,true))+
   moon({name:'moon',x:244,y:142,s:1.073,tilt:10,brows:'worried',mouth:'pout',gaze:[1.15,-.2]})+
   pointing(481,149,.394)+glow(396,205,108,'#ffdc54',.23)
  return s
 },60)
}
