import type { CSSProperties, MutableRefObject, ReactNode } from 'react'
import { useState, useEffect, useRef, useCallback, useId } from 'react'
import type { Chapter, EditorProps, Navigate } from '../domain/types'
import { cx, nfmt, countWords, copyText, CHAPTER_STATUS, itemOf, chapterGroups } from '../domain/novel'
import { errorMessage, apiGet, apiPost, postBeforeClose } from '../host/api'
import { Btn, Icon, IconBtn, Select, StatusDot, statusTone, Split } from '../components/ui'

import { ColumnDivider, useColumnWidth } from '../components/column-divider'

function ChapterGroup({ title, count, active, children }: {
  title: string
  count: number
  active: boolean
  children: ReactNode
}) {
  const [expanded, setExpanded] = useState(active)
  const groupId = useId()
  return (
    <div className="fic-volume-block">
      <button
        type="button"
        className="fic-volume-row fic-content-volume"
        aria-expanded={expanded}
        aria-controls={groupId}
        onClick={() => setExpanded((open) => !open)}
      >
        <Icon name="chevron" size={14} />
        <span className="fic-volume-title" title={title}>{title}</span>
        <span className="fic-volume-count fic-num">{count}</span>
      </button>
      <div id={groupId} hidden={!expanded}>{expanded ? children : null}</div>
    </div>
  )
}

