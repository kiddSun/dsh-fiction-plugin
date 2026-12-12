import type { CSSProperties } from 'react'
import { ColumnDivider, useColumnWidth } from './components/column-divider'
import { useState, useEffect, useRef, useCallback } from 'react'
import type { Entity, Focus, View } from './domain/types'
import { cx } from './domain/novel'
import { exportMarkdown } from './domain/export-markdown'
import { errorMessage, apiGet, download } from './host/api'
import { Icon, Btn } from './components/ui'
import { useNovel } from './hooks/use-novel'
import { WritingPanel, SelectionMenu, selectWritingText, WritingTarget } from './features/writing'
import { Dashboard } from './features/dashboard'
import { Outline } from './features/outline'
import { Characters } from './features/characters'
import { Instances } from './features/instances'
import { Factions } from './features/factions'
import { Threads } from './features/threads'
import { World } from './features/world'
import { AISettings } from './features/ai-settings'
import { Method } from './features/method'
import { FirstRun, Shelf } from './features/shelf'
import { Content } from './features/content'
import styles from './styles.css'
import theme from './workspace-theme.css'

const workspaceStyles = styles + '\n' + theme

interface NavItem {
  key: View
  label: string
  icon: string
}

const NAV: NavItem[] = [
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

export function App() {
  const railColumn = useColumnWidth('navigation', 190, 124, 300)
  const novel = useNovel()
  const {
    library,
    state,
    bookId,
    booting,
    switching,
    error,
    pending,
    boot,
    loadBook,
    switchBook,
    createBook,
    importBook,
    renameBook,
    deleteBook,
    uploadCover,
    removeCover,
    update,
    add,
    remove,
    move,
    setError,
    setChapterWords,
    flushAll,
  } = novel

  const [menu, setMenu] = useState<WritingTarget | null>(null)
  const [writing, setWriting] = useState<WritingTarget | 'summaries' | null>(null)
  const [view, setView] = useState<View>('overview')
  const [focus, setFocus] = useState<Focus | null>(null)
  const [dir, setDir] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const refreshEditor = useRef<(() => Promise<boolean>) | null>(null)
  const previousBook = useRef<string | null>(null)

  useEffect(() => {
    apiGet('/api/health')
      .then((health) => setDir(health.dir || ''))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (previousBook.current && previousBook.current !== bookId) {
      setView((current) => (current === 'shelf' ? current : 'overview'))
      setFocus(null)
      setWriting(null)
      setMenu(null)
    }
    previousBook.current = bookId
  }, [bookId])

  const go = useCallback((next: View, entity?: Entity, id?: string) => {
    setFocus(entity && id ? { entity, id } : null)
    setView(next)
  }, [])

  const createVolume = useCallback(() => {
    const id = add('volume', { title: '新的一卷', status: '构思', summary: '', theme: '' })
    go('outline', 'volume', id)
  }, [add, go])

  const doExport = useCallback(async () => {
    if (!state) return
    const name = (state.meta.title || '未命名作品').replace(/[\\/:*?"<>|]/g, '_')
    try {
      await download(`${name}.md`, exportMarkdown(state))
    } catch (cause) {
      setError(`导出失败：${errorMessage(cause)}`)
    }
  }, [state, setError])

  const doImport = useCallback(
    (file?: File) => {
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result))
          void importBook(parsed?.state ?? parsed, parsed?.state?.meta?.title ?? parsed?.meta?.title).then(
            (id) => {
              if (id) setView('overview')
            },
          )
        } catch (cause) {
          setError(`文件不是合法 JSON：${errorMessage(cause)}`)
        }
      }
      reader.readAsText(file)
    },
    [importBook, setError],
  )

  const reload = async () => {
    if (refreshEditor.current && !(await refreshEditor.current())) return
    await flushAll()
    await loadBook(bookId)
  }

  const openShelf = useCallback(() => go('shelf'), [go])

  if (booting || !library) {
    return (
      <div className="fic-root">
        <style>{workspaceStyles}</style>
        <div className="fic-loading">
          <p className="fic-serif">{'正在打开书架…'}</p>
          {error ? <p className="fic-error-text">{error}</p> : null}
          {error ? (
            <Btn tone="line" onClick={() => void boot()}>
              {'重试'}
            </Btn>
          ) : null}
        </div>
      </div>
    )
  }

  if (library.books.length === 0) {
    return (
      <div className="fic-root">
        <style>{workspaceStyles}</style>
        <div style={{alignSelf:"flex-end", padding:12}}><AISettings /></div>
        <FirstRun
          error={error}
          creating={switching}
          onCreate={(fields) => createBook(fields)}
          onImport={() => fileRef.current?.click()}
        />
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          style={{ display: 'none' }}
          onChange={(event) => {
            doImport(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </div>
    )
  }

  if (!state || !bookId) {
    return (
      <div className="fic-root">
        <style>{workspaceStyles}</style>
        <div className="fic-loading">
          <p className="fic-serif">{'正在翻开这本书…'}</p>
          {error ? <p className="fic-error-text">{error}</p> : null}
          <div className="fic-loading-actions">
            <Btn tone="line" onClick={() => void loadBook(library.activeId)}>
              {'重试'}
            </Btn>
            <Btn tone="ghost" onClick={openShelf}>
              {'打开书架'}
            </Btn>
          </div>
        </div>
      </div>
    )
  }

  const counts: Partial<Record<View, number>> = {
    outline: state.chapters.length,
    content: state.chapters.length,
    characters: state.characters.length,
    instances: state.instances.length,
    factions: state.factions.length,
    threads: state.threads.filter((thread) => thread.status === '未回收' || thread.status === '进行中')
      .length,
    shelf: library.books.length,
  }

  const viewBody = (() => {
    switch (view) {
      case 'outline':
        return (
          <Outline
            key={bookId}
            state={state}
            update={update}
            add={add}
            remove={remove}
            move={move}
            focus={focus}
          />
        )
      case 'content':
        return (
          <Content
            key={bookId}
            state={state}
            bookId={bookId}
            update={update}
            setChapterWords={setChapterWords}
            go={go}
            refreshEditor={refreshEditor}
          />
        )
      case 'characters':
        return (
          <Characters key={bookId} state={state} update={update} add={add} remove={remove} focus={focus} />
        )
      case 'instances':
        return (
          <Instances key={bookId} state={state} update={update} add={add} remove={remove} focus={focus} />
        )
      case 'factions':
        return <Factions key={bookId} state={state} update={update} add={add} remove={remove} focus={focus} />
      case 'threads':
        return <Threads key={bookId} state={state} update={update} add={add} remove={remove} focus={focus} />
      case 'world':
        return <World key={bookId} state={state} update={update} add={add} remove={remove} move={move} />
      case 'method':
        return <Method />
      case 'shelf':
        return (
          <Shelf
            library={library}
            state={state}
            bookId={bookId}
            busy={switching}
            onCreate={createBook}
            onOpen={(id) => {
              void switchBook(id)
              setView('overview')
            }}
            onDelete={deleteBook}
            onRename={renameBook}
            onCover={uploadCover}
            onRemoveCover={removeCover}
            onImport={() => fileRef.current?.click()}
          />
        )
      default:
        return <Dashboard key={bookId} state={state} go={go} onAddVolume={createVolume} />
    }
  })()

  const header = (
    <header className="fic-top">
      <div className="fic-mark fic-serif" aria-hidden="true">
        {'書'}
      </div>
      <button type="button" className="fic-bookswitch" onClick={openShelf} title="切换小说 / 书架">
        <span className="fic-top-title fic-serif">{state.meta.title || '未命名作品'}</span>
        <span className="fic-caret" aria-hidden="true">
          {'⌄'}
        </span>
      </button>
      <div className="fic-top-spacer" />
      <div
        className="fic-save"
        aria-live="polite"
        title={pending > 0 ? '正在写入磁盘' : '所有改动已写入磁盘'}
      >
        <i className={cx('fic-save-dot', pending > 0 && 'is-busy')} />
        <span>{pending > 0 ? '保存中…' : '已保存'}</span>
      </div>
      <div className="fic-top-actions">
        <Btn tone="ghost" size="sm" icon="upload" onClick={() => fileRef.current?.click()}>
          {'导入'}
        </Btn>
        <Btn tone="ghost" size="sm" icon="download" onClick={doExport}>
          {'导出'}
        </Btn>
        <Btn tone="ghost" size="sm" icon="refresh" onClick={reload}>
          {'重读'}
        </Btn>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={(event) => {
          doImport(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </header>
  )

  const errorBar = error ? (
    <div className="fic-error" role="alert">
      <span>{error}</span>
      <button type="button" className="fic-link" onClick={() => setError('')}>
        {'知道了'}
      </button>
    </div>
  ) : null

  const navButton = (item: NavItem) => {
    const active = view === item.key
    return (
      <button
        key={item.key}
        type="button"
        className={cx('fic-nav-item', active && 'is-active', item.key === 'shelf' && 'is-shelf')}
        onClick={() => go(item.key)}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
      >
        <span className="fic-nav-icon">
          <Icon name={item.icon} size={15} />
        </span>
        <span className="fic-nav-label">{item.label}</span>
        {counts[item.key] ? <span className="fic-nav-count fic-num">{counts[item.key]}</span> : null}
      </button>
    )
  }

  const writingNav = NAV.slice(0, 3).map(navButton)
  const planningNav = NAV.slice(3, -1).map(navButton)
  const methodEntry = NAV.slice(-1).map(navButton)
  const shelfEntry = navButton({ key: 'shelf', label: '书架', icon: 'books' })

  const railFoot = (
    <div className="fic-rail-foot">
      {dir ? (
        <p className="fic-dir" title={dir}>
          {dir.replace(/^.*?\.dsh\//, '~/.dsh/')}
        </p>
      ) : null}
      <p className="fic-hint">{`${library.books.length} 本书 · 自动保存`}</p>
    </div>
  )

  const rail = (
    <nav className="fic-rail" aria-label="小说工作台">
      <div className="fic-nav-group">{shelfEntry}</div>
      <div className="fic-nav-group">
        <span className="fic-nav-heading">写作</span>
        {writingNav}
        <Btn size="sm" onClick={() => setWriting('summaries')}>章节摘要</Btn>
      </div>
      <div className="fic-nav-group">
        <span className="fic-nav-heading">故事资料</span>
        {planningNav}
      </div>
      <div className="fic-rail-spacer" />
      <AISettings sidebar />
      {methodEntry}
      {railFoot}
    </nav>
  )
  const main = (
    <main className="fic-main" onContextMenu={(event) => {
      const target = selectWritingText(event, bookId)
      if (target) setMenu(target)
    }}>
      {viewBody}
    </main>
  )
  const body = (
    <div className="fic-body" style={{ '--fic-rail-w': `${railColumn.width}px` } as CSSProperties}>
      {rail}
      <ColumnDivider column={railColumn} label="主导航宽度" variant="rail" />
      {main}
    </div>
  )

  return (
    <div className="fic-root">
      <style>{workspaceStyles}</style>
      {header}
      {errorBar}
      {body}
      {menu && menu.bookId === bookId && (
        <SelectionMenu target={menu} close={() => setMenu(null)} write={() => setWriting(menu)} />
      )}
      {writing && (writing === 'summaries' || writing.bookId === bookId) && (
        <WritingPanel
          key={bookId}
          bookId={bookId}
          state={state}
          target={writing === 'summaries' ? null : writing}
          close={() => setWriting(null)}
          prepare={async () => {
            await novel.saveForWriting()
            if (refreshEditor.current && !(await refreshEditor.current())) throw new Error('请先确认正文已保存。')
          }}
          applied={async (id, words) => {
            setChapterWords(bookId, id, words)
            if (refreshEditor.current && !(await refreshEditor.current())) setError('已写入，请重读正文。')
          }}
        />
      )}
    </div>
  )
}
