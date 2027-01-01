import { startPage6, page6, ferryLayers } from '../extra-5.mjs'

export default function draw(metadata={}){
  startPage6(900,290,670)
  const {back,ship,near}=ferryLayers()
  return page6(back+ship+near,900,290,metadata,.174)
}
