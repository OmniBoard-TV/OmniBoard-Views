export type NodeInfo = { id: string; label: string; kind: string; text: string; x: number; y: number }
export type FilmDraft = {
  title: string
  brief: string
  aspect: '16:9' | '9:16' | '1:1' | '4:5'
  seconds: number
}
export interface Omni {
  project: { get(): Promise<{ projectId: string; canvasId: string; name: string }> }
  canvas: {
    list(options: { offset: number; limit: number }): Promise<{ total: number; nodes: NodeInfo[] }>
    addText(input: { title: string; text: string }): Promise<{ id: string }>
    addCodeFilm?(input: FilmDraft): Promise<{ id: string }>
    focus(id: string): Promise<unknown>
  }
  state: { get(): Promise<string | null>; set(data: string): Promise<unknown> }
}
declare global {
  interface Window {
    omni?: Omni
  }
}
export type Info = { id: string; name: string; category: string; description: string; tags: string[] }
export type Item = Info & {
  author: string
  official: boolean
  version: string
  bytes: number
  sha256: string
  file: string
  license: string
}
export type Registry = { schemaVersion: 1; items: Item[] }
export type Row = string[]
export type Summary = { label: string; value: string; progress?: number }
export interface StudioContext {
  app: HTMLElement
  root: HTMLElement
  controls: HTMLElement
  rows: Row[]
  values: string[]
  selected: number
  select(index: number): void
  change(index?: number): void
  reference(index: number): HTMLElement | undefined
  status(message: string): void
  signal: AbortSignal
}

export type Desk = {
  /** Rebase row references following a structural edit, before recording the new state. */
  reorder?(before: Row[], after: Row[]): void
  enhance?: (context: StudioContext) => void
  empty?: (context: StudioContext) => void
  inputs: string[]
  defaults?: string[]
  columns: string[]
  samples: Row[]
  start?: (lines: string[]) => Row[]
  calculate: (
    rows: Row[],
    values: string[],
  ) => { stats: Summary[]; output: string; invalid?: boolean; segments?: { label: string; weight: number }[] }
  film?: boolean
  choices?: Record<string, string[]>
  illustrate?: (
    root: HTMLElement,
    rows: Row[],
    values: string[],
    change: (index?: number) => void,
    selected: number,
  ) => void
  file?: string
}
