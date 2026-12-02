const NS = 'fiction'
const ROUTE_SEGMENT = '/dsh-fiction-9c41'
const { useState, useEffect, useRef, useMemo, useCallback } = React

const API = (() => {
  try {
    const url = new URL(document.baseURI)
    const prefix = /^https?:$/.test(url.protocol) ? url.pathname.replace(/\/+$/, '') : ''
    return prefix + ROUTE_SEGMENT
  } catch {
    return ROUTE_SEGMENT
  }
})()

const uid = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`
const cx = (...parts) => parts.filter(Boolean).join(' ')
const nfmt = (n) => (Number(n) || 0).toLocaleString('zh-CN')
const countWords = (text) => String(text ?? '').replace(/\s+/g, '').length

async function copyText(value) {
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

const ENTITY_KEY = {
  volume: 'volumes', chapter: 'chapters', character: 'characters',
  instance: 'instances', faction: 'factions', thread: 'threads',
  realm: 'realms', rule: 'rules', timeline: 'timeline',
}
const WORLD_ENTITIES = new Set(['realm', 'rule', 'timeline'])
const ENTITY_LABEL = {
  volume: '卷', chapter: '章节', character: '人物', instance: '副本',
  faction: '势力', thread: '伏笔', realm: '境界', rule: '规则', timeline: '事件',
}

const GENRES = ['玄幻', '仙侠', '修真', '武侠', '奇幻', '都市', '悬疑', '灵异', '无限流', '末世', '科幻', '历史', '军事', '游戏', '竞技', '种田', '宫斗', '甜宠', '轻小说', '短篇集']

const CHAPTER_STATUS = ['待写', '起草', '修订', '完成']
const VOLUME_STATUS = ['构思', '写作中', '完成']
const INSTANCE_STATUS = ['构思', '进行中', '已完成', '搁置']
const THREAD_STATUS = ['未回收', '进行中', '已回收', '已放弃']
const CHARACTER_STATUS = ['在场', '暂离', '退场', '死亡']
const FACTION_STATUS = ['活跃', '蛰伏', '衰落', '覆灭']

function listOf(state, entity) {
  const key = ENTITY_KEY[entity]
  return WORLD_ENTITIES.has(entity) ? state.world[key] : state[key]
}

function itemOf(state, entity, id) {
  if (!id) return null
  return listOf(state, entity).find((item) => item.id === id) ?? null
}

async function apiGet(path) {
  const response = await fetch(API + path, { cache: 'no-store' })
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`)
  return body
}

async function apiPost(path, body) {
  const response = await fetch(API + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data?.error || `HTTP ${response.status}`)
  return data
}

/* ── 本地状态变更（与宿主的 applyOp 语义保持一致） ───────────────────── */

function patchLocal(state, entity, id, fields) {
  if (entity === 'meta') return { ...state, meta: { ...state.meta, ...fields } }
  if (entity === 'world') return { ...state, world: { ...state.world, ...fields } }
  if (WORLD_ENTITIES.has(entity)) {
    const key = ENTITY_KEY[entity]
    return { ...state, world: { ...state.world, [key]: state.world[key].map((item) => (item.id === id ? { ...item, ...fields } : item)) } }
  }
  const key = ENTITY_KEY[entity]
  return { ...state, [key]: state[key].map((item) => (item.id === id ? { ...item, ...fields } : item)) }
}

function appendLocal(state, entity, item) {
  if (WORLD_ENTITIES.has(entity)) {
    const key = ENTITY_KEY[entity]
    return { ...state, world: { ...state.world, [key]: [...state.world[key], item] } }
  }
  const key = ENTITY_KEY[entity]
  return { ...state, [key]: [...state[key], item] }
}

function removeLocal(state, entity, id) {
  if (WORLD_ENTITIES.has(entity)) {
    const key = ENTITY_KEY[entity]
    return { ...state, world: { ...state.world, [key]: state.world[key].filter((item) => item.id !== id) } }
  }
  const key = ENTITY_KEY[entity]
  const next = { ...state, [key]: state[key].filter((item) => item.id !== id) }
  if (key === 'characters' || key === 'factions') {
    next.characters = next.characters.map((item) => ({ ...item, relations: (item.relations || []).filter((r) => r.targetId !== id) }))
    next.factions = next.factions.map((item) => ({ ...item, relations: (item.relations || []).filter((r) => r.targetId !== id) }))
  }
  if (key === 'volumes') next.chapters = next.chapters.map((c) => (c.volumeId === id ? { ...c, volumeId: '' } : c))
  return next
}

