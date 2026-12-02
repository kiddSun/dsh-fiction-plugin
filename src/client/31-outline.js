function Outline({ state, update, add, remove, move, focus }) {
  const { byVolume, loose } = chapterGroups(state)
  const [sel, setSel] = useState(() => {
    if (focus?.id && (focus.entity === 'volume' || focus.entity === 'chapter')) return { type: focus.entity, id: focus.id }
    const first = state.volumes[0]
    return first ? { type: 'volume', id: first.id } : null
  })

  useEffect(() => {
    if (focus?.entity === 'volume' || focus?.entity === 'chapter') setSel({ type: focus.entity, id: focus.id })
  }, [focus])

  const selectedVolume = sel?.type === 'volume' ? itemOf(state, 'volume', sel.id) : null
  const selectedChapter = sel?.type === 'chapter' ? itemOf(state, 'chapter', sel.id) : null

  const createVolume = () => {
    const id = add('volume', { title: '新的一卷', status: '构思', summary: '' })
    setSel({ type: 'volume', id })
  }

  const createChapter = (volumeId) => {
    const id = add('chapter', { volumeId: volumeId ?? '', title: '新章节', status: '待写', words: 0, summary: '', beats: '', hook: '' })
    setSel({ type: 'chapter', id })
  }

  const chapterRow = (chapter, index) => h('button', {
    key: chapter.id, type: 'button',
    className: cx('fic-chapter-row', sel?.type === 'chapter' && sel.id === chapter.id && 'is-active'),
    onClick: () => setSel({ type: 'chapter', id: chapter.id }),
  },
  h('span', { className: 'fic-chapter-index fic-num' }, String(index + 1).padStart(2, '0')),
  h('span', { className: 'fic-chapter-title' }, chapter.title || '未命名章节'),
  h('span', { className: 'fic-chapter-status' }, h(StatusDot, { tone: statusTone(chapter.status) }, chapter.status || '待写')),
  h('span', { className: 'fic-chapter-words fic-num' }, chapter.words ? nfmt(chapter.words) : '—'))

  return h(Split, {
    listWidth: 300,
    listHead: h('div', { className: 'fic-list-head' },
      h('span', { className: 'fic-list-title' }, '目录'),
      h(IconBtn, { icon: 'plus', title: '新建卷', onClick: createVolume })),
    list: h('div', { className: 'fic-outline-list' },
      state.volumes.length === 0 && loose.length === 0 ? h(Empty, { onAdd: createVolume, addLabel: '新建第一卷' }, '还没有卷和章节。') : null,
      state.volumes.map((volume, volumeIndex) => {
        const chapters = byVolume.get(volume.id) ?? []
        const active = sel?.type === 'volume' && sel.id === volume.id
        return h('div', { className: 'fic-volume-block', key: volume.id },
          h('button', {
            type: 'button', className: cx('fic-volume-row', active && 'is-active'),
            onClick: () => setSel({ type: 'volume', id: volume.id }),
          },
          h('span', { className: 'fic-volume-index fic-num' }, `卷 ${volumeIndex + 1}`),
          h('span', { className: 'fic-volume-title' }, volume.title || '未命名卷'),
          h('span', { className: 'fic-volume-count fic-num' }, chapters.length)),
          chapters.map(chapterRow),
          h('button', { type: 'button', className: 'fic-add-inline', onClick: () => createChapter(volume.id) }, '+ 本章节'))
      }),
      loose.length > 0 ? h('div', { className: 'fic-volume-block' },
        h('div', { className: 'fic-volume-row is-ghost' }, h('span', { className: 'fic-volume-index' }, '未归卷')),
        loose.map(chapterRow)) : null)
  },
  selectedChapter
    ? h('div', { className: 'fic-detail fic-detail-pad' },
        h(DetailHead, {
          eyebrow: '章节',
          title: selectedChapter.title,
          placeholder: '章节标题',
          onTitle: (value) => update('chapter', selectedChapter.id, { title: value }),
          actions: [
            h(IconBtn, { key: 'up', icon: 'up', title: '上移', onClick: () => move('chapter', selectedChapter.id, -1) }),
            h(IconBtn, { key: 'down', icon: 'down', title: '下移', onClick: () => move('chapter', selectedChapter.id, 1) }),
            h(IconBtn, { key: 'del', icon: 'trash', title: '删除章节', tone: 'danger', onClick: () => {
              if (window.confirm(`删除「${selectedChapter.title || '未命名章节'}」？`)) {
                remove('chapter', selectedChapter.id)
                setSel(null)
              }
            } }),
          ],
          sub: h('div', { className: 'fic-detail-sub-row' },
            h(StatusDot, { tone: statusTone(selectedChapter.status) }, selectedChapter.status || '待写'),
            h('span', null, selectedChapter.pov ? `视角 ${selectedChapter.pov}` : '未定视角'),
            h('span', null, selectedChapter.words ? `${nfmt(selectedChapter.words)} 字` : '未记字数')),
        }),
        h('div', { className: 'fic-form' },
          h(Field, { label: '所属卷' },
            h(Select, {
              value: selectedChapter.volumeId,
              placeholder: '未归卷',
              options: state.volumes.map((volume) => ({ value: volume.id, label: volume.title || '未命名卷' })),
              onChange: (value) => update('chapter', selectedChapter.id, { volumeId: value }),
            })),
          h(Field, { label: '视角' }, h(Input, { value: selectedChapter.pov, placeholder: '谁的眼睛看这一章', onChange: (value) => update('chapter', selectedChapter.id, { pov: value }) })),
          h(Field, { label: '状态' },
            h(Select, { value: selectedChapter.status, placeholder: '待写', options: CHAPTER_STATUS, onChange: (value) => update('chapter', selectedChapter.id, { status: value }) })),
          h(Field, { label: '字数' }, h(Input, { type: 'number', value: selectedChapter.words, onChange: (value) => update('chapter', selectedChapter.id, { words: Number(value) || 0 }) })),

          h(Field, { label: '本章梗概', wide: true, hint: '发生了什么，谁改变了什么' },
            h(Area, { rows: 4, value: selectedChapter.summary, placeholder: '三到五句话说清这一章的事件与结果。', onChange: (value) => update('chapter', selectedChapter.id, { summary: value }) })),
          h(Field, { label: '场景节拍', wide: true, hint: '一行一拍：目标 → 冲突 → 转折' },
            h(Area, { rows: 6, value: selectedChapter.beats, placeholder: '1. 主角进入坊市，想换灵石\n2. 摊主认出他的剑，冲突起\n3. 有人替他解围，但索要一个人情', onChange: (value) => update('chapter', selectedChapter.id, { beats: value }) })),
          h(Field, { label: '章末钩子', wide: true, hint: '读者翻页的理由' },
            h(Area, { rows: 3, value: selectedChapter.hook, placeholder: '这一章最后一句留下的问题、危机或反常。', onChange: (value) => update('chapter', selectedChapter.id, { hook: value }) }))))
    : selectedVolume
      ? h('div', { className: 'fic-detail fic-detail-pad' },
          h(DetailHead, {
            eyebrow: '卷',
            title: selectedVolume.title,
            placeholder: '卷名',
            onTitle: (value) => update('volume', selectedVolume.id, { title: value }),
            actions: [
              h(IconBtn, { key: 'up', icon: 'up', title: '上移', onClick: () => move('volume', selectedVolume.id, -1) }),
              h(IconBtn, { key: 'down', icon: 'down', title: '下移', onClick: () => move('volume', selectedVolume.id, 1) }),
              h(IconBtn, { key: 'del', icon: 'trash', title: '删除卷', tone: 'danger', onClick: () => {
                if (window.confirm(`删除「${selectedVolume.title || '未命名卷'}」？其中的章节会变成未归卷。`)) {
                  remove('volume', selectedVolume.id)
                  setSel(null)
                }
              } }),
            ],
            sub: h('div', { className: 'fic-detail-sub-row' },
              h(StatusDot, { tone: statusTone(selectedVolume.status) }, selectedVolume.status || '构思'),
              h('span', null, `${(byVolume.get(selectedVolume.id) ?? []).length} 章`)),
          }),
          h('div', { className: 'fic-form' },
            h(Field, { label: '阶段状态' },
              h(Select, { value: selectedVolume.status, placeholder: '构思', options: VOLUME_STATUS, onChange: (value) => update('volume', selectedVolume.id, { status: value }) })),
            h(Field, { label: '本卷主题', hint: '这一卷要证明什么' }, h(Input, { value: selectedVolume.theme, placeholder: '例如：靠借来的力量赢一次，就要还一次', onChange: (value) => update('volume', selectedVolume.id, { theme: value }) })),
            h(Field, { label: '本卷梗概', wide: true, hint: '目标 → 阻碍 → 转折 → 代价 → 下一卷的钩子' },
              h(Area, { rows: 8, value: selectedVolume.summary, placeholder: '卷一：主角为救妹妹进入宗门，目标是拿到内门资格；阻碍是灵根被验为废；转折是发现长老需要一个「废人」去试一处秘境；代价是签下生死契。', onChange: (value) => update('volume', selectedVolume.id, { summary: value }) }))),
          h('div', { className: 'fic-subsection' },
            h('div', { className: 'fic-subsection-head' },
              h('h4', null, '本卷章节'),
              h(Btn, { tone: 'line', size: 'sm', icon: 'plus', onClick: () => createChapter(selectedVolume.id) }, '添加章节')),
            (byVolume.get(selectedVolume.id) ?? []).length === 0
              ? h('p', { className: 'fic-muted' }, '这一卷还没有章节。')
              : h('div', { className: 'fic-chapter-list' }, (byVolume.get(selectedVolume.id) ?? []).map((chapter, index) => h('button', {
                  key: chapter.id, type: 'button', className: 'fic-line-row', onClick: () => setSel({ type: 'chapter', id: chapter.id }),
                },
                h('span', { className: 'fic-num fic-line-index' }, String(index + 1).padStart(2, '0')),
                h('span', { className: 'fic-line-title' }, chapter.title || '未命名章节'),
                h('span', { className: 'fic-line-meta' }, chapter.status || '待写'),
                h('span', { className: 'fic-num fic-line-words' }, chapter.words ? nfmt(chapter.words) : '—'))))))
      : h('div', { className: 'fic-detail fic-detail-empty' },
          h('div', null,
            h('p', { className: 'fic-serif fic-empty-line' }, '左边选一卷或一章，开始拆骨架。'),
            h(Btn, { tone: 'primary', icon: 'plus', onClick: createVolume }, '新建一卷'))))
}
