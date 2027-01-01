import { begin, finish } from '../paint.mjs'
import { kitchenClose, watchman, cupInHand } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(362,456,203)
 const s=kitchenClose()+watchman(103,297,1.16)+cupInHand(293,453,1.16)
 return finish(s,.157,metadata)
}
