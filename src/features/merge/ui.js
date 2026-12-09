import { updateStats } from './dom.js'
import { schedule } from './preview.js'

document.querySelectorAll('input[name="per"], #cut, #stroke, #serial').forEach((el) => {
  el.addEventListener('change', () => {
    updateStats()
    schedule()
  })
})
