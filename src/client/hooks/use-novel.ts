import { useState, useEffect, useRef, useCallback } from 'react'
import type {
  CreateBookFields,
  Direction,
  Editable,
  EditableEntity,
  Entities,
  Entity,
  Library,
  NovelState,
  Patch,
} from '../domain/types'
import { uid, patchLocal, appendLocal, removeLocal, moveLocal, readFileAsDataUrl } from '../domain/novel'
import { errorMessage, apiGet, apiPost, postBeforeClose } from '../host/api'

interface SaveEntry {
  bookId: string
  entity: EditableEntity
  id: string
  patch: Patch
  attempts: number
}

export function useNovel() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [state, setState] = useState<NovelState | null>(null)
  const [bookId, setBookId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(0)
  const [booting, setBooting] = useState(true)
  const [switching, setSwitching] = useState(false)

  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const buffer = useRef(new Map<string, SaveEntry>())
  const inflight = useRef(new Map<string, Promise<void>>())
  const bookIdRef = useRef<string | null>(null)

  const syncPending = useCallback(() => setPending(buffer.current.size), [])

  const setChapterWords = useCallback((id: string, chapterId: string, words: number) => {
    if (bookIdRef.current === id) {
      setState((current) => (current ? patchLocal(current, 'chapter', chapterId, { words }) : current))
    }
  }, [])

  const setCurrentBook = useCallback((id: string | null, nextState: NovelState | null) => {
    bookIdRef.current = id
    setBookId(id)
    setState(nextState)
  }, [])

  const loadBook = useCallback(
    async (id: string | null) => {
      setSwitching(true)
      try {
        const result = await apiPost('/api/reload', id ? { bookId: id } : {})
        setCurrentBook(result.book?.id ?? null, result.state ?? null)
        if (result.activeId) setLibrary((prev) => (prev ? { ...prev, activeId: result.activeId } : prev))
        setError('')
      } catch (cause) {
        setError(`打开失败：${errorMessage(cause)}`)
      } finally {
        setSwitching(false)
      }
    },
    [setCurrentBook],
  )

  const boot = useCallback(async () => {
    setBooting(true)
    try {
      const lib = await apiGet('/api/library')
      setLibrary(lib)
      if (lib.books.length > 0) await loadBook(lib.activeId)
      else setCurrentBook(null, null)
      setError('')
    } catch (cause) {
      setError(`读取书架失败：${errorMessage(cause)}`)
    } finally {
      setBooting(false)
    }
  }, [loadBook, setCurrentBook])

  useEffect(() => {
    void boot()
  }, [boot])

  useEffect(() => {
    apiGet('/api/health')
      .then((health) => {
        if (health.degraded) setError(`无法读取作品数据 ${health.degraded}。请用「导入」恢复，避免覆盖原稿。`)
      })
      .catch(() => {})
  }, [])

  const flush = useCallback(
    (key: string): Promise<void> => {
      const running = inflight.current.get(key)
      if (running) return running

      const promise = (async () => {
        const entry = buffer.current.get(key)
        if (!entry) return
        const timer = timers.current.get(key)
        if (timer) {
          clearTimeout(timer)
          timers.current.delete(key)
        }
        const patch = entry.patch
        entry.patch = {}
        if (Object.keys(patch).length === 0) {
          buffer.current.delete(key)
          syncPending()
          return
        }
        try {
          await apiPost('/api/op', {
            bookId: entry.bookId,
            entity: entry.entity,
            action: 'upsert',
            id: entry.id,
            patch,
          })
          entry.attempts = 0
          setError('')
          if (Object.keys(entry.patch).length === 0) buffer.current.delete(key)
          else
            timers.current.set(
              key,
              setTimeout(() => {
                timers.current.delete(key)
                void flush(key)
              }, 0),
            )
        } catch (cause) {
          entry.attempts = (entry.attempts ?? 0) + 1
          entry.patch = { ...patch, ...entry.patch }
          setError(`保存失败：${errorMessage(cause)}`)
          if (entry.attempts <= 5) {
            timers.current.set(
              key,
              setTimeout(() => {
                timers.current.delete(key)
                void flush(key)
              }, 1200 * entry.attempts),
            )
          } else {
            // Preserve the failed patch so a later explicit save can retry it.
            setError(`保存失败：${errorMessage(cause)}（已停止重试，请检查后重新编辑）`)
          }
        } finally {
          syncPending()
        }
      })()

      inflight.current.set(key, promise)
      promise.finally(() => {
        if (inflight.current.get(key) === promise) inflight.current.delete(key)
      })
      return promise
    },
    [syncPending],
  )

  const flushAll = useCallback(async () => {
    await Promise.all(Array.from(buffer.current.keys()).map((key) => flush(key)))
  }, [flush])

  const saveForWriting = useCallback(async () => {
    // One save may already be in flight while newer edits remain buffered.
    await Promise.all([...inflight.current.values()])
    await flushAll()
    if (buffer.current.size) throw new Error('请先解决保存错误，再使用 AI 写作。')
  }, [flushAll])

  const queue = useCallback(
    (entity: EditableEntity, id: string, fields: Patch) => {
      const current = bookIdRef.current
      if (!current) return
      const key = `${current}:${entity}:${id}`
      let entry = buffer.current.get(key)
      if (!entry) {
        entry = { bookId: current, entity, id, patch: {}, attempts: 0 }
        buffer.current.set(key, entry)
      }
      Object.assign(entry.patch, fields)
      syncPending()
      const timer = timers.current.get(key)
      if (timer) clearTimeout(timer)
      timers.current.set(
        key,
        setTimeout(() => {
          timers.current.delete(key)
          void flush(key)
        }, 550),
      )
    },
    [flush, syncPending],
  )

  const update = useCallback(
    <E extends EditableEntity>(entity: E, id: string | null, fields: Partial<Editable[E]>) => {
      setState((current) => (current ? patchLocal(current, entity, id, fields) : current))
      queue(entity, id ?? '-', fields)
    },
    [queue],
  )

  const add = useCallback(
    <E extends Entity>(entity: E, fields: Partial<Entities[E]> = {}) => {
      const id = uid(entity)
      const item = { id, createdAt: new Date().toISOString(), ...fields }
      setState((current) => (current ? appendLocal(current, entity, item) : current))
      queue(entity, id, fields)
      void flush(`${bookIdRef.current}:${entity}:${id}`)
      return id
    },
    [flush, queue],
  )

  const remove = useCallback(
    async (entity: Entity, id: string) => {
      const current = bookIdRef.current
      if (!current) return
      const key = `${current}:${entity}:${id}`
      await flush(key)
      const timer = timers.current.get(key)
      if (timer) clearTimeout(timer)
      timers.current.delete(key)
      buffer.current.delete(key)
      syncPending()
      setState((value) => (value ? removeLocal(value, entity, id) : value))
      try {
        await apiPost('/api/op', { bookId: current, entity, action: 'delete', id })
      } catch (cause) {
        setError(`删除失败：${errorMessage(cause)}`)
        void loadBook(current)
      }
    },
    [flush, loadBook, syncPending],
  )

  const move = useCallback(
    async (entity: Entity, id: string, direction: Direction) => {
      const current = bookIdRef.current
      if (!current) return
      await flush(`${current}:${entity}:${id}`)
      setState((value) => (value ? moveLocal(value, entity, id, direction) : value))
      try {
        await apiPost('/api/op', { bookId: current, entity, action: 'move', id, direction })
      } catch (cause) {
        setError(`排序失败：${errorMessage(cause)}`)
        void loadBook(current)
      }
    },
    [flush, loadBook],
  )

  const switchBook = useCallback(
    async (id: string) => {
      if (id === bookIdRef.current) return
      await flushAll()
      try {
        const result = await apiPost('/api/library', { action: 'select', id })
        setLibrary(result.library)
        await loadBook(id)
      } catch (cause) {
        setError(`切换失败：${errorMessage(cause)}`)
      }
    },
    [flushAll, loadBook],
  )

  const createBook = useCallback(
    async (fields: CreateBookFields) => {
      await flushAll()
      try {
        const result = await apiPost('/api/library', { action: 'create', ...fields })
        setLibrary(result.library)
        setCurrentBook(result.id, result.state)
        setError('')
        return result.id
      } catch (cause) {
        setError(`新建失败：${errorMessage(cause)}`)
        return null
      }
    },
    [flushAll, setCurrentBook],
  )

  const importBook = useCallback(
    async (data: unknown, title?: string) => {
      await flushAll()
      try {
        const result = await apiPost('/api/library', { action: 'import', state: data, title })
        setLibrary(result.library)
        setCurrentBook(result.id, result.state)
        setError('')
        return result.id
      } catch (cause) {
        setError(`导入失败：${errorMessage(cause)}`)
        return null
      }
    },
    [flushAll, setCurrentBook],
  )

  const renameBook = useCallback(async (id: string, title: string) => {
    try {
      const result = await apiPost('/api/library', { action: 'rename', id, title })
      setLibrary(result.library)
      if (id === bookIdRef.current) {
        setState((value) => (value ? { ...value, meta: { ...value.meta, title } } : value))
      }
      return true
    } catch (cause) {
      setError(`改名失败：${errorMessage(cause)}`)
      return false
    }
  }, [])

  const deleteBook = useCallback(
    async (id: string) => {
      await flushAll()
      try {
        const result = await apiPost('/api/library', { action: 'delete', id })
        setLibrary(result.library)
        if (id === bookIdRef.current) {
          if (result.activeId) await loadBook(result.activeId)
          else setCurrentBook(null, null)
        }
        return true
      } catch (cause) {
        setError(`删除失败：${errorMessage(cause)}`)
        return false
      }
    },
    [flushAll, loadBook, setCurrentBook],
  )

  const replace = useCallback(
    async (next: NovelState) => {
      const current = bookIdRef.current
      if (!current) return
      for (const timer of timers.current.values()) clearTimeout(timer)
      timers.current.clear()
      buffer.current.clear()
      syncPending()
      try {
        await apiPost('/api/replace', { bookId: current, state: next })
        await loadBook(current)
        setError('')
      } catch (cause) {
        setError(`导入失败：${errorMessage(cause)}`)
      }
    },
    [loadBook, syncPending],
  )

  const uploadCover = useCallback(async (id: string, file?: File) => {
    if (!file) return false
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('封面只支持 PNG / JPEG / WebP 图片')
      return false
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('封面请小于 4MB')
      return false
    }
    try {
      const data = await readFileAsDataUrl(file)
      const result = await apiPost('/api/cover', { bookId: id, data })
      setLibrary(result.library)
      setError('')
      return true
    } catch (cause) {
      setError(`封面上传失败：${errorMessage(cause)}`)
      return false
    }
  }, [])

  const removeCover = useCallback(async (id: string) => {
    try {
      const result = await apiPost('/api/cover', { bookId: id, remove: true })
      setLibrary(result.library)
      return true
    } catch (cause) {
      setError(`恢复默认封面失败：${errorMessage(cause)}`)
      return false
    }
  }, [])

  const refreshLibrary = useCallback(async () => {
    try {
      const lib = await apiGet('/api/library')
      setLibrary(lib)
    } catch {
      /* 忽略 */
    }
  }, [])

  useEffect(() => {
    const onHide = () => {
      for (const entry of buffer.current.values()) {
        if (Object.keys(entry.patch).length === 0) continue
        postBeforeClose('/api/op', {
          bookId: entry.bookId,
          entity: entry.entity,
          action: 'upsert',
          id: entry.id,
          patch: entry.patch,
        })
      }
      buffer.current.clear()
    }
    window.addEventListener('pagehide', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      onHide()
    }
  }, [])

  return {
    library,
    state,
    bookId,
    booting,
    switching,
    error,
    pending,
    boot,
    loadBook,
    refreshLibrary,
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
    replace,
    setError,
    setChapterWords,
    flushAll,
    saveForWriting,
  }
}
