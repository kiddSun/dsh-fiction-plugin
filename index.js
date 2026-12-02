/**
 * 小说创作台 · 宿主半侧（多书）
 *
 * 布局：
 *   $DSH_HOME/fiction/library.json        书架索引（activeId + 每本书的摘要）
 *   $DSH_HOME/fiction/books/<id>/state.json  每本书独立的状态，互不影响
 *   $DSH_HOME/fiction/trash/<id>-<ts>/       删除的书移到这里，不直接销毁
 *
 * 迁移：首次启动时若发现旧的单书 state.json，会自动收进 books/<id>/ 并建立索引。
 */
import { copyFile, mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { dshHomePath } from '@deepseek-ai/dsh-home-paths'
import { defineTool } from '@deepseek-ai/dsh-tools'
import z from '@deepseek-ai/schemastery'
import { applyOp, countWords, normalizeState, readEntity } from './lib/state.js'
import { emptyLibrary, newBookId, normalizeLibrary, summaryFromState } from './lib/library.js'

export const name = 'dsh-fiction'
export const inject = ['tools', 'webServer']

export const Config = z.object({
  dataDir: z.string().description('数据目录，留空使用 $DSH_HOME/fiction'),
})

const ROUTE = '/dsh-fiction-9c41'
const jsonSafe = (value) => JSON.parse(JSON.stringify(value))
const BODY_LIMIT = 8 * 1024 * 1024

function expandHome(value) {
  if (value === '~') return homedir()
  if (value.startsWith('~/')) return join(homedir(), value.slice(2))
  return value
}

function nowStamp() {
  return new Date().toISOString().replace(/[:.]/g, '-')
}

export function apply(ctx, config) {
  const configured = config?.dataDir?.trim()
  const dir = configured ? resolve(expandHome(configured)) : dshHomePath('fiction')
  const libFile = join(dir, 'library.json')
  const booksDir = join(dir, 'books')
  const trashDir = join(dir, 'trash')

  if (config?.dataDir?.trim()) ctx.logger?.info?.(`[fiction] 使用自定义数据目录：${dir}`)

  let library = null
  let degraded = null
  const books = new Map()
  let queue = Promise.resolve()

  const serialize = (task) => {
    const run = queue.then(task, task)
    queue = run.then(() => undefined, () => undefined)
    return run
  }

  const bookDir = (id) => join(booksDir, id)
  const bookFile = (id) => join(booksDir, id, 'state.json')

  const contentDir = (id) => join(bookDir(id), 'chapters')
  const contentFile = (id, chapterId) => join(contentDir(id), `${chapterId}.md`)

  async function readContent(id, chapterId) {
    try {
      return await readFile(contentFile(id, chapterId), 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') return ''
      throw error
    }
  }

  async function writeContent(id, chapterId, text) {
    await mkdir(contentDir(id), { recursive: true })
    const tmp = `${contentFile(id, chapterId)}.tmp-${process.pid}-${Date.now()}`
    await writeFile(tmp, text, 'utf8')
    await rename(tmp, contentFile(id, chapterId))
  }

  const COVER_TYPES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }
  const COVER_LIMIT = 4 * 1024 * 1024

  /** 找一本书现有的封面文件（png/jpg/webp 三选一）。 */
  async function findCover(id) {
    for (const [ext, type] of Object.entries(COVER_TYPES)) {
      const file = join(bookDir(id), `cover.${ext}`)
      try {
        const info = await stat(file)
        return { file, type, ext, mtime: info.mtimeMs }
      } catch { /* 继续找下一种 */ }
    }
    return null
  }

  // ── 书架 ────────────────────────────────────────────────────────────────
  async function saveLibrary() {
    await mkdir(dirname(libFile), { recursive: true })
    const tmp = `${libFile}.tmp-${process.pid}-${Date.now()}`
    await writeFile(tmp, `${JSON.stringify(library, null, 2)}\n`, 'utf8')
    await rename(tmp, libFile)
    return library
  }

  async function migrateLegacy() {
    const legacy = join(dir, 'state.json')
    let raw
    try {
      raw = JSON.parse(await readFile(legacy, 'utf8'))
    } catch {
      return emptyLibrary()
    }
    const state = normalizeState(raw)
    const hasContent = state.volumes.length + state.chapters.length + state.characters.length
      + state.instances.length + state.factions.length + state.threads.length > 0
      || Boolean(state.world.premise) || Boolean(state.meta.oneLiner) || state.meta.title !== '未命名作品'
    if (!hasContent) {
      // 旧文件只是一本空书：不迁移，让用户看到「新建第一本」的引导
      return emptyLibrary()
    }
    const id = newBookId()
    await mkdir(bookDir(id), { recursive: true })
    try {
      await copyFile(legacy, join(bookDir(id), 'state.original.json'))
    } catch { /* 只会是读取竞态，忽略 */ }
    await writeFile(bookFile(id), `${JSON.stringify(state, null, 2)}\n`, 'utf8')
    await rename(legacy, join(dir, 'state.migrated.json')).catch(() => {})
    const next = emptyLibrary()
    next.books.push(summaryFromState(id, state))
    next.activeId = id
    ctx.logger?.info?.(`[fiction] 已把旧的单书数据迁移为一本书：${id}`)
    return next
  }

  /** 索引丢失/损坏时，从 books/ 目录重建书架，避免书还在但列表空了。 */
  async function rebuildLibrary() {
    const next = emptyLibrary()
    let entries = []
    try {
      entries = await readdir(booksDir, { withFileTypes: true })
    } catch {
      return next
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.startsWith('bk_')) continue
      try {
        const state = normalizeState(JSON.parse(await readFile(bookFile(entry.name), 'utf8')))
        const cover = await findCover(entry.name)
        next.books.push(summaryFromState(entry.name, state, undefined, cover ? String(cover.mtime) : ''))
      } catch { /* 损坏的单本已被独立留档，跳过 */ }
    }
    next.books.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    next.activeId = next.books[0]?.id ?? ''
    return next
  }

  async function readLibrary() {
    if (library) return library
    try {
      library = normalizeLibrary(JSON.parse(await readFile(libFile, 'utf8')))
    } catch (error) {
      if (error?.code !== 'ENOENT') {
        const kept = `${libFile}.corrupt-${Date.now()}`
        await rename(libFile, kept).catch(() => {})
        ctx.logger?.warn?.(`[fiction] 书架索引无法解析，已留档 ${kept}：${error?.message ?? error}`)
      }
      const rebuilt = await rebuildLibrary()
      library = rebuilt.books.length > 0 ? rebuilt : await migrateLegacy()
      await saveLibrary()
    }
    return library
  }

  function findBook(reference) {
    if (!library) return null
    if (!reference) return library.books.find((book) => book.id === library.activeId) ?? null
    const needle = String(reference).trim()
    return library.books.find((book) => book.id === needle)
      ?? library.books.find((book) => book.title === needle)
      ?? null
  }

  function requireBook(reference) {
    const book = findBook(reference)
    if (!book) {
      const error = new Error('没有这本书；先用 fiction_books 新建或选择一本书')
      error.code = 'no_book'
      throw error
    }
    return book
  }

  async function readBook(id) {
    if (books.has(id)) return books.get(id)
    try {
      const state = normalizeState(JSON.parse(await readFile(bookFile(id), 'utf8')))
      books.set(id, state)
      return state
    } catch (error) {
      if (error?.code === 'ENOENT') {
        const state = normalizeState(null)
        books.set(id, state)
        return state
      }
      const kept = `${bookFile(id)}.corrupt-${Date.now()}`
      await rename(bookFile(id), kept).catch(() => {})
      ctx.logger?.warn?.(`[fiction] ${bookFile(id)} 无法解析，已留档 ${kept}`)
      const state = normalizeState(null)
      books.set(id, state)
      degraded = kept
      return state
    }
  }

  async function writeBook(id, state) {
    await mkdir(bookDir(id), { recursive: true })
    const tmp = `${bookFile(id)}.tmp-${process.pid}-${Date.now()}`
    await writeFile(tmp, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
    await rename(tmp, bookFile(id))
    books.set(id, state)
    const entry = library.books.find((book) => book.id === id)
    const summary = summaryFromState(id, state, entry?.createdAt, entry?.coverRev)
    if (entry) Object.assign(entry, summary)
    else library.books.push(summary)
    library.rev = (library.rev || 0) + 1
    await saveLibrary()
    return state
  }

  async function commit(reference, mutator) {
    const book = requireBook(reference)
    return serialize(async () => {
      if (degraded) throw new Error(`数据文件损坏，已留档到 ${degraded}；请修复后重新载入，或用「导入」恢复备份`)
      const state = await readBook(book.id)
      const result = mutator(state)
      state.rev = (state.rev || 0) + 1
      state.meta.updatedAt = new Date().toISOString()
      await writeBook(book.id, state)
      return { ...result, rev: state.rev, book: { id: book.id, title: state.meta.title } }
    })
  }

  /** 统一写操作入口：删除章节时顺手清掉正文文件。 */
  async function commitOp(reference, op) {
    const result = await commit(reference, (state) => applyOp(state, op))
    if (String(op?.action ?? '') === 'delete' && ['chapter', 'chapters'].includes(String(op?.entity))) {
      await unlink(contentFile(result.book.id, String(op.id))).catch(() => {})
    }
    return result
  }

  async function saveContent({ bookId, chapterId, text, status }) {
    const id = String(chapterId ?? '')
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw new Error('章节 id 不合法')
    if (typeof text !== 'string') throw new Error('text 必须是字符串')
    if (text.length > 400000) throw new Error('单章正文请小于 40 万字')
    return serialize(async () => {
      const book = requireBook(bookId)
      const state = await readBook(book.id)
      const chapter = state.chapters.find((item) => item.id === id)
      if (!chapter) throw new Error('章节不存在')
      await writeContent(book.id, id, text)
      const words = countWords(text)
      chapter.words = words
      if (status) chapter.status = String(status).slice(0, 20)
      chapter.updatedAt = new Date().toISOString()
      state.rev = (state.rev || 0) + 1
      state.meta.updatedAt = chapter.updatedAt
      await writeBook(book.id, state)
      return { ok: true, words, rev: state.rev, chapter: { id: chapter.id, title: chapter.title, status: chapter.status } }
    })
  }

  /** 生成正文前要看的整本书结构：按需带章节摘要，避免上千章一次塞满上下文。 */
  function briefOf(state, chapterId) {
    const target = chapterId ? state.chapters.find((item) => item.id === chapterId) : null
    const total = state.chapters.length
    const includeSummaries = total <= 150
    const targetVolume = target?.volumeId ?? ''
    const chapterView = (chapter) => {
      const view = { id: chapter.id, title: chapter.title || '未命名章节', status: chapter.status || '', words: chapter.words || 0 }
      if (includeSummaries || chapter.id === target?.id || (chapter.volumeId ?? '') === targetVolume) {
        if (chapter.summary) view.summary = chapter.summary
        if (chapter.hook) view.hook = chapter.hook
      }
      return view
    }
    const volumeView = (volume) => ({
      id: volume.id,
      title: volume.title || '未命名卷',
      status: volume.status || '',
      summary: volume.summary || '',
      theme: volume.theme || '',
      chapters: state.chapters.filter((chapter) => chapter.volumeId === volume.id).map(chapterView),
    })
    const volumeOf = (id) => state.volumes.find((volume) => volume.id === id)?.title ?? ''
    const previousIndex = target ? state.chapters.findIndex((chapter) => chapter.id === target.id) - 1 : -1
    const previous = previousIndex >= 0 ? state.chapters[previousIndex] : null
    return {
      book: {
        title: state.meta.title,
        genre: state.meta.genre,
        status: state.meta.status,
        oneLiner: state.meta.oneLiner,
        theme: state.meta.theme,
        targetWords: state.meta.targetWords,
      },
      world: {
        premise: state.world.premise,
        tone: state.world.tone,
        rules: state.world.rules.map((rule) => ({ title: rule.title, text: rule.text })),
        realms: state.world.realms.map((realm) => ({ name: realm.name, rank: realm.rank, traits: realm.traits, note: realm.note })),
      },
      volumes: state.volumes.map(volumeView),
      looseChapters: state.chapters.filter((chapter) => !state.volumes.some((volume) => volume.id === chapter.volumeId)).map(chapterView),
      characters: state.characters.slice(0, 80).map((character) => ({
        id: character.id,
        name: character.name,
        role: character.role,
        realm: character.realm,
        faction: state.factions.find((faction) => faction.id === character.factionId)?.name ?? '',
        desire: character.desire,
        fear: character.fear,
        flaw: character.flaw,
        arc: character.arc,
        speech: character.speech,
        secret: character.secret,
        status: character.status,
      })),
      factions: state.factions.map((faction) => ({
        id: faction.id,
        name: faction.name,
        kind: faction.kind,
        goal: faction.goal,
        resource: faction.resource,
        rule: faction.rule,
        action: faction.action,
        status: faction.status,
        relations: (faction.relations ?? []).map((relation) => ({
          name: state.factions.find((item) => item.id === relation.targetId)?.name ?? '',
          kind: relation.kind,
        })),
      })),
      instances: state.instances.map((instance) => ({
        id: instance.id,
        title: instance.title,
        kind: instance.kind,
        status: instance.status,
        rules: instance.rules,
        goals: instance.goals,
        obstacles: instance.obstacles,
        cost: instance.cost,
        rewards: instance.rewards,
        span: instance.span,
        summary: instance.summary,
      })),
      threads: state.threads.map((thread) => ({
        id: thread.id,
        title: thread.title,
        status: thread.status,
        plantedIn: thread.plantedIn,
        payoffIn: thread.payoffIn,
        note: thread.note,
      })),
      target: target ? {
        id: target.id,
        title: target.title,
        volume: volumeOf(target.volumeId),
        status: target.status,
        words: target.words,
        pov: target.pov,
        summary: target.summary,
        beats: target.beats,
        hook: target.hook,
      } : null,
      previous: previous ? {
        id: previous.id,
        title: previous.title,
        summary: previous.summary,
        hook: previous.hook,
      } : null,
      chapterCount: total,
    }
  }

  async function createBook(fields = {}) {
    return serialize(async () => {
      await readLibrary()
      const id = newBookId()
      const state = normalizeState({
        meta: {
          title: String(fields.title ?? '').trim() || '未命名作品',
          genre: String(fields.genre ?? ''),
          targetWords: Number(fields.targetWords) || 1200000,
          status: '构思',
        },
        world: fields.world && typeof fields.world === 'object' ? fields.world : undefined,
      })
      await writeBook(id, state)
      library.activeId = id
      await saveLibrary()
      return { id, state, book: library.books.find((item) => item.id === id) }
    })
  }

  async function importBook(input) {
    return serialize(async () => {
      await readLibrary()
      const id = newBookId()
      const state = normalizeState(input?.state ?? input)
      const title = String(input?.title ?? '').trim() || state.meta.title || '导入的书'
      state.meta.title = title
      state.meta.updatedAt = new Date().toISOString()
      await writeBook(id, state)
      library.activeId = id
      await saveLibrary()
      return { id, state, book: library.books.find((item) => item.id === id) }
    })
  }

  async function renameBook(id, title) {
    const value = String(title ?? '').trim()
    if (!value) throw new Error('书名不能为空')
    return serialize(async () => {
      const book = requireBook(id)
      const state = await readBook(book.id)
      state.meta.title = value.slice(0, 120)
      state.meta.updatedAt = new Date().toISOString()
      state.rev = (state.rev || 0) + 1
      await writeBook(book.id, state)
      return { book: library.books.find((item) => item.id === book.id) }
    })
  }

  async function deleteBook(id) {
    return serialize(async () => {
      const book = requireBook(id)
      await mkdir(trashDir, { recursive: true })
      const target = join(trashDir, `${book.id}-${nowStamp()}`)
      await rename(bookDir(book.id), target).catch(async (error) => {
        if (error?.code !== 'ENOENT') throw error
      })
      books.delete(book.id)
      library.books = library.books.filter((item) => item.id !== book.id)
      if (library.activeId === book.id) library.activeId = library.books[0]?.id ?? ''
      library.rev = (library.rev || 0) + 1
      await saveLibrary()
      return { deleted: book.id, trash: target, activeId: library.activeId }
    })
  }

  async function selectBook(id) {
    return serialize(async () => {
      const book = requireBook(id)
      library.activeId = book.id
      library.rev = (library.rev || 0) + 1
      await saveLibrary()
      return { activeId: book.id, book }
    })
  }

  // ── HTTP ───────────────────────────────────────────────────────────────
  async function readBody(req) {
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > BODY_LIMIT) throw Object.assign(new Error('请求体过大'), { code: 'body-too-large' })
      chunks.push(chunk)
    }
    const text = Buffer.concat(chunks).toString('utf8')
    return text ? JSON.parse(text) : {}
  }

  function sendJson(res, status, body) {
    if (res.writableEnded) return
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(JSON.stringify(body))
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: ROUTE,
    handler: async (req, res) => {
      try {
        const url = new URL(req.url ?? '/', 'http://fiction.invalid')
        const rest = url.pathname.slice(ROUTE.length) || '/'

        if (req.method === 'GET' && (rest === '/api/health' || rest === '/api/library')) {
          const lib = await readLibrary()
          if (rest === '/api/health') {
            return sendJson(res, 200, { ok: true, rev: lib.rev, dir, activeId: lib.activeId, books: lib.books.length, degraded })
          }
          return sendJson(res, 200, lib)
        }

        if (req.method === 'GET' && rest === '/api/state') {
          await readLibrary()
          const book = findBook(url.searchParams.get('book') ?? '')
          if (!book) return sendJson(res, 404, { ok: false, error: 'no_book' })
          return sendJson(res, 200, await readBook(book.id))
        }

        if (req.method === 'GET' && rest === '/api/content') {
          await readLibrary()
          const book = findBook(url.searchParams.get('book') ?? '')
          if (!book) return sendJson(res, 404, { ok: false, error: 'no_book' })
          const chapterId = url.searchParams.get('chapter') ?? ''
          if (!/^[A-Za-z0-9_-]{1,80}$/.test(chapterId)) return sendJson(res, 400, { ok: false, error: 'chapter 参数不合法' })
          const state = await readBook(book.id)
          const chapter = state.chapters.find((item) => item.id === chapterId)
          if (!chapter) return sendJson(res, 404, { ok: false, error: 'no_chapter' })
          const text = await readContent(book.id, chapterId)
          return sendJson(res, 200, {
            ok: true, text, words: countWords(text),
            chapter: { id: chapter.id, title: chapter.title, status: chapter.status, words: chapter.words },
          })
        }

        if (req.method === 'GET' && rest === '/api/cover') {
          await readLibrary()
          const book = findBook(url.searchParams.get('book') ?? '')
          if (!book) return sendJson(res, 404, { ok: false, error: 'no_book' })
          const cover = await findCover(book.id)
          if (!cover) return sendJson(res, 404, { ok: false, error: 'no_cover' })
          const buffer = await readFile(cover.file)
          res.writeHead(200, {
            'content-type': cover.type,
            'content-length': buffer.length,
            'cache-control': 'public, max-age=31536000, immutable',
          })
          return res.end(buffer)
        }

        if (req.method === 'POST' && !String(req.headers['content-type'] || '').startsWith('application/json')) {
          return sendJson(res, 415, { ok: false, error: 'content-type 必须是 application/json' })
        }

        if (req.method === 'POST' && rest === '/api/library') {
          const body = await readBody(req)
          const action = String(body.action ?? 'list')
          if (action === 'list') {
            const lib = await readLibrary()
            return sendJson(res, 200, { ok: true, library: lib })
          }
          await readLibrary()
          if (action === 'create') {
            const result = await createBook(body)
            return sendJson(res, 200, { ok: true, ...result, library })
          }
          if (action === 'import') {
            const result = await importBook(body)
            return sendJson(res, 200, { ok: true, ...result, library })
          }
          if (action === 'select') {
            const result = await selectBook(body.id)
            return sendJson(res, 200, { ok: true, ...result, library })
          }
          if (action === 'rename') {
            const result = await renameBook(body.id, body.title)
            return sendJson(res, 200, { ok: true, ...result, library })
          }
          if (action === 'delete') {
            const result = await deleteBook(body.id)
            return sendJson(res, 200, { ok: true, ...result, library })
          }
          return sendJson(res, 400, { ok: false, error: `unknown action: ${action}` })
        }

        if (req.method === 'POST' && rest === '/api/content') {
          const body = await readBody(req)
          const result = await saveContent(body)
          return sendJson(res, 200, result)
        }

        if (req.method === 'POST' && rest === '/api/cover') {
          const body = await readBody(req)
          await readLibrary()
          const book = requireBook(body.bookId)
          const entry = library.books.find((item) => item.id === book.id)
          const existing = await findCover(book.id)
          if (body.remove) {
            if (existing) await unlink(existing.file).catch(() => {})
            if (entry) entry.coverRev = ''
            library.rev = (library.rev || 0) + 1
            await saveLibrary()
            return sendJson(res, 200, { ok: true, library })
          }
          const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/.exec(String(body.data ?? ''))
          if (!match) return sendJson(res, 400, { ok: false, error: '封面需要 PNG / JPEG / WebP 的 data URL' })
          const buffer = Buffer.from(match[2], 'base64')
          if (buffer.length === 0) return sendJson(res, 400, { ok: false, error: '封面文件为空' })
          if (buffer.length > COVER_LIMIT) return sendJson(res, 413, { ok: false, error: '封面请小于 4MB' })
          const ext = match[1] === 'image/png' ? 'png' : match[1] === 'image/jpeg' ? 'jpg' : 'webp'
          const target = join(bookDir(book.id), `cover.${ext}`)
          await mkdir(bookDir(book.id), { recursive: true })
          if (existing && existing.file !== target) await unlink(existing.file).catch(() => {})
          await writeFile(target, buffer)
          if (entry) entry.coverRev = String(Date.now())
          library.rev = (library.rev || 0) + 1
          await saveLibrary()
          return sendJson(res, 200, { ok: true, coverRev: entry?.coverRev ?? '', library })
        }

        if (req.method === 'POST' && rest === '/api/op') {
          const body = await readBody(req)
          await readLibrary()
          const result = await commitOp(body.bookId, body)
          return sendJson(res, 200, result)
        }

        if (req.method === 'POST' && rest === '/api/replace') {
          const body = await readBody(req)
          await readLibrary()
          const book = requireBook(body.bookId)
          const next = normalizeState(body?.state ?? body)
          const result = await serialize(async () => {
            try {
              await copyFile(bookFile(book.id), join(bookDir(book.id), 'state.backup.json'))
            } catch { /* 首次导入没有旧文件 */ }
            next.rev = ((books.get(book.id)?.rev ?? 0) || 0) + 1
            await writeBook(book.id, next)
            degraded = null
            return { ok: true, rev: next.rev, book: { id: book.id, title: next.meta.title } }
          })
          return sendJson(res, 200, result)
        }

        if (req.method === 'POST' && rest === '/api/reload') {
          const body = await readBody(req)
          await readLibrary()
          const book = findBook(body.bookId ?? '')
          if (!book) return sendJson(res, 200, { ok: true, activeId: library.activeId, book: null, state: null })
          const state = await serialize(async () => {
            books.delete(book.id)
            return readBook(book.id)
          })
          library.activeId = book.id
          await saveLibrary()
          return sendJson(res, 200, { ok: true, state, book, activeId: book.id })
        }

        sendJson(res, 404, { ok: false, error: 'not_found', path: rest })
      } catch (error) {
        const code = error?.code
        const status = code === 'body-too-large' ? 413 : code === 'no_book' ? 404 : 400
        ctx.logger?.warn?.(`[fiction] api 失败：${error?.message ?? error}`)
        sendJson(res, status, { ok: false, error: code === 'body-too-large' ? '请求体过大' : String(error?.message ?? error) })
      }
    },
  }), 'dsh-fiction: http api')

  // ── Agent 工具 ──────────────────────────────────────────────────────────
  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'fiction_books',
    description: 'Manage the novel library: list all books, create a new book, select the active book, rename or delete a book. Every book has fully isolated data.',
    parameters: {
      action: { type: 'string', description: 'list (default) | create | select | rename | delete' },
      id: { type: 'string', description: 'Book id (bk_...). Identifies the target book.' },
      title: { type: 'string', description: 'Book title, for create/rename.' },
      genre: { type: 'string', description: 'Genre for create, e.g. 玄幻.' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args, exec) {
      exec.signal.throwIfAborted()
      await readLibrary()
      const action = args.action ?? 'list'
      if (action === 'list') return { activeId: library.activeId, books: library.books }
      if (action === 'create') {
        const result = await createBook({ title: args.title, genre: args.genre })
        return { created: result.book, activeId: result.id, next: 'Use fiction_read with no book to see the new book, or fiction_edit to fill it.' }
      }
      if (action === 'select') {
        const result = await selectBook(requireBook(args.id).id)
        return { activeId: result.activeId, book: result.book }
      }
      if (action === 'rename') return renameBook(args.id, args.title)
      if (action === 'delete') return deleteBook(requireBook(args.id).id)
      throw new Error(`unknown action: ${action}`)
    },
  })), 'dsh-fiction: fiction_books')

  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'fiction_brief',
    description: 'Read the whole architecture needed to draft a chapter: premise, world rules, volumes, all chapter cards, characters, factions, dungeons and foreshadowing, plus the target chapter card and the previous chapter ending. Call this before writing chapter text.',
    parameters: {
      book: { type: 'string', description: 'Book id (bk_...) or exact title. Omit for the active book.' },
      chapter: { type: 'string', description: 'Target chapter id, so its full card and the previous chapter ending are included.' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args, exec) {
      exec.signal.throwIfAborted()
      await readLibrary()
      const book = requireBook(args.book)
      const state = await readBook(book.id)
      if (args.chapter && !state.chapters.some((chapter) => chapter.id === args.chapter)) {
        throw new Error(`找不到章节：${args.chapter}`)
      }
      const brief = briefOf(state, args.chapter)
      brief.book.id = book.id
      if (brief.previous) {
        const text = await readContent(book.id, brief.previous.id)
        if (text) brief.previous.ending = text.slice(-800)
      }
      return jsonSafe(brief)
    },
  })), 'dsh-fiction: fiction_brief')

  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'fiction_content',
    description: 'Read or write a chapter manuscript. action=read returns the saved text; action=write replaces it; action=append adds to it. Writing updates the chapter word count and optional status. Get chapter ids from fiction_brief.',
    parameters: {
      book: { type: 'string', description: 'Book id (bk_...) or exact title. Omit for the active book.' },
      chapter: { type: 'string', required: true, description: 'Chapter id.' },
      action: { type: 'string', description: 'read (default) | write | append' },
      text: { type: 'string', description: 'Manuscript text for write/append.' },
      status: { type: 'string', description: 'Optional chapter status to set, e.g. 起草 / 修订 / 完成.' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args, exec) {
      exec.signal.throwIfAborted()
      await readLibrary()
      const book = requireBook(args.book)
      const state = await readBook(book.id)
      const chapter = state.chapters.find((item) => item.id === args.chapter)
      if (!chapter) throw new Error(`找不到章节：${args.chapter}`)
      const action = args.action ?? 'read'
      if (action === 'read') {
        const text = await readContent(book.id, chapter.id)
        return jsonSafe({
          book: { id: book.id, title: state.meta.title },
          chapter: { id: chapter.id, title: chapter.title, status: chapter.status },
          text,
          words: countWords(text),
        })
      }
      if (action === 'write' || action === 'append') {
        let text = String(args.text ?? '')
        if (action === 'append') text = `${await readContent(book.id, chapter.id)}${text}`
        const result = await saveContent({ bookId: book.id, chapterId: chapter.id, text, status: args.status })
        return jsonSafe({ ...result, book: { id: book.id, title: state.meta.title }, chapter: { ...result.chapter, title: chapter.title } })
      }
      throw new Error(`unknown action: ${action}，可用 read / write / append`)
    },
  })), 'dsh-fiction: fiction_content')

  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'fiction_read',
    description: 'Read one novel: overview, outline (volumes + chapters), characters, dungeons/arcs, factions, foreshadowing threads, or world settings. Defaults to the active book; pass book (id or exact title) to read another.',
    parameters: {
      book: { type: 'string', description: 'Book id (bk_...) or exact title. Omit for the active book.' },
      entity: { type: 'string', description: 'volume | chapter | character | instance | faction | thread | realm | rule | timeline | meta | world. Omit for overview.' },
      id: { type: 'string', description: 'Read a single record by id.' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args, exec) {
      exec.signal.throwIfAborted()
      await readLibrary()
      const book = requireBook(args.book)
      const state = await readBook(book.id)
      const payload = readEntity(state, args.entity, args.id)
      return jsonSafe({ book: { id: book.id, title: state.meta.title }, data: payload })
    },
  })), 'dsh-fiction: fiction_read')

  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'fiction_edit',
    description: 'Create, update, delete or reorder records in one novel. Upsert merges fields into an existing record (by id) or creates one. Defaults to the active book; pass book to edit another. Use fiction_read first to learn ids.',
    parameters: {
      book: { type: 'string', description: 'Book id (bk_...) or exact title. Omit for the active book.' },
      entity: { type: 'string', required: true, description: 'volume | chapter | character | instance | faction | thread | realm | rule | timeline | meta | world' },
      action: { type: 'string', description: 'upsert (default) | delete | move' },
      id: { type: 'string', description: 'Record id. Omit on upsert to create.' },
      fields: { type: 'object', additionalProperties: true, description: 'Object of fields to merge, e.g. {"name":"林砚","role":"主角","desire":"..."}' },
      direction: { type: 'number', description: 'For move: -1 up, 1 down.' },
    },
    output: {
      schema: { type: 'object', additionalProperties: true },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute(args, exec) {
      exec.signal.throwIfAborted()
      let fields = args.fields
      if (typeof fields === 'string') {
        try { fields = JSON.parse(fields) } catch { throw new Error('fields 需要是 JSON 对象') }
      }
      if (fields != null && (typeof fields !== 'object' || Array.isArray(fields))) {
        throw new Error('fields 需要是 JSON 对象')
      }
      await readLibrary()
      return commitOp(args.book, {
        entity: args.entity,
        action: args.action ?? 'upsert',
        id: args.id,
        patch: fields,
        direction: args.direction,
      })
    },
  })), 'dsh-fiction: fiction_edit')

  ctx.logger?.info?.(`[fiction] 数据目录：${dir}`)
}
