function Dashboard({ state, go, onAddVolume }) {
  const meta = state.meta
  const words = state.chapters.reduce((sum, chapter) => sum + (chapter.words || 0), 0)
  const target = meta.targetWords || 0
  const percent = target > 0 ? Math.min(100, Math.round((words / target) * 100)) : 0
  const done = state.chapters.filter((chapter) => chapter.status === '完成').length
  const openThreads = state.threads.filter((thread) => thread.status !== '已回收' && thread.status !== '已放弃')
  const todo = state.chapters.filter((chapter) => chapter.status !== '完成')
  const issues = issuesOf(state)
  const oneLiner = meta.oneLiner || state.world.premise
  const isEmpty = state.volumes.length === 0 && state.chapters.length === 0 && state.characters.length === 0
    && state.instances.length === 0 && state.factions.length === 0 && state.threads.length === 0 && !state.world.premise

  if (isEmpty) {
    return h('div', { className: 'fic-page' },
      h('div', { className: 'fic-hero' },
        h('div', null,
          h('div', { className: 'fic-eyebrow' }, '小说创作台'),
          h('h1', { className: 'fic-hero-title fic-serif' }, meta.title || '未命名作品'),
          h('p', { className: 'fic-hero-sub fic-serif' }, '先把骨架立起来：一句话故事核 → 卷 → 第一章。其余的东西可以边写边补。'))),
      h('div', { className: 'fic-start' },
        h(StartCard, { step: '①', title: '写一句话故事核', body: '主角是谁、想要什么、被什么挡住、愿意付出什么代价。写不出来，说明故事还没想清楚。', action: '去设定', onClick: () => go('world') }),
        h(StartCard, { step: '②', title: '立三到五卷', body: '每卷一个阶段目标和一个必须付出的代价。卷一不需要写细，能看出升级路径就够。', action: '建第一卷', onClick: onAddVolume }),
        h(StartCard, { step: '③', title: '写下第一章的钩子', body: '第一章只做一件事：让读者想知道下一页。', action: '去大纲', onClick: () => go('outline') })))
  }

  return h('div', { className: 'fic-page' },
    h('div', { className: 'fic-hero' },
      h('div', { className: 'fic-hero-main' },
        h('div', { className: 'fic-eyebrow' }, `${meta.genre || '未定题材'} · ${meta.status || '构思'}`),
        h('h1', { className: 'fic-hero-title fic-serif' }, meta.title || '未命名作品'),
        h('p', { className: 'fic-hero-sub fic-serif' }, oneLiner || '还没有一句话故事核。到「设定」里写下它——主角、欲望、阻碍、代价。')),
      h('div', { className: 'fic-hero-side' },
        h('div', { className: 'fic-kv' }, h('span', null, '目标'), h('b', { className: 'fic-num' }, nfmt(target))),
        h('div', { className: 'fic-kv' }, h('span', null, '已写'), h('b', { className: 'fic-num' }, nfmt(words))),
        h('div', { className: 'fic-kv' }, h('span', null, '完成章'), h('b', { className: 'fic-num' }, `${done}/${state.chapters.length}`)))),

    h('div', { className: 'fic-meter' },
      h('div', { className: 'fic-meter-labels' }, h('span', null, '字数进度'), h('span', { className: 'fic-num' }, `${percent}%`)),
      h('div', { className: 'fic-meter-track', role: 'progressbar', 'aria-label': '字数进度', 'aria-valuenow': percent, 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('div', { className: 'fic-meter-fill', style: { width: `${percent}%` } })),
      h('div', { className: 'fic-meter-ticks' }, Array.from({ length: 11 }, (_, index) => h('i', { key: index })))),

    h('div', { className: 'fic-stats' },
      h(StatCell, { value: state.volumes.length, label: '卷' }),
      h(StatCell, { value: state.chapters.length, label: '章节' }),
      h(StatCell, { value: state.characters.length, label: '人物' }),
      h(StatCell, { value: state.instances.length, label: '副本' }),
      h(StatCell, { value: state.factions.length, label: '势力' }),
      h(StatCell, { value: openThreads.length, label: '待回收伏笔', tone: openThreads.length ? 'warn' : undefined })),

    h('div', { className: 'fic-columns' },
      h(Column, { title: '待写章节', count: todo.length, onMore: () => go('outline') },
        todo.length === 0
          ? h('p', { className: 'fic-muted' }, '没有待写章节，去建一卷吧。')
          : todo.slice(0, 8).map((chapter) => h('button', {
              key: chapter.id, type: 'button', className: 'fic-line-row', onClick: () => go('outline', 'chapter', chapter.id),
            },
            h('span', { className: 'fic-line-title' }, chapter.title || '未命名章节'),
            h('span', { className: 'fic-line-meta' }, chapter.status || '待写'),
            h('span', { className: 'fic-num fic-line-words' }, chapter.words ? `${chapter.words}` : '—')))),
      h(Column, { title: '待回收伏笔', count: openThreads.length, onMore: () => go('threads') },
        openThreads.length === 0
          ? h('p', { className: 'fic-muted' }, '全部回收了。可以开始埋新的。')
          : openThreads.slice(0, 8).map((thread) => h('button', {
              key: thread.id, type: 'button', className: 'fic-line-row', onClick: () => go('threads'),
            },
            h('span', { className: 'fic-line-title' }, thread.title || '未命名伏笔'),
            h('span', { className: 'fic-line-meta' }, thread.payoffIn ? `回收于 ${thread.payoffIn}` : '未定回收点'))))),

    issues.length > 0 ? h('div', { className: 'fic-checks' },
      h('div', { className: 'fic-checks-head' },
        h('h3', { className: 'fic-section-title' }, '开写前值得补的'),
        h('span', { className: 'fic-muted' }, `${issues.length} 项`)),
      h('div', { className: 'fic-check-grid' }, issues.slice(0, 9).map((issue, index) => h('button', {
        key: `${issue.kind}-${index}`, type: 'button', className: 'fic-check', onClick: () => go(issue.view, issue.entity, issue.id),
      }, h(StatusDot, { tone: issue.tone }, issue.kind), h('span', { className: 'fic-check-label' }, issue.label))))) : null)
}

function StartCard({ step, title, body, action, onClick }) {
  return h('div', { className: 'fic-start-card' },
    h('span', { className: 'fic-start-step fic-serif' }, step),
    h('h3', { className: 'fic-serif' }, title),
    h('p', null, body),
    h(Btn, { tone: 'line', onClick }, action))
}

function StatCell({ value, label, tone }) {
  return h('div', { className: cx('fic-stat', tone && `is-${tone}`) },
    h('b', { className: 'fic-num fic-stat-value' }, value),
    h('span', { className: 'fic-stat-label' }, label))
}

function Column({ title, count, onMore, children }) {
  return h('section', { className: 'fic-column' },
    h('div', { className: 'fic-column-head' },
      h('h3', { className: 'fic-section-title' }, title, h('span', { className: 'fic-count fic-num' }, count)),
      h('button', { type: 'button', className: 'fic-link', onClick: onMore }, '全部')),
    h('div', { className: 'fic-column-body' }, children))
}
