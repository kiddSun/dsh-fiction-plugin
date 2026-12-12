import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { ID_RE } from './state.js'

export class ContextError extends Error {}
export const hash = (text) => createHash('sha256').update(text).digest('hex')

function summaryPath(dir, id) {
  if (typeof id !== 'string' || !ID_RE.test(id)) throw new ContextError('章节编号无效')
  return join(dir, 'ai', 'summaries', id + '.json')
}

export async function readSummary(dir, id, text) {
  if (!text.trim()) return { status: 'empty', summary: null }
  try {
    const summary = JSON.parse(await readFile(summaryPath(dir, id), 'utf8'))
    if (summary?.chapterId === id && typeof summary.summary === 'string' && summary.summary.trim())
      return { status: summary.contentHash === hash(text) ? 'ready' : 'stale', summary }
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
  }
  return { status: 'missing', summary: null }
}

export async function saveSummary(dir, id, summary) {
  const path = summaryPath(dir, id)
  await mkdir(dirname(path), { recursive: true, mode: 0o700 })
  const tmp = path + '.tmp-' + randomUUID()
  try {
    await writeFile(tmp, JSON.stringify(summary, null, 2), { mode: 0o600, flag: 'wx' })
    await rename(tmp, path)
  } finally {
    await unlink(tmp).catch(() => {})
  }
}

