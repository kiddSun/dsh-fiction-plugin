/** 书架索引的纯逻辑：id、摘要、归一化。不依赖 DSH，可单测。 */

const BOOK_ID_RE = /^bk_[a-z0-9]{6,20}$/

function newBookId() {
  const body = globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 10)
    ?? Math.random().toString(36).slice(2, 12)
  return `bk_${body}`
}

function emptyLibrary() {
  return { version: 1, rev: 0, activeId: '', books: [] }
}

/** 从一本书的完整 state 生成书架条目。 */
function summaryFromState(id, state, createdAt, coverRev) {
  const chapters = state.chapters.length
  const words = state.chapters.reduce((sum, chapter) => sum + (chapter.words || 0), 0)
  return {
    id,
    title: state.meta.title || '未命名作品',
    genre: state.meta.genre || '',
    status: state.meta.status || '构思',
    createdAt: createdAt || state.meta.updatedAt || new Date().toISOString(),
    updatedAt: state.meta.updatedAt || new Date().toISOString(),
    words,
    chapters,
    volumes: state.volumes.length,
    characters: state.characters.length,
    coverRev: typeof coverRev === 'string' ? coverRev.slice(0, 40) : '',
  }
}

function normalizeLibrary(raw) {
  const base = emptyLibrary()
  if (!raw || typeof raw !== 'object') return base
  base.rev = Number.isFinite(Number(raw.rev)) ? Math.max(0, Math.round(Number(raw.rev))) : 0
  const seen = new Set()
  const books = Array.isArray(raw.books) ? raw.books : []
  for (const item of books) {
    if (!item || typeof item !== 'object') continue
    const id = typeof item.id === 'string' && BOOK_ID_RE.test(item.id) ? item.id : newBookId()
    if (seen.has(id)) continue
    seen.add(id)
    base.books.push({
      id,
      title: String(item.title ?? '未命名作品').slice(0, 120) || '未命名作品',
      genre: String(item.genre ?? '').slice(0, 60),
      status: String(item.status ?? '构思').slice(0, 20),
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      words: Number.isFinite(Number(item.words)) ? Math.max(0, Math.round(Number(item.words))) : 0,
      chapters: Number.isFinite(Number(item.chapters)) ? Math.max(0, Math.round(Number(item.chapters))) : 0,
      volumes: Number.isFinite(Number(item.volumes)) ? Math.max(0, Math.round(Number(item.volumes))) : 0,
      characters: Number.isFinite(Number(item.characters)) ? Math.max(0, Math.round(Number(item.characters))) : 0,
      coverRev: typeof item.coverRev === 'string' ? item.coverRev.slice(0, 40) : '',
    })
  }
  base.activeId = typeof raw.activeId === 'string' && seen.has(raw.activeId) ? raw.activeId : (base.books[0]?.id ?? '')
  return base
}

export { BOOK_ID_RE, newBookId, emptyLibrary, summaryFromState, normalizeLibrary }