function moveLocal(state, entity, id, direction) {
  const key = ENTITY_KEY[entity]
  if (WORLD_ENTITIES.has(entity)) {
    const list = [...state.world[key]]
    const index = list.findIndex((item) => item.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= list.length) return state
    const [item] = list.splice(index, 1)
    list.splice(target, 0, item)
    return { ...state, world: { ...state.world, [key]: list } }
  }
  const list = [...state[key]]
  const index = list.findIndex((item) => item.id === id)
  if (index < 0) return state
  const group = key === 'chapters' ? (list[index].volumeId ?? '') : null
  let target = index + direction
  if (key === 'chapters') {
    while (target >= 0 && target < list.length && (list[target].volumeId ?? '') !== group) target += direction
  }
  if (target < 0 || target >= list.length) return state
  const [item] = list.splice(index, 1)
  list.splice(target, 0, item)
  return { ...state, [key]: list }
}

/* ── 派生数据 ──────────────────────────────────────────────────────── */

function chapterGroups(state) {
  const byVolume = new Map()
  for (const volume of state.volumes) byVolume.set(volume.id, [])
  const loose = []
  for (const chapter of state.chapters) {
    const bucket = byVolume.get(chapter.volumeId)
    if (bucket) bucket.push(chapter)
    else loose.push(chapter)
  }
  return { byVolume, loose }
}

function issuesOf(state) {
  const issues = []
  for (const chapter of state.chapters) {
    if (chapter.status === '完成' || chapter.status === '修订') continue
    if (!chapter.hook) issues.push({ kind: '缺章末钩子', label: chapter.title || '未命名章节', view: 'outline', entity: 'chapter', id: chapter.id, tone: 'warn' })
  }
  for (const thread of state.threads) {
    if (thread.status !== '已回收' && thread.status !== '已放弃' && !thread.payoffIn) {
      issues.push({ kind: '伏笔未定回收点', label: thread.title || '未命名伏笔', view: 'threads', entity: 'thread', id: thread.id, tone: 'warn' })
    }
  }
  for (const character of state.characters) {
    if (!character.desire || !character.fear) issues.push({ kind: '人物动机不全', label: character.name || '未命名人物', view: 'characters', entity: 'character', id: character.id, tone: 'dim' })
  }
  for (const instance of state.instances) {
    if (!instance.rules) issues.push({ kind: '副本缺少规则', label: instance.title || '未命名副本', view: 'instances', entity: 'instance', id: instance.id, tone: 'dim' })
  }
  for (const faction of state.factions) {
    if (!faction.goal) issues.push({ kind: '势力没有目标', label: faction.name || '未命名势力', view: 'factions', entity: 'faction', id: faction.id, tone: 'dim' })
  }
  for (const chapter of state.chapters) {
    if (chapter.volumeId && !state.volumes.some((v) => v.id === chapter.volumeId)) {
      issues.push({ kind: '章节所属卷已删除', label: chapter.title || '未命名章节', view: 'outline', tone: 'danger' })
    }
  }
  return issues
}

