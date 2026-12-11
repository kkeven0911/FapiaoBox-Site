/** XML 工具的内存状态；刷新即清空，不落 localStorage */

export const state = {
  entries: [],
  selectedId: null,
  view: 'face',
  zoomIndex: 1,
}

let seq = 0

export function nextId() {
  seq += 1
  return seq
}

export function validEntries() {
  return state.entries.filter((entry) => entry.invoice)
}

export function selectedEntry() {
  return state.entries.find((entry) => entry.id === state.selectedId) || null
}