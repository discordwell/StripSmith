import { bg, p, l, e, g, at, op, linear as L, glow, ink as b, times, rand } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { bank, ripple } from '../sea.mjs'
import { panel, panes, plinth, star, dozingMoon, dozingPip, night, mint, sun, gold } from '../extra-2.mjs'

function calm(){
 return bg(L(0,13,0,396,'#091532','#16416b','#388595'))+
   op(.6,bank(-195,174,.78,'#204a71')+bank(76,205,.88,'#183a61')+bank(-228,261,1.27,'#31698e'))+
   times(26,i=>e(rand(-32,485),rand(-15,168),rand(.45,1),rand(.55,1.22),i%2?'#528098':'#90c6bc'))+
   star(287,93,.65,mint)+star(394,139,.48)+star(60,81,.43,mint)+
   p('M-60 290Q174 293 561 288V500H-60Z',L(0,290,0,374,'#23527a','#0e2752'))+
   times(55,i=>ripple(rand(-93,487),rand(290,382),rand(24,90),i%4?'#153b61':'#63a0aa',rand(.12,.46)))
}
export default function draw(meta={}){
 return panel(466,442,741,meta,()=>{
   let s=calm()+panes(202,349,1.08,[-168,169,245])+
    glow(143,269,309,'#ffca45',.56)+glow(218,356,277,'#ffc250',.34,135)+
    plinth(128,373,1.39,true)+
    dozingMoon(moon({name:'moon',x:113,y:222,s:1.55,tilt:25,eyes:'closed',brows:'calm',mouth:'calm'}))+
    dozingPip(27,24,.91)+glow(233,292,66,'#fff065',.13)
   return s
 })
}
