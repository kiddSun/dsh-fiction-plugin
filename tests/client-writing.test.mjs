import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

class TextArea {}
const { outputFiles } = await build({
  stdin: {
    contents:
      "export {job} from './src/client/host/writing'; export {selectWritingText} from './src/client/features/writing'",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'clientWriting',
  loader: { '.css': 'text' },
  external: ['react', 'react/jsx-runtime'],
})

function client(fetch, protocol = 'http:') {
  const scope = {
    fetch,
    URL,
    ReadableStream,
    TextDecoder,
    crypto,
    setTimeout,
    require: () => ({}),
    document: { baseURI: 'http://localhost/', location: { protocol } },
    HTMLTextAreaElement: TextArea,
  }
  runInNewContext(outputFiles[0].text, scope)
  return scope.clientWriting
}

test('右键只拦截有效选文，保存 UTF-16 偏移和原始选区', () => {
  const { selectWritingText } = client()
  const area = new TextArea()
  area.dataset = { writing: 'beats', chapter: 'c', volume: 'v' }
  area.value = '山🦊\n风起'
  area.selectionStart = 4
  area.selectionEnd = 6
  let intercepted = 0
  const event = { target: area, preventDefault: () => intercepted++ }
  const result = selectWritingText(event, 'book')
  area.selectionEnd = 4
  assert.equal(selectWritingText(event, 'book'), null)
  area.selectionEnd = 6
  delete area.dataset.writing
  assert.equal(selectWritingText(event, 'book'), null)
  assert.equal(intercepted, 1)
  assert.equal(result.selection, '风起')
  assert.equal(result.start, 4)
  assert.equal(result.chapterId, 'c')
  assert.equal(result.volumeId, 'v')
  assert.equal(result.field, 'beats')
})

test('流式响应跨字节和行边界拼接中文', async () => {
  const bytes = new TextEncoder().encode('{"text":"风"}\n{"text":"起"}\n{"done":true}')
  const { job } = client(
    async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            for (const b of bytes) controller.enqueue(Uint8Array.of(b))
            controller.close()
          },
        }),
      ),
  )
  let output = ''
  await job('write', {}, new AbortController().signal, (event) => (output += event.text || ''))
  assert.equal(output, '风起')
})

test('桌面 IPC 使用同一任务编号增量轮询', async () => {
  let id
  const { job } = client(async (url, init) => {
    if (url.endsWith('/write')) {
      const body = JSON.parse(init.body)
      assert.equal(body.poll, true)
      id = body.jobId
      return Response.json({ jobId: id })
    }
    assert.ok(id && url.endsWith('/jobs?jobId=' + id + '&offset=0'))
    return Response.json({ events: [{ text: '片段' }, { done: true }], offset: 2 })
  }, 'file:')
  let output = ''
  await job('write', {}, new AbortController().signal, (event) => (output += event.text || ''))
  assert.equal(output, '片段')
})
