import { begin, finish } from '../paint.mjs'
import { bridge, atTheWheel } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(420,442,715)
 return finish(bridge()+atTheWheel(),.17,metadata)
}
