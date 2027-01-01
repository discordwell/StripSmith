import { begin, g, at } from '../paint.mjs'
import { squall, printPicture } from '../extra-1.mjs'
export default function draw(metadata={}){
 begin(592,400,884)
 return printPicture(g(at(-354,-20),squall(false)),metadata)
}
