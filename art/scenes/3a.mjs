import { bg, op, linear as L, glow, specks } from '../paint.mjs'
import { panel, masonry, exploring, spindle, flight, sun } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(300,1400,86,meta,()=>{
  let s=masonry()
  for(let i=-1;i<=3;i++){
    let y=-44+i*440
    s+=flight(y,false,false,true)+flight(y,false)
  }
  s+=spindle()+glow(162,224,171,'#ff9837',.73)+glow(166,224,110,'#ffd749',.51)+
    op(.55,specks(172,228,84,87,30,sun,.71))
  for(let i=-1;i<=3;i++){
   let y=176+i*440
   s+=flight(y,true,i===0)
   if(i===0)s+=exploring(117,214,.263,true)
   s+=flight(y,true,i===0,true)
   if(i===0)s+=exploring(117,214,.263,true,true)+glow(170,229,35,'#ffed83',.23)
  }
  return s+bg(L(0,8,0,1530,['#050e24',.81],['#0a1c36',0,.115],['#0c1931',0,.43],['#05102a',.44,.58],['#040d25',.84,.75],['#040c21',.97]))
 })
}
