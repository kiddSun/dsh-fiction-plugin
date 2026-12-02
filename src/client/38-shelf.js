function timeAgo(iso) {
  const time = new Date(iso ?? '').getTime()
  if (!Number.isFinite(time)) return ''
  const diff = Date.now() - time
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 30 * 24 * 60 * 60 * 1000) return `${Math.floor(diff / 86400000)} 天前`
  return new Date(time).toLocaleDateString('zh-CN')
}

function FirstRun({ onCreate, onImport, creating, error }) {
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('')
  const [target, setTarget] = useState(1200000)
  const [busy, setBusy] = useState(false)
  const [localError, setLocalError] = useState('')

  const submit = async () => {
    if (busy) return
    setBusy(true)
    setLocalError('')
    try {
      const id = await onCreate({ title: title.trim() || '未命名作品', genre, targetWords: Number(target) || 1200000 })
      if (!id) setLocalError('创建失败，请重试；如果一直失败，看一下保存目录是否可写。')
    } catch (cause) {
      setLocalError(`创建失败：${cause?.message ?? cause}`)
    } finally {
      setBusy(false)
    }
  }

  return h('div', { className: 'fic-welcome' },
    h('div', { className: 'fic-welcome-inner' },
      h('div', { className: 'fic-mark fic-mark-lg fic-serif', 'aria-hidden': 'true' }, '書'),
      h('h1', { className: 'fic-welcome-title fic-serif' }, '先建一本'),
      h('p', { className: 'fic-welcome-sub fic-serif' }, '每本书的故事、人物、副本、势力完全独立。之后可以在「书架」里随时切换，互不干扰。'),
      (error || localError) ? h('p', { className: 'fic-error-text' }, error || localError) : null,
      h('div', { className: 'fic-welcome-form' },
        h(Field, { label: '书名', wide: true },
          h(Input, { value: title, placeholder: '例如：雾隐山河', onChange: setTitle })),
        h(Field, { label: '题材', hint: '可下拉，也可直接输入' }, h(ComboBox, { value: genre, onChange: setGenre, options: GENRES, placeholder: '例如：玄幻 / 仙侠，或直接输入', label: '题材' })),
        h(Field, { label: '目标字数' }, h(Input, { type: 'number', value: target, onChange: (value) => setTarget(value) }))),
      h('div', { className: 'fic-welcome-actions' },
        h(Btn, { tone: 'primary', onClick: submit, disabled: busy || creating, icon: 'plus' }, busy || creating ? '正在建…' : '开始写'),
        h(Btn, { tone: 'ghost', icon: 'upload', onClick: onImport }, '从 JSON 导入'),
        h('span', { className: 'fic-faint' }, '导入会新建一本书，不覆盖现有数据'))))
}

