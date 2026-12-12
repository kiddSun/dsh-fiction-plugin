import { Worker } from 'node:worker_threads'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile, rename, chmod } from 'node:fs/promises'
import { join } from 'node:path'
import { dshHomePath } from '@deepseek-ai/dsh-home-paths'

export class ModelError extends Error {}
const check = (ok, message) => {
  if (!ok) throw new ModelError(message)
}
const local = (host) => ['localhost', '127.0.0.1', '[::1]'].includes(host)
export function trusted(req) {
  const ip = req.socket?.remoteAddress
  if (!ip) return !req.socket && (!req.headers.origin || ['null', 'file://'].includes(req.headers.origin))
  if (!['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(ip)) return false
  try {
    const target = new URL((req.socket.encrypted ? 'https://' : 'http://') + req.headers.host)
    return (
      local(target.hostname) &&
      (!req.headers.origin || req.headers.origin === target.origin) &&
      (!req.headers['sec-fetch-site'] || ['same-origin', 'none'].includes(req.headers['sec-fetch-site']))
    )
  } catch {
    return false
  }
}

function validate(body) {
  const { protocol } = body
  check(['openai', 'anthropic'].includes(protocol), '接口协议无效')
  let url
  try {
    url = new URL(body.baseURL)
  } catch {
    throw new ModelError('请填写有效地址')
  }
  check(
    !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      (url.protocol === 'https:' || (url.protocol === 'http:' && local(url.hostname))),
    '请使用 HTTPS 或本机 HTTP 地址，勿附带凭据或查询参数',
  )
  const config = { protocol, baseURL: url.href.replace(/\/+$/, '') }
  for (const name of ['name', 'model']) {
    check(typeof body[name] === 'string' && body[name].trim(), '请填写配置名称和模型名称')
    config[name] = body[name].trim()
  }
  for (const [field, min, max] of [
    ['temperature', 0, 2],
    ['maxTokens', 1, 2000000],
    ['contextWindow', 1024, 10000000],
    ['timeout', 1, 1800],
  ]) {
    const n = body[field]
    if (n == null || n === '') continue
    check(
      Number.isFinite(n) && n >= min && n <= max && (field === 'temperature' || Number.isInteger(n)),
      field + ' 参数超出范围',
    )
    config[field] = n
  }
  check((config.maxTokens ?? 4096) < (config.contextWindow ?? 32768), '输出上限必须小于上下文容量')
  return config
}

export function createModels(dir) {
  const path = (name) => join(dir, name + '.json')
  async function read(name, fallback) {
    try {
      return JSON.parse(await readFile(path(name), 'utf8'))
    } catch (e) {
      if (e.code === 'ENOENT') return fallback
      throw new ModelError('无法读取本地模型配置')
    }
  }
  async function write(name, value) {
    await mkdir(dir, { recursive: true, mode: 0o700 })
    await chmod(dir, 0o700)
    const tmp = path(name) + '.tmp-' + randomUUID()
    await writeFile(tmp, JSON.stringify(value, null, 2), { mode: 0o600, flag: 'wx' })
    await rename(tmp, path(name))
  }
  let queue = Promise.resolve()
  function access(fn) {
    const result = queue.then(async () =>
      fn(await read('models', { models: [], defaultId: '' }), await read('credentials', {})),
    )
    queue = result.catch(() => {})
    return result
  }
  const view = (data, keys) => ({
    defaultId: data.defaultId,
    models: data.models.map((m) => ({ ...m, hasKey: !!keys[m.id]?.key })),
  })
  const listModels = () => access(view)
  const change = (body) =>
    access(async (data, keys) => {
      const old = data.models.find((x) => x.id === body.id)
      check(old || (!body.id && body.action === 'save'), '配置不存在')
      if (body.action === 'delete') {
        delete keys[old.id]
        data.models = data.models.filter((x) => x !== old)
        if (data.defaultId === old.id) data.defaultId = data.models[0]?.id || ''
      } else if (body.action === 'default') data.defaultId = old.id
      else {
        check(body.action === 'save', '无效操作')
        const config = validate(body)
        const id = old?.id || randomUUID()
        const same = old?.baseURL === config.baseURL && old.protocol === config.protocol
        const key = body.apiKey?.trim() || (same && !body.clearKey ? keys[id]?.key : '') || ''
        check(key || local(new URL(config.baseURL).hostname), '请为该服务地址填写 API Key')
        keys[id] = { key, baseURL: config.baseURL, protocol: config.protocol }
        if (old) data.models[data.models.indexOf(old)] = { ...config, id }
        else data.models.push({ ...config, id })
        if (!data.defaultId) data.defaultId = id
      }
      await write('credentials', keys)
      await write('models', data)
      return view(data, keys)
    })
  async function* stream({ modelId, task, input, signal, streaming = true, expected }) {
    const { config, key } = await access((data, keys) => {
      const config = data.models.find((x) => x.id === (modelId || data.defaultId))
      check(config, '请先配置 AI 模型')
      const secret = keys[config.id]
      check(secret?.baseURL === config.baseURL && secret.protocol === config.protocol, '请重新保存密钥')
      check(!expected || expected === config.baseURL, '服务地址已变更，请重新确认')
      return { config, key: secret.key }
    })
    signal?.throwIfAborted()
    const worker = new Worker(new URL('./worker.js', import.meta.url), {
      workerData: { config, key, task, input, streaming },
      env: {},
      execArgv: [],
    })
    const pending = []
    let wake
    const push = (item) => {
      pending.push(item)
      wake?.()
    }
    const cancel = () => push({ error: '已取消' })
    signal?.addEventListener('abort', cancel)
    const timer = setTimeout(() => push({ error: '模型请求超时' }), (config.timeout || 120) * 1000)
    worker.on('message', push)
    worker.on('error', () => push({ error: '模型服务启动失败' }))
    worker.on('exit', () => push({ error: '模型服务已退出' }))
    try {
      while (true) {
        if (!pending.length)
          await new Promise((resolve) => {
            wake = resolve
          })
        const item = pending.shift()
        if (item.error) throw new ModelError(item.error)
        if (item.done) return
        yield item.text
      }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', cancel)
      await worker.terminate()
    }
  }
  async function invoke(req) {
    let text = ''
    for await (const part of stream({ ...req, streaming: false })) text += part
    return text
  }
  async function testConnection(modelId) {
    const start = Date.now()
    await invoke({ modelId, task: 'test', input: 'Reply OK' })
    return { ms: Date.now() - start }
  }
  return { listModels, change, stream, invoke, testConnection }
}
export const models = createModels(dshHomePath('fiction-ai'))

export async function modelRoute(req, res, service = models) {
  const send = (status, data) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(JSON.stringify(data))
  }
  try {
    if (!trusted(req)) return send(403, { error: '仅限本机访问' })
    const test = req.url.split('?')[0].endsWith('/test')
    if (req.method === 'GET' && !test) return send(200, await service.listModels())
    check(
      req.method === 'POST' && req.headers['content-type']?.startsWith('application/json'),
      '请求格式错误',
    )
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      size += chunk.length
      check(size < 65536, '请求过大')
      chunks.push(Buffer.from(chunk))
    }
    const body = JSON.parse(Buffer.concat(chunks).toString())
    send(200, test ? await service.testConnection(body.id) : await service.change(body))
  } catch (e) {
    send(400, { error: e instanceof ModelError ? e.message : '本地模型配置操作失败' })
  }
}
