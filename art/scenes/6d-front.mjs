import { startPage6, ferryLayers, bowOverlay } from '../extra-5.mjs'

export default function draw(metadata={}){
  startPage6(900,290,670)
  return bowOverlay(ferryLayers().ship,metadata)
}
