import type {
  Chapter,
  Direction,
  Editable,
  EditableEntity,
  Entities,
  Entity,
  Focus,
  NovelState,
  View,
} from './types'

export const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`
export const cx = (...parts: (string | boolean | null | undefined)[]) => parts.filter(Boolean).join(' ')
export const nfmt = (n: unknown) => (Number(n) || 0).toLocaleString('zh-CN')
export const countWords = (text: unknown) => String(text ?? '').replace(/\s+/g, '').length

export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = value
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}

export const GENRES = [
  '玄幻',
  '仙侠',
  '修真',
  '武侠',
  '奇幻',
  '都市',
  '悬疑',
  '灵异',
  '无限流',
  '末世',
  '科幻',
  '历史',
  '军事',
  '游戏',
  '竞技',
  '种田',
  '宫斗',
  '甜宠',
  '轻小说',
  '短篇集',
]

export const CHAPTER_STATUS = ['待写', '起草', '修订', '完成']
export const VOLUME_STATUS = ['构思', '写作中', '完成']
export const INSTANCE_STATUS = ['构思', '进行中', '已完成', '搁置']
export const THREAD_STATUS = ['未回收', '进行中', '已回收', '已放弃']
export const CHARACTER_STATUS = ['在场', '暂离', '退场', '死亡']
export const FACTION_STATUS = ['活跃', '蛰伏', '衰落', '覆灭']

const collections: { [E in Entity]: (state: NovelState) => Entities[E][] } = {
  volume: (state) => state.volumes,
  chapter: (state) => state.chapters,
  character: (state) => state.characters,
  instance: (state) => state.instances,
  faction: (state) => state.factions,
  thread: (state) => state.threads,
  realm: (state) => state.world.realms,
  rule: (state) => state.world.rules,
  timeline: (state) => state.world.timeline,
}

export function itemOf<E extends Entity>(
  state: NovelState,
  entity: E,
  id?: string | null,
): Entities[E] | null {
  return id ? (collections[entity](state).find((item) => item.id === id) ?? null) : null
}

const collectionKeys = {
  volume: 'volumes',
  chapter: 'chapters',
  character: 'characters',
  instance: 'instances',
  faction: 'factions',
  thread: 'threads',
  realm: 'realms',
  rule: 'rules',
  timeline: 'timeline',
} as const satisfies Record<Entity, string>

function withCollection<E extends Entity>(state: NovelState, entity: E, list: Entities[E][]): NovelState {
  const key = collectionKeys[entity]
  if (entity === 'realm' || entity === 'rule' || entity === 'timeline') {
    return { ...state, world: { ...state.world, [key]: list } }
  }
  return { ...state, [key]: list }
}

export function patchLocal<E extends EditableEntity>(
  state: NovelState,
  entity: E,
  id: string | null,
  fields: Partial<Editable[E]>,
): NovelState {
  if (entity === 'meta') return { ...state, meta: { ...state.meta, ...fields } }
  if (entity === 'world') return { ...state, world: { ...state.world, ...fields } }
  const collection = entity as Entity
  const list = collections[collection](state)
  return withCollection(
    state,
    collection,
    list.map((item) => (item.id === id ? { ...item, ...fields } : item)),
  )
}

export function appendLocal<E extends Entity>(state: NovelState, entity: E, item: Entities[E]): NovelState {
  return withCollection(state, entity, [...collections[entity](state), item])
}

export function removeLocal(state: NovelState, entity: Entity, id: string): NovelState {
  const next = withCollection(
    state,
    entity,
    collections[entity](state).filter((item) => item.id !== id),
  )
  if (entity === 'character' || entity === 'faction') {
    next.characters = next.characters.map((item) => ({
      ...item,
      relations: (item.relations || []).filter((r) => r.targetId !== id),
    }))
    next.factions = next.factions.map((item) => ({
      ...item,
      relations: (item.relations || []).filter((r) => r.targetId !== id),
    }))
  }
  if (entity === 'volume')
    next.chapters = next.chapters.map((chapter) =>
      chapter.volumeId === id ? { ...chapter, volumeId: '' } : chapter,
    )
  return next
}

export function moveLocal(state: NovelState, entity: Entity, id: string, direction: Direction): NovelState {
  const list = [...collections[entity](state)]
  const index = list.findIndex((item) => item.id === id)
  if (index < 0) return state

  let target = index + direction
  if (entity === 'chapter') {
    const volumeId = state.chapters[index].volumeId ?? ''
    while (target >= 0 && target < list.length && (state.chapters[target].volumeId ?? '') !== volumeId) {
      target += direction
    }
  }
  if (target < 0 || target >= list.length) return state
  const [item] = list.splice(index, 1)
  list.splice(target, 0, item)
  return withCollection(state, entity, list)
}

/* ── 派生数据 ──────────────────────────────────────────────────────── */

export function chapterGroups(state: NovelState) {
  const byVolume = new Map<string, Chapter[]>()
  for (const volume of state.volumes) byVolume.set(volume.id, [])
  const loose = []
  for (const chapter of state.chapters) {
    const bucket = byVolume.get(chapter.volumeId ?? '')
    if (bucket) bucket.push(chapter)
    else loose.push(chapter)
  }
  return { byVolume, loose }
}

export function issuesOf(state: NovelState) {
  const issues: ({ kind: string; label: string; view: View; tone: string } & Partial<Focus>)[] = []
  for (const chapter of state.chapters) {
    if (chapter.status === '完成' || chapter.status === '修订') continue
    if (!chapter.hook)
      issues.push({
        kind: '缺章末钩子',
        label: chapter.title || '未命名章节',
        view: 'outline',
        entity: 'chapter',
        id: chapter.id,
        tone: 'warn',
      })
  }
  for (const thread of state.threads) {
    if (thread.status !== '已回收' && thread.status !== '已放弃' && !thread.payoffIn) {
      issues.push({
        kind: '伏笔未定回收点',
        label: thread.title || '未命名伏笔',
        view: 'threads',
        entity: 'thread',
        id: thread.id,
        tone: 'warn',
      })
    }
  }
  for (const character of state.characters) {
    if (!character.desire || !character.fear)
      issues.push({
        kind: '人物动机不全',
        label: character.name || '未命名人物',
        view: 'characters',
        entity: 'character',
        id: character.id,
        tone: 'dim',
      })
  }
  for (const instance of state.instances) {
    if (!instance.rules)
      issues.push({
        kind: '副本缺少规则',
        label: instance.title || '未命名副本',
        view: 'instances',
        entity: 'instance',
        id: instance.id,
        tone: 'dim',
      })
  }
  for (const faction of state.factions) {
    if (!faction.goal)
      issues.push({
        kind: '势力没有目标',
        label: faction.name || '未命名势力',
        view: 'factions',
        entity: 'faction',
        id: faction.id,
        tone: 'dim',
      })
  }
  for (const chapter of state.chapters) {
    if (chapter.volumeId && !state.volumes.some((v) => v.id === chapter.volumeId)) {
      issues.push({
        kind: '章节所属卷已删除',
        label: chapter.title || '未命名章节',
        view: 'outline',
        tone: 'danger',
      })
    }
  }
  return issues
}

export function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
}
