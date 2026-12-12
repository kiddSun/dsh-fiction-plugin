import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'node:http'
import { mkdtemp, readFile, stat, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createModels, trusted, modelRoute } from '../lib/ai/models.js'

const key = 'fake-test-secret'
const cfg = {
  action: 'save',
  name: 'test',
  model: 'test',
  protocol: 'openai',
  baseURL: 'https://example.test/v1',
  apiKey: key,
}
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'fiction-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return { dir, service: createModels(dir) }
}
async function listen(t, handler) {
  const server = createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  return 'http://127.0.0.1:' + server.address().port
}
test('credential stays local, changes are serialized and bound to endpoint', async (t) => {
  const { dir, service } = await fixture(t)
  await Promise.all([service.change(cfg), service.change({ ...cfg, name: 'other' })])
  const data = await createModels(dir).listModels()
  const id = data.defaultId
  assert.equal(data.models.length, 2)
  assert.equal(data.models[0].hasKey, true)
  assert.ok(!JSON.stringify(data).includes(key))
  assert.ok(!(await readFile(join(dir, 'models.json'), 'utf8')).includes(key))
  if (process.platform !== 'win32') {
    assert.equal((await stat(dir)).mode & 0o777, 0o700)
    assert.equal((await stat(join(dir, 'credentials.json'))).mode & 0o777, 0o600)
  }
  await service.change({ ...cfg, id, apiKey: '' })
  await assert.rejects(
    service.change({ ...cfg, id, baseURL: 'https://different.test', apiKey: '' }),
    /API Key/,
  )
  await assert.rejects(service.change({ ...cfg, baseURL: 'http://remote.test' }), /HTTPS/)
  await assert.rejects(service.invoke({ modelId: id, expected: 'https://different.test' }), /变更/)
  await service.change({ action: 'default', id: data.models[1].id })
  assert.equal((await service.listModels()).defaultId, data.models[1].id)
  await service.change({ action: 'delete', id })
  assert.equal((await service.listModels()).models.length, 1)
  assert.ok(!JSON.parse(await readFile(join(dir, 'credentials.json'), 'utf8'))[id])
})
test('local HTTP routes reject cross-origin reads and writes', async (t) => {
  const { service } = await fixture(t)
  const url = await listen(t, (req, res) => modelRoute(req, res, service))
  assert.equal((await fetch(url, { headers: { origin: 'https://other.test' } })).status, 403)
  assert.equal(trusted({ socket: { remoteAddress: '192.168.1.2' }, headers: { host: 'localhost' } }), false)
  const response = await fetch(url, {
    method: 'POST',
    body: JSON.stringify(cfg),
    headers: { 'content-type': 'application/json' },
  })
  assert.equal(response.status, 200)
  assert.ok(!(await response.text()).includes(key))
})
for (const protocol of ['openai', 'anthropic'])
  test(protocol + ' real LangChain adapter uses only selected endpoint and handles streaming', async (t) => {
    const { service } = await fixture(t)
    const open = protocol === 'openai'
    const calls = []
    const baseURL = await listen(t, async (req, res) => {
      let raw = ''
      for await (const chunk of req) raw += chunk
      const body = JSON.parse(raw)
      calls.push({ url: req.url, auth: req.headers[open ? 'authorization' : 'x-api-key'], body })
      if (body.model === 'fail') {
        res.writeHead(401)
        res.end(JSON.stringify({ error: { message: key } }))
        return
      }
      const message = {
        id: 'msg_test',
        model: 'test',
        role: 'assistant',
        type: 'message',
        content: [{ type: 'text', text: 'OK' }],
        usage: { input_tokens: 1, output_tokens: 1 },
        stop_reason: 'end_turn',
      }
      if (!body.stream) {
        res.setHeader('content-type', 'application/json')
        res.end(
          JSON.stringify(
            open
              ? {
                  id: 'test',
                  model: 'test',
                  choices: [
                    { index: 0, message: { role: 'assistant', content: 'OK' }, finish_reason: 'stop' },
                  ],
                }
              : message,
          ),
        )
        return
      }
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      if (open) {
        res.write(
          'data: ' +
            JSON.stringify({
              id: 'test',
              model: 'test',
              choices: [{ index: 0, delta: { role: 'assistant', content: '正文' }, finish_reason: 'stop' }],
            }) +
            '\n\n',
        )
        res.end('data: [DONE]\n\n')
      } else {
        for (const event of [
          { type: 'message_start', message: { ...message, content: [], stop_reason: null } },
          { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
          { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: '正文' } },
          { type: 'content_block_stop', index: 0 },
          { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 1 } },
          { type: 'message_stop' },
        ])
          res.write('event: ' + event.type + '\ndata: ' + JSON.stringify(event) + '\n\n')
        res.end()
      }
    })
    const config = { ...cfg, protocol, baseURL }
    const { defaultId: id } = await service.change(config)
    await service.testConnection(id)
    let text = ''
    for await (const part of service.stream({ modelId: id, task: 'novelWriting', input: 'write' }))
      text += part
    assert.equal(text, '正文')
    assert.equal(calls.length, 2)
    assert.equal(calls[0].url, open ? '/chat/completions' : '/v1/messages')
    assert.equal(calls[0].auth, open ? 'Bearer ' + key : key)
    assert.equal(calls[1].body.messages[0].role, 'user')
    await service.change({ ...config, id, model: 'fail' })
    await assert.rejects(service.testConnection(id), /密钥无效/)
  })
