import { p, g, at, linear as L, ink as b, glow, shape } from '../paint.mjs'
import { breaker, deep, blue, drop, spray } from '../sea.mjs'
import { picture, squall, lashes, thinking } from '../extra-3.mjs'
export default function draw(metadata={}){
 return picture(metadata,290,496,554,()=>{
  let s=squall(290,496,346,328,305,.66)+
   breaker(59,356,.72,'#2b658a',blue,'#5fa6a9',.5)+
   breaker(286,416,.93,'#47a8a1','#18456b','#fffaac',.71)+
   p('M-54 467Q101 433 212 453L348 431V557H-54Z',deep)+
   thinking(117,333,.99)+glow(245,325,82,'#ffdd64',.2)+
   p('M-45 503Q189 514 357 435L348 560H-46Z','#552134',deep,3)+
   shape('M-31 489Q169 510 342 425L342 446Q149 524-39 506Z',L(25,477,293,430,'#1c3e5b','#37818a','#ffcb62'),
     b('#fff49d',[-35,489,1],[89,491,3],[213,474,4],[333,430,3])+
     b(blue,[8,500,0],[137,493,1.5],[282,457,1.6],[341,434,0]),deep,2.4)
  return s+lashes('M45 184L26 217M176 142L149 192M70 277L51 315M271 296L253 328M153 93L142 111M260 411L241 447M109 435L93 463M95 8L71 50')
 })
}
