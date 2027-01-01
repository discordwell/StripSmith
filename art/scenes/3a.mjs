import { bg, p, l, e, g, at, op, linear as L, rad, glow, ink as b, times, rand, specks } from '../paint.mjs'
import { panel, wallLight, exploring, spindle, flight, night, gold, sun, iron } from '../extra-2.mjs'

function masonry(){
 let s=bg(L(-16,642,324,642,'#0a1631','#1d4366','#275477','#1c4062','#08152f'))
 s+=times(45,i=>{
  let y=-91+i*38,x=-97+rand(-12,12)+i%2*37
  return g(at(x,y),op(.48,times(7,j=>g(at(j*78,0),p('M1 0Q24-1 77-1L77 35L0 37Z',j%3?'#19395b':'#204669')+
    b('#122b4b',[1,31,0],[1,37,1.3],[31,37,1.4],[75,36,0])))))
 })
 s+=times(148,i=>{let x=rand(-20,300),y=rand(-56,1410)
  return op(.46,b(i%2?'#315e78':'#132843',[x,y,0],[x+9,y-2,rand(1,4)],[x+rand(17,43),y-1,0]))})
 s+=wallLight(69,468,1.08)+wallLight(230,769,1,-1)+wallLight(61,1070,.91)
 s+=op(.18,p('M46 421L90 419L299 645L297 811L45 512Z',L(75,444,213,697,'#7cd4c6',['#4485a6',0]))+
  p('M240 728L213 727L-19 879L-21 1052L253 802Z',L(247,765,77,954,'#9df6d1',['#4889a9',0])))
 return s
}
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
