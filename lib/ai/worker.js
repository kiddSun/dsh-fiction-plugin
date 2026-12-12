// Isolate provider SDKs from host credentials, tracing flags and callbacks.
import { workerData, parentPort } from 'node:worker_threads'
import { SYSTEM_PROMPTS } from './prompts.js'

const { config, key, task, input, streaming } = workerData
try {
  const { protocol, model, baseURL, temperature, maxTokens } = config
  const options = {
    model,
    apiKey: key || 'local',
    maxRetries: 0,
    ...(temperature != null && { temperature }),
    ...(task === 'test' ? { maxTokens: 16 } : maxTokens != null && { maxTokens }),
  }
  const client = {
    baseURL,
    fetch: (url, init) => {
      if (new URL(url).origin !== new URL(baseURL).origin) throw Error('endpoint')
      // Some SDKs infer bearer auth for custom hosts. Respect the selected wire protocol.
      const headers = new Headers(init.headers)
      headers.delete('authorization')
      headers.delete('x-api-key')
      if (key) {
        if (protocol === 'anthropic') headers.set('x-api-key', key)
        else headers.set('authorization', 'Bearer ' + key)
      }
      return fetch(url, { ...init, headers, redirect: 'error' })
    },
  }
  const chat =
    protocol === 'anthropic'
      ? new (await import('@langchain/anthropic')).ChatAnthropic({ ...options, clientOptions: client })
      : new (await import('@langchain/openai')).ChatOpenAI({
          ...options,
          configuration: client,
          useResponsesApi: false,
          streamUsage: false,
        })
  const messages = []
  if (SYSTEM_PROMPTS[task]) messages.push(['system', SYSTEM_PROMPTS[task]])
  messages.push(['human', input])
  const send = ({ content }) => {
    const text =
      typeof content === 'string'
        ? content
        : content
            .filter((x) => x.type === 'text')
            .map((x) => x.text)
            .join('')
    if (text) parentPort.postMessage({ text })
  }
  if (streaming) for await (const chunk of await chat.stream(messages)) send(chunk)
  else send(await chat.invoke(messages))
  parentPort.postMessage({ done: true })
} catch (error) {
  const message = {
    401: '密钥无效',
    403: '没有访问权限',
    404: '模型或接口不存在',
    429: '调用频率或额度受限',
    400: '模型参数或请求内容不受支持',
  }[error.status]
  parentPort.postMessage({ error: message || '模型请求失败，请检查网络、地址及模型参数' })
}
