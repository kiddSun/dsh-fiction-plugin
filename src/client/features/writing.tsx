import type { MouseEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Btn } from '../components/ui'
import type { NovelState } from '../domain/types'
import { copyText, countWords } from '../domain/novel'
import { errorMessage } from '../host/api'
import { ai, job, Models, Preview, Summary } from '../host/writing'
import styles from './writing.css'

const fields = { text: '正文', summary: '本章梗概', beats: '场景节拍', hook: '章末钩子', volume: '卷梗概' }
export function selectWritingText(event: MouseEvent, bookId: string) {
  const area = event.target
  if (!(area instanceof HTMLTextAreaElement) || !area.dataset.writing) return null
  const { selectionStart: start, selectionEnd: end, value: source } = area
  const selection = source.slice(start, end)
  if (!selection.trim()) return null
  event.preventDefault()
  return {
    bookId,
    area,
    x: event.clientX,
    y: event.clientY,
    chapterId: area.dataset.chapter || '',
    volumeId: area.dataset.volume || '',
    field: area.dataset.writing as keyof typeof fields,
    start,
    end,
    selection,
    source,
  }
}
export type WritingTarget = NonNullable<ReturnType<typeof selectWritingText>>
export function SelectionMenu({
  target,
  close,
  write,
}: {
  target: WritingTarget
  close: () => void
  write: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.style.left = Math.max(4, Math.min(target.x, window.innerWidth - dialog.offsetWidth - 6)) + 'px'
    dialog.style.top = Math.max(4, Math.min(target.y, window.innerHeight - dialog.offsetHeight - 6)) + 'px'
    return () => dialog.close()
  }, [target])
  const edit = async (action: string) => {
    const { area, source, selection, start, end } = target
    ref.current?.close()
    close()
    if (action === 'write') {
      write()
      return
    }
    if (action === 'copy' || action === 'cut') {
      if (!(await copyText(selection))) {
        window.alert('复制失败，请使用键盘快捷键。')
        return
      }
      if (action === 'copy') return
    }
    let value = ''
    if (action === 'paste') {
      try {
        value = await navigator.clipboard.readText()
      } catch {
        window.alert('无法访问剪贴板，请使用键盘快捷键。')
        return
      }
      if (!value) return
    }
    if (
      !area.isConnected ||
      area.value !== source ||
      (area.dataset.chapter || '') !== target.chapterId ||
      (area.dataset.volume || '') !== target.volumeId ||
      area.dataset.writing !== target.field
    )
      return
    area.focus()
    if (action === 'all') {
      area.select()
      return
    }
    area.setRangeText(value, start, end, 'end')
    area.dispatchEvent(new Event('input', { bubbles: true }))
  }
  return (
    <dialog
      className="fic-write-menu"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <style>{styles}</style>
      {Object.entries({
        write: target.field === 'text' ? '✦ 使用 AI 润色选文' : '✦ 使用 AI 编写正文',
        copy: '复制',
        cut: '剪切',
        paste: '粘贴',
        all: '全选',
      }).map(([key, title]) => (
        <Btn key={key} onClick={() => void edit(key)}>
          {title}
        </Btn>
      ))}
    </dialog>
  )
}

