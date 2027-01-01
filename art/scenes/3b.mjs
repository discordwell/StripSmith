import { g, at, e, glow } from '../paint.mjs'
import { panel, fallenGlass, weather, panes, plinth, bulb, exploring, night } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(586,440,234,meta,()=>{
  let s=weather(586,440)+panes(285,326,1,[-263,1,264])+
   glow(226,279,265,'#ffbb46',.42)+glow(224,221,173,'#ffbf32',.42)+
   glow(201,396,201,'#ff9a33',.55,44)+e(80,406,105,13,night)+e(148,406,40,8,night)
  s+=plinth(414,333,1.04)+g(at(414,330,1.1),bulb())+fallenGlass()+
    exploring(120,218,.59)+glow(227,255,57,'#ffdf56',.38)+glow(225,256,16,'#fffbc2',.85)
  return s
 })
}
