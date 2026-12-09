import { input, updateStats } from './dom.js'
import { schedule } from './preview.js'

document.querySelectorAll('input[name="per"], #cut, #stroke, #serial, #summary').forEach((el) => {
    el.addEventListener('change', () => {
      updateStats()
      schedule()
    })
  })

export const summarySwitch = document.getElementById('summary')

export const summaryTitleRow = document.getElementById('summaryTitleRow')

export const summaryTitleInput = document.getElementById('summaryTitle')

export const syncSummaryTitle = () => {
    summaryTitleRow.hidden = !summarySwitch.checked
  }

summarySwitch.addEventListener('change', syncSummaryTitle)

summaryTitleInput.addEventListener('input', schedule)

syncSummaryTitle()
