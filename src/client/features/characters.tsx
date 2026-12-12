import { useState, useEffect } from 'react'
import type { EditorProps } from '../domain/types'
import { CHARACTER_STATUS, itemOf } from '../domain/novel'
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

export function Characters({
  state,
  update,
  add,
  remove,
  focus,
}: Pick<EditorProps, 'state' | 'update' | 'add' | 'remove' | 'focus'>) {
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState<string | null>(() =>
    focus?.entity === 'character' ? focus.id : (state.characters[0]?.id ?? null),
  )

  useEffect(() => {
    if (focus?.entity === 'character') setSel(focus.id)
  }, [focus])

  useEffect(() => {
    if (!itemOf(state, 'character', sel)) setSel(state.characters[0]?.id ?? null)
  }, [state, sel])

  const character = itemOf(state, 'character', sel)
  const filtered = state.characters.filter((item) => {
    if (!query) return true
    const haystack = `${item.name} ${item.role} ${item.realm} ${(item.tags ?? []).join(' ')}`
    return haystack.toLowerCase().includes(query.toLowerCase())
  })

  const create = () => {
    const id = add('character', { name: '新人物', role: '', status: '在场', tags: [], relations: [] })
    setSel(id)
  }

  const relationsOfCharacter = character?.relations ?? []
  const factionOptions = state.factions.map((faction) => ({
    value: faction.id,
    label: faction.name || '未命名势力',
  }))

  return (
    <Split
      layoutKey="characters"
      listWidth={268}
      listHead={
        <div className="fic-list-head fic-list-head-col">
          <div className="fic-list-head-row">
            <span className="fic-list-title">{'人物'}</span>
            <IconBtn icon="plus" title="新建人物" onClick={create} />
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="搜姓名、定位、境界" />
        </div>
      }
      list={
        <div className="fic-simple-list">
          {state.characters.length === 0 ? (
            <Empty onAdd={create} addLabel="新建人物">
              {'还没有人物。'}
            </Empty>
          ) : null}
          {filtered.length === 0 && state.characters.length > 0 ? (
            <p className="fic-muted fic-pad">{'没有匹配的人物。'}</p>
          ) : null}
          {filtered.map((item) => (
            <ListItem
              key={item.id}
              active={item.id === sel}
              onClick={() => setSel(item.id)}
              meta={item.realm || ''}
            >
              <span className="fic-item-title">{item.name || '未命名'}</span>
              <span className="fic-item-sub">
                {[item.role, item.status].filter(Boolean).join(' · ') || '未定定位'}
              </span>
            </ListItem>
          ))}
        </div>
      }
    >
      {character ? (
        <div className="fic-detail fic-detail-pad">
          <DetailHead
            eyebrow="人物"
            title={character.name}
            placeholder="姓名"
            onTitle={(value) => update('character', character.id, { name: value })}
            actions={[
              <IconBtn
                key="del"
                icon="trash"
                title="删除人物"
                tone="danger"
                onClick={async () => {
                  if (await confirmDelete(`删除「${character.name || '未命名人物'}」？`)) {
                    remove('character', character.id)
                    setSel(null)
                  }
                }}
              />,
            ]}
            sub={
              <div className="fic-detail-sub-row">
                <StatusDot tone={statusTone(character.status)}>{character.status || '在场'}</StatusDot>
                <span>{character.role || '未定定位'}</span>
                {character.realm ? <span>{character.realm}</span> : null}
              </div>
            }
          />
          <div className="fic-form">
            <Field label="定位">
              <Input
                value={character.role}
                placeholder="主角 / 反派 / 引路人 / 镜像角色"
                onChange={(value) => update('character', character.id, { role: value })}
              />
            </Field>
            <Field label="境界 / 实力">
              <Input
                value={character.realm}
                placeholder="例如：筑基三层"
                onChange={(value) => update('character', character.id, { realm: value })}
              />
            </Field>
            <Field label="所属势力">
              <Select
                value={character.factionId}
                placeholder="无"
                options={factionOptions}
                onChange={(value) => update('character', character.id, { factionId: value })}
              />
            </Field>
            <Field label="状态">
              <Select
                value={character.status}
                placeholder="在场"
                options={CHARACTER_STATUS}
                onChange={(value) => update('character', character.id, { status: value })}
              />
            </Field>
            <Field label="年龄">
              <Input
                value={character.age}
                placeholder="可写「看似二十」"
                onChange={(value) => update('character', character.id, { age: value })}
              />
            </Field>
            <Field label="欲望" hint="他想要什么，具体到能输赢">
              <Area
                rows={3}
                value={character.desire}
                placeholder="不是「变强」，而是「在宗门大比上拿到内门资格，否则妹妹被逐出山门」。"
                onChange={(value) => update('character', character.id, { desire: value })}
              />
            </Field>
            <Field label="恐惧" hint="他怕失去什么">
              <Area
                rows={3}
                value={character.fear}
                placeholder="被证明是废物 / 再次看着亲人死去"
                onChange={(value) => update('character', character.id, { fear: value })}
              />
            </Field>
            <Field label="缺陷" hint="让他做错事的性格">
              <Area
                rows={3}
                value={character.flaw}
                placeholder="过度自负 / 不肯求人 / 把所有人都当筹码"
                onChange={(value) => update('character', character.id, { flaw: value })}
              />
            </Field>
            <Field label="人物弧光" wide hint="从什么状态，走到什么状态">
              <Area
                rows={4}
                value={character.arc}
                placeholder="开场相信「力量就是一切」→ 中段为了力量背叛同伴 → 结尾承认自己需要别人。"
                onChange={(value) => update('character', character.id, { arc: value })}
              />
            </Field>
            <Field label="语言习惯" wide hint="口头禅、句长、称呼方式">
              <Input
                value={character.speech}
                placeholder="说话很短，从不称呼人名，只用「你」「那家伙」"
                onChange={(value) => update('character', character.id, { speech: value })}
              />
            </Field>
            <Field label="秘密" wide hint="读者知道而别人不知道，或反之">
              <Area
                rows={3}
                value={character.secret}
                placeholder="他是长老安插在主角身边的眼线。"
                onChange={(value) => update('character', character.id, { secret: value })}
              />
            </Field>
            <div className="fic-form-wide">
              <div className="fic-subsection">
                <div className="fic-subsection-head">
                  <h4>{'关系'}</h4>
                </div>
                <RelationEditor
                  relations={relationsOfCharacter}
                  targets={state.characters.filter((item) => item.id !== character.id)}
                  placeholderKind="师徒 / 宿敌 / 血亲"
                  onChange={(rows) => update('character', character.id, { relations: rows })}
                />
              </div>
            </div>
            <Field label="备注" wide>
              <Area
                rows={3}
                value={character.note}
                onChange={(value) => update('character', character.id, { note: value })}
              />
            </Field>
          </div>
        </div>
      ) : (
        <div className="fic-detail fic-detail-empty">
          <div>
            <p className="fic-serif fic-empty-line">{'还没有人物。先建主角，再建一个让他难受的人。'}</p>
            <Btn tone="primary" icon="plus" onClick={create}>
              {'新建人物'}
            </Btn>
          </div>
        </div>
      )}
    </Split>
  )
}
