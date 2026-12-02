function Icon({ name, size = 16 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const paths = {
    overview: [h('rect', { key: 'a', x: 4, y: 4, width: 7, height: 7, rx: 1.2 }), h('rect', { key: 'b', x: 13, y: 4, width: 7, height: 7, rx: 1.2 }), h('rect', { key: 'c', x: 4, y: 13, width: 7, height: 7, rx: 1.2 }), h('rect', { key: 'd', x: 13, y: 13, width: 7, height: 7, rx: 1.2 })],
    outline: [h('path', { key: 'a', d: 'M8 6h12M8 12h12M8 18h8' }), h('circle', { key: 'b', cx: 4.5, cy: 6, r: 1 }), h('circle', { key: 'c', cx: 4.5, cy: 12, r: 1 }), h('circle', { key: 'd', cx: 4.5, cy: 18, r: 1 })],
    characters: [h('circle', { key: 'a', cx: 12, cy: 8, r: 3.4 }), h('path', { key: 'b', d: 'M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6' })],
    instances: [h('path', { key: 'a', d: 'M12 3l8 5-8 5-8-5 8-5z' }), h('path', { key: 'b', d: 'M4 13l8 5 8-5' }), h('path', { key: 'c', d: 'M4 17.5l8 5 8-5' })],
    factions: [h('path', { key: 'a', d: 'M6 21V4' }), h('path', { key: 'b', d: 'M6 5h11l-2 3.5L17 12H6' })],
    threads: [h('path', { key: 'a', d: 'M3 12h5', strokeDasharray: '2 2' }), h('circle', { key: 'b', cx: 12, cy: 12, r: 2.2 }), h('path', { key: 'c', d: 'M16 12h5', strokeDasharray: '2 2' })],
    world: [h('path', { key: 'a', d: 'M4 5.5c2.5-1 5.5-1 8 .5 2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5V5.5z' }), h('path', { key: 'b', d: 'M12 6v13.5' })],
    method: [h('circle', { key: 'a', cx: 12, cy: 12, r: 8.5 }), h('path', { key: 'b', d: 'M15.5 8.5l-2.2 5-5 2.2 2.2-5 5-2.2z' })],
    plus: [h('path', { key: 'a', d: 'M12 5v14M5 12h14' })],
    trash: [h('path', { key: 'a', d: 'M4 7h16M10 7V5h4v2M6.5 7l.9 13h9.2l.9-13' })],
    up: [h('path', { key: 'a', d: 'M12 19V5M6 11l6-6 6 6' })],
    down: [h('path', { key: 'a', d: 'M12 5v14M6 13l6 6 6-6' })],
    search: [h('circle', { key: 'a', cx: 11, cy: 11, r: 6 }), h('path', { key: 'b', d: 'M20 20l-4.5-4.5' })],
    refresh: [h('path', { key: 'a', d: 'M20 11a8 8 0 10-2.3 5.7' }), h('path', { key: 'b', d: 'M20 5v6h-6' })],
    edit: [h('path', { key: 'a', d: 'M4 20h4L19 9l-4-4L4 16v4z' }), h('path', { key: 'b', d: 'M13.5 6.5l4 4' })],
    doc: [h('path', { key: 'a', d: 'M6 3.5h8l4 4V20.5H6z' }), h('path', { key: 'b', d: 'M14 3.5v4h4' }), h('path', { key: 'c', d: 'M9 12h6M9 15.5h6M9 8.5h2' })],
    chevron: [h('path', { key: 'a', d: 'M7 10l5 5 5-5' })],
    books: [h('path', { key: 'a', d: 'M4 5.5h5v14H4zM10.5 4h5v15.5h-5zM17 6.5h3v13h-3z' })],
    download: [h('path', { key: 'a', d: 'M12 4v11M7.5 10.5L12 15l4.5-4.5' }), h('path', { key: 'b', d: 'M5 19h14' })],
    upload: [h('path', { key: 'a', d: 'M12 16V5M7.5 9.5L12 5l4.5 4.5' }), h('path', { key: 'b', d: 'M5 19h14' })],
  }
  return h('svg', common, paths[name] ?? null)
}

function Btn({ children, onClick, tone = 'ghost', size = 'md', icon, title, disabled, active }) {
  return h('button', {
    type: 'button', className: cx('fic-btn', `fic-btn-${tone}`, `fic-btn-${size}`, active && 'is-active'),
    onClick, title, disabled, 'aria-pressed': active ? 'true' : undefined,
  }, icon ? h('span', { className: 'fic-btn-icon' }, h(Icon, { name: icon, size: size === 'sm' ? 14 : 15 })) : null, children ? h('span', null, children) : null)
}

function IconBtn({ icon, onClick, title, disabled, tone }) {
  return h('button', { type: 'button', className: cx('fic-iconbtn', tone && `is-${tone}`), onClick, title, disabled, 'aria-label': title },
    h(Icon, { name: icon, size: 15 }))
}

function Field({ label, hint, children, wide, className }) {
  return h('label', { className: cx('fic-field', wide && 'is-wide', className) },
    h('span', { className: 'fic-field-label' }, label, hint ? h('span', { className: 'fic-field-hint' }, hint) : null),
    children)
}

function Input({ value, onChange, placeholder, serif, type = 'text', onBlur, disabled }) {
  return h('input', {
    className: cx('fic-input', serif && 'is-serif'), type, value: value ?? '', placeholder,
    disabled, onBlur, onChange: (event) => onChange?.(event.target.value),
  })
}

function Area({ value, onChange, placeholder, rows = 3, onBlur, mono }) {
  return h('textarea', {
    className: cx('fic-area', mono && 'is-mono'), rows, value: value ?? '', placeholder, onBlur,
    onChange: (event) => onChange?.(event.target.value),
  })
}

function Select({ value, onChange, options, placeholder = '未设置' }) {
  return h('select', { className: 'fic-select', value: value ?? '', onChange: (event) => onChange?.(event.target.value) },
    h('option', { value: '' }, placeholder),
    options.map((option) => {
      const item = typeof option === 'string' ? { value: option, label: option } : option
      return h('option', { key: item.value, value: item.value }, item.label)
    }))
}


function ComboBox({ value, onChange, options, placeholder, label }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const query = String(value ?? '').trim()
  const list = query === '' ? options : options.filter((option) => option.includes(query))

  const choose = (option) => {
    onChange(option)
    setOpen(false)
    setActive(-1)
  }

  return h('div', { className: cx('fic-combo', open && 'is-open') },
    h('input', {
      className: 'fic-input fic-combo-input',
      value: value ?? '',
      placeholder,
      role: 'combobox',
      'aria-expanded': open,
      'aria-autocomplete': 'list',
      'aria-label': label,
      onChange: (event) => { onChange(event.target.value); setOpen(true); setActive(-1) },
      onFocus: () => setOpen(true),
      onKeyDown: (event) => {
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          setOpen(true)
          setActive((index) => Math.min(list.length - 1, index + 1))
        } else if (event.key === 'ArrowUp') {
          event.preventDefault()
          setActive((index) => Math.max(0, index - 1))
        } else if (event.key === 'Enter' && open && active >= 0 && list[active]) {
          event.preventDefault()
          choose(list[active])
        } else if (event.key === 'Escape') {
          setOpen(false)
        }
      },
      onBlur: () => setTimeout(() => setOpen(false), 120),
    }),
    h('button', {
      type: 'button', className: 'fic-combo-toggle', tabIndex: -1, 'aria-label': '展开题材选项',
      onMouseDown: (event) => event.preventDefault(),
      onClick: () => setOpen((current) => !current),
    }, h(Icon, { name: 'chevron', size: 14 })),
    open ? h('div', { className: 'fic-combo-menu', role: 'listbox' },
      list.length === 0
        ? h('div', { className: 'fic-combo-empty' }, '没有匹配的预设，直接输入就是自定义题材')
        : list.map((option, index) => h('button', {
            key: option, type: 'button', role: 'option',
            'aria-selected': option === value,
            className: cx('fic-combo-option', index === active && 'is-active', option === value && 'is-selected'),
            onMouseDown: (event) => event.preventDefault(),
            onMouseEnter: () => setActive(index),
            onClick: () => choose(option),
          }, option)),
      value && !options.includes(value)
        ? h('div', { className: 'fic-combo-custom' }, `自定义题材：${value}`)
        : null) : null)
}

