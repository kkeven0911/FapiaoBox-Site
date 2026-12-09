/** 顺序即打印顺序；只做 push/splice，不整体重建 */
export const items = []

export let seq = 0
export function nextSeq() {
  seq += 1
  return seq
}
