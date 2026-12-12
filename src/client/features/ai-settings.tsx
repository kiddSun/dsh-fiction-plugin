import { useEffect, useState, useRef } from 'react'
import { API, errorMessage } from '../host/api'
import { Btn, Icon } from '../components/ui'
import styles from './ai-settings.css'

const endpoints = { openai: 'https://api.openai.com/v1', anthropic: 'https://api.anthropic.com' }
const params = {
  temperature: '温度',
  maxTokens: '最大输出 Token',
  contextWindow: '上下文窗口',
  timeout: '超时（秒）',
}
type Model = {
  id: string
  name: string
  model: string
  protocol: keyof typeof endpoints
  baseURL: string
  hasKey?: boolean
} & Partial<Record<keyof typeof params, number>>
type Catalog = { defaultId: string; models: Model[] }
const blank: Model = {
  id: '',
  name: '',
  model: '',
  protocol: 'openai',
  baseURL: endpoints.openai,
  temperature: 0.8,
  maxTokens: 4096,
  contextWindow: 32768,
  timeout: 120,
}
async function call<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(
    API + '/api/ai/' + path,
    body
      ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }
      : { cache: 'no-store' },
  )
  const data = await response.json()
  if (!response.ok) throw Error(data.error || '请求失败')
  return data
}
export function AISettings({ sidebar = false }: { sidebar?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('fiction-open-ai-settings', show)
    return () => window.removeEventListener('fiction-open-ai-settings', show)
  }, [])
  useEffect(() => {
    if (open) dialog.current?.showModal()
  }, [open])
  return (
    <>
      <style>{styles}</style>
      {sidebar ? (
        <button
          type="button"
          data-fiction-ai-settings=""
          className="fic-nav-item"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <span className="fic-nav-icon">
            <Icon name="settings" size={15} />
          </span>
          <span className="fic-nav-label">AI 设置</span>
        </button>
      ) : (
        <Btn size="sm" onClick={() => setOpen(true)}>
          AI 设置
        </Btn>
      )}
      {open && (
        <dialog ref={dialog} className="fic-config" aria-label="AI 模型设置" onClose={() => setOpen(false)}>
          <Settings close={() => dialog.current?.close()} />
        </dialog>
      )}
    </>
  )
}
function Settings({ close }: { close: () => void }) {
  const [catalog, setCatalog] = useState<Catalog>({ models: [], defaultId: '' })
  const [draft, setDraft] = useState<Model>(blank)
  const [key, setKey] = useState('')
  const [clear, setClear] = useState(false)
  const [busy, setBusy] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const stored = catalog.models.find((m) => m.id === draft.id)
  function select(m = blank) {
    setKey('')
    setClear(false)
    setDraft(m)
    setError('')
    setMessage('')
  }
  function patch(fields: Partial<Model>) {
    setDraft({ ...draft, ...fields })
    setError('')
    setMessage('')
  }
  async function action(kind: 'save' | 'delete' | 'default' | 'test' | 'load') {
    if (kind === 'delete' && !window.confirm('删除此模型及其本地密钥？')) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (kind === 'test') {
        const { ms } = await call<{ ms: number }>('test', { id: draft.id })
        setMessage('连接成功 · ' + ms + ' ms')
        return
      }
      const next = await call<Catalog>(
        'models',
        kind === 'load'
          ? undefined
          : kind === 'save'
            ? { ...draft, action: kind, apiKey: key, clearKey: clear }
            : { id: draft.id, action: kind },
      )
      setCatalog(next)
      const id = kind === 'save' && !draft.id ? next.models[next.models.length - 1]?.id : draft.id
      select(next.models.find((m) => m.id === (kind === 'delete' || kind === 'load' ? next.defaultId : id)))
      if (kind !== 'load') setMessage(kind === 'delete' ? '已删除' : '已保存到本机')
      window.dispatchEvent(new Event('fiction-models-changed'))
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void action('load')
  }, [])
  const dirty = stored !== draft || !!key || clear
  const same = stored?.baseURL === draft.baseURL && stored.protocol === draft.protocol
  return (
    <>
      <header>
        <strong>AI 模型设置</strong>
        <Btn onClick={close} title="关闭">
          关闭
        </Btn>
      </header>
      <fieldset disabled={busy}>
        <aside>
          {catalog.models.map((m) => (
            <Btn key={m.id} active={draft.id === m.id} onClick={() => select(m)}>
              {m.name}
              {m.id === catalog.defaultId ? ' · 默认' : ''}
            </Btn>
          ))}
          <Btn tone="line" onClick={() => select()}>
            ＋ 添加模型
          </Btn>
        </aside>
        <section>
          <label>
            配置名称
            <input
              value={draft.name}
              placeholder="例如：长篇创作"
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          <label>
            接口协议
            <select
              value={draft.protocol}
              onChange={(e) => {
                const protocol = e.target.value as Model['protocol']
                setKey('')
                patch({ protocol, baseURL: endpoints[protocol] })
              }}
            >
              <option value="openai">OpenAI Chat Completions</option>
              <option value="anthropic">Anthropic Messages</option>
            </select>
          </label>
          <label>
            Base URL
            <input
              type="url"
              spellCheck={false}
              value={draft.baseURL}
              onChange={(e) => {
                setKey('')
                patch({ baseURL: e.target.value })
              }}
            />
          </label>
          <label>
            API Key
            <input
              type="password"
              autoComplete="new-password"
              value={key}
              onChange={(e) => {
                setClear(false)
                setKey(e.target.value)
              }}
              placeholder={
                same && stored?.hasKey && !clear ? '已设置 · 留空保留原密钥' : '请输入密钥，本机服务可留空'
              }
            />
          </label>
          {stored?.hasKey &&
            same &&
            /^http[s]?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(draft.baseURL) && (
              <label>
                <input
                  type="checkbox"
                  checked={clear}
                  onChange={(e) => {
                    setKey('')
                    setClear(e.target.checked)
                  }}
                />
                清除本机服务密钥
              </label>
            )}
          <label>
            模型名称
            <input
              value={draft.model}
              placeholder="填写服务商提供的模型 ID"
              onChange={(e) => patch({ model: e.target.value })}
            />
          </label>
          <details>
            <summary>高级参数</summary>
            <div>
              {(Object.keys(params) as (keyof typeof params)[]).map((p) => (
                <label key={p}>
                  {params[p]}
                  <input
                    type="number"
                    step={p === 'temperature' ? 0.1 : 1}
                    value={draft[p] ?? ''}
                    onChange={(e) =>
                      patch({ [p]: e.target.value === '' ? undefined : e.target.valueAsNumber })
                    }
                  />
                </label>
              ))}
            </div>
          </details>
          <p>
            密钥以明文保存在本机用户目录。仅向指定服务发送鉴权信息和必要内容。保存后可测试连接，测试会发出一次简短请求。
          </p>
          <div role="status" className={error ? 'fic-error-text' : ''}>
            {busy ? '正在处理…' : error || message}
          </div>
          <footer>
            {stored && <Btn onClick={() => action('delete')}>删除</Btn>}
            <Btn tone="line" disabled={dirty} onClick={() => action('test')}>
              测试连接
            </Btn>
            <Btn disabled={dirty || draft.id === catalog.defaultId} onClick={() => action('default')}>
              设为默认
            </Btn>
            <Btn tone="primary" onClick={() => action('save')}>
              保存
            </Btn>
          </footer>
        </section>
      </fieldset>
    </>
  )
}