export async function removeSummary(dir, id) {
  try {
    await unlink(summaryPath(dir, id))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

// 兼容自定义模型，按 UTF-8 字节保守估计输入容量，另留消息包装空间。
function budget(model) {
  return (model.contextWindow ?? 32768) - (model.maxTokens ?? 4096) - 128
}

function clip(value, limit, fromEnd = false) {
  if (limit <= 0 || !value) return ''
  const bytes = Buffer.from(value)
  if (bytes.length <= limit) return value
  let n = fromEnd ? bytes.length - limit : limit
  while ((bytes[n] & 0xc0) === 0x80) n += fromEnd ? 1 : -1
  return (fromEnd ? bytes.subarray(n) : bytes.subarray(0, n)).toString()
}

const summaryTask =
  '根据前段摘要和本段正文，合并概括截至本段末尾的剧情。只返回 JSON 对象，summary 为核心剧情，events、characters、foreshadowing 分别为事件、人物变化和伏笔的字符串数组，ending 为结尾状态。\n前段摘要：\n'
const divider = '\n本段正文：\n'

function splitText(text, model) {
  const available = budget(model) - Buffer.byteLength(summaryTask + divider)
  if (available < 300) throw new ContextError('摘要输入容量不足，请扩大上下文或调低输出上限')
  const reserve = Math.min(3600, Math.floor(available / 3))
  const chunks = []
  // 按段落边界切分，超长单段按完整 Unicode 码点切分。
  let part = '',
    size = 0,
    limit = available
  for (const paragraph of text.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    const bytes = Buffer.byteLength(paragraph)
    if (size && size + bytes > limit) {
      chunks.push(part)
      part = ''
      size = 0
      limit = available - reserve
    }
    if (bytes <= limit) {
      part += paragraph
      size += bytes
      continue
    }
    for (const char of paragraph) {
      const n = Buffer.byteLength(char)
      if (size + n > limit) {
        chunks.push(part)
        part = ''
        size = 0
        limit = available - reserve
      }
      part += char
      size += n
    }
  }
  if (size) chunks.push(part)
  return { chunks, reserve }
}

export function summaryCalls(text, model) {
  return text.trim() ? splitText(text, model).chunks.length : 0
}

function parseSummary(raw) {
  let data
  try {
    data = JSON.parse(
      raw
        .trim()
        .replace(/^\x60{3}(?:json)?\s*/i, '')
        .replace(/\s*\x60{3}$/, ''),
    )
  } catch {}
  if (typeof data?.summary !== 'string' || !data.summary.trim())
    throw new ContextError('模型未返回有效的 JSON 摘要，请重试或更换模型')
  const list = (values) => (Array.isArray(values) ? values.filter((v) => typeof v === 'string') : [])
  return {
    summary: data.summary,
    events: list(data.events),
    characters: list(data.characters),
    foreshadowing: list(data.foreshadowing),
    ending: typeof data.ending === 'string' ? data.ending : '',
  }
}

export async function summarize({ chapterId, text, model, service, signal }) {
  if (!text.trim()) throw new ContextError('空白章节无需摘要')
  const { chunks, reserve } = splitText(text, model)
  let data
  for (const part of chunks) {
    signal?.throwIfAborted()
    const previous = data ? clip(JSON.stringify(data), reserve) : ''
    const raw = await service.invoke({
      modelId: model.id,
      expected: model.baseURL,
      task: 'chapterSummary',
      signal,
      input: summaryTask + previous + divider + part,
    })
    signal?.throwIfAborted()
    data = parseSummary(raw)
  }
  return {
    chapterId,
    contentHash: hash(text),
    ...data,
    modelId: model.id,
    updatedAt: new Date().toISOString(),
  }
}

const fields = { text: '正文', summary: '本章梗概', beats: '场景节拍', hook: '章末钩子', volume: '卷梗概' }
const lines = (...values) => values.flat().filter(Boolean).join('\n')

export function buildContext({
  state,
  chapterId,
  text,
  source,
  field,
  start,
  end,
  selection,
  requirements,
  targetWords,
  model,
  summaries = [],
  previousEnding = '',
}) {
  const index = state.chapters.findIndex((c) => c.id === chapterId)
  const chapter = state.chapters[index]
  if (!chapter) throw new ContextError('找不到目标章节')
  const volume = state.volumes.find((v) => v.id === chapter.volumeId)
  const polish = field === 'text'
  let input = lines(
    polish
      ? '仅润色本章选文，改善措辞、语序、节奏和衔接。保留原意、剧情事实、人物口吻、视角和段落结构，篇幅与原文相近。禁止续写、扩展剧情或引入其他章节的事件。只返回润色后的选文，不含说明、标题或选区外的文字。以下参考资料仅用于校准文风和称谓。'
      : '请根据大纲选文与写作要求编写约' + targetWords + '字的小说正文，只输出正文。参考资料仅用于保持连贯。',
    '作品：《' +
      state.meta.title +
      '》 ' +
      (volume?.title || '未归卷') +
      ' 第' +
      (index + 1) +
      '章 ' +
      (chapter.title || ''),
    '选区：' + fields[field] + '，第' + (Array.from(source.slice(0, start)).length + 1) + '字起',
    requirements && (polish ? '润色要求：' : '写作要求：') + requirements,
    '选文：',
    selection,
  )
  let remaining = budget(model) - Buffer.byteLength(input)
  if (remaining < 0) throw new ContextError('选文和写作要求超过输入容量，请缩短选文或增加模型上下文')
  function add(label, value, limit, tail = false) {
    const prefix = '\n\n' + label + '：\n'
    const portion = clip(value, Math.min(limit, remaining - Buffer.byteLength(prefix)), tail)
    if (!portion) return
    input += prefix + portion
    remaining -= Buffer.byteLength(prefix + portion)
  }

  const excerpt = Math.min(4500, Math.floor(remaining / 4))
  if (polish) {
    add('选区之前', text.slice(0, start), excerpt, true)
    add('选区之后', text.slice(end), excerpt)
  } else {
    add('目标章节现有正文结尾', text, excerpt, true)
    add('大纲选区之前', source.slice(0, start), Math.floor(excerpt / 2), true)
    add('大纲选区之后', source.slice(end), Math.floor(excerpt / 2))
  }
  const outline = lines(chapter.pov, chapter.summary, chapter.beats, chapter.hook)
  add('本章视角、梗概、节拍及钩子', outline, Math.min(4000, Math.floor(remaining / 3)))

  const ready = new Map(summaries.filter((s) => s.status === 'ready').map((s) => [s.chapterId, s]))
  function addSummary(i, limit) {
    const c = state.chapters[i],
      s = c && ready.get(c.id)
    if (!s) return
    const label = i > index ? '后续情节参考，当前尚未发生' : i === index ? '本章摘要' : '前文摘要'
    add(
      label + ' · 第' + (i + 1) + '章 ' + (c.title || ''),
      lines(s.summary, s.ending, s.events, s.characters, s.foreshadowing),
      limit,
    )
  }
  if (polish) {
    add('本章摘要', ready.get(chapterId)?.summary, 1200)
    add('全书风格参考', lines(state.world.tone, state.meta.genre, state.meta.oneLiner), 600)
    for (const person of state.characters
      .filter((p) => p.name && selection.includes(p.name) && p.speech)
      .slice(0, 3))
      add('人物口吻 · ' + person.name, person.speech, 300)
    add('上章摘要参考', ready.get(state.chapters[index - 1]?.id)?.summary, 450)
    add('下章摘要参考，勿提前写入', ready.get(state.chapters[index + 1]?.id)?.summary, 450)
    return { input }
  }
  add('前一章正文结尾', previousEnding, Math.min(1800, Math.floor(remaining / 4)), true)
  const near = Math.min(1800, Math.floor(remaining / 6))
  for (const offset of [0, -1, 1, -2, 2]) addSummary(index + offset, near)

  const query = lines(
    selection,
    requirements,
    outline,
    text.slice(Math.max(0, start - 800), end + 800),
    text.slice(-800),
  )
  const mentioned = (name) => !!name && query.includes(name)
  const people = state.characters.filter((c) => mentioned(c.name))
  const names = new Map(state.characters.map((c) => [c.id, c.name]))
  const keywords = [
    ...new Set([...people.map((c) => c.name), ...(query.match(/[\p{L}\p{N}]{2,12}/gu) ?? []).slice(0, 128)]),
  ]
  const related = (value) => !!value && keywords.some((word) => value.includes(word))
  for (const p of people) {
    const relations = (p.relations ?? []).map((r) => lines(names.get(r.targetId), r.kind, r.note))
    add(
      '人物 ' + p.name,
      lines(p.role, p.realm, p.desire, p.fear, p.flaw, p.speech, p.arc, relations, p.note),
      1400,
    )
  }
  add(
    '题材与世界观',
    lines(state.meta.genre, state.meta.oneLiner, state.world.tone, state.world.premise),
    2200,
  )
  const rules = state.world.rules.filter((rule, i) => i < 2 || mentioned(rule.title) || related(rule.text))
  for (const rule of rules) add('世界规则 ' + (rule.title || ''), rule.text, 800)
  for (const realm of state.world.realms)
    if (mentioned(realm.name) || people.some((p) => p.realm === realm.name))
      add('力量体系 ' + realm.name, lines(realm.traits, realm.note), 700)
  for (const thread of state.threads) {
    if (
      mentioned(thread.title) ||
      related(thread.note) ||
      [thread.plantedIn, thread.payoffIn].some((ref) => ref && (ref === chapterId || ref === chapter.title))
    )
      add(
        '相关伏笔 ' + thread.title,
        lines(thread.status, thread.plantedIn, thread.payoffIn, thread.note),
        900,
      )
  }
  for (const [i, c] of state.chapters.entries()) {
    if (remaining < 80) break
    const s = ready.get(c.id)
    if (Math.abs(i - index) > 2 && s && related(lines(s.summary, s.characters, s.foreshadowing)))
      addSummary(i, 900)
  }
  return { input }
}