function Section({ title, aside, children, desc }) {
  return h('section', { className: 'fic-section' },
    h('div', { className: 'fic-section-head' },
      h('h3', { className: 'fic-section-title' }, title),
      desc ? h('p', { className: 'fic-section-desc' }, desc) : null,
      aside ? h('div', { className: 'fic-section-aside' }, aside) : null),
    children)
}

function Empty({ children, onAdd, addLabel }) {
  return h('div', { className: 'fic-empty' },
    h('p', null, children),
    onAdd ? h(Btn, { onClick: onAdd, tone: 'line', icon: 'plus' }, addLabel) : null)
}

function StatusDot({ tone = 'dim', children }) {
  return h('span', { className: cx('fic-status', `is-${tone}`) }, h('i', { className: 'fic-status-dot' }), children)
}

function statusTone(status) {
  if (['完成', '已回收', '已完成', '活跃'].includes(status)) return 'ok'
  if (['写作中', '进行中', '起草', '修订', '在场'].includes(status)) return 'live'
  if (['搁置', '暂离', '已放弃', '蛰伏', '衰落'].includes(status)) return 'dim'
  if (['死亡', '覆灭', '退场'].includes(status)) return 'danger'
  return 'dim'
}

function Split({ list, children, listWidth = 272, listHead }) {
  return h('div', { className: 'fic-split', style: { '--fic-list-w': `${listWidth}px` } },
    h('aside', { className: 'fic-split-list' }, listHead, list),
    h('div', { className: 'fic-split-detail' }, children))
}

