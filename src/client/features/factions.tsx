import { useState, useEffect } from 'react'
import type { EditorProps } from '../domain/types'
import { FACTION_STATUS, itemOf } from '../domain/novel'
import { confirmDelete } from '../host/api'
import {
  Btn,
  IconBtn,
  Field,
  Input,
  Area,
  Select,
  Empty,
  StatusDot,
  statusTone,
  Split,
  DetailHead,
  RelationEditor,
  ListItem,
  SearchBox,
} from '../components/ui'

export function Factions({
  state,
  update,
  add,
  remove,
  focus,
}: Pick<EditorProps, 'state' | 'update' | 'add' | 'remove' | 'focus'>) {
  const [sel, setSel] = useState<string | null>(() =>
    focus?.entity === 'faction' ? focus.id : (state.factions[0]?.id ?? null),
  )
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (focus?.entity === 'faction') setSel(focus.id)
  }, [focus])

  useEffect(() => {
    if (!itemOf(state, 'faction', sel)) setSel(state.factions[0]?.id ?? null)
  }, [state, sel])

  const faction = itemOf(state, 'faction', sel)
  const leader = faction ? state.characters.find((item) => item.id === faction.leaderId) : null

  const visible = state.factions.filter(
    (item) => !query || `${item.name} ${item.kind} ${item.goal}`.toLowerCase().includes(query.toLowerCase()),
  )

  const create = () => {
    const id = add('faction', {
      name: '新势力',
      kind: '',
      status: '活跃',
      goal: '',
      resource: '',
      rule: '',
      action: '',
      relations: [],
    })
    setSel(id)
  }

  const incoming = faction
    ? state.factions.flatMap((other) =>
        (other.relations ?? [])
          .filter((relation) => relation.targetId === faction.id)
          .map((relation) => ({ from: other, kind: relation.kind, note: relation.note })),
      )
    : []

  return (
    <Split
      layoutKey="factions"
      listWidth={268}
      listHead={
        <div className="fic-list-head fic-list-head-col">
          <div className="fic-list-head-row">
            <span className="fic-list-title">{'势力'}</span>
            <IconBtn icon="plus" title="新建势力" onClick={create} />
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="搜势力名、类型" />
        </div>
      }
      list={
        <div className="fic-simple-list">
          {state.factions.length === 0 ? (
            <Empty onAdd={create} addLabel="新建势力">
              {'还没有势力。宗门、世家、商会、朝廷，都算。'}
            </Empty>
          ) : null}
          {visible.map((item) => (
            <ListItem
              key={item.id}
              active={item.id === sel}
              onClick={() => setSel(item.id)}
              meta={item.kind || ''}
            >
              <span className="fic-item-title">{item.name || '未命名势力'}</span>
              <span className="fic-item-sub">
                <StatusDot tone={statusTone(item.status)}>{item.status || '活跃'}</StatusDot>
              </span>
            </ListItem>
          ))}
        </div>
      }
    >
      {faction ? (
        <div className="fic-detail fic-detail-pad">
          <DetailHead
            eyebrow="势力"
            title={faction.name}
            placeholder="势力名称"
            onTitle={(value) => update('faction', faction.id, { name: value })}
            actions={[
              <IconBtn
                key="del"
                icon="trash"
                title="删除势力"
                tone="danger"
                onClick={async () => {
                  if (await confirmDelete(`删除「${faction.name || '未命名势力'}」？`)) {
                    remove('faction', faction.id)
                    setSel(null)
                  }
                }}
              />,
            ]}
            sub={
              <div className="fic-detail-sub-row">
                <StatusDot tone={statusTone(faction.status)}>{faction.status || '活跃'}</StatusDot>
                <span>{faction.kind || '未定类型'}</span>
                {leader ? (
                  <span>{`首领 ${leader.name}`}</span>
                ) : (
                  <span className="fic-faint">{'未设首领'}</span>
                )}
              </div>
            }
          />
          <div className="fic-form">
            <Field label="类型">
              <Input
                value={faction.kind}
                placeholder="宗门 / 世家 / 商会 / 朝廷 / 散修联盟"
                onChange={(value) => update('faction', faction.id, { kind: value })}
              />
            </Field>
            <Field label="首领">
              <Select
                value={faction.leaderId}
                placeholder="未设"
                options={state.characters.map((item) => ({ value: item.id, label: item.name || '未命名' }))}
                onChange={(value) => update('faction', faction.id, { leaderId: value })}
              />
            </Field>
            <Field label="状态">
              <Select
                value={faction.status}
                placeholder="活跃"
                options={FACTION_STATUS}
                onChange={(value) => update('faction', faction.id, { status: value })}
              />
            </Field>
            <Field label="资源">
              <Input
                value={faction.resource}
                placeholder="灵石矿脉 / 三艘灵舟 / 一位元婴老祖"
                onChange={(value) => update('faction', faction.id, { resource: value })}
              />
            </Field>
            <Field label="当前动作" wide hint="它下一步要干什么，和主角的目标在哪一点交叉">
              <Input
                value={faction.action}
                placeholder="三个月内拿下落霞谷灵脉，为此正在找一个能过问心阵的外人。"
                onChange={(value) => update('faction', faction.id, { action: value })}
              />
            </Field>
            <Field label="目标" wide hint="它这一阶段想要什么——必须是具体动作">
              <Area
                rows={3}
                value={faction.goal}
                placeholder="三个月内拿下落霞谷的灵脉，为此需要一名能过「问心阵」的外人。"
                onChange={(value) => update('faction', faction.id, { goal: value })}
              />
            </Field>
            <Field label="铁律" wide hint="它绝不会做的事；写下来，冲突才有边界">
              <Area
                rows={3}
                value={faction.rule}
                placeholder="不杀同门；不向朝廷低头；收人先收把柄。"
                onChange={(value) => update('faction', faction.id, { rule: value })}
              />
            </Field>
            <div className="fic-form-wide">
              <div className="fic-subsection">
                <div className="fic-subsection-head">
                  <h4>{'对外关系'}</h4>
                </div>
                <RelationEditor
                  relations={faction.relations ?? []}
                  targets={state.factions.filter((item) => item.id !== faction.id)}
                  placeholderKind="敌对 / 同盟 / 从属 / 竞争"
                  onChange={(rows) => update('faction', faction.id, { relations: rows })}
                />
                {incoming.length > 0 ? (
                  <div className="fic-incoming">
                    <div className="fic-incoming-title">{'别人怎么看它'}</div>
                    {incoming.map((relation, index) => (
                      <div key={index} className="fic-incoming-row">
                        <span>{relation.from.name || '未命名'}</span>
                        <span className="fic-faint">{relation.kind || '未注明'}</span>
                        {relation.note ? <span className="fic-faint">{relation.note}</span> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
            <Field label="备注" wide>
              <Area
                rows={3}
                value={faction.note}
                onChange={(value) => update('faction', faction.id, { note: value })}
              />
            </Field>
          </div>
        </div>
      ) : (
        <div className="fic-detail fic-detail-empty">
          <div>
            <p className="fic-serif fic-empty-line">{'还没有势力。给它一个目标和一个「绝不做」的底线。'}</p>
            <Btn tone="primary" icon="plus" onClick={create}>
              {'新建势力'}
            </Btn>
          </div>
        </div>
      )}
    </Split>
  )
}
