import { Card } from '../components/shadcn/primitives'
import { DotPattern } from '../components/magicui/dot-pattern'
import { ShineBorder } from '../components/magicui/shine-border'
import { useState, useEffect, useRef } from 'react'
import type { Book, CreateBookFields, Library, NovelState } from '../domain/types'
import { cx, nfmt, GENRES } from '../domain/novel'
import { errorMessage, coverSource, confirmDelete } from '../host/api'
import { Btn, IconBtn, Field, Input, ComboBox } from '../components/ui'

interface FirstRunProps {
  onCreate: (fields: CreateBookFields) => Promise<string | null>
  onImport: () => void
  creating: boolean
  error: string
}

interface ShelfActions {
  onOpen: (id: string) => void
  onDelete: (id: string) => Promise<boolean>
  onRename: (id: string, title: string) => Promise<boolean>
  onCover: (id: string, file?: File) => Promise<boolean>
  onRemoveCover: (id: string) => Promise<boolean>
}

interface ShelfProps extends ShelfActions, Pick<FirstRunProps, 'onCreate' | 'onImport'> {
  library: Library
  state: NovelState
  bookId: string
  busy: boolean
}

function timeAgo(iso: string) {
  const time = new Date(iso ?? '').getTime()
  if (!Number.isFinite(time)) return ''
  const diff = Date.now() - time
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 30 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} 天前`
  return new Date(time).toLocaleDateString('zh-CN')
}

export function FirstRun({ onCreate, onImport, creating, error }: FirstRunProps) {
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('')
  const [target, setTarget] = useState<number | string>(1200000)
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')

  const submit = async () => {
    if (busy) return
    setBusy(true)
    setLocalError('')
    try {
      const id = await onCreate({
        title: title.trim() || '未命名作品',
        genre,
        targetWords: Number(target) || 1200000,
      })
      if (!id) setLocalError('创建失败，请重试；如果一直失败，看一下保存目录是否可写。')
    } catch (cause) {
      setLocalError(`创建失败：${errorMessage(cause)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fic-welcome">
      <Card className="fic-welcome-inner">
        <ShineBorder shineColor={['#6253db', '#c092e8']} />
        <div className="fic-mark fic-mark-lg fic-serif" aria-hidden="true">
          {'書'}
        </div>
        <h1 className="fic-welcome-title fic-serif">{'先建一本'}</h1>
        <p className="fic-welcome-sub fic-serif">
          {'每本书的故事、人物、副本、势力完全独立。之后可以在「书架」里随时切换，互不干扰。'}
        </p>
        {error || localError ? <p className="fic-error-text">{error || localError}</p> : null}
        <div className="fic-welcome-form">
          <Field label="书名" wide>
            <Input value={title} placeholder="例如：雾隐山河" onChange={setTitle} />
          </Field>
          <Field label="题材" hint="可下拉，也可直接输入">
            <ComboBox
              value={genre}
              onChange={setGenre}
              options={GENRES}
              placeholder="例如：玄幻 / 仙侠，或直接输入"
              label="题材"
            />
          </Field>
          <Field label="目标字数">
            <Input type="number" value={target} onChange={(value) => setTarget(value)} />
          </Field>
        </div>
        <div className="fic-welcome-actions">
          <Btn tone="primary" onClick={submit} disabled={busy || creating} icon="plus">
            {busy || creating ? '正在建…' : '开始写'}
          </Btn>
          <Btn tone="ghost" icon="upload" onClick={onImport}>
            {'从 JSON 导入'}
          </Btn>
          <span className="fic-faint">{'导入会新建一本书，不覆盖现有数据'}</span>
        </div>
      </Card>
    </div>
  )
}

