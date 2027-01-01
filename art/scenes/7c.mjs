import { glow } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { panel, clearingSky, panes, plinth, dozingMoon, dozingPip } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(466,442,741,meta,()=>{
   let s=clearingSky()+panes(202,349,1.08,[-168,169,245])+
    glow(143,269,309,'#ffca45',.56)+glow(218,356,277,'#ffc250',.34,135)+
    plinth(128,373,1.39,true)+
    dozingMoon(moon({name:'moon',x:113,y:222,s:1.55,tilt:25,eyes:'closed',brows:'calm',mouth:'calm'}))+
    dozingPip(27,24,.91)+glow(233,292,66,'#fff065',.13)
   return s
 })
}