function Shelf({ library, state, bookId, onCreate, onOpen, onDelete, onRename, onImport, onCover, onRemoveCover, busy }) {
  const [creating, setCreating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [title, setTitle] = useState('')
  const [genre, setGenre] = useState('')

  const books = library?.books ?? []
  const liveSummary = (book) => {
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

  const cards = books.map((raw) => h(BookCard, {
    key: raw.id,
    book: liveSummary(raw),
    active: raw.id === bookId,
    onOpen,
    onDelete,
    onRename,
    onCover,
    onRemoveCover,
  }))

  return h('div', { className: 'fic-page' },
    h('div', { className: 'fic-hero' },
      h('div', null,
        h('div', { className: 'fic-eyebrow' }, '书架'),
        h('h1', { className: 'fic-hero-title fic-serif' }, '你的小说'),
        h('p', { className: 'fic-hero-sub fic-serif' }, '每本书独立存一份数据。切换只影响面板和 AI 的默认目标，不会动到别的书。')),
      h('div', { className: 'fic-hero-side' },
        h(Btn, { tone: 'primary', icon: 'plus', onClick: () => setCreating((value) => !value) }, creating ? '收起表单' : '新建小说'))),

    creating ? h('div', { className: 'fic-create-box' },
      h('div', { className: 'fic-form' },
        h(Field, { label: '书名' }, h(Input, { value: title, placeholder: '新书的名字', onChange: setTitle })),
        h(Field, { label: '题材', hint: '可下拉，也可直接输入' }, h(ComboBox, { value: genre, onChange: setGenre, options: GENRES, placeholder: '例如：玄幻 / 仙侠，或直接输入', label: '题材' }))),
      h('div', { className: 'fic-create-actions' },
        h(Btn, { tone: 'primary', size: 'sm', onClick: submit, disabled: submitting || busy }, '创建并打开'),
        h(Btn, { tone: 'ghost', size: 'sm', onClick: () => setCreating(false) }, '取消'),
        h('span', { className: 'fic-faint' }, '也可以' ),
        h('button', { type: 'button', className: 'fic-link', onClick: onImport }, '从 JSON 导入一本'))) : null,

    h('div', { className: 'fic-book-grid' }, cards),

    h('p', { className: 'fic-shelf-note' }, '删除的书会移到数据目录下的 trash/，不会立刻销毁。'))
}

function BookCard({ book, active, onOpen, onDelete, onRename, onCover, onRemoveCover }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(book.title)
  const [broken, setBroken] = useState(false)
  const editingRef = useRef(false)
  const fileRef = useRef(null)

  useEffect(() => { setBroken(false) }, [book.coverRev])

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

  const coverUrl = book.coverRev ? `${API}/api/cover?book=${book.id}&v=${book.coverRev}` : ''

  const cover = h('div', { className: 'fic-book-coverwrap' },
    h('button', {
      type: 'button', className: 'fic-book-cover', title: '点击上传或更换封面',
      'aria-label': `更换《${book.title}》的封面`,
      onClick: () => fileRef.current?.click(),
    },
    coverUrl && !broken
      ? h('img', { src: coverUrl, alt: '', onError: () => setBroken(true) })
      : h('span', { className: 'fic-book-covertext' },
          h('b', { className: 'fic-serif' }, book.title || '未命名作品'),
          h('small', null, book.genre || '未定题材'))),
    h('input', {
      ref: fileRef, type: 'file', accept: 'image/png,image/jpeg,image/webp', style: { display: 'none' },
      onChange: (event) => {
        const file = event.target.files?.[0]
        if (file) onCover(book.id, file)
        event.target.value = ''
      },
    }),
    book.coverRev
      ? h('button', { type: 'button', className: 'fic-cover-link', onClick: () => onRemoveCover(book.id) }, '恢复默认')
      : h('span', { className: 'fic-cover-hint' }, '上传封面'))

  return h('article', { className: cx('fic-book', active && 'is-active') },
    h('div', { className: 'fic-book-spine', 'aria-hidden': 'true' }),
    cover,
    h('div', { className: 'fic-book-body' },
      h('div', { className: 'fic-book-head' },
        editing
          ? h('input', {
              className: 'fic-book-rename', value: draft, autoFocus: true,
              'aria-label': '书名',
              onChange: (event) => setDraft(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter') save()
                if (event.key === 'Escape') cancel()
              },
              onBlur: save,
            })
          : h('h3', { className: 'fic-book-title fic-serif' }, book.title || '未命名作品'),
        active ? h('span', { className: 'fic-book-current' }, '当前') : null),
      h('div', { className: 'fic-book-meta' }, [book.genre, book.status].filter(Boolean).join(' · ') || '未定题材'),
      h('div', { className: 'fic-book-stats' },
        h('span', null, h('b', { className: 'fic-num' }, nfmt(book.words)), ' 字'),
        h('span', null, h('b', { className: 'fic-num' }, book.chapters), ' 章'),
        h('span', null, h('b', { className: 'fic-num' }, book.characters), ' 人')),
      h('div', { className: 'fic-book-foot' },
        h('span', { className: 'fic-faint' }, timeAgo(book.updatedAt)),
        h('div', { className: 'fic-book-actions' },
          active
            ? h(Btn, { tone: 'ghost', size: 'sm', onClick: () => onOpen(book.id) }, '继续写')
            : h(Btn, { tone: 'line', size: 'sm', onClick: () => onOpen(book.id) }, '打开'),
          h(IconBtn, { icon: 'edit', title: '重命名', onClick: begin }),
          h(IconBtn, {
            icon: 'trash', title: '删除', tone: 'danger',
            onClick: () => {
              if (window.confirm(`把《${book.title}》移到回收目录？\n\n数据会保留在 dataDir/trash 下，可以从磁盘找回。`)) onDelete(book.id)
            },
          })))))
}
