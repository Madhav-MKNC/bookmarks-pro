export interface Entry {
  id: string
  title: string
  url: string
  parentId: string
  folderPath: string
  dateAdded: number
}

export interface Folder {
  id: string
  title: string
  parentId: string | null
  depth: number
  path: string
  count: number
}

export interface Meta {
  tags: string[]
  note: string
  starred: boolean
  opens: number
  lastOpened: number
  category: string
}

export const EMPTY_META: Meta = Object.freeze({
  tags: [],
  note: '',
  starred: false,
  opens: 0,
  lastOpened: 0,
  category: '',
})

export type SortMode = 'recent' | 'title' | 'opens' | 'folder'
export type ViewMode = 'grid' | 'list'

export type Scope =
  | { kind: 'all' }
  | { kind: 'starred' }
  | { kind: 'untagged' }
  | { kind: 'recent' }
  | { kind: 'duplicates' }
  | { kind: 'github' }
  | { kind: 'category'; id: string }
  | { kind: 'folder'; id: string }

export interface EditorState {
  mode: 'new' | 'edit'
  id?: string
}

export interface SaveData {
  title: string
  url: string
  parentId: string
  tags: string[]
  note: string
  starred: boolean
  category: string
}
