import { bg, p, g, at, op, linear as L, glow, ink as b } from '../paint.mjs'
import { rain, bank } from '../sea.mjs'
import { panel, lastFlash, shard, night, sun, gold } from '../extra-2.mjs'

export default function draw(meta={}){
 return panel(290,400,52,meta,()=>bg(L(0,15,100,426,'#081532','#123960','#225c7b','#0b1b3c'))+
  op(.4,bank(-272,118,1.13,'#235179')+rain(300,440,78))+
  p('M-75-39L-48-39L55 442L29 440ZM290-44H308L275 434L251 435Z',night)+
  glow(153,271,238,'#ffbf38',.29)+
  g(at(107,424,1.14,12),lastFlash())+
  shard(33,165,.54,-20,sun)+shard(256,334,.62,-16)+shard(266,176,.51,64,sun)+shard(36,286,.62,35,'#ffbc58')+
  b(sun,[234,142,0],[254,127,3],[264,121,0])+b(gold,[48,325,0],[33,341,4],[27,355,0]))
}
