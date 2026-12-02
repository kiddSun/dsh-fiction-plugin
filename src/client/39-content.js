function Content({ state, bookId, update, go }) {
  const flat = state.chapters
  const { byVolume, loose } = chapterGroups(state)
  const [sel, setSel] = useState(() => flat[0]?.id ?? null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)
  const latest = useRef({ bookId, chapterId: null, text: '', dirty: false })
  const chapter = itemOf(state, 'chapter', sel)

  useEffect(() => {
    if (sel && !itemOf(state, 'chapter', sel)) setSel(state.chapters[0]?.id ?? null)
  }, [state, sel])

  const liveWords = countWords(text)

  const flush = useCallback(async () => {
    const current = latest.current
    if (!current.chapterId || !current.dirty) return
    current.dirty = false
    setSaving(true)
    try {
      const result = await apiPost('/api/content', {
        bookId: current.bookId, chapterId: current.chapterId, text: current.text,
      })
      setStatus(`已保存 · ${nfmt(result.words)} 字`)
      setError('')
      update('chapter', current.chapterId, { words: result.words })
    } catch (cause) {
      current.dirty = true
      setError(`保存失败：${cause?.message ?? cause}`)
      setStatus('未保存')
    } finally {
      setSaving(false)
    }
  }, [update])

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
        setStatus(result.text ? `已载入 · ${nfmt(result.words)} 字` : '还没有正文，可以直接写，或复制下面的写作指令给助手')
      })
      .catch((cause) => {
        if (!cancelled) setError(`读取正文失败：${cause?.message ?? cause}`)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [bookId, sel])

  // 切换书或离开页面时，把没落库的正文用 beacon 送出去
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
    const current = latest.current
    if (!current.dirty || !current.chapterId) return
    current.dirty = false
    const payload = JSON.stringify({ bookId: current.bookId, chapterId: current.chapterId, text: current.text })
    navigator.sendBeacon?.(`${API}/api/content`, new Blob([payload], { type: 'application/json' }))
  }, [bookId])

  const change = (value) => {
    setText(value)
    latest.current = { bookId, chapterId: sel, text: value, dirty: true }
    setStatus('正在输入…')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      void flush()
    }, 600)
  }

  const choose = async (id) => {
    if (id === sel) return
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    await flush()
    setSel(id)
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
      `写完后调用 fiction_content（book: "${bookId}", chapter: "${chapter.id}", action: "write", text: ..., status: "修订"）保存正文。`,
    ].filter(Boolean)
    const ok = await copyText(lines.join('\n'))
    setCopied(ok)
    setTimeout(() => setCopied(false), 2600)
  }

  const listRow = (item, index) => h('button', {
    key: item.id, type: 'button',
    className: cx('fic-chapter-row', item.id === sel && 'is-active'),
    onClick: () => void choose(item.id),
  },
  h('span', { className: 'fic-chapter-index fic-num' }, String(index + 1).padStart(2, '0')),
  h('span', { className: 'fic-chapter-title' }, item.title || '未命名章节'),
  h('span', { className: 'fic-chapter-status' }, h(StatusDot, { tone: statusTone(item.status) }, item.status || '待写')),
  h('span', { className: 'fic-chapter-words fic-num' }, item.words ? nfmt(item.words) : '—'))

  if (flat.length === 0) {
    return h('div', { className: 'fic-detail fic-detail-empty' },
      h('div', null,
        h('p', { className: 'fic-serif fic-empty-line' }, '还没有章节。先去大纲把卷和章节拆出来。'),
        h(Btn, { tone: 'primary', icon: 'outline', onClick: () => go('outline') }, '去大纲')))
  }

  const listPanel = h('div', { className: 'fic-outline-list' },
    state.volumes.map((volume) => {
      const chapters = byVolume.get(volume.id) ?? []
      return h('div', { className: 'fic-volume-block', key: volume.id },
        h('div', { className: 'fic-volume-row is-ghost' },
          h('span', { className: 'fic-volume-index' }, '卷'),
          h('span', { className: 'fic-volume-title' }, volume.title || '未命名卷'),
          h('span', { className: 'fic-volume-count fic-num' }, chapters.length)),
        chapters.map((item, index) => listRow(item, index)))
    }),
    loose.length > 0
      ? h('div', { className: 'fic-volume-block' },
          h('div', { className: 'fic-volume-row is-ghost' }, h('span', { className: 'fic-volume-index' }, '未归卷')),
          loose.map((item, index) => listRow(item, index)))
      : null)

  const listHead = h('div', { className: 'fic-list-head' },
    h('span', { className: 'fic-list-title' }, '正文', h('span', { className: 'fic-count fic-num' }, `${flat.length} 章`)),
    h(IconBtn, { icon: 'outline', title: '去大纲', onClick: () => go('outline') }))

  const emptyDetail = h('div', { className: 'fic-detail fic-detail-empty' },
    h('p', { className: 'fic-muted' }, '左边选一章开始写。'))

  let detail = emptyDetail
  if (chapter) {
    const volumeName = state.volumes.find((volume) => volume.id === chapter.volumeId)?.title || '未归卷'

    const head = h('div', { className: 'fic-write-head' },
      h('div', { className: 'fic-write-title' },
        h('div', { className: 'fic-eyebrow' }, `第 ${chapterIndex} 章 · ${volumeName}`),
        h('input', {
          className: 'fic-title-input', value: chapter.title ?? '', placeholder: '章节标题',
          onChange: (event) => update('chapter', chapter.id, { title: event.target.value }),
        })),
      h('div', { className: 'fic-write-actions' },
        h(Select, {
          value: chapter.status, placeholder: '待写', options: CHAPTER_STATUS,
          onChange: (value) => update('chapter', chapter.id, { status: value }),
        })))

    const toolbar = h('div', { className: 'fic-manuscript-bar' },
      h('span', { className: 'fic-manuscript-label' }, '正文'),
      h('div', { className: 'fic-manuscript-tools' },
        h('span', { className: 'fic-faint' }, saving ? '保存中…' : (status || '自动保存')),
        h(Btn, { tone: 'line', size: 'sm', icon: 'doc', onClick: copyPrompt }, copied ? '已复制指令' : '复制写作指令')))

    const editor = loading
      ? h('div', { className: 'fic-write-loading' }, '正在载入正文…')
      : h('textarea', {
          className: 'fic-manuscript',
          value: text,
          placeholder: '从这里开始写。或者点上方「复制写作指令」，把这一章交给助手起草。',
          onChange: (event) => change(event.target.value),
          onBlur: () => void flush(),
        })

    const foot = h('div', { className: 'fic-write-bar' },
      h('span', null, `正文 ${nfmt(liveWords)} 字（不含空白）`),
      h('span', { className: 'fic-faint' }, '每章独立保存，切换章节先落盘'))

    const main = h('div', { className: 'fic-write-main' },
      toolbar, editor,
      error ? h('p', { className: 'fic-error-text' }, error) : null,
      foot)

    const contextNode = (chapter.summary || chapter.beats || chapter.hook)
      ? h('div', { className: 'fic-context' },
          chapter.summary ? h('p', null, h('b', null, '梗概　'), chapter.summary) : null,
          chapter.beats ? h('p', null, h('b', null, '节拍　'), chapter.beats.replace(/\n/g, ' / ')) : null,
          chapter.hook ? h('p', null, h('b', null, '钩子　'), chapter.hook) : null)
      : h('div', { className: 'fic-context is-empty' },
          h('span', null, '这一章还没有大纲卡片。'),
          h('button', { type: 'button', className: 'fic-link', onClick: () => go('outline', 'chapter', chapter.id) }, '去大纲补'))

    const aiNote = h('div', { className: 'fic-ai-note' },
      h('h4', null, '让 AI 起草这一章'),
      h('p', null, '复制写作指令，粘贴到对话里发送。助手会先读全书架构、本章卡片和上一章结尾，写完存回这里。'),
      h('ol', null,
        h('li', null, '点「复制写作指令」'),
        h('li', null, '粘贴到对话发送'),
        h('li', null, '回来改稿，字数自动同步')))

    const aside = h('aside', { className: 'fic-write-aside' }, contextNode, aiNote)
    const grid = h('div', { className: 'fic-write-grid' }, main, aside)
    detail = h('div', { className: 'fic-detail fic-detail-pad fic-write' }, head, grid)
  }

  return h(Split, { listWidth: 300, listHead, list: listPanel }, detail)
}