function DetailHead({ eyebrow, title, onTitle, placeholder, actions, sub }) {
  return h('div', { className: 'fic-detail-head' },
    h('div', { className: 'fic-detail-head-main' },
      eyebrow ? h('div', { className: 'fic-eyebrow' }, eyebrow) : null,
      onTitle
        ? h('input', { className: 'fic-title-input', value: title ?? '', placeholder, onChange: (event) => onTitle(event.target.value) })
        : h('h2', { className: 'fic-title' }, title),
      sub ? h('div', { className: 'fic-detail-sub' }, sub) : null),
    actions ? h('div', { className: 'fic-detail-actions' }, actions) : null)
}

function RelationEditor({ relations, onChange, targets, placeholderKind = '关系' }) {
  const rows = relations ?? []
  const update = (index, fields) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...fields } : row))
    onChange(next)
  }
  return h('div', { className: 'fic-relations' },
    rows.length === 0 ? h('p', { className: 'fic-muted' }, '还没有关系记录') : null,
    rows.map((row, index) => h('div', { className: 'fic-relation-row', key: `${row.targetId}-${index}` },
      h(Select, {
        value: row.targetId, placeholder: '选择对象',
        options: targets.map((t) => ({ value: t.id, label: t.name || t.title || '未命名' })),
        onChange: (value) => update(index, { targetId: value }),
      }),
      h(Input, { value: row.kind, placeholder: placeholderKind, onChange: (value) => update(index, { kind: value }) }),
      h(Input, { value: row.note, placeholder: '说明', onChange: (value) => update(index, { note: value }) }),
      h(IconBtn, { icon: 'trash', title: '删除关系', onClick: () => onChange(rows.filter((_, i) => i !== index)) }))),
    h(Btn, { tone: 'line', size: 'sm', icon: 'plus', onClick: () => onChange([...rows, { targetId: '', kind: '', note: '' }]) }, '添加关系'))
}

function ListItem({ active, onClick, children, meta }) {
  return h('button', { type: 'button', className: cx('fic-item', active && 'is-active'), onClick },
    h('span', { className: 'fic-item-main' }, children),
    meta ? h('span', { className: 'fic-item-meta' }, meta) : null)
}

function SearchBox({ value, onChange, placeholder = '搜索' }) {
  return h('div', { className: 'fic-search' },
    h(Icon, { name: 'search', size: 14 }),
    h('input', { className: 'fic-search-input', value: value ?? '', placeholder, onChange: (event) => onChange(event.target.value) }))
}
