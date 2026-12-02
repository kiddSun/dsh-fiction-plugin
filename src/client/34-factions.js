function Factions({ state, update, add, remove, focus }) {
  const [sel, setSel] = useState(() => (focus?.entity === 'faction' ? focus.id : state.factions[0]?.id ?? null))
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (focus?.entity === 'faction') setSel(focus.id)
  }, [focus])

  useEffect(() => {
    if (!itemOf(state, 'faction', sel)) setSel(state.factions[0]?.id ?? null)
  }, [state, sel])

  const faction = itemOf(state, 'faction', sel)
  const leader = faction ? state.characters.find((item) => item.id === faction.leaderId) : null

  const visible = state.factions.filter((item) => !query || `${item.name} ${item.kind} ${item.goal}`.toLowerCase().includes(query.toLowerCase()))

  const create = () => {
    const id = add('faction', { name: '新势力', kind: '', status: '活跃', goal: '', resource: '', rule: '', action: '', relations: [] })
    setSel(id)
  }

  const incoming = faction
    ? state.factions.flatMap((other) => (other.relations ?? [])
        .filter((relation) => relation.targetId === faction.id)
        .map((relation) => ({ from: other, kind: relation.kind, note: relation.note })))
    : []

  return h(Split, {
    listWidth: 268,
    listHead: h('div', { className: 'fic-list-head fic-list-head-col' },
      h('div', { className: 'fic-list-head-row' },
        h('span', { className: 'fic-list-title' }, '势力'),
        h(IconBtn, { icon: 'plus', title: '新建势力', onClick: create })),
      h(SearchBox, { value: query, onChange: setQuery, placeholder: '搜势力名、类型' })),
    list: h('div', { className: 'fic-simple-list' },
      state.factions.length === 0 ? h(Empty, { onAdd: create, addLabel: '新建势力' }, '还没有势力。宗门、世家、商会、朝廷，都算。') : null,
      visible.map((item) => h(ListItem, {
        key: item.id, active: item.id === sel, onClick: () => setSel(item.id),
        meta: item.kind || '',
      },
      h('span', { className: 'fic-item-title' }, item.name || '未命名势力'),
      h('span', { className: 'fic-item-sub' }, h(StatusDot, { tone: statusTone(item.status) }, item.status || '活跃')))))
  },
  faction
    ? h('div', { className: 'fic-detail fic-detail-pad' },
        h(DetailHead, {
          eyebrow: '势力',
          title: faction.name,
          placeholder: '势力名称',
          onTitle: (value) => update('faction', faction.id, { name: value }),
          actions: [h(IconBtn, {
            key: 'del', icon: 'trash', title: '删除势力', tone: 'danger',
            onClick: () => {
              if (window.confirm(`删除「${faction.name || '未命名势力'}」？`)) {
                remove('faction', faction.id)
                setSel(null)
              }
            },
          })],
          sub: h('div', { className: 'fic-detail-sub-row' },
            h(StatusDot, { tone: statusTone(faction.status) }, faction.status || '活跃'),
            h('span', null, faction.kind || '未定类型'),
            leader ? h('span', null, `首领 ${leader.name}`) : h('span', { className: 'fic-faint' }, '未设首领')),
        }),
        h('div', { className: 'fic-form' },
          h(Field, { label: '类型' }, h(Input, { value: faction.kind, placeholder: '宗门 / 世家 / 商会 / 朝廷 / 散修联盟', onChange: (value) => update('faction', faction.id, { kind: value }) })),
          h(Field, { label: '首领' },
            h(Select, {
              value: faction.leaderId, placeholder: '未设',
              options: state.characters.map((item) => ({ value: item.id, label: item.name || '未命名' })),
              onChange: (value) => update('faction', faction.id, { leaderId: value }),
            })),
          h(Field, { label: '状态' },
            h(Select, { value: faction.status, placeholder: '活跃', options: FACTION_STATUS, onChange: (value) => update('faction', faction.id, { status: value }) })),
          h(Field, { label: '资源' }, h(Input, { value: faction.resource, placeholder: '灵石矿脉 / 三艘灵舟 / 一位元婴老祖', onChange: (value) => update('faction', faction.id, { resource: value }) })),

          h(Field, { label: '当前动作', wide: true, hint: '它下一步要干什么，和主角的目标在哪一点交叉' },
            h(Input, { value: faction.action, placeholder: '三个月内拿下落霞谷灵脉，为此正在找一个能过问心阵的外人。', onChange: (value) => update('faction', faction.id, { action: value }) })),
          h(Field, { label: '目标', wide: true, hint: '它这一阶段想要什么——必须是具体动作' },
            h(Area, { rows: 3, value: faction.goal, placeholder: '三个月内拿下落霞谷的灵脉，为此需要一名能过「问心阵」的外人。', onChange: (value) => update('faction', faction.id, { goal: value }) })),
          h(Field, { label: '铁律', wide: true, hint: '它绝不会做的事；写下来，冲突才有边界' },
            h(Area, { rows: 3, value: faction.rule, placeholder: '不杀同门；不向朝廷低头；收人先收把柄。', onChange: (value) => update('faction', faction.id, { rule: value }) })),

          h('div', { className: 'fic-form-wide' },
            h('div', { className: 'fic-subsection' },
              h('div', { className: 'fic-subsection-head' }, h('h4', null, '对外关系')),
              h(RelationEditor, {
                relations: faction.relations ?? [],
                targets: state.factions.filter((item) => item.id !== faction.id),
                placeholderKind: '敌对 / 同盟 / 从属 / 竞争',
                onChange: (rows) => update('faction', faction.id, { relations: rows }),
              }),
              incoming.length > 0 ? h('div', { className: 'fic-incoming' },
                h('div', { className: 'fic-incoming-title' }, '别人怎么看它'),
                incoming.map((relation, index) => h('div', { key: index, className: 'fic-incoming-row' },
                  h('span', null, relation.from.name || '未命名'),
                  h('span', { className: 'fic-faint' }, relation.kind || '未注明'),
                  relation.note ? h('span', { className: 'fic-faint' }, relation.note) : null))) : null)),

          h(Field, { label: '备注', wide: true },
            h(Area, { rows: 3, value: faction.note, onChange: (value) => update('faction', faction.id, { note: value }) }))))
    : h('div', { className: 'fic-detail fic-detail-empty' },
        h('div', null,
          h('p', { className: 'fic-serif fic-empty-line' }, '还没有势力。给它一个目标和一个「绝不做」的底线。'),
          h(Btn, { tone: 'primary', icon: 'plus', onClick: create }, '新建势力'))))
}
