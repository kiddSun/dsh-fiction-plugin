function Instances({ state, update, add, remove, focus }) {
  const [sel, setSel] = useState(() => (focus?.entity === 'instance' ? focus.id : state.instances[0]?.id ?? null))
  const [filter, setFilter] = useState('全部')
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (focus?.entity === 'instance') setSel(focus.id)
  }, [focus])

  useEffect(() => {
    if (!itemOf(state, 'instance', sel)) setSel(state.instances[0]?.id ?? null)
  }, [state, sel])

  const instance = itemOf(state, 'instance', sel)
  const statuses = ['全部', ...INSTANCE_STATUS]
  const list = state.instances.filter((item) => {
    if (filter !== '全部' && item.status !== filter) return false
    if (!query) return true
    return `${item.title} ${item.kind} ${item.level} ${item.summary}`.toLowerCase().includes(query.toLowerCase())
  })

  const create = () => {
    const id = add('instance', {
      title: '新副本', kind: '秘境', status: '构思', level: '', rules: '', goals: '', obstacles: '',
      cost: '', rewards: '', involved: [], span: '', entry: '', summary: '',
    })
    setSel(id)
  }

  const toggleInvolved = (characterId) => {
    const current = instance?.involved ?? []
    const next = current.includes(characterId) ? current.filter((id) => id !== characterId) : [...current, characterId]
    update('instance', instance.id, { involved: next })
  }

  return h(Split, {
    listWidth: 300,
    listHead: h('div', { className: 'fic-list-head fic-list-head-col' },
      h('div', { className: 'fic-list-head-row' },
        h('span', { className: 'fic-list-title' }, '副本'),
        h(IconBtn, { icon: 'plus', title: '新建副本', onClick: create })),
      h(SearchBox, { value: query, onChange: setQuery, placeholder: '搜副本名、类型' }),
      h('div', { className: 'fic-filter-row' }, statuses.map((status) => h('button', {
        key: status, type: 'button', className: cx('fic-filter', filter === status && 'is-active'),
        onClick: () => setFilter(status),
      }, status)))),
    list: h('div', { className: 'fic-simple-list' },
      state.instances.length === 0 ? h(Empty, { onAdd: create, addLabel: '新建副本' }, '还没有副本。秘境、试炼、任务，都算。') : null,
      list.map((item) => h(ListItem, {
        key: item.id, active: item.id === sel, onClick: () => setSel(item.id),
        meta: item.span || '',
      },
      h('span', { className: 'fic-item-title' }, item.title || '未命名副本'),
      h('span', { className: 'fic-item-sub' },
        [item.kind, item.level].filter(Boolean).join(' · ') || '未定类型',
        h('span', { className: 'fic-item-dot' }),
        item.status || '构思'))))
  },
  instance
    ? h('div', { className: 'fic-detail fic-detail-pad' },
        h(DetailHead, {
          eyebrow: '副本',
          title: instance.title,
          placeholder: '副本名称',
          onTitle: (value) => update('instance', instance.id, { title: value }),
          actions: [h(IconBtn, {
            key: 'del', icon: 'trash', title: '删除副本', tone: 'danger',
            onClick: () => {
              if (window.confirm(`删除「${instance.title || '未命名副本'}」？`)) {
                remove('instance', instance.id)
                setSel(null)
              }
            },
          })],
          sub: h('div', { className: 'fic-detail-sub-row' },
            h(StatusDot, { tone: statusTone(instance.status) }, instance.status || '构思'),
            instance.kind ? h('span', null, instance.kind) : null,
            instance.level ? h('span', null, instance.level) : null,
            instance.span ? h('span', null, instance.span) : null),
        }),
        h('div', { className: 'fic-form' },
          h(Field, { label: '类型' }, h(Input, { value: instance.kind, placeholder: '秘境 / 试炼 / 任务 / 单元剧', onChange: (value) => update('instance', instance.id, { kind: value }) })),
          h(Field, { label: '难度' }, h(Input, { value: instance.level, placeholder: '例如：筑基可入，金丹必死', onChange: (value) => update('instance', instance.id, { level: value }) })),
          h(Field, { label: '所属卷' },
            h(Select, {
              value: instance.volumeId, placeholder: '未归卷',
              options: state.volumes.map((volume) => ({ value: volume.id, label: volume.title || '未命名卷' })),
              onChange: (value) => update('instance', instance.id, { volumeId: value }),
            })),
          h(Field, { label: '状态' },
            h(Select, { value: instance.status, placeholder: '构思', options: INSTANCE_STATUS, onChange: (value) => update('instance', instance.id, { status: value }) })),
          h(Field, { label: '章节跨度' }, h(Input, { value: instance.span, placeholder: '例如：12–18 章', onChange: (value) => update('instance', instance.id, { span: value }) })),

          h(Field, { label: '进入条件', wide: true, hint: '谁、凭什么、什么时候能进去' },
            h(Input, { value: instance.entry, placeholder: '持血玉令者，月圆之夜可入；一次最多三人。', onChange: (value) => update('instance', instance.id, { entry: value }) })),
          h(Field, { label: '规则', wide: true, hint: '一进入就生效、不能违反的规则；这是副本的灵魂' },
            h(Area, { rows: 4, value: instance.rules, placeholder: '1. 入内者修为压制到炼气期\n2. 每杀一人，出口少一个\n3. 子时之前必须离开，否则留下一样东西', onChange: (value) => update('instance', instance.id, { rules: value }) })),
          h(Field, { label: '关卡', wide: true, hint: '三到五道递进难题，每道消耗一种资源（时间 / 信任 / 底牌）' },
            h(Area, { rows: 4, value: instance.stages, placeholder: '一、破阵：要一滴血\n二、选人：只能带一个出去\n三、问心：说出你最怕的事', onChange: (value) => update('instance', instance.id, { stages: value }) })),

          h(Field, { label: '目标', hint: '这一趟要拿到什么' },
            h(Area, { rows: 3, value: instance.goals, placeholder: '取得秘境中心的「续命灯」', onChange: (value) => update('instance', instance.id, { goals: value }) })),
          h(Field, { label: '阻碍', hint: '谁或什么在阻止' },
            h(Area, { rows: 3, value: instance.obstacles, placeholder: '守灯的老者；同行的另一位试炼者；规则本身', onChange: (value) => update('instance', instance.id, { obstacles: value }) })),
          h(Field, { label: '代价', hint: '赢了也要付的东西' },
            h(Area, { rows: 3, value: instance.cost, placeholder: '每用一次灯，自己少活一年', onChange: (value) => update('instance', instance.id, { cost: value }) })),

          h(Field, { label: '收获', hint: '实物、情报、人情，三选一' },
            h(Area, { rows: 3, value: instance.rewards, placeholder: '续命灯 + 老者的一句提醒 + 一位同伴的信任', onChange: (value) => update('instance', instance.id, { rewards: value }) })),
          h(Field, { label: '对主线的改变', hint: '没有改变，就删掉这个副本' },
            h(Area, { rows: 3, value: instance.summary, placeholder: '主角第一次杀人；暴露了他能看见规则的能力；长老开始注意他。', onChange: (value) => update('instance', instance.id, { summary: value }) })),

          h('div', { className: 'fic-form-wide' },
            h('div', { className: 'fic-subsection' },
              h('div', { className: 'fic-subsection-head' },
                h('h4', null, '涉及人物'),
                h('span', { className: 'fic-muted' }, `${(instance.involved ?? []).length} 人`)),
              state.characters.length === 0
                ? h('p', { className: 'fic-muted' }, '还没有人物。')
                : h('div', { className: 'fic-picker' }, state.characters.map((character) => h('button', {
                    key: character.id, type: 'button',
                    className: cx('fic-pick', (instance.involved ?? []).includes(character.id) && 'is-on'),
                    onClick: () => toggleInvolved(character.id),
                  }, character.name || '未命名', h('span', { className: 'fic-pick-role' }, character.role || '')))))))) 

    : h('div', { className: 'fic-detail fic-detail-empty' },
        h('div', null,
          h('p', { className: 'fic-serif fic-empty-line' }, '还没有副本。先想一个「规则」，再想谁必须进去。'),
          h(Btn, { tone: 'primary', icon: 'plus', onClick: create }, '新建副本'))))
}
