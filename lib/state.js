/** 小说数据的纯逻辑：校验、归一化、增删改排序。不依赖 DSH，可单测。 */

const nowIso = () => new Date().toISOString()
const ID_RE = /^[A-Za-z0-9_-]{1,80}$/

/** 字段规格：string / number / id / ids / strings / relations */
const COLLECTIONS = {
  volumes: {
    label: '卷',
    fields: { title: ['string', 120], summary: ['string', 6000], theme: ['string', 300], status: ['string', 20] },
  },
  chapters: {
    label: '章节',
    fields: {
      volumeId: ['id'], title: ['string', 160], pov: ['string', 80], summary: ['string', 6000],
      beats: ['string', 12000], hook: ['string', 600], status: ['string', 20], words: ['number'],
    },
  },
  characters: {
    label: '人物',
    fields: {
      name: ['string', 80], role: ['string', 60], realm: ['string', 80], factionId: ['id'], age: ['string', 30],
      desire: ['string', 600], fear: ['string', 600], flaw: ['string', 600], arc: ['string', 2000],
      speech: ['string', 600], secret: ['string', 1200], status: ['string', 20],
      tags: ['strings'], relations: ['relations'], note: ['string', 4000],
    },
  },
  instances: {
    label: '副本',
    fields: {
      title: ['string', 160], kind: ['string', 60], volumeId: ['id'], level: ['string', 60], status: ['string', 20],
      entry: ['string', 600], rules: ['string', 6000], goals: ['string', 3000], obstacles: ['string', 3000],
      cost: ['string', 2000], rewards: ['string', 3000], involved: ['ids'], span: ['string', 80],
      stages: ['string', 6000], summary: ['string', 6000],
    },
  },
  factions: {
    label: '势力',
    fields: {
      name: ['string', 80], kind: ['string', 60], leaderId: ['id'], goal: ['string', 2000],
      resource: ['string', 2000], rule: ['string', 2000], status: ['string', 20],
      action: ['string', 1000], relations: ['relations'], note: ['string', 4000],
    },
  },
  threads: {
    label: '伏笔',
    fields: {
      title: ['string', 160], plantedIn: ['string', 160], payoffIn: ['string', 160],
      status: ['string', 20], note: ['string', 4000],
    },
  },
}

/** 设定层集合（存在 state.world 下） */
const WORLD_COLLECTIONS = {
  realms: { label: '境界', fields: { name: ['string', 60], rank: ['number'], traits: ['string', 600], note: ['string', 600] } },
  rules: { label: '世界规则', fields: { title: ['string', 120], text: ['string', 4000] } },
  timeline: { label: '时间线', fields: { time: ['string', 80], event: ['string', 600] } },
}

const META_FIELDS = {
  title: ['string', 120], oneLiner: ['string', 400], theme: ['string', 400], genre: ['string', 60],
  audience: ['string', 120], targetWords: ['number'], status: ['string', 20],
}

const WORLD_FIELDS = { premise: ['string', 6000], tone: ['string', 600] }

const ENTITY_ALIASES = {
  volume: 'volumes', volumes: 'volumes',
  chapter: 'chapters', chapters: 'chapters',
  character: 'characters', characters: 'characters',
  instance: 'instances', instances: 'instances', dungeon: 'instances',
  faction: 'factions', factions: 'factions',
  thread: 'threads', threads: 'threads', foreshadow: 'threads',
  realm: 'realms', realms: 'realms',
  rule: 'rules', rules: 'rules',
  timeline: 'timeline', event: 'timeline', events: 'timeline',
  meta: 'meta', world: 'world',
}

function newId(prefix) {
  const body = globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 12)
    ?? Math.random().toString(36).slice(2, 14)
  return `${prefix}_${body}`
}

const str = (max) => (value, truncate = true) => {
  const text = typeof value === 'string' ? value : value == null ? '' : String(value)
  return truncate ? text.slice(0, max) : text
}
const num = (value) => {
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0
}
const idOf = (value) => (typeof value === 'string' && ID_RE.test(value) ? value : '')
const idsOf = (value) => (Array.isArray(value) ? value.filter((v) => idOf(v)).slice(0, 200) : [])
const stringsOf = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v.trim()).map((v) => v.slice(0, 40)).slice(0, 30) : [])
const relationsOf = (value) => (Array.isArray(value)
  ? value.filter((r) => r && typeof r === 'object')
      .map((r) => ({ targetId: idOf(r.targetId), kind: String(r.kind ?? '').slice(0, 40), note: String(r.note ?? '').slice(0, 300) }))
      .filter((r) => r.targetId)
      .slice(0, 60)
  : [])

const COERCERS = {
  string: (value, max, truncate) => str(max)(value, truncate),
  number: (value) => num(value),
  id: (value) => idOf(value),
  ids: (value) => idsOf(value),
  strings: (value) => stringsOf(value),
  relations: (value) => relationsOf(value),
}

