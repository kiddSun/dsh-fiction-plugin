import { writingAPI } from './api'

export type Model = { id: string; name: string; model: string; baseURL: string }
export type Models = { defaultId: string; models: Model[] }
export type Preview = {
  task: 'polishSelection' | 'novelWriting'
  input: string
  version: string
  previewHash: string
  missing: string[]
}
export type Summary = {
  chapterId: string
  status: 'empty' | 'missing' | 'stale' | 'ready'
  calls: number
  summary?: string
  events?: string[]
  characters?: string[]
  foreshadowing?: string[]
  ending?: string
}
type JobEvent = { text?: string; done?: boolean; error?: string; completed?: number; total?: number }

async function request(path: string, data?: object, signal?: AbortSignal) {
  const response = await fetch(writingAPI + path, {
    cache: 'no-store',
    signal,
    ...(data && {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
    }),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(
      response.status === 404 && path === 'models'
        ? '尚未安装 AI 模型配置模块。'
        : body?.error || 'AI 服务请求失败',
    )
  }
  return response
}
export async function ai<T>(path: string, data?: object, signal?: AbortSignal): Promise<T> {
  return (await request(path, data, signal)).json()
}

export async function job(
  path: string,
  data: object,
  signal: AbortSignal,
  receive: (event: JobEvent) => void,
) {
  signal.throwIfAborted()
  const jobId = crypto.randomUUID()
  const cancel = () => void ai('cancel', { jobId }).catch(() => {})
  signal.addEventListener('abort', cancel, { once: true })
  const poll = document.location.protocol === 'file:' || typeof ReadableStream === 'undefined'
  const handle = (event: JobEvent) => {
    signal.throwIfAborted()
    if (event.error) throw new Error(event.error)
    receive(event)
    return event.done
  }
  try {
    const response = await request(path, { ...data, jobId, poll }, signal)
    if (poll) {
      let offset = 0
      while (true) {
        signal.throwIfAborted()
        const result = await ai<{ events: JobEvent[]; offset: number }>(
          'jobs?jobId=' + jobId + '&offset=' + offset,
          undefined,
          signal,
        )
        for (const event of result.events) if (handle(event)) return
        offset = result.offset
        await new Promise((resolve) => setTimeout(resolve, 250))
      }
    }
    const reader = response.body?.getReader()
    if (!reader) throw new Error('当前客户端不支持流式读取。')
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const { value, done } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const lines = buffer.split('\n')
      buffer = done ? '' : lines.pop() || ''
      for (const line of lines) if (line.trim() && handle(JSON.parse(line))) return
      if (done) throw new Error('生成连接中断，已保留收到的内容。')
    }
  } catch (e) {
    if (!signal.aborted) cancel()
    throw e
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}
