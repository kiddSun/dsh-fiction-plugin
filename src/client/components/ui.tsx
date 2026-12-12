import { Button, Input as ShadcnInput, Textarea } from './shadcn/primitives'
import type { CSSProperties, FocusEventHandler, MouseEventHandler, ReactNode, SVGProps } from 'react'
import { useState } from 'react'
import { ColumnDivider, useColumnWidth } from './column-divider'
import type { Relation } from '../domain/types'
import { cx } from '../domain/novel'

type Change = (value: string) => void
type Option = { value: string; label: string }
interface TextControl<T> {
  value?: string | number | null
  onChange?: Change
  placeholder?: string
  onBlur?: FocusEventHandler<T>
}

export function Icon({ name, size = 16 }: { name: string; size?: number }) {
  const common: SVGProps<SVGSVGElement> = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    'aria-hidden': 'true',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }
  const paths: Record<string, ReactNode> = {
    overview: [
      <rect key="a" x={4} y={4} width={7} height={7} rx={1.2} />,
      <rect key="b" x={13} y={4} width={7} height={7} rx={1.2} />,
      <rect key="c" x={4} y={13} width={7} height={7} rx={1.2} />,
      <rect key="d" x={13} y={13} width={7} height={7} rx={1.2} />,
    ],
    outline: [
      <path key="a" d="M8 6h12M8 12h12M8 18h8" />,
      <circle key="b" cx={4.5} cy={6} r={1} />,
      <circle key="c" cx={4.5} cy={12} r={1} />,
      <circle key="d" cx={4.5} cy={18} r={1} />,
    ],
    characters: [
      <circle key="a" cx={12} cy={8} r={3.4} />,
      <path key="b" d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />,
    ],
    instances: [
      <path key="a" d="M12 3l8 5-8 5-8-5 8-5z" />,
      <path key="b" d="M4 13l8 5 8-5" />,
      <path key="c" d="M4 17.5l8 5 8-5" />,
    ],
    factions: [<path key="a" d="M6 21V4" />, <path key="b" d="M6 5h11l-2 3.5L17 12H6" />],
    threads: [
      <path key="a" d="M3 12h5" strokeDasharray="2 2" />,
      <circle key="b" cx={12} cy={12} r={2.2} />,
      <path key="c" d="M16 12h5" strokeDasharray="2 2" />,
    ],
    world: [
      <path
        key="a"
        d="M4 5.5c2.5-1 5.5-1 8 .5 2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5V5.5z"
      />,
      <path key="b" d="M12 6v13.5" />,
    ],
    settings: [
      <path key="a" d="M3 7h4m5 0h9M3 17h9m5 0h4" />,
      <circle key="b" cx={9.5} cy={7} r={2.5} />,
      <circle key="c" cx={14.5} cy={17} r={2.5} />,
    ],
    method: [
      <circle key="a" cx={12} cy={12} r={8.5} />,
      <path key="b" d="M15.5 8.5l-2.2 5-5 2.2 2.2-5 5-2.2z" />,
    ],
    plus: [<path key="a" d="M12 5v14M5 12h14" />],
    trash: [<path key="a" d="M4 7h16M10 7V5h4v2M6.5 7l.9 13h9.2l.9-13" />],
    up: [<path key="a" d="M12 19V5M6 11l6-6 6 6" />],
    down: [<path key="a" d="M12 5v14M6 13l6 6 6-6" />],
    search: [<circle key="a" cx={11} cy={11} r={6} />, <path key="b" d="M20 20l-4.5-4.5" />],
    refresh: [<path key="a" d="M20 11a8 8 0 10-2.3 5.7" />, <path key="b" d="M20 5v6h-6" />],
    edit: [<path key="a" d="M4 20h4L19 9l-4-4L4 16v4z" />, <path key="b" d="M13.5 6.5l4 4" />],
    doc: [
      <path key="a" d="M6 3.5h8l4 4V20.5H6z" />,
      <path key="b" d="M14 3.5v4h4" />,
      <path key="c" d="M9 12h6M9 15.5h6M9 8.5h2" />,
    ],
    chevron: [<path key="a" d="M7 10l5 5 5-5" />],
    books: [<path key="a" d="M4 5.5h5v14H4zM10.5 4h5v15.5h-5zM17 6.5h3v13h-3z" />],
    download: [<path key="a" d="M12 4v11M7.5 10.5L12 15l4.5-4.5" />, <path key="b" d="M5 19h14" />],
    upload: [<path key="a" d="M12 16V5M7.5 9.5L12 5l4.5 4.5" />, <path key="b" d="M5 19h14" />],
  }
  return <svg {...common}>{paths[name] ?? null}</svg>
}

