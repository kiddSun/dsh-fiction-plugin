import type {
  Book,
  CreateBookFields,
  Direction,
  EditableEntity,
  Entity,
  Library,
  NovelState,
  Patch,
} from '../domain/types'

const ROUTE_SEGMENT = '/dsh-fiction-9c41'

export const API = (() => {
  try {
    const url = new URL(document.baseURI)
    const prefix = /^https?:$/.test(url.protocol) ? url.pathname.replace(/\/+$/, '') : ''
    return prefix + ROUTE_SEGMENT
  } catch {
    return ROUTE_SEGMENT
  }
})()

type ContentPath = `/api/content?${string}`
type GetPath = '/api/health' | '/api/library' | ContentPath

interface Health {
  dir: string
  degraded: string | null
}
interface Manuscript {
  text: string
  words: number
}
interface LibraryResult {
  library: Library
}
interface CreatedBook extends LibraryResult {
  id: string
  state: NovelState
}
interface ReloadResult {
  activeId: string
  book: Book | null
  state: NovelState | null
}
type LibraryAction =
  | ({ action: 'create' } & CreateBookFields)
  | { action: 'import'; state: unknown; title?: string }
  | { action: 'select' | 'delete'; id: string }
  | { action: 'rename'; id: string; title: string }

type Upsert = { bookId: string; action: 'upsert'; entity: EditableEntity; id: string; patch: Patch }
type Operation =
  | Upsert
  | { bookId: string; action: 'delete'; entity: Entity; id: string }
  | { bookId: string; action: 'move'; entity: Entity; id: string; direction: Direction }
type SaveContent = { bookId: string; chapterId: string; text: string }

export function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause)
}

async function request(path: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(API + path, init)
  if (!response.ok) {
    const body: { error?: string } | null = await response.json().catch(() => null)
    throw new Error(body?.error || `HTTP ${response.status}`)
  }
  return response.json()
}

export function apiGet(path: '/api/health'): Promise<Health>
export function apiGet(path: '/api/library'): Promise<Library>
export function apiGet(path: ContentPath): Promise<Manuscript>
export function apiGet(path: GetPath): Promise<unknown> {
  return request(path, { cache: 'no-store' })
}

export function apiPost(
  path: '/api/library',
  body: Extract<LibraryAction, { action: 'create' | 'import' }>,
): Promise<CreatedBook>
export function apiPost(
  path: '/api/library',
  body: { action: 'delete'; id: string },
): Promise<LibraryResult & { activeId: string }>
export function apiPost(path: '/api/library', body: LibraryAction): Promise<LibraryResult>
export function apiPost(path: '/api/reload', body: { bookId?: string }): Promise<ReloadResult>
export function apiPost(path: '/api/content', body: SaveContent): Promise<{ words: number }>
export function apiPost(
  path: '/api/cover',
  body: { bookId: string } & ({ data: string } | { remove: true }),
): Promise<LibraryResult>
export function apiPost(path: '/api/op', body: Operation): Promise<unknown>
export function apiPost(path: '/api/replace', body: { bookId: string; state: NovelState }): Promise<unknown>
export function apiPost(path: string, body: object): Promise<unknown> {
  return request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function coverSource(path: string) {
  return API + path
}

export function postBeforeClose(path: '/api/op' | '/api/content', body: Upsert | SaveContent) {
  const payload = new Blob([JSON.stringify(body)], { type: 'application/json' })
  navigator.sendBeacon?.(API + path, payload)
}

export function confirmDelete(message: string) {
  return window.confirm(message)
}

export function download(name: string, text: string, type = 'text/markdown;charset=utf-8') {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export const writingAPI = API + '/api/ai/'