function normalizeFields(fields, patch, prev = {}, truncate = true) {
  const next = { ...prev }
  for (const [key, [kind, max]] of Object.entries(fields)) {
    if (patch[key] === undefined) continue
    next[key] = COERCERS[kind](patch[key], max, truncate)
  }
  return next
}

function emptyState() {
  return {
    version: 1,
    rev: 0,
    meta: {
      title: '未命名作品', oneLiner: '', theme: '', genre: '', audience: '',
      targetWords: 1200000, status: '构思', updatedAt: nowIso(),
    },
    world: { premise: '', tone: '', realms: [], rules: [], timeline: [] },
    volumes: [], chapters: [], characters: [], instances: [], factions: [], threads: [],
  }
}

function emptyWorldLists() {
  return { realms: [], rules: [], timeline: [] }
}

/** 把任意输入收敛成合法 state，绝不抛错（供导入与磁盘读取使用）。 */
function normalizeState(raw) {
  const base = emptyState()
  if (!raw || typeof raw !== 'object') return base
  const out = base
  out.rev = Number.isFinite(Number(raw.rev)) ? num(raw.rev) : 0
  if (raw.meta && typeof raw.meta === 'object') out.meta = normalizeFields(META_FIELDS, raw.meta, out.meta, false)
  if (raw.world && typeof raw.world === 'object') {
    out.world = { ...out.world, ...normalizeFields(WORLD_FIELDS, raw.world, {}, false) }
    out.world = { ...out.world, ...normalizeWorldLists(raw.world) }
  } else {
    out.world = { ...out.world, ...emptyWorldLists() }
  }
  for (const [key, spec] of Object.entries(COLLECTIONS)) {
    const list = Array.isArray(raw[key]) ? raw[key] : []
    const seen = new Set()
    out[key] = list.slice(0, 5000).map((item) => {
      let id = idOf(item?.id)
      if (!id || seen.has(id)) id = newId(key.slice(0, 2))
      seen.add(id)
      const record = normalizeFields(spec.fields, item ?? {}, {}, false)
      return { id, ...record, createdAt: item?.createdAt ?? nowIso(), updatedAt: item?.updatedAt ?? nowIso() }
    })
  }
  return out
}

function normalizeWorldLists(world) {
  const out = emptyWorldLists()
  for (const [key, spec] of Object.entries(WORLD_COLLECTIONS)) {
    const list = Array.isArray(world?.[key]) ? world[key] : []
    const seen = new Set()
    out[key] = list.slice(0, 800).map((item) => {
      let id = idOf(item?.id)
      if (!id || seen.has(id)) id = newId(key.slice(0, 2))
      seen.add(id)
      return {
        id,
        ...normalizeFields(spec.fields, item ?? {}, {}, false),
        createdAt: item?.createdAt ?? nowIso(),
        updatedAt: item?.updatedAt ?? nowIso(),
      }
    })
  }
  return out
}

function collectionOf(entity) {
  const key = ENTITY_ALIASES[String(entity ?? '').trim().toLowerCase()]
  if (key && COLLECTIONS[key]) return { list: key, world: false, spec: COLLECTIONS[key] }
  if (key && WORLD_COLLECTIONS[key]) return { list: key, world: true, spec: WORLD_COLLECTIONS[key] }
  if (key === 'meta') return { kind: 'meta' }
  if (key === 'world') return { kind: 'world' }
  throw new Error(`unknown entity: ${entity}. 可用：${Object.keys(ENTITY_ALIASES).join(', ')}`)
}

function listOf(state, target) {
  return target.world ? state.world[target.list] : state[target.list]
}

function findItem(state, target, id) {
  return listOf(state, target).find((item) => item.id === id)
}

