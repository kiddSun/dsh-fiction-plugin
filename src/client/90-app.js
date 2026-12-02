const NAV = [
  { key: 'overview', label: '总览', icon: 'overview' },
  { key: 'outline', label: '大纲', icon: 'outline' },
  { key: 'content', label: '正文', icon: 'doc' },
  { key: 'characters', label: '人物', icon: 'characters' },
  { key: 'instances', label: '副本', icon: 'instances' },
  { key: 'factions', label: '势力', icon: 'factions' },
  { key: 'threads', label: '伏笔', icon: 'threads' },
  { key: 'world', label: '设定', icon: 'world' },
  { key: 'method', label: '方法', icon: 'method' },
]

function App() {
  const novel = useNovel()
  const {
    library, state, bookId, booting, switching, error, pending,
    boot, loadBook, switchBook, createBook, importBook, renameBook, deleteBook,
    uploadCover, removeCover, update, add, remove, move, setError,
  } = novel

  const [view, setView] = useState('overview')
  const [focus, setFocus] = useState(null)
  const [dir, setDir] = useState('')
  const fileRef = useRef(null)
  const previousBook = useRef(null)

  useEffect(() => {
    apiGet('/api/health').then((health) => setDir(health.dir || '')).catch(() => {})
  }, [])

  useEffect(() => {
    if (previousBook.current && previousBook.current !== bookId) {
      setView((current) => (current === 'shelf' ? current : 'overview'))
      setFocus(null)
    }
    previousBook.current = bookId
  }, [bookId])

  const go = useCallback((next, entity, id) => {
    setFocus(entity && id ? { entity, id } : null)
    setView(next)
  }, [])

  const createVolume = useCallback(() => {
    const id = add('volume', { title: '新的一卷', status: '构思', summary: '', theme: '' })
    go('outline', 'volume', id)
  }, [add, go])

  const doExport = useCallback(() => {
    if (!state) return
    const name = (state.meta.title || '未命名作品').replace(/[\\/:*?"<>|]/g, '_')
    download(`${name}.md`, exportMarkdown(state))
  }, [state])

  const doImport = useCallback((file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        void importBook(parsed?.state ?? parsed, parsed?.state?.meta?.title ?? parsed?.meta?.title).then((id) => {
          if (id) setView('overview')
        })
      } catch (cause) {
        setError(`文件不是合法 JSON：${cause?.message ?? cause}`)
      }
    }
    reader.readAsText(file)
  }, [importBook, setError])

  const openShelf = useCallback(() => go('shelf'), [go])

  if (booting || !library) {
    return h('div', { className: 'fic-root' },
      h('style', null, STYLE),
      h('div', { className: 'fic-loading' },
        h('p', { className: 'fic-serif' }, '正在打开书架…'),
        error ? h('p', { className: 'fic-error-text' }, error) : null,
        error ? h(Btn, { tone: 'line', onClick: () => void boot() }, '重试') : null))
  }

  if (library.books.length === 0) {
    return h('div', { className: 'fic-root' },
      h('style', null, STYLE),
      h(FirstRun, {
        error,
        creating: switching,
        onCreate: (fields) => createBook(fields),
        onImport: () => fileRef.current?.click(),
      }),
      h('input', {
        ref: fileRef, type: 'file', accept: 'application/json,.json', style: { display: 'none' },
        onChange: (event) => { doImport(event.target.files?.[0]); event.target.value = '' },
      }))
  }

  if (!state) {
    return h('div', { className: 'fic-root' },
      h('style', null, STYLE),
      h('div', { className: 'fic-loading' },
        h('p', { className: 'fic-serif' }, '正在翻开这本书…'),
        error ? h('p', { className: 'fic-error-text' }, error) : null,
        h('div', { className: 'fic-loading-actions' },
          h(Btn, { tone: 'line', onClick: () => void loadBook(library.activeId) }, '重试'),
          h(Btn, { tone: 'ghost', onClick: openShelf }, '打开书架'))))
  }

  const counts = {
    outline: state.chapters.length,
    content: state.chapters.length,
    characters: state.characters.length,
    instances: state.instances.length,
    factions: state.factions.length,
    threads: state.threads.filter((thread) => thread.status === '未回收' || thread.status === '进行中').length,
    shelf: library.books.length,
  }

  const viewBody = (() => {
    switch (view) {
      case 'outline': return h(Outline, { key: bookId, state, update, add, remove, move, focus })
      case 'content': return h(Content, { key: bookId, state, bookId, update, go })
      case 'characters': return h(Characters, { key: bookId, state, update, add, remove, focus })
      case 'instances': return h(Instances, { key: bookId, state, update, add, remove, focus })
      case 'factions': return h(Factions, { key: bookId, state, update, add, remove, focus })
      case 'threads': return h(Threads, { key: bookId, state, update, add, remove, focus })
      case 'world': return h(World, { key: bookId, state, update, add, remove, move })
      case 'method': return h(Method)
      case 'shelf': return h(Shelf, {
        library, state, bookId, busy: switching,
        onCreate: createBook,
        onOpen: (id) => { void switchBook(id); setView('overview') },
        onDelete: deleteBook,
        onRename: renameBook,
        onCover: uploadCover,
        onRemoveCover: removeCover,
        onImport: () => fileRef.current?.click(),
      })
      default: return h(Dashboard, { key: bookId, state, go, onAddVolume: createVolume })
    }
  })()

  const header = h('header', { className: 'fic-top' },
    h('div', { className: 'fic-mark fic-serif', 'aria-hidden': 'true' }, '書'),
    h('button', { type: 'button', className: 'fic-bookswitch', onClick: openShelf, title: '切换小说 / 书架' },
      h('span', { className: 'fic-top-title fic-serif' }, state.meta.title || '未命名作品'),
      h('span', { className: 'fic-caret', 'aria-hidden': 'true' }, '⌄')),
    h('div', { className: 'fic-top-spacer' }),
    h('div', { className: 'fic-save', 'aria-live': 'polite', title: pending > 0 ? '正在写入磁盘' : '所有改动已写入磁盘' },
      h('i', { className: cx('fic-save-dot', pending > 0 && 'is-busy') }),
      h('span', null, pending > 0 ? '保存中…' : '已保存')),
    h('div', { className: 'fic-top-actions' },
      h(Btn, { tone: 'ghost', size: 'sm', icon: 'upload', onClick: () => fileRef.current?.click() }, '导入'),
      h(Btn, { tone: 'ghost', size: 'sm', icon: 'download', onClick: doExport }, '导出'),
      h(Btn, { tone: 'ghost', size: 'sm', icon: 'refresh', onClick: () => void loadBook(bookId) }, '重读')),
    h('input', {
      ref: fileRef, type: 'file', accept: 'application/json,.json', style: { display: 'none' },
      onChange: (event) => { doImport(event.target.files?.[0]); event.target.value = '' },
    }))

  const errorBar = error ? h('div', { className: 'fic-error', role: 'alert' },
    h('span', null, error),
    h('button', { type: 'button', className: 'fic-link', onClick: () => setError('') }, '知道了')) : null

  const navButton = (item) => {
    const active = view === item.key
    return h('button', {
      key: item.key, type: 'button',
      className: cx('fic-nav-item', active && 'is-active', item.key === 'shelf' && 'is-shelf'),
      onClick: () => go(item.key),
      'aria-label': item.label,
      'aria-current': active ? 'page' : undefined,
    },
    h('span', { className: 'fic-nav-icon' }, h(Icon, { name: item.icon, size: 15 })),
    h('span', { className: 'fic-nav-label' }, item.label),
    counts[item.key] ? h('span', { className: 'fic-nav-count fic-num' }, counts[item.key]) : null)
  }

  const navItems = NAV.map(navButton)
  const shelfEntry = navButton({ key: 'shelf', label: '书架', icon: 'books' })

  const railFoot = h('div', { className: 'fic-rail-foot' },
    dir ? h('p', { className: 'fic-dir', title: dir }, dir.replace(/^.*?\.dsh\//, '~/.dsh/')) : null,
    h('p', { className: 'fic-hint' }, `${library.books.length} 本书 · 自动保存`))

  const rail = h('nav', { className: 'fic-rail', 'aria-label': '小说工作台' },
    navItems,
    h('div', { className: 'fic-rail-spacer' }),
    shelfEntry,
    railFoot)
  const main = h('main', { className: 'fic-main' }, viewBody)
  const body = h('div', { className: 'fic-body' }, rail, main)

  return h('div', { className: 'fic-root' },
    h('style', null, STYLE),
    header,
    errorBar,
    body)
}
