import { chapterGroups, nfmt } from './novel'
import type { NovelState } from './types'

export function exportMarkdown(state: NovelState) {
  const lines = []
  const rule = (char = '─') => lines.push(char.repeat(28))
  const cell = (value: unknown) =>
    String(value ?? '')
      .replace(/\|/g, '\\|')
      .replace(/\n/g, ' ')
  lines.push(`# ${state.meta.title || '未命名作品'}`)
  const oneLiner = state.meta.oneLiner || state.world.premise
  if (oneLiner) lines.push(`\n> ${oneLiner}`)
  lines.push('')
  rule()
  lines.push(
    `题材：${state.meta.genre || '未定'}　阶段：${state.meta.status || '构思'}　目标字数：${nfmt(state.meta.targetWords)}`,
  )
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
      lines.push(
        `| ${cell(realm.rank)} | ${cell(realm.name)} | ${cell(realm.traits)} | ${cell(realm.note)} |`,
      )
    }
    lines.push('')
  }
  if (state.world.rules.length) {
    lines.push('## 三、世界规则\n')
    for (const ruleItem of state.world.rules)
      lines.push(`### ${ruleItem.title || '规则'}\n\n${ruleItem.text || ''}\n`)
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
      lines.push(
        `${index + 1}. **${chapter.title || '未命名'}**${chapter.pov ? ` · ${chapter.pov}` : ''}${chapter.words ? ` · ${chapter.words} 字` : ''}`,
      )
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
      lines.push(
        `### ${instance.title || '未命名'}${instance.kind ? ` · ${instance.kind}` : ''}${instance.level ? ` · ${instance.level}` : ''}\n`,
      )
      if (instance.summary) lines.push(`${instance.summary}\n`)
      if (instance.entry) lines.push(`- 进入条件：${instance.entry}`)
      if (instance.rules) lines.push(`- 规则：${instance.rules.replace(/\n/g, '；')}`)
      if (instance.stages) lines.push(`- 关卡：${instance.stages.replace(/\n/g, '；')}`)
      if (instance.goals) lines.push(`- 目标：${instance.goals.replace(/\n/g, '；')}`)
      if (instance.obstacles) lines.push(`- 阻碍：${instance.obstacles.replace(/\n/g, '；')}`)
      if (instance.cost) lines.push(`- 代价：${instance.cost}`)
      if (instance.rewards) lines.push(`- 收获：${instance.rewards.replace(/\n/g, '；')}`)
      if (instance.span) lines.push(`- 章节跨度：${instance.span}`)
      const involved = (instance.involved || [])
        .map((id) => state.characters.find((c) => c.id === id)?.name)
        .filter(Boolean)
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
      const relations = (faction.relations || [])
        .map((r) => {
          const other = state.factions.find((f) => f.id === r.targetId)
          return other ? `${other.name}（${r.kind || '未注明'}）` : null
        })
        .filter(Boolean)
      if (relations.length) lines.push(`- 关系：${relations.join('；')}`)
      lines.push('')
    }
  }

  if (state.threads.length) {
    lines.push('## 九、伏笔台账\n')
    lines.push('| 伏笔 | 埋设 | 回收 | 状态 | 备注 |', '| --- | --- | --- | --- | --- |')
    for (const thread of state.threads) {
      lines.push(
        `| ${cell(thread.title)} | ${cell(thread.plantedIn)} | ${cell(thread.payoffIn)} | ${cell(thread.status)} | ${cell(thread.note)} |`,
      )
    }
    lines.push('')
  }

  return lines.join('\n')
}
