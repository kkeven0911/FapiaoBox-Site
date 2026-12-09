import { items } from './state.js'
import { remove, addFiles } from './files.js'
import { input, pickBtn, emptyAdd, clearBtn, stage } from './dom.js'


export const openPicker = () => input.click()

pickBtn.addEventListener('click', openPicker)

emptyAdd.addEventListener('click', openPicker)

input.addEventListener('change', () => {
    addFiles(input.files)
    input.value = ''
  })

clearBtn.addEventListener('click', () => {
    for (const item of [...items]) remove(items.indexOf(item))
  })

;['dragenter', 'dragover'].forEach((type) => {
    stage.addEventListener(type, (event) => {
      if (!event.dataTransfer?.types?.includes('Files')) return
      event.preventDefault()
      stage.classList.add('is-over')
    })
  })
  ;

;['dragleave', 'drop'].forEach((type) => {
    stage.addEventListener(type, (event) => {
      event.preventDefault()
      stage.classList.remove('is-over')
    })
  })

stage.addEventListener('drop', (event) => {
    if (event.dataTransfer?.files?.length) addFiles(event.dataTransfer.files)
  })

export const railRight = document.querySelector('.rail-right')
  ;

;['dragenter', 'dragover'].forEach((type) => {
    railRight.addEventListener(type, (event) => {
      if (!event.dataTransfer?.types?.includes('Files')) return
      event.preventDefault()
      railRight.classList.add('is-over')
    })
  })

railRight.addEventListener('dragleave', (event) => {
    if (railRight.contains(event.relatedTarget)) return
    railRight.classList.remove('is-over')
  })

railRight.addEventListener('drop', (event) => {
    if (!event.dataTransfer?.files?.length) return
    event.preventDefault()
    railRight.classList.remove('is-over')
    addFiles(event.dataTransfer.files)
  })

document.addEventListener('paste', (event) => {
    const files = [...(event.clipboardData?.items || [])]
      .filter((item) => item.kind === 'file')
      .map((item) => item.getAsFile())
      .filter(Boolean)
    if (!files.length) return
    event.preventDefault()
    addFiles(files)
  })