export function Btn({
  children,
  onClick,
  tone = 'ghost',
  size = 'md',
  icon,
  title,
  disabled,
  active,
}: {
  children?: ReactNode
  onClick?: MouseEventHandler<HTMLButtonElement>
  tone?: 'primary' | 'line' | 'ghost'
  size?: 'sm' | 'md'
  icon?: string
  title?: string
  disabled?: boolean
  active?: boolean
}) {
  return (
    <Button
      variant={tone === 'primary' ? 'default' : tone === 'line' ? 'outline' : 'ghost'}
      size={size === 'sm' ? 'sm' : 'default'}
      className={cx(active && 'is-active')}
      onClick={onClick}
      title={title}
      disabled={disabled}
      aria-pressed={active ? 'true' : undefined}
    >
      {icon ? (
        <span className="fic-btn-icon">
          <Icon name={icon} size={size === 'sm' ? 14 : 15} />
        </span>
      ) : null}
      {children ? <span>{children}</span> : null}
    </Button>
  )
}

export function IconBtn({
  icon,
  onClick,
  title,
  disabled,
  tone,
}: {
  icon: string
  onClick?: MouseEventHandler<HTMLButtonElement>
  title: string
  disabled?: boolean
  tone?: string
}) {
  return (
    <Button
      size="icon"
      variant="ghost"
      className={cx(tone && `is-${tone}`)}
      onClick={onClick}
      title={title}
      disabled={disabled}
      aria-label={title}
    >
      <Icon name={icon} size={15} />
    </Button>
  )
}

export function Field({
  label,
  hint,
  children,
  wide,
  className,
}: {
  label: ReactNode
  hint?: ReactNode
  children: ReactNode
  wide?: boolean
  className?: string
}) {
  return (
    <label className={cx('fic-field', wide && 'is-wide', className)}>
      <span className="fic-field-label">
        {label}
        {hint ? <span className="fic-field-hint">{hint}</span> : null}
      </span>
      {children}
    </label>
  )
}

export function Input({
  value,
  onChange,
  placeholder,
  serif,
  type = 'text',
  onBlur,
  disabled,
}: TextControl<HTMLInputElement> & { serif?: boolean; type?: string; disabled?: boolean }) {
  return (
    <ShadcnInput
      className={cx(serif && 'is-serif')}
      type={type}
      value={value ?? ''}
      placeholder={placeholder}
      disabled={disabled}
      onBlur={onBlur}
      onChange={(event) => onChange?.(event.target.value)}
    />
  )
}

export function Area({
  value,
  onChange,
  placeholder,
  rows = 3,
  onBlur,
  mono,
  writing,
}: TextControl<HTMLTextAreaElement> & {
  rows?: number
  mono?: boolean
  writing?: { field: string; chapter?: string; volume?: string }
}) {
  return (
    <Textarea
      data-writing={writing?.field}
      data-chapter={writing?.chapter}
      data-volume={writing?.volume}
      className={cx(mono && 'is-mono')}
      rows={rows}
      value={value ?? ''}
      placeholder={placeholder}
      onBlur={onBlur}
      onChange={(event) => onChange?.(event.target.value)}
    />
  )
}

