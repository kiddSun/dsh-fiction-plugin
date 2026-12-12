import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtemp, rm } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { createWorkspace, ROUTE } from '../lib/workspace.js'

const expected = 'https://model.invalid'
const modelId = 'test'
const source = '灯🔥灯'
async function setup(t, overrides = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'fiction-test-'))
  const service = {
    listModels: async () => ({ models: [{ id: modelId, baseURL: expected }] }),
    async *stream(req) {
      assert.equal(req.expected, expected)
      assert.equal(req.task, 'polishSelection')
      yield '小说'
      yield '正文'
    },
    async invoke(req) {
      assert.equal(req.expected, expected)
      return '{"summary":"灯火"}'
    },
    ...overrides,
  }
  const server = createServer(createWorkspace(dir, undefined, service).handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    server.close()
    await rm(dir, { recursive: true, force: true })
  })
  const base = 'http://127.0.0.1:' + server.address().port + ROUTE + '/api/'
  const call = async (path, body, status = 200, headers = {}) => {
    const res = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
      headers: { 'content-type': 'application/json', ...headers },
    })
    const text = await res.text()
    assert.equal(res.status, status, text)
    return res.headers.get('content-type').includes('ndjson')
      ? text
          .trim()
          .split('\n')
          .map((x) => JSON.parse(x))
      : JSON.parse(text)
  }
  const { id: bookId } = await call('library', {
    action: 'import',
    state: {
      volumes: [{ id: 'v', summary: '卷纲' }],
      chapters: [{ id: 'one', volumeId: 'v', summary: '章纲', beats: '节拍', hook: '钩子' }, { id: 'two' }],
    },
  })
  const chapterId = 'one'
  const save = (text) => call('content', { bookId, chapterId, text })
  await save(source)
  const body = {
    bookId,
    chapterId,
    source,
    modelId,
    expected,
    field: 'text',
    selection: '灯',
    start: 3,
    end: 4,
  }
  const read = async () => (await call('content?book=' + bookId + '&chapter=' + chapterId)).text
  const poll = async (jobId) => {
    for (let i = 0; i < 100; i++) {
      const { events } = await call('ai/jobs?jobId=' + jobId)
      if (events.some((e) => e.done)) return events
      await delay(10)
    }
    assert.fail('job did not finish')
  }
  return { body, call, read, save, poll }
}

test('preview, NDJSON and guarded UTF-16 replacement of a repeated excerpt', async (t) => {
  const { body, call, read } = await setup(t)
  const preview = await call('ai/context', body)
  assert.deepEqual(preview.missing, [])
  assert.match(preview.input, /仅润色本章选文/)
  const request = { ...body, version: preview.version, previewHash: preview.previewHash, jobId: 'job' }
  assert.deepEqual(await call('ai/write', request), [{ text: '小说' }, { text: '正文' }, { done: true }])
  assert.equal(await read(), source)
  await call('ai/write', { ...request, expected: 'https://other.invalid' }, 400)
  await call('ai/context', { ...body, source: '改🔥灯' }, 400)
  await call('ai/context', body, 403, { origin: 'https://other.invalid' })
  const change = { ...body, version: preview.version, text: '明', mode: 'replace' }
  for (const mode of ['insert', 'append']) await call('ai/apply', { ...change, mode }, 400)
  assert.equal(await read(), source)
  await call('ai/apply', change)
  await call('ai/apply', change, 400)
  assert.equal(await read(), '灯🔥明')
})

test('outline selection targets chapter or volume, stale append rejected', async (t) => {
  const { body, call, read, save } = await setup(t)
  for (const [field, selection] of Object.entries({
    summary: '章纲',
    beats: '节拍',
    hook: '钩子',
    volume: '卷纲',
  })) {
    const entry = { ...body, field, source: selection, selection, volumeId: 'v', start: 0, end: 2 }
    const { version } = await call('ai/context', entry)
    await save('新文')
    await call('ai/apply', { ...entry, version, mode: 'append', text: '追加' }, 400)
    await save(source)
    await call('ai/apply', { ...entry, version, mode: 'append', text: '追加' })
    assert.equal(await read(), source + '\n\n追加')
    await save(source)
  }
})

test('polling summaries skip blank chapters and invalidate on content edit', async (t) => {
  const { body, call, save, poll } = await setup(t)
  const list = async () => (await call('ai/summaries?bookId=' + body.bookId + '&modelId=test')).summaries
  assert.deepEqual(
    (await list()).map((s) => s.calls),
    [1, 0],
  )
  await call('ai/summaries/generate', { ...body, chapterIds: ['one', 'two'], poll: true, jobId: 'batch' })
  assert.deepEqual(
    (await poll('batch')).map((e) => e.completed),
    [1, 2, undefined],
  )
  assert.deepEqual(
    (await list()).map((s) => s.status),
    ['ready', 'empty'],
  )
  await save('已修改')
  assert.equal((await list())[0].status, 'stale')
})

test('slow model requests never block saves and cancellation aborts polling tasks', async (t) => {
  const { body, call, save, poll } = await setup(t, {
    async *stream({ signal }) {
      yield '片段'
      await delay(5000, undefined, { signal })
    },
  })
  const preview = await call('ai/context', body)
  await call('ai/write', { ...body, ...preview, jobId: 'slow', poll: true })
  for (let i = 0; i < 100; i++) {
    if ((await call('ai/jobs?jobId=slow')).events.length) break
    await delay(10)
  }
  await save('修改')
  await call('ai/cancel', { jobId: 'slow' })
  assert.deepEqual(await poll('slow'), [{ text: '片段' }, { error: '已取消' }, { done: true }])
})

test('raw provider failures are redacted', async (t) => {
  const { body, call } = await setup(t, {
    async *stream() {
      throw Error('private details')
    },
  })
  const preview = await call('ai/context', body)
  const [event] = await call('ai/write', { ...body, ...preview, jobId: 'error' })
  assert.ok(event.error && !event.error.includes('private'))
})

test('textarea offsets map to CRLF manuscripts without changing unrelated bytes', async (t) => {
  const { body, call, read, save } = await setup(t)
  await save('灯\r\n灯\r\n尾声')
  const selection = { ...body, source: '灯\n灯\n尾声', start: 2, end: 3 }
  const { version } = await call('ai/context', selection)
  await call('ai/apply', { ...selection, version, mode: 'replace', text: '火' })
  assert.equal(await read(), '灯\r\n火\r\n尾声')
})

test('大纲仍按目标字数编写正文，不能替换原文', async (t) => {
  const { body, call, read } = await setup(t, {
    async *stream(req) {
      assert.equal(req.task, 'novelWriting')
      assert.match(req.input, /编写约800字/)
      yield '续文'
    },
  })
  const data = {
    ...body,
    field: 'summary',
    start: 0,
    end: 2,
    source: '章纲',
    selection: '章纲',
    targetWords: 800,
  }
  const preview = await call('ai/context', data)
  assert.deepEqual(preview.missing, ['one'])
  assert.deepEqual(await call('ai/write', { ...data, ...preview, jobId: 'draft' }), [
    { text: '续文' },
    { done: true },
  ])
  await call('ai/apply', { ...data, ...preview, mode: 'replace', text: '续文' }, 400)
  assert.equal(await read(), source)
})
