import { startPage6, page6, landing, stuckMoon, squeeze, pushingPip, skid } from '../extra-5.mjs'

export default function draw(metadata={}){
  startPage6(490,450,622)
  const s=landing()+stuckMoon()+pushingPip()+skid()
  return squeeze(page6(s,490,450,metadata))
}