function exportMarkdown(state) {
  const lines = []
  const rule = (char = '─') => lines.push(char.repeat(28))
  const cell = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
  lines.push(`# ${state.meta.title || '未命名作品'}`)
  const oneLiner = state.meta.oneLiner || state.world.premise
  if (oneLiner) lines.push(`\n> ${oneLiner}`)
  lines.push('')
  rule()
  lines.push(`题材：${state.meta.genre || '未定'}　阶段：${state.meta.status || '构思'}　目标字数：${nfmt(state.meta.targetWords)}`)
  if (state.meta.theme) lines.push(`主题：${state.meta.theme}`)
  lines.push('')

  if (state.world.premise) {
    lines.push('## 一、故事核\n')
    lines.push(state.world.premise, '')
  }
  if (state.world.realms.length) {
    lines.push('## 二、境界体系\n')
    lines.push('| 序 | 名称 | 特征 | 备注 |', '| --- | --- | --- | --- |')
    for (const realm of state.world.realms) {
      lines.push(`| ${cell(realm.rank)} | ${cell(realm.name)} | ${cell(realm.traits)} | ${cell(realm.note)} |`)
    }
    lines.push('')
  }
  if (state.world.rules.length) {
    lines.push('## 三、世界规则\n')
    for (const ruleItem of state.world.rules) lines.push(`### ${ruleItem.title || '规则'}\n\n${ruleItem.text || ''}\n`)
  }
  if (state.world.timeline.length) {
    lines.push('## 四、时间线\n')
    for (const event of state.world.timeline) lines.push(`- **${event.time || '—'}** ${event.event || ''}`)
    lines.push('')
  }

  lines.push('## 五、大纲\n')
  const { byVolume, loose } = chapterGroups(state)
  for (const volume of state.volumes) {
    lines.push(`### ${volume.title || '未命名卷'}${volume.status ? `（${volume.status}）` : ''}\n`)
    if (volume.summary) lines.push(`${volume.summary}\n`)
    const chapters = byVolume.get(volume.id) ?? []
    chapters.forEach((chapter, index) => {
      lines.push(`${index + 1}. **${chapter.title || '未命名'}**${chapter.pov ? ` · ${chapter.pov}` : ''}${chapter.words ? ` · ${chapter.words} 字` : ''}`)
      if (chapter.summary) lines.push(`   - 梗概：${chapter.summary.replace(/\n/g, '\n     ')}`)
      if (chapter.beats) lines.push(`   - 节拍：${chapter.beats.replace(/\n/g, '\n     ')}`)
      if (chapter.hook) lines.push(`   - 钩子：${chapter.hook}`)
    })
    lines.push('')
  }
  if (loose.length) {
    lines.push('### 未归卷章节\n')
    for (const chapter of loose) {
      lines.push(`- **${chapter.title || '未命名'}**${chapter.words ? ` · ${chapter.words} 字` : ''}`)
      if (chapter.summary) lines.push(`  - 梗概：${chapter.summary.replace(/\n/g, ' ')}`)
      if (chapter.hook) lines.push(`  - 钩子：${chapter.hook}`)
    }
    lines.push('')
  }

  if (state.characters.length) {
    lines.push('## 六、人物\n')
    for (const character of state.characters) {
      lines.push(`### ${character.name || '未命名'}${character.role ? ` · ${character.role}` : ''}\n`)
      const faction = state.factions.find((f) => f.id === character.factionId)
      if (character.realm) lines.push(`- 境界：${character.realm}`)
      if (faction) lines.push(`- 势力：${faction.name}`)
      if (character.desire) lines.push(`- 欲望：${character.desire}`)
      if (character.fear) lines.push(`- 恐惧：${character.fear}`)
      if (character.flaw) lines.push(`- 缺陷：${character.flaw}`)
      if (character.arc) lines.push(`- 弧光：${character.arc}`)
      if (character.speech) lines.push(`- 语言：${character.speech}`)
      if (character.secret) lines.push(`- 秘密：${character.secret}`)
      if (character.note) lines.push(`- 备注：${character.note}`)
      lines.push('')
    }
  }

  if (state.instances.length) {
    lines.push('## 七、副本\n')
    for (const instance of state.instances) {
      lines.push(`### ${instance.title || '未命名'}${instance.kind ? ` · ${instance.kind}` : ''}${instance.level ? ` · ${instance.level}` : ''}\n`)
      if (instance.summary) lines.push(`${instance.summary}\n`)
      if (instance.entry) lines.push(`- 进入条件：${instance.entry}`)
      if (instance.rules) lines.push(`- 规则：${instance.rules.replace(/\n/g, '；')}`)
      if (instance.stages) lines.push(`- 关卡：${instance.stages.replace(/\n/g, '；')}`)
      if (instance.goals) lines.push(`- 目标：${instance.goals.replace(/\n/g, '；')}`)
      if (instance.obstacles) lines.push(`- 阻碍：${instance.obstacles.replace(/\n/g, '；')}`)
      if (instance.cost) lines.push(`- 代价：${instance.cost}`)
      if (instance.rewards) lines.push(`- 收获：${instance.rewards.replace(/\n/g, '；')}`)
      if (instance.span) lines.push(`- 章节跨度：${instance.span}`)
      const involved = (instance.involved || []).map((id) => state.characters.find((c) => c.id === id)?.name).filter(Boolean)
      if (involved.length) lines.push(`- 涉及人物：${involved.join('、')}`)
      lines.push('')
    }
  }

  if (state.factions.length) {
    lines.push('## 八、势力\n')
    for (const faction of state.factions) {
      lines.push(`### ${faction.name || '未命名'}${faction.kind ? ` · ${faction.kind}` : ''}\n`)
      const leader = state.characters.find((c) => c.id === faction.leaderId)
      if (leader) lines.push(`- 首领：${leader.name}`)
      if (faction.goal) lines.push(`- 目标：${faction.goal}`)
      if (faction.action) lines.push(`- 当前动作：${faction.action}`)
      if (faction.resource) lines.push(`- 资源：${faction.resource}`)
      if (faction.rule) lines.push(`- 铁律：${faction.rule}`)
      const relations = (faction.relations || []).map((r) => {
        const other = state.factions.find((f) => f.id === r.targetId)
        return other ? `${other.name}（${r.kind || '未注明'}）` : null
      }).filter(Boolean)
      if (relations.length) lines.push(`- 关系：${relations.join('；')}`)
      lines.push('')
    }
  }

  if (state.threads.length) {
    lines.push('## 九、伏笔台账\n')
    lines.push('| 伏笔 | 埋设 | 回收 | 状态 | 备注 |', '| --- | --- | --- | --- | --- |')
    for (const thread of state.threads) {
      lines.push(`| ${cell(thread.title)} | ${cell(thread.plantedIn)} | ${cell(thread.payoffIn)} | ${cell(thread.status)} | ${cell(thread.note)} |`)
    }
    lines.push('')
  }

  return lines.join('\n')
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('读取图片失败'))
    reader.readAsDataURL(file)
  })
}

function download(name, text, type = 'text/markdown;charset=utf-8') {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
