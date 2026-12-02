import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyOp, normalizeState, readEntity, overviewOf } from '../lib/state.js'

function seed() {
  const state = normalizeState(null)
  applyOp(state, { entity: 'volume', id: 'v1', patch: { title: '卷一 · 废灵根' } })
  applyOp(state, { entity: 'chapter', id: 'c1', patch: { volumeId: 'v1', title: '第一章 验灵', words: 2400, status: '完成', hook: '他看见了别人看不见的字。' } })
  applyOp(state, { entity: 'chapter', id: 'c2', patch: { volumeId: 'v1', title: '第二章 借力', words: 0 } })
  applyOp(state, { entity: 'character', id: 'p1', patch: { name: '林砚', role: '主角', desire: '保住妹妹', status: '在场' } })
  applyOp(state, { entity: 'character', id: 'p2', patch: { name: '沈无咎', role: '长老', desire: '找一个能进秘境的人' } })
  applyOp(state, { entity: 'character', id: 'p1', patch: { relations: [{ targetId: 'p2', kind: '互相利用', note: '' }] } })
  applyOp(state, { entity: 'faction', id: 'f1', patch: { name: '青崖宗', goal: '夺回落霞谷灵脉' } })
  applyOp(state, { entity: 'faction', id: 'f2', patch: { name: '落霞谷', relations: [{ targetId: 'f1', kind: '敌对' }] } })
  applyOp(state, { entity: 'realm', id: 'r1', patch: { name: '炼气', rank: 1, traits: '引气入体' } })
  applyOp(state, { entity: 'rule', id: 'w1', patch: { title: '不得杀同门', text: '违者废去修为' } })
  return state
}

test('空状态有完整的默认结构', () => {
  const state = normalizeState(null)
  assert.equal(state.meta.title, '未命名作品')
  assert.equal(state.meta.genre, '')
  assert.deepEqual(state.volumes, [])
  assert.deepEqual(state.world.realms, [])
  assert.equal(state.rev, 0)
})

test('字符串字段真正写进去（回归：coercer 曾返回函数导致字段丢失）', () => {
  const state = seed()
  const lin = state.characters.find((item) => item.id === 'p1')
  assert.equal(lin.name, '林砚')
  assert.equal(lin.desire, '保住妹妹')
  // 模拟写盘再读回
  const round = normalizeState(JSON.parse(JSON.stringify(state)))
  assert.equal(round.characters.find((item) => item.id === 'p1').name, '林砚')
  assert.equal(round.chapters.find((item) => item.id === 'c1').hook, '他看见了别人看不见的字。')
})

test('upsert 合并字段、保留未提交的字段、忽略未知字段', () => {
  const state = seed()
  applyOp(state, { entity: 'character', action: 'upsert', id: 'p1', patch: { flaw: '不肯求人', hack: 'ignore me' } })
  const lin = state.characters.find((item) => item.id === 'p1')
  assert.equal(lin.flaw, '不肯求人')
  assert.equal(lin.desire, '保住妹妹')
  assert.equal(lin.hack, undefined)
})

test('数字与数组字段被正确归一化', () => {
  const state = seed()
  applyOp(state, { entity: 'chapter', id: 'c2', patch: { words: '3200', status: '起草' } })
  assert.equal(state.chapters.find((item) => item.id === 'c2').words, 3200)
  applyOp(state, { entity: 'instance', id: 'i1', patch: { title: '问心阵', involved: ['p1', 'bad id', 42], rules: '不得说谎' } })
  assert.deepEqual(state.instances[0].involved, ['p1'])
})

test('删除人物会清掉双向关系，删除卷会解绑章节', () => {
  const state = seed()
  applyOp(state, { entity: 'character', action: 'delete', id: 'p2' })
  assert.deepEqual(state.characters.find((item) => item.id === 'p1').relations, [])
  applyOp(state, { entity: 'volume', action: 'delete', id: 'v1' })
  assert.equal(state.chapters.find((item) => item.id === 'c1').volumeId, '')
})

test('章节排序只在同一卷内交换', () => {
  const state = seed()
  applyOp(state, { entity: 'chapter', id: 'c0', patch: { volumeId: 'v2', title: '他卷章节' } })
  applyOp(state, { entity: 'chapter', action: 'move', id: 'c2', direction: -1 })
  assert.deepEqual(state.chapters.map((item) => item.id), ['c2', 'c1', 'c0'])
  applyOp(state, { entity: 'chapter', action: 'move', id: 'c2', direction: -1 })
  assert.deepEqual(state.chapters.map((item) => item.id), ['c2', 'c1', 'c0'], '不能跨卷前移')
})

