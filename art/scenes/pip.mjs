import { begin, finish } from '../paint.mjs'
import { pip } from '../rig.mjs'
import { ground, pipCuff } from '../extra-4.mjs'

export default function draw(metadata={}){
 begin(800,1200)
 const s=ground(1077,362,[[206,1088,144],[491,1072,150]])+
  pipCuff(pip({name:'pip',x:347,y:338,hood:false,s:2.29,arms:[-7,-6],tilt:-7,gaze:[.95,-.4],eyes:'calm',brows:'curious',mouth:'pleased'}))
 return finish(s,.155,metadata)
}
