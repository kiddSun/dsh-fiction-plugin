import {
  hash,
  readSummary,
  saveSummary,
  summarize,
  buildContext,
  ContextError,
  summaryCalls,
} from './context.js'
import { BOOK_ID_RE } from './library.js'
import { ID_RE } from './state.js'

// The model provider is optional. Offline reading of existing summaries still works.
const provider = import('./ai/models.js').catch(() => ({}))
class WritingError extends Error {}
function requireValid(value, message) {
  if (!value) throw new WritingError(message)
}

// Textarea offsets use LF, but the Markdown may contain CRLF. Preserve untouched bytes.
function rawOffset(text, offset) {
  let raw = offset
  for (const match of text.matchAll(/\r\n/g)) {
    if (match.index >= raw) break
    raw++
  }
  return raw
}

function localRequest(req) {
  const ip = req.socket?.remoteAddress
  if (!req.socket) return !req.headers.origin || ['null', 'file://'].includes(req.headers.origin)
  if (!['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(ip)) return false
  try {
    const url = new URL((req.socket.encrypted ? 'https://' : 'http://') + req.headers.host)
    return (
      ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
      (!req.headers.origin || req.headers.origin === url.origin) &&
      (!req.headers['sec-fetch-site'] || ['same-origin', 'none'].includes(req.headers['sec-fetch-site']))
    )
  } catch {
    return false
  }
}

export function createWriting({
  modelService,
  serialize,
  readLibrary,
  readBook,
  bookDir,
  readContent,
  saveContent,
  readBody,
  sendJson,
}) {
  const jobs = new Map()

  async function book(id) {
    requireValid(BOOK_ID_RE.test(id) && (await readLibrary()).books.some((b) => b.id === id), '作品不存在')
    return readBook(id)
  }

  async function chapterText(bookId, chapterId, state) {
    requireValid(
      state.chapters.some((item) => item.id === chapterId),
      '章节不存在',
    )
    return readContent(bookId, chapterId)
  }

  // Only use the original UTF-16 offsets. A repeated excerpt must never move the target.
  async function snapshot(body) {
    const { bookId, chapterId, field, volumeId, start, end, selection } = body
    const state = await book(bookId)
    const text = await chapterText(bookId, chapterId, state)
    const index = state.chapters.findIndex((c) => c.id === chapterId)
    const chapter = state.chapters[index]
    requireValid(['text', 'volume', 'summary', 'beats', 'hook'].includes(field), '选区来源无效')
    let source = field === 'text' ? text : chapter[field]
    if (field === 'volume') {
      requireValid(volumeId && chapter.volumeId === volumeId, '请重新选择本卷章节')
      source = state.volumes.find((v) => v.id === volumeId)?.summary
    }
    source = source?.replace(/\r\n?/g, '\n')
    requireValid(
      typeof source === 'string' &&
        source === body.source &&
        Number.isInteger(start) &&
        Number.isInteger(end) &&
        start >= 0 &&
        start < end &&
        end <= source.length &&
        selection === source.slice(start, end) &&
        selection.trim(),
      '选区已变化，请先保存并重新选择',
    )
    const version = hash(
      JSON.stringify([bookId, chapterId, chapter.volumeId, field, start, end, source, text]),
    )
    return { version, state, text, index }
  }

  async function summaries(bookId, chapters, model) {
    const result = []
    // Bound simultaneous file reads, including for books with thousands of chapters.
    for (let i = 0; i < chapters.length; i += 8) {
      result.push(
        ...(await Promise.all(
          chapters.slice(i, i + 8).map(async ({ id }) => {
            const text = await readContent(bookId, id)
            const { status, summary } = await readSummary(bookDir(bookId), id, text)
            return { ...summary, chapterId: id, status, ...(model && { calls: summaryCalls(text, model) }) }
          }),
        )),
      )
    }
    return result
  }

  async function preview(body, model) {
    const {
      bookId,
      chapterId,
      source,
      field,
      start,
      end,
      selection,
      requirements = '',
      targetWords = 1000,
    } = body
    requireValid(
      typeof requirements === 'string' &&
        (field === 'text' || (Number.isInteger(targetWords) && targetWords > 0)),
      '请填写有效的写作要求和目标字数',
    )
    const { version, state, text, index } = await serialize(async () => {
      const current = await snapshot(body)
      return { ...current, state: structuredClone(current.state) }
    })
    const polish = field === 'text'
    const list = await summaries(
      bookId,
      polish ? state.chapters.slice(Math.max(0, index - 1), index + 2) : state.chapters,
    )
    const missing = polish
      ? []
      : list
          .slice(Math.max(0, index - 2), index + 1)
          .filter((s) => ['missing', 'stale'].includes(s.status))
          .map((s) => s.chapterId)
    const previousEnding =
      !polish && index > 0 ? (await readContent(bookId, state.chapters[index - 1].id)).slice(-800) : ''
    const { input } = buildContext({
      state,
      chapterId,
      text: field === 'text' ? source : text,
      source,
      field,
      start,
      end,
      selection,
      requirements,
      targetWords,
      model,
      summaries: list,
      previousEnding,
    })
    return {
      task: polish ? 'polishSelection' : 'novelWriting',
      version,
      missing,
      input,
      previewHash: hash(input),
    }
  }

  async function apply(body) {
    const { bookId, chapterId, field, start, end, mode, text: result } = body
    const { version, text } = await snapshot(body)
    requireValid(version === body.version, '正文已更新，请复制结果或重新选择')
    requireValid(typeof result === 'string' && result.trim(), '生成结果为空')
    requireValid(field === 'text' ? mode === 'replace' : mode === 'append', '写入位置无效')
    const next =
      mode === 'append'
        ? text + (text ? '\n\n' : '') + result
        : text.slice(0, rawOffset(text, start)) + result + text.slice(rawOffset(text, end))
    requireValid(next.length <= 400000, '单章正文请小于 40 万字')
    const saved = await saveContent({ bookId, chapterId, text: next })
    return { text: next, words: saved.words }
  }

  async function generate(body, service, model, signal, emit) {
    const { bookId, chapterIds } = body
    requireValid(
      Array.isArray(chapterIds) && chapterIds.length && new Set(chapterIds).size === chapterIds.length,
      '请选择有效章节',
    )
    for (const [index, chapterId] of chapterIds.entries()) {
      signal.throwIfAborted()
      const getText = async () => chapterText(bookId, chapterId, await book(bookId))
      const text = await serialize(getText)
      if (text.trim()) {
        const summary = await summarize({ chapterId, text, model, service, signal })
        await serialize(async () => {
          const current = await getText()
          signal.throwIfAborted()
          requireValid(current === text, '生成期间正文有修改，请重新生成该章摘要')
          await saveSummary(bookDir(bookId), chapterId, summary)
        })
      }
      emit({ chapterId, completed: index + 1, total: chapterIds.length })
    }
  }

  async function write(body, service, model, signal, emit) {
    const current = await preview(body, model)
    requireValid(
      current.version === body.version && current.previewHash === body.previewHash,
      '上下文已变化，请刷新预览',
    )
    let size = 0
    signal.throwIfAborted()
    for await (const text of service.stream({
      modelId: model.id,
      task: current.task,
      input: current.input,
      signal,
      expected: model.baseURL,
    })) {
      signal.throwIfAborted()
      size += text.length
      requireValid(size <= 400000, '生成内容已超过单章上限')
      emit({ text })
    }
    requireValid(size, '模型没有返回正文')
  }

  return async function route(req, res, path) {
    const { models, trusted = localRequest, ModelError } = await provider
    const service = modelService ?? models
    const safe = (e) =>
      e instanceof WritingError || e instanceof ContextError || (ModelError && e instanceof ModelError)
        ? e.message
        : 'AI 操作失败，请检查配置和作品数据'
    const reply = (body) => sendJson(res, 200, body)
    try {
      if (!trusted(req)) return sendJson(res, 403, { error: '仅限本机访问' })
      const query = new URL(req.url, 'http://fiction.invalid').searchParams
      if (req.method === 'GET' && path === 'jobs') {
        const job = jobs.get(query.get('jobId'))
        requireValid(job?.events, '任务已结束或不存在')
        const offset = Number(query.get('offset') || 0)
        requireValid(Number.isInteger(offset) && offset >= 0 && offset <= job.events.length, '进度无效')
        job.lastPoll = Date.now()
        return reply({ events: job.events.slice(offset), offset: job.events.length })
      }
      if (req.method === 'GET' && path === 'summaries') {
        const id = query.get('bookId')
        const chapters = await serialize(async () => [...(await book(id)).chapters])
        const model = (await service?.listModels())?.models.find((m) => m.id === query.get('modelId'))
        return reply({ summaries: await summaries(id, chapters, model) })
      }
      if (
        req.method !== 'POST' ||
        !['cancel', 'context', 'apply', 'write', 'summaries/generate'].includes(path)
      )
        return sendJson(res, 404, { error: 'AI 模型模块未安装' })
      requireValid(req.headers['content-type']?.startsWith('application/json'), '请求格式错误')
      const body = await readBody(req)
      const { jobId, poll } = body
      if (path === 'cancel') {
        jobs.get(jobId)?.controller.abort()
        return reply({ ok: true })
      }
      if (path === 'apply') return reply(await serialize(() => apply(body)))
      const model = (await service?.listModels())?.models.find((m) => m.id === body.modelId)
      requireValid(model, '请先配置 AI 模型')
      if (path === 'context') return reply(await preview(body, model))
      requireValid(model.baseURL === body.expected, '服务地址已变更，请重新确认')
      requireValid(typeof jobId === 'string' && ID_RE.test(jobId) && !jobs.has(jobId), '任务编号无效或重复')
      const controller = new AbortController()
      const job = { controller, events: poll ? [] : null, lastPoll: Date.now() }
      jobs.set(jobId, job)
      const emit = (event) => {
        if (poll) job.events.push(event)
        else if (!res.destroyed) res.write(JSON.stringify(event) + '\n')
      }
      if (poll) reply({ jobId })
      else {
        res.writeHead(200, {
          'content-type': 'application/x-ndjson; charset=utf-8',
          'cache-control': 'no-store',
          'x-accel-buffering': 'no',
        })
        res.on('close', () => controller.abort())
      }
      const watchdog = poll
        ? setInterval(() => {
            if (Date.now() - job.lastPoll > 120000) controller.abort()
          }, 30000).unref()
        : null
      try {
        await (path === 'write' ? write : generate)(body, service, model, controller.signal, emit)
      } catch (e) {
        emit({ error: controller.signal.aborted ? '已取消' : safe(e) })
      } finally {
        clearInterval(watchdog)
        emit({ done: true })
        if (poll) setTimeout(() => jobs.delete(jobId), 120000).unref()
        else {
          jobs.delete(jobId)
          res.end()
        }
      }
    } catch (e) {
      if (!res.headersSent) sendJson(res, 400, { error: safe(e) })
    }
  }
}
