import { begin, finish } from '../paint.mjs'
import { grandad } from '../rig.mjs'
import { ground } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(800,1200)
 const s=ground(1092,382,[[149,1101,55],[344,1100,151]])+
  grandad({name:'grandad',x:405,y:336,s:1.61,tilt:5,arms:[-1,-2],gaze:[1.3,1.6]})
 return finish(s,.155,metadata)
}