type Props = {
  bookId: string
  state: NovelState
  target: WritingTarget | null
  close: () => void
  prepare: () => Promise<void>
  applied: (id: string, words: number) => Promise<void>
}
const labels = { ready: '已生成', missing: '未生成', stale: '待更新', empty: '空白' }
export function WritingPanel({ bookId, state, target, close, prepare, applied }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const controller = useRef<AbortController | null>(null)
  const [models, setModels] = useState<Models['models']>([])
  const [modelId, setModel] = useState('')
  const [chapterId, setChapter] = useState(target?.chapterId || '')
  const [requirements, setRequirements] = useState('')
  const [targetWords, setWords] = useState(1000)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [rows, setRows] = useState<Summary[]>([])
  const [output, setOutput] = useState('')
  const [version, setVersion] = useState('')
  const [busy, setBusy] = useState('加载中')
  const [message, setMessage] = useState('')
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [total, setTotal] = useState(0)
  const outputRef = useRef<HTMLPreElement>(null)
  const follow = useRef(true)
  useEffect(() => {
    if (follow.current && outputRef.current) {
      const section = outputRef.current.closest('section')
      if (section) section.scrollTop = section.scrollHeight
    }
  }, [output])
  const model = models.find((m) => m.id === modelId)
  const chapter = state.chapters.find((c) => c.id === chapterId)
  const volume = state.volumes.find((v) => v.id === target?.volumeId)
  const chapters = new Map(state.chapters.map((c, index) => [c.id, { ...c, index }]))
  const volumes = new Map(state.volumes.map((v) => [v.id, v.title || '未命名卷']))
  const title = (id: string) => chapters.get(id)?.title || '未命名章节'
  const selection = target && {
    bookId,
    chapterId,
    field: target.field,
    volumeId: target.volumeId,
    start: target.start,
    end: target.end,
    selection: target.selection,
    source: target.source,
  }
  const polish = target?.field === 'text'
  const heading = polish ? 'AI 润色选文' : 'AI 编写正文'
  const [complete, setComplete] = useState(false)
  const payload = {
    ...selection,
    modelId,
    requirements,
    targetWords: polish ? undefined : targetWords,
    expected: model?.baseURL,
  }

  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    let disposed = false
    void (async () => {
      try {
        await prepare()
        if (disposed) return
        setReady(true)
        const list = await ai<Models>('models')
        if (disposed) return
        setModels(list.models)
        setModel(list.defaultId || list.models[0]?.id || '')
      } catch (e) {
        if (!disposed) setMessage(errorMessage(e))
      } finally {
        if (!disposed) setBusy('')
      }
    })()
    return () => {
      disposed = true
      controller.current?.abort()
      dialog.close()
    }
  }, [])

  const summaries = async (signal?: AbortSignal) => {
    const result = await ai<{ summaries: Summary[] }>(
      'summaries?bookId=' + encodeURIComponent(bookId) + '&modelId=' + encodeURIComponent(modelId),
      undefined,
      signal,
    )
    if (!signal?.aborted) setRows(result.summaries)
    return result.summaries
  }
  useEffect(() => {
    if (!ready || target) return
    const request = new AbortController()
    setRows([])
    void summaries(request.signal).catch((e) => {
      if (!request.signal.aborted) setMessage(errorMessage(e))
    })
    return () => request.abort()
  }, [ready, modelId])

  const [revision, setRevision] = useState(0)
  const [warning, setWarning] = useState('')
  useEffect(() => {
    setPreview(null)
    setWarning('')
    if (!target || !ready || !model || !chapter) return
    const request = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const result = await ai<Preview>('context', payload, request.signal)
        if (result.task !== (polish ? 'polishSelection' : 'novelWriting')) {
          throw new Error('写作服务版本未更新，请完全退出 DSH 后重新打开。')
        }
        if (!request.signal.aborted) setPreview(result)
      } catch (e) {
        if (!request.signal.aborted) setWarning(errorMessage(e))
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [ready, modelId, chapterId, requirements, targetWords, revision])

  async function run(label: string, fn: (signal: AbortSignal) => Promise<void>) {
    if (controller.current) return
    const request = new AbortController()
    controller.current = request
    setMessage('')
    setBusy(label)
    setProgress(0)
    setTotal(0)
    try {
      await fn(request.signal)
      if (request.signal.aborted) setMessage('已停止生成')
    } catch (e) {
      setMessage(request.signal.aborted ? '已停止生成' : errorMessage(e))
    } finally {
      controller.current = null
      setBusy('')
    }
  }

  function generate(ids: string[]) {
    if (!model || !ids.length) return
    void run('生成摘要', async (signal) => {
      const entries = (await summaries(signal)).filter(
        (row) => ids.includes(row.chapterId) && row.status !== 'empty',
      )
      const calls = entries.reduce((sum, row) => sum + (row.calls || 1), 0)
      signal.throwIfAborted()
      if (
        !entries.length ||
        !window.confirm(
          `将把 ${entries.length} 章正文发送到 ${model.baseURL} 生成摘要，预计 ${calls} 次请求，可能产生费用。确认继续？`,
        )
      )
        return
      setTotal(entries.length)
      try {
        await job(
          'summaries/generate',
          { bookId, chapterIds: entries.map((x) => x.chapterId), modelId, expected: model.baseURL },
          signal,
          (event) => {
            if (event.completed) setProgress(event.completed)
          },
        )
        setMessage('摘要已更新')
      } finally {
        if (target) setRevision((x) => x + 1)
        else await summaries()
      }
    })
  }
  function write() {
    if (!preview) return
    void run(polish ? '正在润色' : '生成正文', async (signal) => {
      setComplete(false)
      follow.current = true
      setVersion(preview.version)
      setOutput('')
      await job(
        'write',
        { ...payload, version: preview.version, previewHash: preview.previewHash },
        signal,
        (event) => {
          if (event.text) setOutput((prev) => prev + event.text)
        },
      )
      signal.throwIfAborted()
      setComplete(true)
      setMessage(polish ? '润色完成，确认后仅替换本章选文。' : '生成完成，请确认后写入。')
    })
  }
  function apply(mode: string) {
    void run('写入中', async () => {
      const result = await ai<{ words: number }>('apply', { ...selection, version, mode, text: output })
      await applied(chapterId, result.words)
      close()
    })
  }
  function settings() {
    if (!document.querySelector('[data-fiction-ai-settings]')) {
      setMessage('请先安装 AI 模型配置模块。')
      return
    }
    ref.current?.close()
    close()
    window.dispatchEvent(new Event('fiction-open-ai-settings'))
  }
  const stale = rows.filter((x) => x.status === 'stale')
  const missing = rows.filter((x) => x.status === 'missing')
  const stop = busy.startsWith('生成') || busy === '正在润色'
  const disabled = !!busy
  return (
    <dialog
      className="fic-writing"
      aria-label={target ? heading : '章节摘要管理'}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (busy !== '写入中') close()
      }}
    >
      <style>{styles}</style>
      <header>
        <strong>{target ? '✦ ' + heading : '章节摘要管理'}</strong>
        <Btn disabled={busy === '写入中'} onClick={close}>
          关闭
        </Btn>
      </header>
      <section
        onScroll={(event) => {
          const el = event.currentTarget
          follow.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 35
        }}
      >
        <div className="fic-hint">
          《{state.meta.title}》{volume?.title}{' '}
          {chapter && ' · 第' + (state.chapters.indexOf(chapter) + 1) + '章 ' + title(chapterId)}{' '}
          {target &&
            ' · ' +
              fields[target.field] +
              ' 第 ' +
              (Array.from(target.source.slice(0, target.start)).length + 1) +
              ' 字附近'}
        </div>
        {target?.field === 'volume' && (
          <label>
            本卷目标章节
            <select
              className="fic-select"
              value={chapterId}
              disabled={disabled || !!output}
              onChange={(e) => setChapter(e.target.value)}
            >
              <option value="">请选择本卷章节</option>
              {state.chapters
                .filter((c) => c.volumeId === target.volumeId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {title(c.id)}
                  </option>
                ))}
            </select>
            {!state.chapters.some((c) => c.volumeId === target.volumeId) && '请先在本卷添加章节。'}
          </label>
        )}
        {models.length ? (
          <label>
            使用模型
            <select
              className="fic-select"
              value={modelId}
              disabled={disabled}
              onChange={(e) => setModel(e.target.value)}
            >
              {models.map((m) => (
                <option value={m.id} key={m.id}>
                  {m.name} · {m.model}
                </option>
              ))}
            </select>
            <span className="fic-hint">仅向 {model?.baseURL} 发送生成所需内容</span>
          </label>
        ) : (
          ready &&
          !disabled && (
            <Btn tone="line" onClick={settings}>
              前往 AI 设置
            </Btn>
          )
        )}
        {target ? (
          <>
            <div>
              {polish ? '原文' : '已选内容'}
              <pre>{target.selection}</pre>
            </div>
            <label>
              {polish ? '润色要求（可选）' : '写作要求（可选）'}
              <textarea
                disabled={disabled}
                className="fic-area"
                rows={2}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder={
                  polish ? '例如，精简重复表达，保留人物说话的语气' : '例如，延续人物视角，增加动作与对白'
                }
              />
            </label>
            {polish ? (
              <div className="fic-hint">
                只润色本章选文，参考本章上下文、全书风格和已有的相邻章节摘要。确认前不会改动原文。
              </div>
            ) : (
              <label>
                目标字数
                <input
                  disabled={disabled}
                  className="fic-input"
                  type="number"
                  min="1"
                  value={targetWords || ''}
                  onChange={(e) => setWords(Number(e.target.value))}
                />
              </label>
            )}
            {ready && model && chapter && !preview && !warning && (
              <span className="fic-hint">整理上下文中…</span>
            )}
            {warning && <div className="fic-error-text">{warning}</div>}
            {preview && (
              <>
                <details>
                  <summary>查看将发送的上下文</summary>
                  <Btn disabled={disabled} onClick={() => setRevision((n) => n + 1)}>
                    刷新预览
                  </Btn>
                  <pre>{preview.input}</pre>
                </details>
                {!!preview.missing.length && (
                  <div>
                    摘要缺失或过期：{preview.missing.map(title).join('、')}。可跳过，直接生成正文。
                    <Btn disabled={disabled} onClick={() => generate(preview.missing)}>
                      补齐摘要
                    </Btn>
                  </div>
                )}
              </>
            )}
            {output && (
              <div>
                {polish ? '润色预览' : '预览'} · {countWords(output)} 字
                <pre ref={outputRef} className="fic-write-output">
                  {output}
                </pre>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              全书 {state.chapters.length} 章 · 已生成 {rows.filter((x) => x.status === 'ready').length} ·
              待更新 {stale.length} · 未生成 {missing.length}
            </div>
            <div>
              <Btn
                tone="primary"
                disabled={!model || disabled || (!missing.length && !stale.length)}
                onClick={() => generate([...missing, ...stale].map((x) => x.chapterId))}
              >
                补齐全书摘要
              </Btn>
              <Btn
                disabled={!model || disabled || !stale.length}
                onClick={() => generate(stale.map((x) => x.chapterId))}
              >
                更新过期摘要
              </Btn>
            </div>
            {rows.map((row, i) => {
              const item = chapters.get(row.chapterId)
              const group = item?.volumeId
              return (
                <div key={row.chapterId}>
                  {(i === 0 || group !== chapters.get(rows[i - 1].chapterId)?.volumeId) && (
                    <strong>{volumes.get(group || '') || '未归卷'}</strong>
                  )}
                  <div className="fic-summary-row">
                    <details>
                      <summary>
                        第 {(item?.index ?? i) + 1} 章 · {title(row.chapterId)} · {labels[row.status]}
                      </summary>
                      {row.summary && (
                        <pre>
                          {[
                            row.summary,
                            row.events?.length ? '【事件】' : '',
                            ...(row.events || []),
                            row.characters?.length ? '【人物变化】' : '',
                            ...(row.characters || []),
                            row.foreshadowing?.length ? '【伏笔】' : '',
                            ...(row.foreshadowing || []),
                            row.ending && '【结尾】' + row.ending,
                          ]
                            .filter(Boolean)
                            .join('\n')}
                        </pre>
                      )}
                    </details>
                    {row.status !== 'empty' && (
                      <Btn size="sm" disabled={!model || disabled} onClick={() => generate([row.chapterId])}>
                        {row.summary ? '重新生成' : '生成'}
                      </Btn>
                    )}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </section>
      <footer>
        <span role="status">
          {busy || message}
          {busy === '生成摘要' && total > 0 && (
            <>
              {' '}
              · {progress} / {total} 章 <progress max={total} value={progress} />
            </>
          )}
        </span>
        {stop && (
          <Btn tone="line" onClick={() => controller.current?.abort()}>
            {polish ? '停止润色' : '停止生成'}
          </Btn>
        )}
        {target && !disabled && (
          <>
            {output && (
              <>
                <Btn onClick={async () => setMessage((await copyText(output)) ? '已复制' : '复制失败')}>
                  复制
                </Btn>
                {polish ? (
                  <Btn tone="line" disabled={!complete} onClick={() => apply('replace')}>
                    确认替换选文
                  </Btn>
                ) : (
                  <Btn tone="line" onClick={() => apply('append')}>
                    追加到章节正文
                  </Btn>
                )}
              </>
            )}
            <Btn tone="primary" disabled={!preview || (!polish && targetWords < 1)} onClick={write}>
              {polish ? (output ? '重新润色' : '开始润色') : output ? '重新生成' : '开始生成'}
            </Btn>
          </>
        )}
      </footer>
    </dialog>
  )
}
