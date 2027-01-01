import { begin } from '../paint.mjs'
import { squall, printPicture } from '../extra-1.mjs'
export default function draw(metadata={}){
 begin(900,500,870)
 return printPicture(squall(true),metadata)
}
