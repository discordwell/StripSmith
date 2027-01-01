import { begin, finish } from '../paint.mjs'
import { ground, captain } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(800,1200,78)
 const s=ground(1094,371,[[266,1094,141],[560,1095,131]])+captain(394,311,1.56)
 return finish(s,.155,metadata)
}
