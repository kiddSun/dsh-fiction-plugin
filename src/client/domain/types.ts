export interface Relation {
  targetId: string
  kind: string
  note: string
}

interface RecordBase {
  id: string
  createdAt?: string
  updatedAt?: string
}

export interface Volume extends RecordBase {
  title?: string
  summary?: string
  theme?: string
  status?: string
}

export interface Chapter extends RecordBase {
  volumeId?: string
  title?: string
  pov?: string
  summary?: string
  beats?: string
  hook?: string
  status?: string
  words?: number
}

export interface Character extends RecordBase {
  name?: string
  role?: string
  realm?: string
  factionId?: string
  age?: string
  desire?: string
  fear?: string
  flaw?: string
  arc?: string
  speech?: string
  secret?: string
  status?: string
  tags?: string[]
  relations?: Relation[]
  note?: string
}

export interface Instance extends RecordBase {
  title?: string
  kind?: string
  volumeId?: string
  level?: string
  status?: string
  entry?: string
  rules?: string
  goals?: string
  obstacles?: string
  cost?: string
  rewards?: string
  involved?: string[]
  span?: string
  stages?: string
  summary?: string
}

export interface Faction extends RecordBase {
  name?: string
  kind?: string
  leaderId?: string
  goal?: string
  resource?: string
  rule?: string
  status?: string
  action?: string
  relations?: Relation[]
  note?: string
}

export interface Thread extends RecordBase {
  title?: string
  plantedIn?: string
  payoffIn?: string
  status?: string
  note?: string
}

export interface Realm extends RecordBase {
  name?: string
  rank?: number
  traits?: string
  note?: string
}

export interface Rule extends RecordBase {
  title?: string
  text?: string
}

export interface TimelineEvent extends RecordBase {
  time?: string
  event?: string
}

export interface Meta {
  title?: string
  oneLiner?: string
  theme?: string
  genre?: string
  audience?: string
  targetWords?: number
  status?: string
  updatedAt?: string
}

export interface World {
  premise: string
  tone: string
  realms: Realm[]
  rules: Rule[]
  timeline: TimelineEvent[]
}

export interface NovelState {
  version: number
  rev: number
  meta: Meta
  world: World
  volumes: Volume[]
  chapters: Chapter[]
  characters: Character[]
  instances: Instance[]
  factions: Faction[]
  threads: Thread[]
}

export interface Entities {
  volume: Volume
  chapter: Chapter
  character: Character
  instance: Instance
  faction: Faction
  thread: Thread
  realm: Realm
  rule: Rule
  timeline: TimelineEvent
}

export type Entity = keyof Entities
export type Editable = Entities & { meta: Meta; world: Pick<World, 'premise' | 'tone'> }
export type EditableEntity = keyof Editable
export type Patch = Partial<Editable[EditableEntity]>
export type Direction = -1 | 1
export type View =
  | 'overview'
  | 'outline'
  | 'content'
  | 'characters'
  | 'instances'
  | 'factions'
  | 'threads'
  | 'world'
  | 'method'
  | 'shelf'
export type Focus = { entity: Entity; id: string }
export type Navigate = (view: View, entity?: Entity, id?: string) => void

export interface EditorProps {
  state: NovelState
  focus: Focus | null
  update: <E extends EditableEntity>(entity: E, id: string | null, fields: Partial<Editable[E]>) => void
  add: <E extends Entity>(entity: E, fields?: Partial<Entities[E]>) => string
  remove: (entity: Entity, id: string) => Promise<void>
  move: (entity: Entity, id: string, direction: Direction) => Promise<void>
}

export interface Book {
  id: string
  title: string
  genre: string
  status: string
  createdAt: string
  updatedAt: string
  words: number
  chapters: number
  volumes: number
  characters: number
  coverRev: string
}

export interface Library {
  version: number
  rev: number
  activeId: string
  books: Book[]
}

export interface CreateBookFields {
  title: string
  genre: string
  targetWords?: number
}
