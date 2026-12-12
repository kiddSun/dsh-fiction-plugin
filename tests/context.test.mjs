import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { emptyState } from '../lib/state.js'
import {
  hash,
  saveSummary,
  readSummary,
  removeSummary,
  summaryCalls,
  summarize,
  buildContext,
  ContextError,
} from '../lib/context.js'

const model = { id: 'test', baseURL: 'http://localhost' }
test('摘要按正文版本独立保存，空白章节、删除及目录越界处理', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'fiction-context-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const read = (text) => readSummary(dir, 'ch', text)
  assert.equal((await read('正文')).status, 'missing')
  const summary = { chapterId: 'ch', contentHash: hash('正文'), summary: '内容' }
  await saveSummary(dir, 'ch', summary)
  assert.deepEqual(await read('正文'), { status: 'ready', summary })
  assert.equal((await read('改动')).status, 'stale')
  assert.equal((await read(' ')).status, 'empty')
  await assert.rejects(saveSummary(dir, '../bad', summary), ContextError)
  await removeSummary(dir, 'ch')
  assert.equal((await read('正文')).status, 'missing')
})

test('分块摘要按段落合并，保留 Unicode 并且不超过预算', async () => {
  const small = { ...model, contextWindow: 2048, maxTokens: 512 }
  const text = '短段\n' + '🌊潮'.repeat(1600) + '\n末尾'
  const inputs = []
  const service = {
    invoke: async (request) => {
      assert.equal(request.task, 'chapterSummary')
      assert.equal(request.expected, model.baseURL)
      assert.ok(Buffer.byteLength(request.input) <= 2048 - 512 - 128)
      if (inputs.length) assert.match(request.input, /已有摘要/)
      inputs.push(request.input.split('本段正文：\n').at(-1))
      return JSON.stringify({ summary: '已有摘要', events: ['失踪'], ending: '末尾' })
    },
  }
  const result = await summarize({ chapterId: 'chapter', model: small, service, text })
  assert.equal(result.contentHash, hash(text))
  assert.equal(result.ending, '末尾')
  assert.equal(inputs.length, summaryCalls(text, small))
  assert.ok(inputs.length > 1)
  assert.equal(inputs.join(''), text)
  assert.equal(summaryCalls('  ', small), 0)
})

test('无效模型输出和中止请求不能写成有效摘要', async () => {
  const service = { invoke: async () => '<error>' }
  const args = { model, service, chapterId: 'chapter', text: '正文' }
  await assert.rejects(summarize(args), ContextError)
  await assert.rejects(summarize({ ...args, signal: AbortSignal.abort() }), { name: 'AbortError' })
})

test('正文生成优先近章，排除过期摘要和无关资料，后文单独标记', () => {
  const state = emptyState()
  state.chapters = Array.from({ length: 8 }, (_, i) => ({ id: String(i), title: '标题' + i }))
  state.characters = [
    { name: '阿芳', realm: '入门', speech: '爱说笑', relations: [{ targetId: 'b', kind: '姐姐' }] },
    { id: 'b', name: '小雪', note: '无关内容' },
  ]
  state.world.realms = [{ name: '入门', traits: '初学乍练' }]
  state.threads = [{ title: '因果', plantedIn: '3', status: '已回收' }]
  const source = '🌊前文阿芳后文'
  const summaries = state.chapters.map(({ id }) => ({
    chapterId: id,
    status: id === '2' ? 'stale' : 'ready',
    summary: '摘要' + id + (id === '7' ? '阿芳' : ''),
  }))
  const args = {
    state,
    chapterId: '3',
    text: source,
    source,
    field: 'text',
    start: 4,
    end: 6,
    selection: '阿芳',
    targetWords: 1000,
    model,
    summaries,
  }
  const polished = buildContext({ ...args, previousEnding: '上一章原文' }).input
  assert.match(polished, /仅润色本章选文/)
  assert.match(polished, /选区之前.*前文/s)
  assert.match(polished, /选区之后.*后文/s)
  assert.match(polished, /爱说笑/)
  assert.match(polished, /摘要3/)
  assert.match(polished, /摘要4/)
  assert.doesNotMatch(polished, /1000字|上一章原文|摘要[012567]|已回收/)
  const { input } = buildContext({ ...args, field: 'summary' })
  for (const term of [
    '第4字起',
    '前文',
    '后文',
    '后续情节参考',
    '摘要1',
    '摘要3',
    '摘要4',
    '摘要5',
    '摘要7',
    '爱说笑',
    '小雪',
    '初学乍练',
    '已回收',
  ])
    assert.ok(input.includes(term), term)
  assert.doesNotMatch(input, /摘要[026]|无关内容/)
  assert.ok(input.indexOf('摘要3') < input.indexOf('摘要7'))
  assert.throws(() => buildContext({ ...args, selection: '字'.repeat(40000) }), ContextError)
  const constrained = buildContext({
    ...args,
    text: '🌊'.repeat(16000),
    model: { contextWindow: 2048, maxTokens: 512 },
  }).input
  assert.ok(Buffer.byteLength(constrained) <= 2048 - 512 - 128)
  assert.doesNotMatch(constrained, /�/)
  assert.match(buildContext({ ...args, field: 'volume' }).input, /卷梗概/)
})
