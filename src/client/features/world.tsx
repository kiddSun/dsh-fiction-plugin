import type { EditorProps, Realm } from '../domain/types'
import { GENRES } from '../domain/novel'
import { confirmDelete } from '../host/api'
import { Btn, IconBtn, Field, Input, Area, Select, ComboBox, Section, Empty } from '../components/ui'

export function World({
  state,
  update,
  add,
  remove,
  move,
}: Pick<EditorProps, 'state' | 'update' | 'add' | 'remove' | 'move'>) {
  const world = state.world
  const meta = state.meta
  const realms = world.realms

  const hero = (
    <div className="fic-hero fic-hero-compact">
      <div>
        <div className="fic-eyebrow">{'设定'}</div>
        <h1 className="fic-hero-title fic-serif">{'世界的规则'}</h1>
        <p className="fic-hero-sub fic-serif">{'只写「会改变剧情」的规则。写不出后果的设定，都不必写。'}</p>
      </div>
    </div>
  )

  const premise = (
    <div className="fic-form">
      <Field label="一句话故事核" wide>
        <Area
          rows={3}
          value={world.premise}
          placeholder="一个被验为废灵根的少年，为了保住妹妹不被逐出山门，必须替长老进入一座只进不出的秘境；但他一旦动用体内的东西，就会变成长老要杀的那种人。"
          onChange={(value) => update('world', null, { premise: value })}
        />
      </Field>
      <Field label="基调与文风" wide hint="读者该有的情绪：压抑、爽、冷、荒诞……">
        <Input
          value={world.tone}
          placeholder="冷硬、克制，少抒情；打斗短句，日常留白。"
          onChange={(value) => update('world', null, { tone: value })}
        />
      </Field>
    </div>
  )

  const metaForm = (
    <div className="fic-form">
      <Field label="书名">
        <Input
          value={meta.title}
          placeholder="未命名作品"
          onChange={(value) => update('meta', null, { title: value })}
        />
      </Field>
      <Field label="题材" hint="可下拉，也可直接输入">
        <ComboBox
          value={meta.genre}
          placeholder="玄幻 / 仙侠 / 无限流"
          options={GENRES}
          label="题材"
          onChange={(value) => update('meta', null, { genre: value })}
        />
      </Field>
      <Field label="阶段">
        <Select
          value={meta.status}
          placeholder="构思"
          options={['构思', '写作中', '连载中', '完结', '搁置']}
          onChange={(value) => update('meta', null, { status: value })}
        />
      </Field>
      <Field label="目标字数">
        <Input
          type="number"
          value={meta.targetWords}
          onChange={(value) => update('meta', null, { targetWords: Number(value) || 0 })}
        />
      </Field>
      <Field label="一句话故事" wide hint="身份 + 具体欲望 + 阻碍 + 代价；总览和导出都读这一条">
        <Area
          rows={2}
          value={meta.oneLiner}
          placeholder="一个被验为废灵根的少年，为了保住妹妹，必须替长老进入一座只进不出的秘境；但他一旦动用体内的东西，就会变成长老要杀的那种人。"
          onChange={(value) => update('meta', null, { oneLiner: value })}
        />
      </Field>
    </div>
  )

  const metaSection = (
    <Section title="作品信息" desc="这些字段决定顶栏、总览进度和导出文件名。">
      {metaForm}
    </Section>
  )

  const storyCore = (
    <Section
      title="故事核（展开）"
      desc="把一句话故事展开成能指导取舍的段落：他为什么非做不可，失败会失去什么。"
    >
      {premise}
    </Section>
  )

  const realmRow = (realm: Realm) => (
    <div className="fic-table-row" key={realm.id}>
      <input
        className="fic-cell-input fic-rank"
        type="number"
        value={realm.rank ?? ''}
        onChange={(event) => update('realm', realm.id, { rank: Number(event.target.value) || 0 })}
      />
      <input
        className="fic-cell-input fic-cell-strong"
        value={realm.name ?? ''}
        placeholder="境界名"
        onChange={(event) => update('realm', realm.id, { name: event.target.value })}
      />
      <input
        className="fic-cell-input"
        value={realm.traits ?? ''}
        placeholder="御剑、辟谷、神识外放"
        onChange={(event) => update('realm', realm.id, { traits: event.target.value })}
      />
      <input
        className="fic-cell-input"
        value={realm.note ?? ''}
        placeholder="突破条件、寿元、代价"
        onChange={(event) => update('realm', realm.id, { note: event.target.value })}
      />
      <div className="fic-cell-actions">
        <IconBtn icon="up" title="上移" onClick={() => move('realm', realm.id, -1)} />
        <IconBtn icon="down" title="下移" onClick={() => move('realm', realm.id, 1)} />
        <IconBtn
          icon="trash"
          title="删除"
          tone="danger"
          onClick={async () => {
            if (await confirmDelete(`删除境界「${realm.name || '未命名'}」？`)) remove('realm', realm.id)
          }}
        />
      </div>
    </div>
  )

  const realmTable =
    realms.length === 0 ? (
      <Empty
        onAdd={() => add('realm', { name: '炼气', rank: 1, traits: '', note: '' })}
        addLabel="添加第一个境界"
      >
        {'还没有境界体系。'}
      </Empty>
    ) : (
      <div className="fic-table">
        <div className="fic-table-head">
          <span>{'序'}</span>
          <span>{'境界'}</span>
          <span>{'能做到'}</span>
          <span>{'代价 / 备注'}</span>
          <span>{''}</span>
        </div>
        {realms.map(realmRow)}
      </div>
    )

  const realmsSection = (
    <Section
      title="境界体系"
      desc="排序即战力。只写每一境「能做什么、不能做什么」。"
      aside={
        <Btn
          tone="line"
          size="sm"
          icon="plus"
          onClick={() =>
            add('realm', { name: '新境界', rank: world.realms.length + 1, traits: '', note: '' })
          }
        >
          {'添加境界'}
        </Btn>
      }
    >
      {realmTable}
    </Section>
  )

  const ruleList =
    world.rules.length === 0 ? (
      <Empty onAdd={() => add('rule', { title: '新规则', text: '' })} addLabel="添加第一条">
        {'还没有世界规则。'}
      </Empty>
    ) : (
      <div className="fic-rule-list">
        {world.rules.map((rule) => (
          <div className="fic-rule" key={rule.id}>
            <div className="fic-rule-head">
              <input
                className="fic-rule-title"
                value={rule.title ?? ''}
                placeholder="规则名"
                onChange={(event) => update('rule', rule.id, { title: event.target.value })}
              />
              <IconBtn
                icon="trash"
                title="删除规则"
                tone="danger"
                onClick={async () => {
                  if (await confirmDelete(`删除规则「${rule.title || '未命名'}」？`)) remove('rule', rule.id)
                }}
              />
            </div>
            <Area
              rows={2}
              value={rule.text}
              placeholder="任何人不得在宗门内杀人；违者，由戒律堂当众废去修为。"
              onChange={(value) => update('rule', rule.id, { text: value })}
            />
          </div>
        ))}
      </div>
    )

  const rulesSection = (
    <Section
      title="世界规则"
      desc="一条规则 = 一句禁令 + 违反的后果。"
      aside={
        <Btn tone="line" size="sm" icon="plus" onClick={() => add('rule', { title: '新规则', text: '' })}>
          {'添加规则'}
        </Btn>
      }
    >
      {ruleList}
    </Section>
  )

  const timelineList =
    world.timeline.length === 0 ? (
      <Empty onAdd={() => add('timeline', { time: '', event: '' })} addLabel="添加第一个事件">
        {'还没有时间线。'}
      </Empty>
    ) : (
      <div className="fic-timeline">
        {world.timeline.map((event) => (
          <div className="fic-timeline-row" key={event.id}>
            <Input
              value={event.time}
              placeholder="三百年前 / 卷一中段"
              onChange={(value) => update('timeline', event.id, { time: value })}
            />
            <Input
              value={event.event}
              placeholder="发生了什么，改变了谁的处境"
              onChange={(value) => update('timeline', event.id, { event: value })}
            />
            <IconBtn
              icon="trash"
              title="删除事件"
              tone="danger"
              onClick={async () => {
                if (await confirmDelete('删除这条时间线事件？')) remove('timeline', event.id)
              }}
            />
          </div>
        ))}
      </div>
    )

  const timelineSection = (
    <Section
      title="时间线"
      desc="只记「改变格局」的事件，不是年表。"
      aside={
        <Btn tone="line" size="sm" icon="plus" onClick={() => add('timeline', { time: '', event: '' })}>
          {'添加事件'}
        </Btn>
      }
    >
      {timelineList}
    </Section>
  )

  return (
    <div className="fic-page fic-page-narrow">
      {hero}
      {metaSection}
      {storyCore}
      {realmsSection}
      {rulesSection}
      {timelineSection}
    </div>
  )
}
