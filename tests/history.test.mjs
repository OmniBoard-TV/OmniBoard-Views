import test from 'node:test'
import assert from 'node:assert/strict'
import { editHistory } from '../src/edits.ts'

test('typing coalesces per field and selection alone does not dirty the document', () => {
  const history = editHistory()
  const field = {}
  const state = { rows: [['a'], ['b']], values: ['draft'], selected: 0 }
  history.start(state)
  state.selected = 1
  history.record(state)
  assert.equal(history.canUndo, false)
  for (const letter of ['c', 'd', 'e']) {
    state.rows[1][0] += letter
    history.record(state, field)
  }
  state.values[0] = 'new'
  history.record(state, {})
  const text = history.move(-1)
  assert.deepEqual(text.values, ['draft'])
  assert.equal(text.rows[1][0], 'bcde')
  const original = history.move(-1)
  assert.equal(original.selected, 1)
  assert.equal(original.rows[1][0], 'b')
  assert.equal(history.canUndo, false)
  assert.equal(history.move(1).rows[1][0], 'bcde')
})
test('undo survives deletion and edits after undo replace the redo branch', () => {
  const [a, b] = [['a'], ['b']]
  const history = editHistory()
  const state = { rows: [a, b], values: [], selected: 0 }
  history.record(state)
  state.rows.shift()
  history.record(state)
  const restored = history.move(-1)
  assert.equal(restored.rows[0], a)
  assert.equal(restored.rows[1], b)
  restored.rows[0][0] = 'x'
  history.record(restored)
  assert.equal(history.canRedo, false)
  assert.equal(history.move(-1).rows[0][0], 'a')
})
test('history is bounded and opening a host draft resets the history', () => {
  const h = editHistory()
  const s = { rows: [['0']], values: [], selected: 0 }
  h.start(s)
  for (let i = 1; i <= 75; i++) {
    s.rows[0][0] = String(i)
    h.record(s)
  }
  let count = 0
  while (h.canUndo) {
    h.move(-1)
    count++
  }
  assert.equal(count, 49)
  assert.equal(s.rows[0][0], '26')
  h.start({ rows: [], values: [], selected: 0 })
  assert.equal(h.canUndo, false)
  assert.equal(h.canRedo, false)
})