test('meta 与 world 直接打补丁', () => {
  const state = seed()
  applyOp(state, { entity: 'meta', action: 'upsert', patch: { title: '雾隐山河', targetWords: 900000 } })
  assert.equal(state.meta.title, '雾隐山河')
  assert.equal(state.meta.targetWords, 900000)
  applyOp(state, { entity: 'world', patch: { premise: '一句话故事核' } })
  assert.equal(state.world.premise, '一句话故事核')
})

test('readEntity 支持总览、列表与单条', () => {
  const state = seed()
  const overview = readEntity(state, undefined)
  assert.equal(overview.counts.characters, 2)
  assert.equal(overview.words, 2400)
  const list = readEntity(state, 'character')
  assert.equal(list.count, 2)
  const one = readEntity(state, 'character', 'p1')
  assert.equal(one.name, '林砚')
  assert.throws(() => readEntity(state, 'character', 'nope'), /找不到/)
})

test('超长文本被截断而不是丢弃', () => {
  const state = normalizeState(null)
  applyOp(state, { entity: 'rule', id: 'w1', patch: { title: 'x'.repeat(500), text: 'y'.repeat(9000) } })
  assert.equal(state.world.rules[0].title.length, 120)
  assert.equal(state.world.rules[0].text.length, 4000)
})

test('overview 只统计未回收伏笔', () => {
  const state = seed()
  applyOp(state, { entity: 'thread', id: 't1', patch: { title: '老乞丐', status: '未回收' } })
  applyOp(state, { entity: 'thread', id: 't2', patch: { title: '旧剑', status: '已回收' } })
  assert.equal(overviewOf(state).openThreads.length, 1)
})

test('删除记录会清掉所有指向它的外键', () => {
  const state = seed()
  applyOp(state, { entity: 'instance', id: 'i1', patch: { title: '问心阵', volumeId: 'v1', involved: ['p1', 'p2'] } })
  applyOp(state, { entity: 'character', id: 'p2', patch: { factionId: 'f1' } })
  applyOp(state, { entity: 'faction', id: 'f1', patch: { leaderId: 'p1' } })
  applyOp(state, { entity: 'character', id: 'p2', patch: { relations: [{ targetId: 'p1', kind: '师徒' }] } })
  applyOp(state, { entity: 'character', action: 'delete', id: 'p1' })
  assert.deepEqual(state.instances[0].involved, ['p2'])
  assert.equal(state.factions.find((f) => f.id === 'f1').leaderId, '')
  assert.deepEqual(state.characters.find((c) => c.id === 'p2').relations, [])
  applyOp(state, { entity: 'faction', action: 'delete', id: 'f1' })
  assert.equal(state.characters.find((c) => c.id === 'p2').factionId, '')
  applyOp(state, { entity: 'volume', action: 'delete', id: 'v1' })
  assert.equal(state.instances[0].volumeId, '')
})

test('删除不存在的记录是幂等的，不抛错', () => {
  const state = seed()
  const result = applyOp(state, { entity: 'character', action: 'delete', id: 'ghost' })
  assert.equal(result.deleted, false)
})

test('导入时重复 id 会被改名，避免互相覆盖', () => {
  const state = normalizeState({
    characters: [{ id: 'same', name: '甲' }, { id: 'same', name: '乙' }],
  })
  assert.equal(state.characters.length, 2)
  assert.notEqual(state.characters[0].id, state.characters[1].id)
})

test('从磁盘读取时不截断长文本，写入时才截断', () => {
  const long = '长'.repeat(9000)
  const loaded = normalizeState({ characters: [{ id: 'p1', name: '甲', secret: long }] })
  assert.equal(loaded.characters[0].secret.length, 9000)
  applyOp(loaded, { entity: 'character', id: 'p1', patch: { secret: '短'.repeat(9000) } })
  assert.equal(loaded.characters[0].secret.length, 1200)
})

test('副本有关卡、势力有当前动作', () => {
  const state = seed()
  applyOp(state, { entity: 'instance', id: 'i1', patch: { title: '问心阵', stages: '破阵 / 选人' } })
  applyOp(state, { entity: 'faction', id: 'f1', patch: { action: '找外人过阵' } })
  assert.equal(state.instances[0].stages, '破阵 / 选人')
  assert.equal(state.factions[0].action, '找外人过阵')
})