/** 核心写操作：面板 HTTP 与 agent 工具共用这一份实现。 */
function applyOp(state, op) {
  const action = String(op?.action ?? 'upsert')
  const target = collectionOf(op?.entity)

  if (target.kind === 'meta') {
    state.meta = normalizeFields(META_FIELDS, op.patch ?? {}, state.meta)
    state.meta.updatedAt = nowIso()
    return { ok: true, entity: 'meta', item: state.meta }
  }
  if (target.kind === 'world') {
    state.world = { ...state.world, ...normalizeFields(WORLD_FIELDS, op.patch ?? {}) }
    return { ok: true, entity: 'world', item: state.world }
  }

  const list = listOf(state, target)
  const id = op.id ? String(op.id) : ''

  if (action === 'delete') {
    if (!id) throw new Error('delete 需要 id')
    const index = list.findIndex((item) => item.id === id)
    // 幂等：已经不存在也算成功，避免「删除失败」把记录重新拉回来
    if (index < 0) return { ok: true, entity: op.entity, id, deleted: false }
    list.splice(index, 1)
    // 清掉所有指向这条记录的外键
    for (const item of [...state.characters, ...state.factions]) {
      if (!Array.isArray(item.relations)) continue
      item.relations = item.relations.filter((relation) => relation.targetId !== id)
    }
    for (const character of state.characters) {
      if (character.factionId === id) character.factionId = ''
    }
    for (const faction of state.factions) {
      if (faction.leaderId === id) faction.leaderId = ''
    }
    for (const instance of state.instances) {
      if (instance.volumeId === id) instance.volumeId = ''
      instance.involved = (instance.involved ?? []).filter((characterId) => characterId !== id)
    }
    for (const chapter of state.chapters) if (chapter.volumeId === id) chapter.volumeId = ''
    return { ok: true, entity: op.entity, id, deleted: true }
  }

  if (action === 'move') {
    if (!id) throw new Error('move 需要 id')
    const index = list.findIndex((item) => item.id === id)
    if (index < 0) throw new Error(`找不到 ${op.entity}: ${id}`)
    const direction = Number(op.direction) < 0 ? -1 : 1
    let swapWith = index + direction
    if (target.list === 'chapters') {
      const group = list[index].volumeId ?? ''
      while (swapWith >= 0 && swapWith < list.length && (list[swapWith].volumeId ?? '') !== group) swapWith += direction
    }
    if (swapWith < 0 || swapWith >= list.length) return { ok: true, entity: op.entity, id, moved: false }
    const [item] = list.splice(index, 1)
    list.splice(swapWith, 0, item)
    return { ok: true, entity: op.entity, id, moved: true }
  }

  if (action === 'upsert') {
    const prevIndex = id ? list.findIndex((item) => item.id === id) : -1
    if (prevIndex >= 0) {
      const prev = list[prevIndex]
      list[prevIndex] = { ...prev, ...normalizeFields(target.spec.fields, op.patch ?? {}, prev), updatedAt: nowIso() }
      return { ok: true, entity: op.entity, id: prev.id, item: list[prevIndex] }
    }
    const created = {
      createdAt: nowIso(), updatedAt: nowIso(),
      ...normalizeFields(target.spec.fields, op.patch ?? {}),
      id: id && ID_RE.test(id) ? id : newId(target.list.slice(0, 2)),
    }
    list.push(created)
    return { ok: true, entity: op.entity, id: created.id, item: created }
  }

  throw new Error(`unknown action: ${action}. 可用：upsert, delete, move`)
}

/** 给模型看的紧凑视图，避免把整本书原样塞进上下文。 */
function compact(item, maxText = 220) {
  const out = {}
  for (const [key, value] of Object.entries(item)) {
    if (key === 'createdAt' || key === 'updatedAt') continue
    if (typeof value === 'string' && value.length > maxText) out[key] = `${value.slice(0, maxText)}…`
    else out[key] = value
  }
  return out
}

function overviewOf(state) {
  const words = state.chapters.reduce((sum, c) => sum + (c.words || 0), 0)
  const byStatus = (list) => list.reduce((acc, item) => {
    const key = item.status || '未标记'
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})
  return {
    title: state.meta.title,
    oneLiner: state.meta.oneLiner,
    genre: state.meta.genre,
    targetWords: state.meta.targetWords,
    words,
    progress: state.meta.targetWords > 0 ? Number((words / state.meta.targetWords).toFixed(4)) : 0,
    counts: {
      volumes: state.volumes.length, chapters: state.chapters.length,
      characters: state.characters.length, instances: state.instances.length,
      factions: state.factions.length, threads: state.threads.length,
    },
    chapterStatus: byStatus(state.chapters),
    instanceStatus: byStatus(state.instances),
    openThreads: state.threads.filter((t) => t.status !== '已回收' && t.status !== '已放弃').map((t) => compact(t, 80)),
    unwritten: state.chapters.filter((c) => c.status !== '完成').slice(0, 30).map((c) => ({ id: c.id, title: c.title, status: c.status })),
  }
}


export { ID_RE, emptyState, normalizeState, applyOp, overviewOf, compact, readEntity, countWords, COLLECTIONS, WORLD_COLLECTIONS, META_FIELDS, WORLD_FIELDS }

/** 中文字数：去掉空白后的字符数。 */
function countWords(text) {
  return typeof text === 'string' ? text.replace(/\s+/g, '').length : 0
}

/** 读取某个实体（或整本总览），供 agent 工具使用。 */
function readEntity(state, entity, id) {
  if (!entity) return overviewOf(state)
  const target = collectionOf(entity)
  if (target.kind === 'meta') return state.meta
  if (target.kind === 'world') return state.world
  const list = listOf(state, target)
  if (id) {
    const item = list.find((entry) => entry.id === id)
    if (!item) throw new Error(`找不到 ${entity}: ${id}`)
    return item
  }
  return { entity, count: list.length, items: list.map((item) => compact(item)) }
}
