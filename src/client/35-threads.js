function Threads({ state, update, add, remove, focus }) {
  const [sel, setSel] = useState(() => (focus?.entity === 'thread' ? focus.id : state.threads[0]?.id ?? null))
  const [filter, setFilter] = useState('全部')
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (focus?.entity === 'thread') setSel(focus.id)
  }, [focus])

  useEffect(() => {
    if (!itemOf(state, 'thread', sel)) setSel(state.threads[0]?.id ?? null)
  }, [state, sel])

  const thread = itemOf(state, 'thread', sel)
  const filters = ['全部', ...THREAD_STATUS]
  const list = state.threads.filter((item) => {
    if (filter !== '全部' && item.status !== filter) return false
    if (!query) return true
    return `${item.title} ${item.note} ${item.plantedIn} ${item.payoffIn}`.toLowerCase().includes(query.toLowerCase())
  })
  const open = state.threads.filter((item) => item.status === '未回收' || item.status === '进行中')

  const create = () => {
    const id = add('thread', { title: '新伏笔', status: '未回收', plantedIn: '', payoffIn: '', note: '' })
    setSel(id)
  }

  return h(Split, {
    listWidth: 380,
    listHead: h('div', { className: 'fic-list-head fic-list-head-col' },
      h('div', { className: 'fic-list-head-row' },
        h('span', { className: 'fic-list-title' }, '伏笔台账', h('span', { className: 'fic-count fic-num' }, `${open.length} 未回收`)),
        h(IconBtn, { icon: 'plus', title: '新建伏笔', onClick: create })),
      h(SearchBox, { value: query, onChange: setQuery, placeholder: '搜伏笔、备注' }),
      h('div', { className: 'fic-filter-row' }, filters.map((status) => h('button', {
        key: status, type: 'button', className: cx('fic-filter', filter === status && 'is-active'),
        onClick: () => setFilter(status),
      }, status)))),
    list: h('div', { className: 'fic-simple-list' },
      state.threads.length === 0 ? h(Empty, { onAdd: create, addLabel: '记下第一条' }, '还没有伏笔。想到「这里以后要回收」就先记下来。') : null,
      list.map((item) => h('button', {
        key: item.id, type: 'button', className: cx('fic-thread-row', item.id === sel && 'is-active'),
        onClick: () => setSel(item.id),
      },
      h('span', { className: 'fic-thread-title' }, item.title || '未命名伏笔'),
      h('span', { className: 'fic-thread-where fic-faint' }, `${item.plantedIn || '未记埋设'} → ${item.payoffIn || '未定回收'}`),
      h(StatusDot, { tone: item.status === '已回收' ? 'ok' : item.status === '已放弃' ? 'dim' : 'warn' }, item.status || '未回收'))))
  },
  thread
    ? h('div', { className: 'fic-detail fic-detail-pad' },
        h(DetailHead, {
          eyebrow: '伏笔',
          title: thread.title,
          placeholder: '伏笔名称',
          onTitle: (value) => update('thread', thread.id, { title: value }),
          actions: [h(IconBtn, {
            key: 'del', icon: 'trash', title: '删除伏笔', tone: 'danger',
            onClick: () => {
              if (window.confirm(`删除「${thread.title || '未命名伏笔'}」？`)) {
                remove('thread', thread.id)
                setSel(null)
              }
            },
          })],
          sub: h('div', { className: 'fic-detail-sub-row' },
            h(StatusDot, { tone: thread.status === '已回收' ? 'ok' : thread.status === '已放弃' ? 'dim' : 'warn' }, thread.status || '未回收'),
            h('span', null, `埋设于 ${thread.plantedIn || '—'}`),
            h('span', null, `回收于 ${thread.payoffIn || '—'}`)),
        }),
        h('div', { className: 'fic-form' },
          h(Field, { label: '状态' },
            h(Select, { value: thread.status, placeholder: '未回收', options: THREAD_STATUS, onChange: (value) => update('thread', thread.id, { status: value }) })),
          h(Field, { label: '埋设于' }, h(Input, { value: thread.plantedIn, placeholder: '第 03 章 · 老乞丐多看了他一眼', onChange: (value) => update('thread', thread.id, { plantedIn: value }) })),
          h(Field, { label: '回收于' }, h(Input, { value: thread.payoffIn, placeholder: '第 27 章 · 老乞丐就是初代宗主', onChange: (value) => update('thread', thread.id, { payoffIn: value }) })),
          h(Field, { label: '备注', wide: true, hint: '埋了什么、读者该记住什么、回收时怎么翻' },
            h(Area, { rows: 6, value: thread.note, onChange: (value) => update('thread', thread.id, { note: value }) }))),
        h('div', { className: 'fic-tip' },
          h('strong', null, '一条好伏笔的检查'),
          h('p', null, '埋的时候不起眼，回收的时候有代价；读者能回头找到它，但第一次读时不会注意。')))
    : h('div', { className: 'fic-detail fic-detail-empty' },
        h('div', null,
          h('p', { className: 'fic-serif fic-empty-line' }, '还没有伏笔。写下一条「以后再解释」的细节。'),
          h(Btn, { tone: 'primary', icon: 'plus', onClick: create }, '新建伏笔'))))
}
