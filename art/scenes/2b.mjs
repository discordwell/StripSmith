import { bg, p, l, e, g, at, rot, op, linear as L, rad, glow, ink as b, times, rand, specks, clip } from '../paint.mjs'
import { rain, bank } from '../sea.mjs'
import { panel, bulb, shard, night, sun, gold } from '../extra-2.mjs'

function lastFlash(){
 let s=glow(0,-170,206,'#fea122',.73)+bulb(true)
 // The cracks cut through the yellow shell as the last strand lets go.
 s+=p('M0-168L-24-212L-20-220L-39-236L-32-239L-13-223L-17-213ZM4-169L47-197L42-207L72-210L75-205L52-204L55-194ZM0-167L-49-138L-55-143L-75-125L-68-123L-54-137L-49-134Z','#8d442c')+
   p('M9-167L67-144L79-151L96-139L99-124L81-141L67-136Z',night)+
   p('M-2-168L-30-191L-51-184L-78-196L-82-189L-51-179L-30-186ZM0-166L17-139L13-129L32-92L21-129L24-139Z','#b4471d')+
   p('M39-237L52-223L41-219L62-215L63-224Q51-233 39-237Z',night)+
   b('#fffa9f',[-83,-172,0],[-81,-151,4],[-72,-130,1],[-60,-119,0])+b('#ffec6d',[80,-186,0],[84,-163,3],[81,-148,0])+
   shard(59,-244,.89,18,sun)+shard(-102,-183,1.26,125,'#ffde72')+
   shard(102,-132,1.1,-36,'#fff393')+
   glow(0,-168,73,'#fffe68',.99)
 let fire=p('M-12-9L-76-58L-22-30L-27-52L-8-19L3-85L6-26L23-54L15-20L67-55L24-13L90-10L34-4L56 4L19 6L50 32L11 15L14 42L-2 22L-30 70L-16 17L-64 41L-27 9L-93 10L-31 0L-52-11Z','#ffffd6')+
   e(0,0,22,22,'#ffffed')+glow(0,0,39,'#ffffff',.92)
 fire+=times(24,i=>{
   let a=i*15+rand(-6,6),u=rand(43,83),v=u+rand(17,65)
   return g(rot(a),b(i%3?'#fffdd2':gold,[u,0,0],[(u+v)*.5,0,rand(1,3)],[v,-3,0]))
 })
 s+=g(at(0,-168),fire)+op(.78,specks(0,-162,127,93,64,'#fffada',1.12))
 return s
}
export default function draw(meta={}){
 return panel(290,400,52,meta,()=>bg(L(0,15,100,426,'#081532','#123960','#225c7b','#0b1b3c'))+
  op(.4,bank(-272,118,1.13,'#235179')+rain(300,440,78))+
  p('M-75-39L-48-39L55 442L29 440ZM290-44H308L275 434L251 435Z',night)+
  glow(153,271,238,'#ffbf38',.29)+
  g(at(107,424,1.14,12),lastFlash())+
  shard(33,165,.54,-20,sun)+shard(256,334,.62,-16)+shard(266,176,.51,64,sun)+shard(36,286,.62,35,'#ffbc58')+
  b(sun,[234,142,0],[254,127,3],[264,121,0])+b(gold,[48,325,0],[33,341,4],[27,355,0]))
}