export function Content({
  state,
  bookId,
  update,
  setChapterWords,
  go,
  refreshEditor,
}: Pick<EditorProps, 'state' | 'update'> & {
  bookId: string
  setChapterWords: (bookId: string, chapterId: string, words: number) => void
  go: Navigate
  refreshEditor: MutableRefObject<(() => Promise<boolean>) | null>
}) {
  const contextColumn = useColumnWidth('chapter-context', 300, 200, 480)
  const flat = state.chapters
  const { byVolume, loose } = chapterGroups(state)
  const [sel, setSel] = useState<string | null>(() => flat[0]?.id ?? null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const writeQueue = useRef<Promise<boolean>>(Promise.resolve(true))
  const latest = useRef<{ bookId: string; chapterId: string | null; text: string; dirty: boolean }>({
    bookId,
    chapterId: null,
    text: '',
    dirty: false,
  })
  const chapter = itemOf(state, 'chapter', sel)

  useEffect(() => {
    if (sel && !itemOf(state, 'chapter', sel)) setSel(state.chapters[0]?.id ?? null)
  }, [state, sel])

  const liveWords = countWords(text)

  const flush = useCallback(() => {
    const save = async () => {
      const current = latest.current
      if (!current.chapterId || !current.dirty) return true
      setSaving(true)
      try {
        const result = await apiPost('/api/content', {
          bookId: current.bookId,
          chapterId: current.chapterId,
          text: current.text,
        })
        current.dirty = false
        if (latest.current === current) {
          setStatus(`已保存 · ${nfmt(result.words)} 字`)
          setError('')
        }
        setChapterWords(current.bookId, current.chapterId, result.words)
        return !latest.current.dirty
      } catch (cause) {
        setError(`保存失败：${errorMessage(cause)}`)
        setStatus('未保存')
        return false
      } finally {
        setSaving(false)
      }
    }
    const result = writeQueue.current.then(save)
    writeQueue.current = result.catch(() => false)
    return result
  }, [setChapterWords])

  useEffect(() => {
    refreshEditor.current = async () => {
      if (!(await flush())) return false
      if (!sel) return true
      const beforeRead = latest.current
      try {
        const result = await apiGet(
          `/api/content?book=${encodeURIComponent(bookId)}&chapter=${encodeURIComponent(sel)}`,
        )
        // Preserve keystrokes entered while the host was fetching the manuscript.
        if (latest.current !== beforeRead) return false
        latest.current = { bookId, chapterId: sel, dirty: false, text: result.text }
        setText(result.text)
        setStatus(`已载入 · ${nfmt(result.words)} 字`)
        setError('')
        return true
      } catch (cause) {
        setError(`读取正文失败：${errorMessage(cause)}`)
        return false
      }
    }
    return () => {
      refreshEditor.current = null
    }
  }, [bookId, sel, flush, refreshEditor])

  useEffect(() => {
    if (!sel) {
      setText('')
      latest.current = { bookId, chapterId: null, text: '', dirty: false }
      return undefined
    }
    let cancelled = false
    setLoading(true)
    setError('')
    apiGet(`/api/content?book=${encodeURIComponent(bookId)}&chapter=${encodeURIComponent(sel)}`)
      .then((result) => {
        if (cancelled) return
        setText(result.text ?? '')
        latest.current = { bookId, chapterId: sel, text: result.text ?? '', dirty: false }
        setStatus(
          result.text
            ? `已载入 · ${nfmt(result.words)} 字`
            : '还没有正文，可以直接写，或复制下面的写作指令给助手',
        )
      })
      .catch((cause) => {
        if (!cancelled) setError(`读取正文失败：${errorMessage(cause)}`)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [bookId, sel])

  // 切换书或离开页面时，提交最后一份编辑。
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
      const current = latest.current
      if (!current.dirty || !current.chapterId) return
      current.dirty = false
      postBeforeClose('/api/content', {
        bookId: current.bookId,
        chapterId: current.chapterId,
        text: current.text,
      })
    },
    [bookId],
  )

  const change = (value: string) => {
    setText(value)
    latest.current = { bookId, chapterId: sel, text: value, dirty: true }
    setStatus('正在输入…')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      void flush()
    }, 600)
  }

  const choose = async (id: string) => {
    if (id === sel) return
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    if (await flush()) setSel(id)
  }

  const chapterIndex = flat.findIndex((item) => item.id === sel) + 1

  const copyPrompt = async () => {
    if (!chapter) return
    const volume = state.volumes.find((item) => item.id === chapter.volumeId)
    const target = chapter.words && chapter.words > 500 ? chapter.words : 3000
    const lines = [
      `请先用 fiction_brief 读取《${state.meta.title}》的完整架构（book: "${bookId}", chapter: "${chapter.id}"），然后写第 ${chapterIndex} 章《${chapter.title || '未命名章节'}》的正文，约 ${target} 字。`,
      volume ? `所属：${volume.title}` : '',
      chapter.pov ? `视角：${chapter.pov}` : '',
      chapter.summary ? `本章梗概：${chapter.summary}` : '',
      chapter.beats ? `场景节拍：\n${chapter.beats}` : '',
      chapter.hook ? `章末钩子：${chapter.hook}` : '',
      '要求：按节拍推进，不复述前文；人物言行符合各自的欲望、恐惧与语言习惯；结尾落在钩子上。',
      `先在对话中展示草稿。等我确认保存后，再调用 fiction_content（book: "${bookId}", chapter: "${chapter.id}", action: "write", text: ..., status: "修订"）保存正文。`,
    ].filter(Boolean)
    const ok = await copyText(lines.join('\n'))
    setCopied(ok)
    setTimeout(() => setCopied(false), 2600)
  }

  const listRow = (item: Chapter, index: number) => (
    <button
      key={item.id}
      type="button"
      className={cx('fic-chapter-row', item.id === sel && 'is-active')}
      onClick={() => void choose(item.id)}
    >
      <span className="fic-chapter-index fic-num">{String(index + 1).padStart(2, '0')}</span>
      <span className="fic-chapter-title">{item.title || '未命名章节'}</span>
      <span className="fic-chapter-status">
        <StatusDot tone={statusTone(item.status)}>{item.status || '待写'}</StatusDot>
      </span>
      <span className="fic-chapter-words fic-num">{item.words ? nfmt(item.words) : '—'}</span>
    </button>
  )

  if (flat.length === 0) {
    return (
      <div className="fic-detail fic-detail-empty">
        <div>
          <p className="fic-serif fic-empty-line">{'还没有章节。先去大纲把卷和章节拆出来。'}</p>
          <Btn tone="primary" icon="outline" onClick={() => go('outline')}>
            {'去大纲'}
          </Btn>
        </div>
      </div>
    )
  }

  const listPanel = (
    <div className="fic-outline-list">
      {state.volumes.map((volume) => {
        const chapters = byVolume.get(volume.id) ?? []
        return (
          <ChapterGroup
            key={`volume:${volume.id}`}
            title={volume.title || '未命名卷'}
            count={chapters.length}
            active={chapters.some((item) => item.id === sel)}
          >
            {chapters.map((item, index) => listRow(item, index))}
          </ChapterGroup>
        )
      })}
      {loose.length > 0 ? (
        <ChapterGroup
          key="loose-chapters"
          title="未归卷"
          count={loose.length}
          active={loose.some((item) => item.id === sel)}
        >
          {loose.map((item, index) => listRow(item, index))}
        </ChapterGroup>
      ) : null}
    </div>
  )

  const listHead = (
    <div className="fic-list-head">
      <span className="fic-list-title">
        {'正文'}
        <span className="fic-count fic-num">{`${flat.length} 章`}</span>
      </span>
      <IconBtn icon="outline" title="去大纲" onClick={() => go('outline')} />
    </div>
  )

  const emptyDetail = (
    <div className="fic-detail fic-detail-empty">
      <p className="fic-muted">{'左边选一章开始写。'}</p>
    </div>
  )

  let detail = emptyDetail
  if (chapter) {
    const volumeName = state.volumes.find((volume) => volume.id === chapter.volumeId)?.title || '未归卷'

    const head = (
      <div className="fic-write-head">
        <div className="fic-write-title">
          <div className="fic-eyebrow">{`第 ${chapterIndex} 章 · ${volumeName}`}</div>
          <input
            className="fic-title-input"
            value={chapter.title ?? ''}
            placeholder="章节标题"
            onChange={(event) => update('chapter', chapter.id, { title: event.target.value })}
          />
        </div>
        <div className="fic-write-actions">
          <Select
            value={chapter.status}
            placeholder="待写"
            options={CHAPTER_STATUS}
            onChange={(value) => update('chapter', chapter.id, { status: value })}
          />
        </div>
      </div>
    )

    const toolbar = (
      <div className="fic-manuscript-bar">
        <span className="fic-manuscript-label">{'正文'}</span>
        <div className="fic-manuscript-tools">
          <span className="fic-faint">{saving ? '保存中…' : status || '自动保存'}</span>
          <Btn tone="line" size="sm" icon="doc" onClick={copyPrompt}>
            {copied ? '已复制指令' : '复制写作指令'}
          </Btn>
        </div>
      </div>
    )

    const editor = loading ? (
      <div className="fic-write-loading">{'正在载入正文…'}</div>
    ) : (
      <textarea
        className="fic-manuscript"
        data-writing="text"
        data-chapter={chapter?.id}
        data-volume={chapter?.volumeId}
        value={text}
        placeholder="从这里开始写。或者点上方「复制写作指令」，把这一章交给助手起草。"
        onChange={(event) => change(event.target.value)}
        onBlur={() => void flush()}
      />
    )

    const foot = (
      <div className="fic-write-bar">
        <span>{`正文 ${nfmt(liveWords)} 字（不含空白）`}</span>
        <span className="fic-faint">{'每章独立保存，切换章节先落盘'}</span>
      </div>
    )

    const main = (
      <div className="fic-write-main">
        {toolbar}
        {editor}
        {error ? <p className="fic-error-text">{error}</p> : null}
        {foot}
      </div>
    )

    const contextNode =
      chapter.summary || chapter.beats || chapter.hook ? (
        <div className="fic-context">
          {chapter.summary ? (
            <p>
              <b>{'梗概　'}</b>
              {chapter.summary}
            </p>
          ) : null}
          {chapter.beats ? (
            <p>
              <b>{'节拍　'}</b>
              {chapter.beats.replace(/\n/g, ' / ')}
            </p>
          ) : null}
          {chapter.hook ? (
            <p>
              <b>{'钩子　'}</b>
              {chapter.hook}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="fic-context is-empty">
          <span>{'这一章还没有大纲卡片。'}</span>
          <button type="button" className="fic-link" onClick={() => go('outline', 'chapter', chapter.id)}>
            {'去大纲补'}
          </button>
        </div>
      )

    const aiNote = (
      <div className="fic-ai-note">
        <h4>{'让 AI 起草这一章'}</h4>
        <p>
          {'复制写作指令，粘贴到对话里发送。助手会先读全书架构、本章卡片和上一章结尾，等你确认后存回这里。'}
        </p>
        <ol>
          <li>{'点「复制写作指令」'}</li>
          <li>{'粘贴到对话发送'}</li>
          <li>{'回来改稿，字数自动同步'}</li>
        </ol>
      </div>
    )

    const aside = (
      <aside className="fic-write-aside">
        {contextNode}
        {aiNote}
      </aside>
    )
    const grid = (
      <div className="fic-write-grid" style={{ '--fic-context-w': `${contextColumn.width}px` } as CSSProperties}>
        {main}
        <ColumnDivider column={contextColumn} label="章节参考栏宽度" placement="right" maxFraction={0.5} variant="aside" />
        {aside}
      </div>
    )
    detail = (
      <div className="fic-detail fic-detail-pad fic-write">
        {head}
        {grid}
      </div>
    )
  }

  return (
    <Split layoutKey="content" listWidth={300} listHead={listHead} list={listPanel}>
      {detail}
    </Split>
  )
}
