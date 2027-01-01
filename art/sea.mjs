import { p, l, e, g, op, at, rand, times, ink as b, shape } from './paint.mjs'
export const deep='#0c1736',foam='#a3dfcd',mid='#21618a',blue='#183960'
export function rain(w,h,count,fall=-.53,c='#8bcac8'){
 return times(count,()=>{
  let x=rand(-120,w+190),y=rand(-120,h+80),d=rand(12,91),m=rand(.55,1.9)
  return op(rand(.08,.42),p('M'+[x,y]+'l'+[d*fall,d]+'l'+[m-d*fall,-d*.92]+'Z',c))
 })
}
// low, wind-torn banks of cloud
export function bank(x,y,s,c){
 return g(at(x,y,s),p('M-160 14Q-43 18 4 4Q38-11 81-4Q124-29 158-19C192-63 258-52 284-43C343-92 375-22 436-29Q460-17 513-17L604-7L434 3L491 7Q327 27 228 11Q108 22-160 14Z',c)+
 b(c,[-36,35,0],[74,26,7],[173,26,0])+b(c,[341,27,0],[425,22,4],[491,20,0]))
}
export function spray(x,y,w,h,c,count=10,size=1){
 return times(count,i=>{
  let a=rand(-1,1)
  return e(x+a*w,y-rand(0,1)*(1-a*a)*h,rand(.7,3)*size,rand(1,4.2)*size,c,rand(-50,50))
 })
}
// Crest blows right. This same contour at different scales ties the two seas together.
export function breaker(x,y,s,c,shadow,lip=foam,sy=s){
 let d='M-320 137C-187 100-148 48-105 21C-52-12-12-14 20 6Q-13 4-18 29C-23 55 44 69 165 86C102 97 87 93 64 103Q32 159-45 192Q-170 167-320 137Z'
 return g(at(x,y,s,0,sy),shape(d,c,
 p('M-354 143C-160 125-101 15-57 22Q-86 40-71 41Q-11 43 72 101L163 241L-307 240Z',shadow)+
 b(shadow,[-222,118,0],[-181,91,4],[-109,33,7],[-58,10,0])+
 b(c,[-153,193,0],[-90,111,16],[-54,75,12],[-18,76,0])+
 b(lip,[-115,45,0],[-78,22,2],[-56,15,1],[-35,17,0])+
 b(lip,[-60,71,0],[-35,50,2],[3,65,0]))+
 p('M-167 69Q-135 50-96 17Q-90 6-82 10Q-68-5-57-3Q-37-20-19-10Q-4-16 7-6Q30-6 37 11Q23 6 19 16Q3 1-5 17Q-26 8-36 14Q-30 9-24 7Q-44 1-79 18Q-66 7-105 28Z',lip)+
 b(lip,[-133,60,0],[-103,39,3],[-66,24,0])+b(lip,[-25,-12,0],[-4,-20,4],[24,-18,2],[45,-11,0])+
 spray(-18,-7,62,30,lip,15))
}
export function ripple(x,y,w,c,height=1,flip=1){
 return g(at(x,y,w/100*flip,0,height),p('M0 0Q14 0 26-4L56-5L43-2Q86-3 100-7Q86 0 61 1L24 4L34 2Z',c))
}
export function drop(x,y,s=1,c='#fff9bf'){
 return g(at(x,y,s),p('M0-16C0-8-7-1-7 5A7 7 0 0 0 7 5C7-2 0-9 0-16Z', '#59b5bb',c,1.2)+e(-2.7,5,2.1,3.4,c,14))
}
