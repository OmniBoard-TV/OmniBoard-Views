import type { Row } from './types'

export type DocumentState = { rows: Row[]; values: string[]; selected: number }

// Keep row identities as well as their previous text so a move or edit can be
// undone without disconnecting a row from its sample still or local reference.
function snapshot({ rows, values, selected }: DocumentState) {
  return { rows: rows.slice(), cells: rows.map((r) => r.slice()), values: values.slice(), selected }
}
type Entry = ReturnType<typeof snapshot>
const equal = (a: string[], b: string[]) => a.length === b.length && a.every((s, i) => s === b[i])

export function editHistory() {
  let entries: Entry[] = []
  let index = -1
  let typing: WeakRef<Element> | undefined
  let last = 0
  function record(state: DocumentState, input?: Element) {
    const current = entries[index]
    if (
      current &&
      current.rows.length === state.rows.length &&
      equal(current.values, state.values) &&
      state.rows.every((row, i) => row === current.rows[i] && equal(row, current.cells[i]))
    ) {
      current.selected = state.selected
      return
    }
    const now = performance.now()
    if (current && input && input === typing?.deref() && now - last < 800) {
      entries[index] = snapshot(state)
    } else {
      entries.length = index + 1
      entries.push(snapshot(state))
      if (entries.length > 50) entries.shift()
      index = entries.length - 1
    }
    last = now
    typing = input ? new WeakRef(input) : undefined
  }
  function move(by: -1 | 1): DocumentState | undefined {
    const next = entries[index + by]
    if (!next) return
    typing = undefined
    index += by
    next.rows.forEach((row, i) => row.splice(0, row.length, ...next.cells[i]))
    return { rows: next.rows.slice(), values: next.values.slice(), selected: next.selected }
  }
  return {
    record,
    move,
    get canUndo() {
      return index > 0
    },
    get canRedo() {
      return index + 1 < entries.length
    },
    start(state: DocumentState) {
      entries = [snapshot(state)]
      index = 0
      typing = undefined
    },
  }
}
