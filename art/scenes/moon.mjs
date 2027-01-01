import { begin, finish } from '../paint.mjs'
import { moon } from '../rig.mjs'
import { ground } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(800,1200)
 const s=ground(957,316,[],true)+moon({name:'moon',x:400,y:579,s:3.54,flip:true,tilt:-10,gaze:[1,.8]})
 return finish(s,.15,metadata)
}
