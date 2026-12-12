import { useState, useEffect, useId } from 'react'
import type { EditorProps, Chapter } from '../domain/types'
import { cx, nfmt, CHAPTER_STATUS, VOLUME_STATUS, itemOf, chapterGroups } from '../domain/novel'
import { confirmDelete } from '../host/api'
import {
  Btn,
  Icon,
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
} from '../components/ui'

const volumeGroup = (volumeId?: string) => volumeId ? `volume-${volumeId}` : 'loose'

export function Outline({
  state,
  update,
  add,
  remove,
  move,
  focus,
}: Pick<EditorProps, 'state' | 'update' | 'add' | 'remove' | 'move' | 'focus'>) {
  const { byVolume, loose } = chapterGroups(state)
  const directoryId = useId()
  const [collapsed, setCollapsed] = useState(() => new Set<string>())
  const [sel, setSel] = useState(() => {
    if (focus?.id && (focus.entity === 'volume' || focus.entity === 'chapter'))
      return { type: focus.entity, id: focus.id }
    const first = state.volumes[0]
    return first ? { type: 'volume', id: first.id } : null
  })

  const focusedChapter = focus?.entity === 'chapter' ? itemOf(state, 'chapter', focus.id) : null
  const focusedGroup = focusedChapter ? volumeGroup(focusedChapter.volumeId) : null

  useEffect(() => {
    if (focus?.entity === 'volume' || focus?.entity === 'chapter')
      setSel({ type: focus.entity, id: focus.id })
  }, [focus])

  useEffect(() => {
    if (focusedGroup) expandGroup(focusedGroup)
  }, [focus, focusedGroup])

  function expandGroup(group: string) {
    setCollapsed((current) => {
      if (!current.has(group)) return current
      const next = new Set(current)
      next.delete(group)
      return next
    })
  }

  const toggleGroup = (group: string, title: string) => {
    const expanded = !collapsed.has(group)
    const label = `${expanded ? '收起' : '展开'}${title}`
    return (
      <button
        type="button"
        className="fic-volume-row fic-outline-toggle"
        aria-label={label}
        title={label}
        aria-expanded={expanded}
        aria-controls={`${directoryId}-${group}`}
        onClick={() => {
          setCollapsed((current) => {
            const next = new Set(current)
            if (!next.delete(group)) next.add(group)
            return next
          })
        }}
      >
        <Icon name="chevron" size={14} />
      </button>
    )
  }

  const selectedVolume = sel?.type === 'volume' ? itemOf(state, 'volume', sel.id) : null
  const selectedChapter = sel?.type === 'chapter' ? itemOf(state, 'chapter', sel.id) : null

  const createVolume = () => {
    const id = add('volume', { title: '新的一卷', status: '构思', summary: '' })
    setSel({ type: 'volume', id })
  }

  const createChapter = (volumeId?: string) => {
    const id = add('chapter', {
      volumeId: volumeId ?? '',
      title: '新章节',
      status: '待写',
      words: 0,
      summary: '',
      beats: '',
      hook: '',
    })
    expandGroup(volumeGroup(volumeId))
    setSel({ type: 'chapter', id })
  }

  const chapterRow = (chapter: Chapter, index: number) => (
    <button
      key={chapter.id}
      type="button"
      className={cx('fic-chapter-row', sel?.type === 'chapter' && sel.id === chapter.id && 'is-active')}
      onClick={() => setSel({ type: 'chapter', id: chapter.id })}
    >
      <span className="fic-chapter-index fic-num">{String(index + 1).padStart(2, '0')}</span>
      <span className="fic-chapter-title">{chapter.title || '未命名章节'}</span>
      <span className="fic-chapter-status">
        <StatusDot tone={statusTone(chapter.status)}>{chapter.status || '待写'}</StatusDot>
      </span>
      <span className="fic-chapter-words fic-num">{chapter.words ? nfmt(chapter.words) : '—'}</span>
    </button>
  )

  return (
    <Split
      layoutKey="outline"
      listWidth={300}
      listHead={
        <div className="fic-list-head">
          <span className="fic-list-title">{'目录'}</span>
          <IconBtn icon="plus" title="新建卷" onClick={createVolume} />
        </div>
      }
      list={
        <div className="fic-outline-list">
          {state.volumes.length === 0 && loose.length === 0 ? (
            <Empty onAdd={createVolume} addLabel="新建第一卷">
              {'还没有卷和章节。'}
            </Empty>
          ) : null}
          {state.volumes.map((volume, volumeIndex) => {
            const chapters = byVolume.get(volume.id) ?? []
            const active = sel?.type === 'volume' && sel.id === volume.id
            const group = volumeGroup(volume.id)
            const title = volume.title || '未命名卷'
            return (
              <div className="fic-volume-block" key={volume.id}>
                <div className="fic-outline-volume-head">
                  {toggleGroup(group, title)}
                  <button
                    type="button"
                    className={cx('fic-volume-row', active && 'is-active')}
                    onClick={() => setSel({ type: 'volume', id: volume.id })}
                  >
                    <span className="fic-volume-index fic-num">{`卷 ${volumeIndex + 1}`}</span>
                    <span className="fic-volume-title" title={title}>{title}</span>
                    <span className="fic-volume-count fic-num">{chapters.length}</span>
                  </button>
                </div>
                <div id={`${directoryId}-${group}`} hidden={collapsed.has(group)}>
                  {chapters.map(chapterRow)}
                  <button type="button" className="fic-add-inline" onClick={() => createChapter(volume.id)}>
                    {'+ 本章节'}
                  </button>
                </div>
              </div>
            )
          })}
          {loose.length > 0 ? (
            <div className="fic-volume-block">
              <div className="fic-outline-volume-head">
                {toggleGroup(volumeGroup(), '未归卷')}
                <div className="fic-volume-row is-ghost">
                  <span className="fic-volume-title">未归卷</span>
                  <span className="fic-volume-count fic-num">{loose.length}</span>
                </div>
              </div>
              <div id={`${directoryId}-${volumeGroup()}`} hidden={collapsed.has(volumeGroup())}>
                {loose.map(chapterRow)}
              </div>
            </div>
          ) : null}
        </div>
      }
    >
      {selectedChapter ? (
        <div className="fic-detail fic-detail-pad">
          <DetailHead
            eyebrow="章节"
            title={selectedChapter.title}
            placeholder="章节标题"
            onTitle={(value) => update('chapter', selectedChapter.id, { title: value })}
            actions={[
              <IconBtn
                key="up"
                icon="up"
                title="上移"
                onClick={() => move('chapter', selectedChapter.id, -1)}
              />,
              <IconBtn
                key="down"
                icon="down"
                title="下移"
                onClick={() => move('chapter', selectedChapter.id, 1)}
              />,
              <IconBtn
                key="del"
                icon="trash"
                title="删除章节"
                tone="danger"
                onClick={async () => {
                  if (await confirmDelete(`删除「${selectedChapter.title || '未命名章节'}」？`)) {
                    remove('chapter', selectedChapter.id)
                    setSel(null)
                  }
                }}
              />,
            ]}
            sub={
              <div className="fic-detail-sub-row">
                <StatusDot tone={statusTone(selectedChapter.status)}>
                  {selectedChapter.status || '待写'}
                </StatusDot>
                <span>{selectedChapter.pov ? `视角 ${selectedChapter.pov}` : '未定视角'}</span>
                <span>{selectedChapter.words ? `${nfmt(selectedChapter.words)} 字` : '未记字数'}</span>
              </div>
            }
          />
          <div className="fic-form">
            <Field label="所属卷">
              <Select
                value={selectedChapter.volumeId}
                placeholder="未归卷"
                options={state.volumes.map((volume) => ({
                  value: volume.id,
                  label: volume.title || '未命名卷',
                }))}
                onChange={(value) => update('chapter', selectedChapter.id, { volumeId: value })}
              />
            </Field>
            <Field label="视角">
              <Input
                value={selectedChapter.pov}
                placeholder="谁的眼睛看这一章"
                onChange={(value) => update('chapter', selectedChapter.id, { pov: value })}
              />
            </Field>
            <Field label="状态">
              <Select
                value={selectedChapter.status}
                placeholder="待写"
                options={CHAPTER_STATUS}
                onChange={(value) => update('chapter', selectedChapter.id, { status: value })}
              />
            </Field>
            <Field label="字数">
              <Input
                type="number"
                value={selectedChapter.words}
                onChange={(value) => update('chapter', selectedChapter.id, { words: Number(value) || 0 })}
              />
            </Field>
            <Field label="本章梗概" wide hint="发生了什么，谁改变了什么">
              <Area
                rows={4}
                writing={{ field: 'summary', chapter: selectedChapter.id, volume: selectedChapter.volumeId }}
                value={selectedChapter.summary}
                placeholder="三到五句话说清这一章的事件与结果。"
                onChange={(value) => update('chapter', selectedChapter.id, { summary: value })}
              />
            </Field>
            <Field label="场景节拍" wide hint="一行一拍：目标 → 冲突 → 转折">
              <Area
                rows={6}
                writing={{ field: 'beats', chapter: selectedChapter.id, volume: selectedChapter.volumeId }}
                value={selectedChapter.beats}
                placeholder={
                  '1. 主角进入坊市，想换灵石\n2. 摊主认出他的剑，冲突起\n3. 有人替他解围，但索要一个人情'
                }
                onChange={(value) => update('chapter', selectedChapter.id, { beats: value })}
              />
            </Field>
            <Field label="章末钩子" wide hint="读者翻页的理由">
              <Area
                rows={3}
                writing={{ field: 'hook', chapter: selectedChapter.id, volume: selectedChapter.volumeId }}
                value={selectedChapter.hook}
                placeholder="这一章最后一句留下的问题、危机或反常。"
                onChange={(value) => update('chapter', selectedChapter.id, { hook: value })}
              />
            </Field>
          </div>
        </div>
      ) : selectedVolume ? (
        <div className="fic-detail fic-detail-pad">
          <DetailHead
            eyebrow="卷"
            title={selectedVolume.title}
            placeholder="卷名"
            onTitle={(value) => update('volume', selectedVolume.id, { title: value })}
            actions={[
              <IconBtn
                key="up"
                icon="up"
                title="上移"
                onClick={() => move('volume', selectedVolume.id, -1)}
              />,
              <IconBtn
                key="down"
                icon="down"
                title="下移"
                onClick={() => move('volume', selectedVolume.id, 1)}
              />,
              <IconBtn
                key="del"
                icon="trash"
                title="删除卷"
                tone="danger"
                onClick={async () => {
                  if (
                    await confirmDelete(
                      `删除「${selectedVolume.title || '未命名卷'}」？其中的章节会变成未归卷。`,
                    )
                  ) {
                    remove('volume', selectedVolume.id)
                    setSel(null)
                  }
                }}
              />,
            ]}
            sub={
              <div className="fic-detail-sub-row">
                <StatusDot tone={statusTone(selectedVolume.status)}>
                  {selectedVolume.status || '构思'}
                </StatusDot>
                <span>{`${(byVolume.get(selectedVolume.id) ?? []).length} 章`}</span>
              </div>
            }
          />
          <div className="fic-form">
            <Field label="阶段状态">
              <Select
                value={selectedVolume.status}
                placeholder="构思"
                options={VOLUME_STATUS}
                onChange={(value) => update('volume', selectedVolume.id, { status: value })}
              />
            </Field>
            <Field label="本卷主题" hint="这一卷要证明什么">
              <Input
                value={selectedVolume.theme}
                placeholder="例如：靠借来的力量赢一次，就要还一次"
                onChange={(value) => update('volume', selectedVolume.id, { theme: value })}
              />
            </Field>
            <Field label="本卷梗概" wide hint="目标 → 阻碍 → 转折 → 代价 → 下一卷的钩子">
              <Area
                rows={8}
                writing={{ field: 'volume', volume: selectedVolume.id }}
                value={selectedVolume.summary}
                placeholder="卷一：主角为救妹妹进入宗门，目标是拿到内门资格；阻碍是灵根被验为废；转折是发现长老需要一个「废人」去试一处秘境；代价是签下生死契。"
                onChange={(value) => update('volume', selectedVolume.id, { summary: value })}
              />
            </Field>
          </div>
          <div className="fic-subsection">
            <div className="fic-subsection-head">
              <h4>{'本卷章节'}</h4>
              <Btn tone="line" size="sm" icon="plus" onClick={() => createChapter(selectedVolume.id)}>
                {'添加章节'}
              </Btn>
            </div>
            {(byVolume.get(selectedVolume.id) ?? []).length === 0 ? (
              <p className="fic-muted">{'这一卷还没有章节。'}</p>
            ) : (
              <div className="fic-chapter-list">
                {(byVolume.get(selectedVolume.id) ?? []).map((chapter: Chapter, index: number) => (
                  <button
                    key={chapter.id}
                    type="button"
                    className="fic-line-row"
                    onClick={() => setSel({ type: 'chapter', id: chapter.id })}
                  >
                    <span className="fic-num fic-line-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="fic-line-title">{chapter.title || '未命名章节'}</span>
                    <span className="fic-line-meta">{chapter.status || '待写'}</span>
                    <span className="fic-num fic-line-words">
                      {chapter.words ? nfmt(chapter.words) : '—'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="fic-detail fic-detail-empty">
          <div>
            <p className="fic-serif fic-empty-line">{'左边选一卷或一章，开始拆骨架。'}</p>
            <Btn tone="primary" icon="plus" onClick={createVolume}>
              {'新建一卷'}
            </Btn>
          </div>
        </div>
      )}
    </Split>
  )
}