export function Shelf({
  library,
  state,
  bookId,
  onCreate,
  onOpen,
  onDelete,
  onRename,
  onImport,
  onCover,
  onRemoveCover,
  busy,
}: ShelfProps) {
  const [creating, setCreating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('')

  const books = library?.books ?? []
  const liveSummary = (book: Book) => {
    if (book.id !== bookId || !state) return book
    return {
      ...book,
      title: state.meta.title || book.title,
      genre: state.meta.genre || book.genre,
      status: state.meta.status || book.status,
      words: state.chapters.reduce((sum, chapter) => sum + (chapter.words || 0), 0),
      chapters: state.chapters.length,
      volumes: state.volumes.length,
      characters: state.characters.length,
    }
  }

  const submit = async () => {
    if (submitting) return
    setSubmitting(true)
    try {
      const id = await onCreate({ title: title.trim() || '未命名作品', genre })
      if (id) {
        setCreating(false)
        setTitle('')
        onOpen(id)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const cards = books.map((raw) => (
    <BookCard
      key={raw.id}
      book={liveSummary(raw)}
      active={raw.id === bookId}
      onOpen={onOpen}
      onDelete={onDelete}
      onRename={onRename}
      onCover={onCover}
      onRemoveCover={onRemoveCover}
    />
  ))

  return (
    <div className="fic-page fic-shelf">
      <div className="fic-hero fic-feature-hero">
        <DotPattern />
        <div>
          <h1 className="fic-hero-title fic-serif">{'书架'}</h1>
          <p className="fic-hero-sub fic-serif">{`${books.length} 部作品`}</p>
        </div>
        <div className="fic-hero-side">
          <Btn tone="primary" icon="plus" onClick={() => setCreating((value) => !value)}>
            {creating ? '收起表单' : '新建小说'}
          </Btn>
        </div>
      </div>
      {creating ? (
        <div className="fic-create-box">
          <div className="fic-form">
            <Field label="书名">
              <Input value={title} placeholder="新书的名字" onChange={setTitle} />
            </Field>
            <Field label="题材" hint="可下拉，也可直接输入">
              <ComboBox
                value={genre}
                onChange={setGenre}
                options={GENRES}
                placeholder="例如：玄幻 / 仙侠，或直接输入"
                label="题材"
              />
            </Field>
          </div>
          <div className="fic-create-actions">
            <Btn tone="primary" size="sm" onClick={submit} disabled={submitting || busy}>
              {'创建并打开'}
            </Btn>
            <Btn tone="ghost" size="sm" onClick={() => setCreating(false)}>
              {'取消'}
            </Btn>
            <span className="fic-faint">{'也可以'}</span>
            <button type="button" className="fic-link" onClick={onImport}>
              {'从 JSON 导入一本'}
            </button>
          </div>
        </div>
      ) : null}
      <div className="fic-book-grid">{cards}</div>
      <p className="fic-shelf-note">{'删除的书会移到数据目录下的 trash/，不会立刻销毁。'}</p>
    </div>
  )
}

function BookCard({
  book,
  active,
  onOpen,
  onDelete,
  onRename,
  onCover,
  onRemoveCover,
}: ShelfActions & { book: Book; active: boolean }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(book.title)
  const [broken, setBroken] = useState(false)
  const editingRef = useRef(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const [coverUrl, setCoverUrl] = useState('')
  useEffect(() => {
    let active = true
    setBroken(false)
    setCoverUrl('')
    if (book.coverRev) {
      coverSource(`/api/cover?book=${encodeURIComponent(book.id)}&v=${encodeURIComponent(book.coverRev)}`)
        .then((source) => {
          if (active) setCoverUrl(source)
        })
        .catch(() => {
          if (active) setBroken(true)
        })
    }
    return () => {
      active = false
    }
  }, [book.id, book.coverRev])

  const begin = () => {
    setDraft(book.title)
    editingRef.current = true
    setEditing(true)
  }

  const cancel = () => {
    editingRef.current = false
    setDraft(book.title)
    setEditing(false)
  }

  const save = () => {
    if (!editingRef.current) return
    editingRef.current = false
    setEditing(false)
    const next = draft.trim()
    if (next && next !== book.title) onRename(book.id, next)
  }

  const cover = (
    <div className="fic-book-coverwrap">
      <button
        type="button"
        className="fic-book-cover"
        title="点击上传或更换封面"
        aria-label={`更换《${book.title}》的封面`}
        onClick={() => fileRef.current?.click()}
      >
        {coverUrl && !broken ? (
          <img src={coverUrl} alt="" onError={() => setBroken(true)} />
        ) : (
          <span className="fic-book-covertext">
            <b className="fic-serif">{book.title || '未命名作品'}</b>
            <small>{book.genre || '未定题材'}</small>
          </span>
        )}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onCover(book.id, file)
          event.target.value = ''
        }}
      />
      {book.coverRev ? (
        <button type="button" className="fic-cover-link" onClick={() => onRemoveCover(book.id)}>
          {'恢复默认'}
        </button>
      ) : (
        <span className="fic-cover-hint">{'上传封面'}</span>
      )}
    </div>
  )

  return (
    <Card as="article" className={cx('fic-book', active && 'is-active')}>
      {active ? <ShineBorder shineColor={['#7766ed', '#c092e8']} /> : null}
      {cover}
      <div className="fic-book-body">
        <div className="fic-book-head">
          {editing ? (
            <input
              className="fic-book-rename"
              value={draft}
              autoFocus
              aria-label="书名"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') save()
                if (event.key === 'Escape') cancel()
              }}
              onBlur={save}
            />
          ) : (
            <h3 className="fic-book-title fic-serif">{book.title || '未命名作品'}</h3>
          )}
          {active ? <span className="fic-book-current">{'当前'}</span> : null}
        </div>
        <div className="fic-book-meta">
          {[book.genre, book.status].filter(Boolean).join(' · ') || '未定题材'}
        </div>
        <div className="fic-book-stats">
          <span>
            <b className="fic-num">{nfmt(book.words)}</b>
            {' 字'}
          </span>
          <span>
            <b className="fic-num">{book.chapters}</b>
            {' 章'}
          </span>
          <span>
            <b className="fic-num">{book.characters}</b>
            {' 人'}
          </span>
        </div>
        <div className="fic-book-foot">
          <span className="fic-faint">{timeAgo(book.updatedAt)}</span>
          <div className="fic-book-actions">
            {active ? (
              <Btn tone="ghost" size="sm" onClick={() => onOpen(book.id)}>
                {'继续写'}
              </Btn>
            ) : (
              <Btn tone="line" size="sm" onClick={() => onOpen(book.id)}>
                {'打开'}
              </Btn>
            )}
            <IconBtn icon="edit" title="重命名" onClick={begin} />
            <IconBtn
              icon="trash"
              title="删除"
              tone="danger"
              onClick={async () => {
                if (
                  await confirmDelete(
                    `把《${book.title}》移到回收目录？\n\n数据会保留在 dataDir/trash 下，可以从磁盘找回。`,
                  )
                )
                  onDelete(book.id)
              }}
            />
          </div>
        </div>
      </div>
    </Card>
  )
}
