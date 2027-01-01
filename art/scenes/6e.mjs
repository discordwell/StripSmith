import { e, g, at, op, glow } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { ripple } from '../sea.mjs'
import { panel, shoal, weather, panes, plinth, pointing, night, mint } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(900,290,606,meta,()=>{
  let s=weather(900,299,.39)+op(.71,ripple(706,176,61,mint,.27)+ripple(839,187,64,mint,.36)+ripple(842,201,38,mint,.21))+shoal()+
   panes(438,229,.85,[-524,-64,230,559],-55)+
   glow(259,205,311,'#ffbf49',.54)+glow(352,296,304,'#ffc447',.56,56)+
   e(485,276,99,10,night)+g(at(245,246,1,0,.67),plinth(0,0,.82,true))+
   moon({name:'moon',x:244,y:136,s:1.133,tilt:10,brows:'worried',mouth:'pout',gaze:[1.15,-.2]})+
   pointing(481,149,.394)+glow(396,205,108,'#ffdc54',.23)
  return s
 },60)
}