export function Select({
  value,
  onChange,
  options,
  placeholder = '未设置',
}: TextControl<HTMLSelectElement> & { options: (string | Option)[] }) {
  return (
    <select className="fic-select" value={value ?? ''} onChange={(event) => onChange?.(event.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((option) => {
        const item = typeof option === 'string' ? { value: option, label: option } : option
        return (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        )
      })}
    </select>
  )
}

export function ComboBox({
  value,
  onChange,
  options,
  placeholder,
  label,
}: {
  value?: string
  onChange: Change
  options: string[]
  placeholder?: string
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const query = String(value ?? '').trim()
  const list = query === '' ? options : options.filter((option) => option.includes(query))

  const choose = (option: string) => {
    onChange(option)
    setOpen(false)
    setActive(-1)
  }

  return (
    <div className={cx('fic-combo', open && 'is-open')}>
      <input
        className="fic-input fic-combo-input"
        value={value ?? ''}
        placeholder={placeholder}
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-label={label}
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(true)
          setActive(-1)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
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
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
      />
      <button
        type="button"
        className="fic-combo-toggle"
        tabIndex={-1}
        aria-label="展开题材选项"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="chevron" size={14} />
      </button>
      {open ? (
        <div className="fic-combo-menu" role="listbox">
          {list.length === 0 ? (
            <div className="fic-combo-empty">{'没有匹配的预设，直接输入就是自定义题材'}</div>
          ) : (
            list.map((option, index) => (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={option === value}
                className={cx(
                  'fic-combo-option',
                  index === active && 'is-active',
                  option === value && 'is-selected',
                )}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(option)}
              >
                {option}
              </button>
            ))
          )}
          {value && !options.includes(value) ? (
            <div className="fic-combo-custom">{`自定义题材：${value}`}</div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function Section({
  title,
  aside,
  children,
  desc,
}: {
  title: ReactNode
  aside?: ReactNode
  children?: ReactNode
  desc?: ReactNode
}) {
  return (
    <section className="fic-section">
      <div className="fic-section-head">
        <h3 className="fic-section-title">{title}</h3>
        {desc ? <p className="fic-section-desc">{desc}</p> : null}
        {aside ? <div className="fic-section-aside">{aside}</div> : null}
      </div>
      {children}
    </section>
  )
}

export function Empty({
  children,
  onAdd,
  addLabel,
}: {
  children: ReactNode
  onAdd?: () => void
  addLabel?: string
}) {
  return (
    <div className="fic-empty">
      <p>{children}</p>
      {onAdd ? (
        <Btn onClick={onAdd} tone="line" icon="plus">
          {addLabel}
        </Btn>
      ) : null}
    </div>
  )
}

export function StatusDot({ tone = 'dim', children }: { tone?: string; children: ReactNode }) {
  return (
    <span className={cx('fic-status', `is-${tone}`)}>
      <i className="fic-status-dot" />
      {children}
    </span>
  )
}

export function statusTone(status = '') {
  if (['完成', '已回收', '已完成', '活跃'].includes(status)) return 'ok'
  if (['写作中', '进行中', '起草', '修订', '在场'].includes(status)) return 'live'
  if (['搁置', '暂离', '已放弃', '蛰伏', '衰落'].includes(status)) return 'dim'
  if (['死亡', '覆灭', '退场'].includes(status)) return 'danger'
  return 'dim'
}

export function Split({
  list,
  children,
  listWidth,
  layoutKey,
  listHead,
}: {
  list: ReactNode
  children: ReactNode
  listWidth: number
  layoutKey: string
  listHead?: ReactNode
}) {
  const column = useColumnWidth(layoutKey, listWidth, 176, 560)
  return (
    <div className="fic-split" style={{ '--fic-list-w': `${column.width}px` } as CSSProperties}>
      <aside className="fic-split-list">
        {listHead}
        {list}
      </aside>
      <ColumnDivider column={column} label="列表宽度" maxFraction={0.5} variant="list" />
      <div className="fic-split-detail">{children}</div>
    </div>
  )
}

export function DetailHead({
  eyebrow,
  title,
  onTitle,
  placeholder,
  actions,
  sub,
}: {
  eyebrow?: ReactNode
  title?: string
  onTitle?: Change
  placeholder?: string
  actions?: ReactNode
  sub?: ReactNode
}) {
  return (
    <div className="fic-detail-head">
      <div className="fic-detail-head-main">
        {eyebrow ? <div className="fic-eyebrow">{eyebrow}</div> : null}
        {onTitle ? (
          <input
            className="fic-title-input"
            value={title ?? ''}
            placeholder={placeholder}
            onChange={(event) => onTitle(event.target.value)}
          />
        ) : (
          <h2 className="fic-title">{title}</h2>
        )}
        {sub ? <div className="fic-detail-sub">{sub}</div> : null}
      </div>
      {actions ? <div className="fic-detail-actions">{actions}</div> : null}
    </div>
  )
}

export function RelationEditor({
  relations,
  onChange,
  targets,
  placeholderKind = '关系',
}: {
  relations?: Relation[]
  onChange: (relations: Relation[]) => void
  targets: { id: string; name?: string; title?: string }[]
  placeholderKind?: string
}) {
  const rows = relations ?? []
  const update = (index: number, fields: Partial<Relation>) => {
    const next = rows.map((row, i) => (i === index ? { ...row, ...fields } : row))
    onChange(next)
  }
  return (
    <div className="fic-relations">
      {rows.length === 0 ? <p className="fic-muted">{'还没有关系记录'}</p> : null}
      {rows.map((row, index) => (
        <div className="fic-relation-row" key={`${row.targetId}-${index}`}>
          <Select
            value={row.targetId}
            placeholder="选择对象"
            options={targets.map((t) => ({ value: t.id, label: t.name || t.title || '未命名' }))}
            onChange={(value) => update(index, { targetId: value })}
          />
          <Input
            value={row.kind}
            placeholder={placeholderKind}
            onChange={(value) => update(index, { kind: value })}
          />
          <Input value={row.note} placeholder="说明" onChange={(value) => update(index, { note: value })} />
          <IconBtn
            icon="trash"
            title="删除关系"
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
          />
        </div>
      ))}
      <Btn
        tone="line"
        size="sm"
        icon="plus"
        onClick={() => onChange([...rows, { targetId: '', kind: '', note: '' }])}
      >
        {'添加关系'}
      </Btn>
    </div>
  )
}

export function ListItem({
  active,
  onClick,
  children,
  meta,
}: {
  active?: boolean
  onClick: () => void
  children: ReactNode
  meta?: string
}) {
  return (
    <button type="button" className={cx('fic-item', active && 'is-active')} onClick={onClick}>
      <span className="fic-item-main">{children}</span>
      {meta ? (
        <span className="fic-item-meta" title={meta}>
          {meta}
        </span>
      ) : null}
    </button>
  )
}

export function SearchBox({
  value,
  onChange,
  placeholder = '搜索',
}: {
  value?: string
  onChange: Change
  placeholder?: string
}) {
  return (
    <div className="fic-search">
      <Icon name="search" size={14} />
      <input
        className="fic-search-input"
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
