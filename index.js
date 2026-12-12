import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { dshHomePath } from '@deepseek-ai/dsh-home-paths'
import { defineTool } from '@deepseek-ai/dsh-tools'
import z from '@deepseek-ai/schemastery'

import { createWorkspace, ROUTE } from './lib/workspace.js'

export const name = 'dsh-fiction'
export const inject = ['tools', 'webServer']

export const Config = z.object({
  dataDir: z.string().description('数据目录，留空使用 $DSH_HOME/fiction'),
})

function expandHome(value) {
  if (value === '~') return homedir()
  if (value.startsWith('~/')) return join(homedir(), value.slice(2))
  return value
}

export function apply(ctx, config) {
  const configured = config?.dataDir?.trim()
  const dir = configured ? resolve(expandHome(configured)) : dshHomePath('fiction')
  const { handler, tools } = createWorkspace(dir, ctx.logger)
  ctx.effect(() => ctx.webServer.register({ kind: 'prefix', path: ROUTE, handler }), 'dsh-fiction: http api')
  for (const tool of tools) {
    ctx.effect(() => ctx.tools.register(defineTool(tool)), `dsh-fiction: ${tool.name}`)
  }
  ctx.logger?.info?.(`[fiction] 数据目录：${dir}`)
}
