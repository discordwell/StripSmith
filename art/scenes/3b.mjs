import { p, g, at, e, op, ink as b, glow, times, rand } from '../paint.mjs'
import { panel, weather, panes, plinth, bulb, exploring, gold, sun, night, mint, shard } from '../extra-2.mjs'

function glass(){
 let s=p('M480 337L490 318L515 326Q525 343 496 345L450 344L472 340Z','#1e314e',night,1.6)+
  p('M451 344L486 321L474 327L509 335L468 337Z','#539697')+
  b(mint,[451,344,1],[486,320,2],[513,326,1],[510,340,0])+
  luster(486,321,5)+b('#6eb6b7',[476,342,0],[505,342,1.8],[515,337,0])
 for(let [x,y,w,a] of [[315,333,1.1,70],[352,344,.57,72],[542,336,.68,77],[535,425,1.6,99],[280,420,1.3,102],[329,427,.74,77],[233,398,.65,98],[193,420,.38,-100],[573,399,.62,-84],[498,428,.51,80]]){
   s+=e(x+5,y+5,14*w,3*w,night)+shard(x,y,.57*w,a,x<400?sun:mint,w)
 }
 return s+luster(265,417,5)+luster(321,331,4)
}
function luster(x,y,s){
 return g(at(x,y,s),p('M-1 0Q0 0 0-2Q0 0 1 0Q0 0 0 2Q0 0-1 0',sun))
}
export default function draw(meta={}){
 return panel(586,440,234,meta,()=>{
  let s=weather(586,440)+panes(285,326,1,[-263,1,264])+
   glow(226,279,265,'#ffbb46',.42)+glow(224,221,173,'#ffbf32',.42)+
   glow(201,396,201,'#ff9a33',.55,44)+e(80,406,105,13,night)+e(148,406,40,8,night)
  s+=plinth(414,333,1.04)+g(at(414,330,1.1),bulb())+glass()+
    exploring(120,218,.59)+glow(227,255,57,'#ffdf56',.38)+glow(225,256,16,'#fffbc2',.85)
  return s
 })
}
