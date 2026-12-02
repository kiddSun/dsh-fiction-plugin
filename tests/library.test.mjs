import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyLibrary, newBookId, normalizeLibrary, summaryFromState } from '../lib/library.js'
import { normalizeState, applyOp } from '../lib/state.js'

test('书 id 形如 bk_xxxx', () => {
  assert.match(newBookId(), /^bk_[a-z0-9]{6,20}$/)
})

test('书架摘要统计字数、章节与人物', () => {
  const state = normalizeState(null)
  applyOp(state, { entity: 'chapter', id: 'c1', patch: { words: 2000 } })
  applyOp(state, { entity: 'chapter', id: 'c2', patch: { words: 1500 } })
  applyOp(state, { entity: 'character', id: 'p1', patch: { name: '林砚' } })
  state.meta.title = '雾隐山河'
  const summary = summaryFromState('bk_abcdef1234', state)
  assert.equal(summary.title, '雾隐山河')
  assert.equal(summary.words, 3500)
  assert.equal(summary.chapters, 2)
  assert.equal(summary.characters, 1)
})

test('封面版本号随摘要保留', () => {
  const state = normalizeState(null)
  const summary = summaryFromState('bk_abcdef1234', state, undefined, '123456')
  assert.equal(summary.coverRev, '123456')
  const lib = normalizeLibrary({ activeId: 'bk_abcdef1234', books: [summary] })
  assert.equal(lib.books[0].coverRev, '123456')
})

test('书架归一化：丢弃重复 id、补 activeId', () => {
  const lib = normalizeLibrary({
    activeId: 'bk_missing',
    books: [
      { id: 'bk_aaaaaa1111', title: '一' },
      { id: 'bk_aaaaaa1111', title: '重复' },
      { id: 'bad id', title: '坏 id' },
      { id: 'bk_bbbbbb2222', title: '二' },
    ],
  })
  assert.equal(lib.books.length, 3)
  assert.ok(lib.books.every((book) => /^bk_/.test(book.id)))
  assert.equal(lib.activeId, lib.books[0].id)
})

test('空书架 activeId 为空串', () => {
  const lib = normalizeLibrary(emptyLibrary())
  assert.equal(lib.books.length, 0)
  assert.equal(lib.activeId, '')
})

test('书架归一化保留合法 activeId', () => {
  const lib = normalizeLibrary({
    activeId: 'bk_bbbbbb2222',
    books: [{ id: 'bk_aaaaaa1111', title: '一' }, { id: 'bk_bbbbbb2222', title: '二' }],
  })
  assert.equal(lib.activeId, 'bk_bbbbbb2222')
})
