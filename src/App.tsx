import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AppearancePanel } from './components/AppearancePanel'
import { BookmarkCard, BookmarkListHeader, BookmarkRow } from './components/BookmarkItems'
import { BulkBar, BulkEditDialog, BulkMoveDialog, ConfirmDialog } from './components/BulkBar'
import { EditorDrawer } from './components/EditorDrawer'
import { GitHubPanel } from './components/GitHubPanel'
import { ModalPresence } from './components/ModalPresence'
import { Sidebar } from './components/Sidebar'
import { Toasts, type ToastItem } from './components/Toasts'
import { TopBar } from './components/TopBar'
import { Icon } from './components/icons'
import { useBookmarks } from './hooks/useBookmarks'
import { useMeta } from './hooks/useMeta'
import { useStoredState } from './hooks/useStoredState'
import { CATEGORIES, classifyBookmark, mergeTags } from './lib/categorize'
import { duplicateIds, filterEntries, folderSubtree, normalizeBookmarkUrl, sortEntries } from './lib/bookmarks'
import type { StyleId, ThemeId } from './lib/appearance'
import { formatNumber, isTypingTarget } from './lib/format'
import { getStarredRepos, type GithubRepo } from './lib/github'
import {
  EMPTY_META,
  type EditorState,
  type Entry,
  type Meta,
  type SaveData,
  type Scope,
  type SortMode,
  type ViewMode,
} from './types'

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

export default function App() {
  const { entries, folders, loading, error } = useBookmarks()
  const { metas, get, patch, bulkPatch, remove: removeMeta, ready: metaReady } = useMeta()

  const [scope, setScope] = useState<Scope>({ kind: 'all' })
  const [query, setQuery] = useState('')
  const [sort, setSort] = useStoredState<SortMode>('bp.sort', 'recent')
  const [view, setView] = useStoredState<ViewMode>('bp.view.v2', 'grid')
  const [grouped, setGrouped] = useStoredState<boolean>('bp.grouped', false)
  const [theme, setTheme] = useStoredState<ThemeId>('bp.theme', 'aurora')
  const [style, setStyle] = useStoredState<StyleId>('bp.style.v4', 'liquid')
  const [customCategories, setCustomCategories] = useStoredState<string[]>('bp.categories.v1', [])
  const [categoryAliases, setCategoryAliases] = useStoredState<Record<string, string | null>>(
    'bp.categories.aliases.v1',
    {},
  )
  const [appearanceOpen, setAppearanceOpen] = useState(false)
  const [selectMode, setSelectMode] = useState(false)
  const [selected, setSelected] = useState<Set<string>>(() => new Set<string>())
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [bulkEditOpen, setBulkEditOpen] = useState(false)
  const [ghImporting, setGhImporting] = useState(false)
  const [pendingUnstar, setPendingUnstar] = useState<Entry | null>(null)
  const [bulkUnstarOpen, setBulkUnstarOpen] = useState(false)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.style = style
  }, [theme, style])

  const searchRef = useRef<HTMLInputElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const timers = useRef(new Map<number, number>())
  const toastSeq = useRef(0)

  useEffect(() => {
    const element = glowRef.current
    if (!element) return
    let frame = 0
    let x = 0
    let y = 0
    const onMove = (event: PointerEvent) => {
      x = event.clientX
      y = event.clientY
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        element.style.transform = `translate3d(${x - 300}px, ${y - 300}px, 0)`
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  const dismissToast = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer !== undefined) window.clearTimeout(timer)
    timers.current.delete(id)
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>, ttl = 6000) => {
      toastSeq.current += 1
      const id = toastSeq.current
      setToasts((prev) => [...prev, { ...toast, id }])
      const timer = window.setTimeout(() => {
        dismissToast(id)
        toast.onExpire?.()
      }, ttl)
      timers.current.set(id, timer)
    },
    [dismissToast],
  )

  useEffect(
    () => () => {
      for (const timer of timers.current.values()) window.clearTimeout(timer)
      timers.current.clear()
    },
    [],
  )

  const folderIds = useMemo(
    () => (scope.kind === 'folder' ? folderSubtree(folders, scope.id) : null),
    [folders, scope],
  )

  const duplicates = useMemo(() => duplicateIds(entries), [entries])

  const usedCategories = useMemo(() => {
    const used = new Set<string>()
    for (const entry of entries) {
      const category = metas.get(entry.id)?.category
      if (category) used.add(category)
    }
    return [...used]
  }, [entries, metas])

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const entry of entries) {
      const category = metas.get(entry.id)?.category
      if (category) counts.set(category, (counts.get(category) ?? 0) + 1)
    }
    return counts
  }, [entries, metas])

  const categoryList = useMemo(() => {
    const names: string[] = []
    const seen = new Set<string>()
    const add = (raw: string) => {
      const name = raw.trim()
      if (!name) return
      const key = name.toLowerCase()
      if (seen.has(key)) return
      seen.add(key)
      names.push(name)
    }
    for (const name of CATEGORIES) {
      if (Object.prototype.hasOwnProperty.call(categoryAliases, name)) continue
      add(name)
    }
    for (const name of customCategories) add(name)
    for (const name of usedCategories) add(name)
    for (const value of Object.values(categoryAliases)) {
      if (value) add(value)
    }
    return names.sort((a, b) => collator.compare(a, b))
  }, [categoryAliases, customCategories, usedCategories])

  const resolveClassifiedCategory = useCallback(
    (name: string): string => {
      if (!name) return ''
      if (Object.prototype.hasOwnProperty.call(categoryAliases, name)) {
        return categoryAliases[name] ?? ''
      }
      return name
    },
    [categoryAliases],
  )

  const ensureCategory = useCallback(
    (raw: string): string => {
      const name = raw.trim().replace(/\s+/g, ' ')
      if (!name) return ''
      const existing = categoryList.find((item) => item.toLowerCase() === name.toLowerCase())
      if (existing) return existing
      const defaultName = CATEGORIES.find(
        (item) => item.toLowerCase() === name.toLowerCase(),
      )
      if (defaultName) {
        if (Object.prototype.hasOwnProperty.call(categoryAliases, defaultName)) {
          const next = { ...categoryAliases }
          delete next[defaultName]
          setCategoryAliases(next)
        }
        return defaultName
      }
      setCustomCategories([...customCategories, name])
      return name
    },
    [categoryList, categoryAliases, customCategories, setCategoryAliases, setCustomCategories],
  )

  const createCategory = useCallback(
    (raw: string): string | null => {
      const name = raw.trim().replace(/\s+/g, ' ')
      if (!name) return 'Category name cannot be empty'
      const existing = categoryList.find((item) => item.toLowerCase() === name.toLowerCase())
      if (existing) return `"${existing}" already exists`
      const defaultName = CATEGORIES.find((item) => item.toLowerCase() === name.toLowerCase())
      if (defaultName) {
        if (Object.prototype.hasOwnProperty.call(categoryAliases, defaultName)) {
          const next = { ...categoryAliases }
          delete next[defaultName]
          setCategoryAliases(next)
        }
        return null
      }
      setCustomCategories([...customCategories, name])
      return null
    },
    [categoryList, categoryAliases, customCategories, setCategoryAliases, setCustomCategories],
  )

  const renameCategory = useCallback(
    (oldName: string, rawNew: string): string | null => {
      const nextName = rawNew.trim().replace(/\s+/g, ' ')
      if (!nextName) return 'Category name cannot be empty'
      if (nextName === oldName) return null
      const conflict = categoryList.find(
        (item) => item.toLowerCase() === nextName.toLowerCase() && item !== oldName,
      )
      if (conflict) return `"${conflict}" already exists`
      const affected = entries.filter((entry) => get(entry.id).category === oldName)
      if (affected.length) {
        bulkPatch(affected.map((entry) => ({ id: entry.id, changes: { category: nextName } })))
      }
      const nextAliases = { ...categoryAliases }
      for (const [key, value] of Object.entries(nextAliases)) {
        if (value && value.toLowerCase() === oldName.toLowerCase()) nextAliases[key] = nextName
      }
      const defaultOld = CATEGORIES.find((item) => item === oldName)
      if (defaultOld) nextAliases[defaultOld] = nextName
      for (const [key, value] of Object.entries(nextAliases)) {
        if (value !== null && value.toLowerCase() === key.toLowerCase()) delete nextAliases[key]
      }
      setCategoryAliases(nextAliases)
      const defaultNext = CATEGORIES.find(
        (item) => item.toLowerCase() === nextName.toLowerCase(),
      )
      setCustomCategories(
        (defaultNext
          ? customCategories.filter(
              (item) =>
                item.toLowerCase() !== oldName.toLowerCase() &&
                item.toLowerCase() !== nextName.toLowerCase(),
            )
          : [
              ...customCategories.filter(
                (item) =>
                  item.toLowerCase() !== oldName.toLowerCase() &&
                  item.toLowerCase() !== nextName.toLowerCase(),
              ),
              nextName,
            ]
        ),
      )
      if (scope.kind === 'category' && scope.id === oldName) {
        setScope({ kind: 'category', id: nextName })
      }
      pushToast({
        message: affected.length
          ? `Renamed "${oldName}" to "${nextName}", updated ${affected.length} ${
              affected.length === 1 ? 'bookmark' : 'bookmarks'
            }`
          : `Renamed "${oldName}" to "${nextName}"`,
      })
      return null
    },
    [
      categoryList,
      entries,
      get,
      bulkPatch,
      categoryAliases,
      setCategoryAliases,
      setCustomCategories,
      customCategories,
      scope,
      pushToast,
    ],
  )

  const deleteCategory = useCallback(
    (name: string) => {
      const affected = entries.filter((entry) => get(entry.id).category === name)
      if (affected.length) {
        bulkPatch(affected.map((entry) => ({ id: entry.id, changes: { category: '' } })))
      }
      const nextAliases = { ...categoryAliases }
      for (const [key, value] of Object.entries(nextAliases)) {
        if (value && value.toLowerCase() === name.toLowerCase()) nextAliases[key] = null
      }
      const defaultName = CATEGORIES.find((item) => item.toLowerCase() === name.toLowerCase())
      if (defaultName) nextAliases[defaultName] = null
      setCategoryAliases(nextAliases)
      setCustomCategories(
        customCategories.filter((item) => item.toLowerCase() !== name.toLowerCase()),
      )
      if (scope.kind === 'category' && scope.id === name) setScope({ kind: 'all' })
      pushToast({
        message: affected.length
          ? `Deleted "${name}", ${affected.length} ${
              affected.length === 1 ? 'bookmark' : 'bookmarks'
            } moved to Uncategorized`
          : `Deleted "${name}"`,
      })
    },
    [
      entries,
      get,
      bulkPatch,
      categoryAliases,
      setCategoryAliases,
      setCustomCategories,
      customCategories,
      scope,
      pushToast,
    ],
  )

  const bookmarkedUrls = useMemo(
    () => new Set(entries.map((entry) => normalizeBookmarkUrl(entry.url))),
    [entries],
  )

  const scoped = useMemo(() => {
    return entries.filter((entry) => {
      if (scope.kind === 'all') return true
      if (scope.kind === 'folder') return folderIds?.has(entry.parentId) ?? false
      if (scope.kind === 'duplicates') return duplicates.has(entry.id)
      if (scope.kind === 'recent') return (metas.get(entry.id)?.lastOpened ?? 0) > 0
      if (scope.kind === 'github') return false
      if (scope.kind === 'category') {
        const category = metas.get(entry.id)?.category
        return scope.id === 'Uncategorized' ? !category : category === scope.id
      }
      const meta = metas.get(entry.id)
      if (scope.kind === 'starred') return Boolean(meta?.starred)
      return !meta || meta.tags.length === 0
    })
  }, [entries, metas, scope, folderIds, duplicates])

  const filtered = useMemo(() => {
    const result = sortEntries(filterEntries(scoped, metas, query), metas, sort)
    if (scope.kind === 'recent') {
      result.sort(
        (a, b) =>
          (metas.get(b.id)?.lastOpened ?? 0) - (metas.get(a.id)?.lastOpened ?? 0),
      )
    }
    return result
  }, [scoped, metas, query, sort, scope.kind])

  const pinned = useMemo(() => {
    if (scope.kind !== 'all' || query.trim()) return []
    return entries
      .filter((entry) => get(entry.id).starred)
      .sort((a, b) => b.dateAdded - a.dateAdded)
  }, [scope.kind, query, entries, metas, get])

  const pinnedIds = useMemo(() => new Set(pinned.map((entry) => entry.id)), [pinned])

  const displayed = useMemo(
    () => (pinnedIds.size > 0 ? filtered.filter((entry) => !pinnedIds.has(entry.id)) : filtered),
    [filtered, pinnedIds],
  )

  const groups = useMemo(() => {
    if (scope.kind === 'duplicates') {
      const map = new Map<string, Entry[]>()
      for (const entry of displayed) {
        const key = normalizeBookmarkUrl(entry.url)
        const list = map.get(key) ?? []
        list.push(entry)
        map.set(key, list)
      }
      return [...map.entries()]
        .sort(([a], [b]) => collator.compare(a, b))
        .map(([url, items]) => ({
          key: url,
          label: url.replace(/^https?:\/\//, ''),
          items,
        }))
    }
    if (!grouped) return [{ key: 'all', label: '', items: displayed }]
    const map = new Map<string, Entry[]>()
    for (const entry of displayed) {
      const key = entry.folderPath || 'Unfiled'
      const list = map.get(key) ?? []
      list.push(entry)
      map.set(key, list)
    }
    return [...map.entries()]
      .sort(([a], [b]) => collator.compare(a, b))
      .map(([label, items]) => ({ key: label, label, items }))
  }, [displayed, grouped, scope.kind])

  const taggedCount = useMemo(
    () =>
      entries.reduce(
        (total, entry) => ((metas.get(entry.id)?.tags.length ?? 0) > 0 ? total + 1 : total),
        0,
      ),
    [entries, metas],
  )

  const defaultFolderId = useMemo(
    () =>
      scope.kind === 'folder'
        ? scope.id
        : (folders.find((folder) => folder.id === '1')?.id ?? folders[0]?.id ?? '1'),
    [scope, folders],
  )

  const scopeFolder = scope.kind === 'folder' ? folders.find((folder) => folder.id === scope.id) : undefined
  const scopeTitle =
    scope.kind === 'all'
      ? 'All bookmarks'
      : scope.kind === 'starred'
        ? 'Starred'
        : scope.kind === 'recent'
          ? 'Recently opened'
          : scope.kind === 'duplicates'
            ? 'Duplicates'
            : scope.kind === 'github'
              ? 'GitHub'
              : scope.kind === 'category'
                ? scope.id
                : scope.kind === 'untagged'
                  ? 'Untagged'
                  : (scopeFolder?.title ?? 'Folder')

  const editingEntry = editor?.mode === 'edit' ? entries.find((entry) => entry.id === editor.id) : undefined

  useEffect(() => {
    if (editor?.mode === 'edit' && !loading && !entries.some((entry) => entry.id === editor.id)) {
      setEditor(null)
    }
  }, [editor, entries, loading])

  useEffect(() => {
    setSelected((prev) => {
      if (prev.size === 0) return prev
      const ids = new Set(entries.map((entry) => entry.id))
      let changed = false
      const next = new Set<string>()
      for (const id of prev) {
        if (ids.has(id)) next.add(id)
        else changed = true
      }
      return changed ? next : prev
    })
  }, [entries])

  useEffect(() => {
    setSelected(new Set<string>())
  }, [scope, query])

  const openEntry = useCallback(
    async (entry: Entry) => {
      try {
        await chrome.tabs.create({ url: entry.url })
      } catch {
        pushToast({ message: 'Could not open this bookmark' })
        return
      }
      patch(entry.id, { opens: get(entry.id).opens + 1, lastOpened: Date.now() })
    },
    [get, patch, pushToast],
  )

  const toggleStar = useCallback(
    (entry: Entry) => {
      if (get(entry.id).starred) {
        setPendingUnstar(entry)
        return
      }
      patch(entry.id, { starred: true })
    },
    [get, patch],
  )

  const startEdit = useCallback((entry: Entry) => {
    setEditor({ mode: 'edit', id: entry.id })
  }, [])

  const startNew = useCallback(() => {
    setEditor({ mode: 'new' })
  }, [])

  const organizePending = useCallback((): number => {
    const updates: Array<{ id: string; changes: Partial<Meta> }> = []
    for (const entry of entries) {
      const meta = get(entry.id)
      if (meta.category && meta.tags.length > 0) continue
      const classification = classifyBookmark(entry)
      const changes: Partial<Meta> = {}
      if (!meta.category) {
        const mapped = resolveClassifiedCategory(classification.category)
        if (mapped) changes.category = mapped
      }
      if (classification.tags.length > 0) {
        const merged = mergeTags(meta.tags, classification.tags)
        const changed =
          merged.length !== meta.tags.length ||
          merged.some((tag, index) => tag !== meta.tags[index])
        if (changed) changes.tags = merged
      }
      if (Object.keys(changes).length > 0) updates.push({ id: entry.id, changes })
    }
    return bulkPatch(updates)
  }, [entries, get, bulkPatch, resolveClassifiedCategory])

  const handleOrganize = useCallback(() => {
    const count = organizePending()
    pushToast({
      message: count ? `Organized ${count} bookmarks` : 'Everything is already organized',
    })
  }, [organizePending, pushToast])

  useEffect(() => {
    if (loading || !metaReady || entries.length === 0) return
    if (localStorage.getItem('bp.organized.v1')) return
    localStorage.setItem('bp.organized.v1', '1')
    const count = organizePending()
    if (count > 0) pushToast({ message: `Auto-categorized ${count} bookmarks` })
  }, [loading, metaReady, entries.length, organizePending, pushToast])

  const selectedEntries = useMemo(
    () => entries.filter((entry) => selected.has(entry.id)),
    [entries, selected],
  )
  const allSelectedStarred =
    selectedEntries.length > 0 && selectedEntries.every((entry) => get(entry.id).starred)

  const toggleSelectMode = useCallback(() => {
    setSelectMode((value) => !value)
    setSelected(new Set<string>())
  }, [])

  const toggleSelectEntry = useCallback((entry: Entry) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(entry.id)) next.delete(entry.id)
      else next.add(entry.id)
      return next
    })
  }, [])

  const clearSelection = useCallback(() => setSelected(new Set<string>()), [])

  const exitSelectMode = useCallback(() => {
    setSelectMode(false)
    setSelected(new Set<string>())
  }, [])

  const selectAllVisible = useCallback(() => {
    setSelected(new Set(filtered.map((entry) => entry.id)))
  }, [filtered])

  const bulkOpen = useCallback(async () => {
    if (!selectedEntries.length) return
    pushToast({
      message: `Opening ${selectedEntries.length} ${
        selectedEntries.length === 1 ? 'bookmark' : 'bookmarks'
      }`,
    })
    for (const entry of selectedEntries) {
      try {
        await chrome.tabs.create({ url: entry.url })
        const meta = get(entry.id)
        patch(entry.id, { opens: meta.opens + 1, lastOpened: Date.now() })
      } catch {
        // skip unopenable bookmarks
      }
    }
  }, [selectedEntries, get, patch, pushToast])

  const bulkStar = useCallback(() => {
    if (!selectedEntries.length) return
    if (allSelectedStarred) {
      setBulkUnstarOpen(true)
      return
    }
    for (const entry of selectedEntries) patch(entry.id, { starred: true })
    pushToast({ message: `${selectedEntries.length} bookmarks pinned` })
  }, [selectedEntries, allSelectedStarred, patch, pushToast])

  const bulkEdit = useCallback(
    async (category: string | null, tags: string[]) => {
      const updates: Array<{ id: string; changes: Partial<Meta> }> = []
      for (const entry of selectedEntries) {
        const meta = get(entry.id)
        const changes: Partial<Meta> = {}
        if (category !== null) changes.category = ensureCategory(category)
        if (tags.length > 0) changes.tags = mergeTags(meta.tags, tags)
        if (Object.keys(changes).length > 0) updates.push({ id: entry.id, changes })
      }
      const count = bulkPatch(updates)
      setBulkEditOpen(false)
      setSelected(new Set<string>())
      pushToast({
        message: count ? `Updated ${count} bookmarks` : 'Nothing to update',
      })
    },
    [selectedEntries, get, bulkPatch, pushToast, ensureCategory],
  )

  const bulkMove = useCallback(
    async (folderId: string) => {
      let failures = 0
      for (const entry of selectedEntries) {
        try {
          await chrome.bookmarks.move(entry.id, { parentId: folderId })
        } catch {
          failures += 1
        }
      }
      setBulkMoveOpen(false)
      setSelected(new Set<string>())
      pushToast({
        message: failures
          ? `Moved ${selectedEntries.length - failures}, ${failures} failed`
          : `${selectedEntries.length} bookmarks moved`,
      })
    },
    [selectedEntries, pushToast],
  )

  const bulkDelete = useCallback(async () => {
    let failures = 0
    for (const entry of selectedEntries) {
      try {
        await chrome.bookmarks.remove(entry.id)
        removeMeta(entry.id)
      } catch {
        failures += 1
      }
    }
    setBulkDeleteOpen(false)
    setSelectMode(false)
    setSelected(new Set<string>())
    pushToast({
      message: failures
        ? `Deleted ${selectedEntries.length - failures}, ${failures} failed`
        : `${selectedEntries.length} bookmarks deleted`,
    })
  }, [selectedEntries, removeMeta, pushToast])

  const handleSave = useCallback(
    async (data: SaveData) => {
      if (!editor) return
      if (editor.mode === 'new') {
        const folderPath = folders.find((folder) => folder.id === data.parentId)?.path ?? ''
        const classification = classifyBookmark({
          title: data.title,
          url: data.url,
          folderPath,
        })
        const created = await chrome.bookmarks.create({
          parentId: data.parentId,
          title: data.title,
          url: data.url,
        })
        const category = ensureCategory(data.category)
        patch(created.id, {
          tags: mergeTags(data.tags, classification.tags),
          note: data.note,
          starred: data.starred,
          category: category || resolveClassifiedCategory(classification.category),
        })
        pushToast({ message: 'Bookmark added' })
      } else if (editor.id) {
        const id = editor.id
        const current = entries.find((entry) => entry.id === id)
        await chrome.bookmarks.update(id, { title: data.title, url: data.url })
        if (current && current.parentId !== data.parentId) {
          await chrome.bookmarks.move(id, { parentId: data.parentId })
        }
        patch(id, {
          tags: data.tags,
          note: data.note,
          starred: data.starred,
          category: ensureCategory(data.category),
        })
        pushToast({ message: 'Bookmark updated' })
      }
      setEditor(null)
    },
    [editor, entries, folders, patch, pushToast, ensureCategory, resolveClassifiedCategory],
  )

  const handleDelete = useCallback(async () => {
    if (!editor?.id) return
    const id = editor.id
    const [node] = await chrome.bookmarks.get(id)
    if (!node?.url) throw new Error('This bookmark no longer exists.')
    const url = node.url
    const title = node.title
    const savedMeta = get(id)
    const parentId = node.parentId ?? defaultFolderId
    const index = node.index
    await chrome.bookmarks.remove(id)
    setEditor(null)

    pushToast({
      message: 'Bookmark deleted',
      actionLabel: 'Undo',
      onAction: () => {
        void (async () => {
          try {
            const created = await chrome.bookmarks.create({ parentId, index, title, url })
            patch(created.id, savedMeta)
            removeMeta(id)
            pushToast({ message: 'Bookmark restored' })
          } catch {
            pushToast({ message: 'Could not restore bookmark' })
          }
        })()
      },
      onExpire: () => removeMeta(id),
    })
  }, [editor, get, patch, removeMeta, pushToast, defaultFolderId])

  const moveBookmark = useCallback(
    async (bookmarkId: string, folderId: string) => {
      try {
        await chrome.bookmarks.move(bookmarkId, { parentId: folderId })
        pushToast({ message: 'Bookmark moved' })
      } catch {
        pushToast({ message: 'Could not move bookmark' })
      }
    },
    [pushToast],
  )

  const createFolder = useCallback(
    async (name: string) => {
      const parentId = scope.kind === 'folder' ? scope.id : '1'
      try {
        await chrome.bookmarks.create({ parentId, title: name })
        pushToast({ message: `Folder "${name}" created` })
      } catch {
        pushToast({ message: 'Could not create folder' })
      }
    },
    [scope, pushToast],
  )

  const importStars = useCallback(
    async (repos: GithubRepo[]): Promise<number> => {
      const existing = new Set(entries.map((entry) => normalizeBookmarkUrl(entry.url)))
      const missing = repos.filter((repo) => !existing.has(normalizeBookmarkUrl(repo.url)))
      if (missing.length === 0) return 0

      const rootId = folders.find((folder) => folder.id === '1')?.id ?? folders[0]?.id ?? '1'
      const matches = await chrome.bookmarks.search({ title: 'GitHub' })
      const existingFolder = matches.find(
        (node) => !node.url && node.parentId === rootId && node.title === 'GitHub',
      )
      let folderId: string
      if (existingFolder?.id) {
        folderId = existingFolder.id
      } else {
        const folder = await chrome.bookmarks.create({ parentId: rootId, title: 'GitHub' })
        folderId = folder.id
      }

      const created: Array<{ node: chrome.bookmarks.BookmarkTreeNode; repo: GithubRepo }> = []
      for (let index = 0; index < missing.length; index += 12) {
        const chunk = missing.slice(index, index + 12)
        const results = await Promise.all(
          chunk.map(async (repo) => {
            try {
              const node = await chrome.bookmarks.create({
                parentId: folderId,
                title: repo.fullName,
                url: repo.url,
              })
              return { node, repo }
            } catch {
              return null
            }
          }),
        )
        for (const result of results) if (result) created.push(result)
      }

      if (created.length > 0) {
        bulkPatch(
          created.map(({ node, repo }) => ({
            id: node.id,
            changes: {
              category: 'Development',
              tags: mergeTags([], [
                'github',
                'repo',
                'starred',
                ...(repo.language ? [repo.language.toLowerCase()] : []),
              ]),
            },
          })),
        )
      }

      return created.length
    },
    [entries, folders, bulkPatch],
  )

  const bookmarkRepo = useCallback(
    async (repo: GithubRepo) => {
      try {
        const count = await importStars([repo])
        if (count === 0) pushToast({ message: 'Repository is already bookmarked' })
      } catch {
        pushToast({ message: 'Could not bookmark repository' })
        throw new Error('Bookmark failed')
      }
    },
    [importStars, pushToast],
  )

  const handleImportStars = useCallback(
    async (username: string) => {
      if (ghImporting) return
      setGhImporting(true)
      try {
        pushToast({ message: 'Fetching GitHub stars...' })
        const repos = await getStarredRepos(username, true)
        const count = await importStars(repos)
        pushToast({
          message: count
            ? `Imported ${count} GitHub stars`
            : 'All GitHub stars already bookmarked',
        })
      } catch {
        pushToast({ message: 'Could not import GitHub stars' })
        throw new Error('Import failed')
      } finally {
        setGhImporting(false)
      }
    },
    [ghImporting, importStars, pushToast],
  )

  useEffect(() => {
    if (scope.kind === 'github' && selectMode) {
      setSelectMode(false)
      setSelected(new Set<string>())
    }
  }, [scope.kind, selectMode])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (pendingUnstar) {
          setPendingUnstar(null)
          return
        }
        if (bulkUnstarOpen) {
          setBulkUnstarOpen(false)
          return
        }
        if (bulkMoveOpen) {
          setBulkMoveOpen(false)
          return
        }
        if (bulkDeleteOpen) {
          setBulkDeleteOpen(false)
          return
        }
        if (bulkEditOpen) {
          setBulkEditOpen(false)
          return
        }
        if (appearanceOpen) {
          setAppearanceOpen(false)
          return
        }
        if (editor) {
          setEditor(null)
          return
        }
        if (selectMode) {
          setSelectMode(false)
          setSelected(new Set<string>())
          return
        }
        if (query) {
          setQuery('')
          return
        }
        if (document.activeElement === searchRef.current) searchRef.current?.blur()
        return
      }

      if (
        appearanceOpen ||
        bulkMoveOpen ||
        bulkDeleteOpen ||
        bulkEditOpen ||
        bulkUnstarOpen ||
        pendingUnstar ||
        editor
      ) {
        return
      }

      const mod = event.ctrlKey || event.metaKey
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
        return
      }
      if (mod && event.key.toLowerCase() === 'a' && selectMode && !isTypingTarget(event.target)) {
        event.preventDefault()
        setSelected(new Set(filtered.map((entry) => entry.id)))
        return
      }
      if (event.key === '/' && !mod && !isTypingTarget(event.target)) {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    appearanceOpen,
    bulkDeleteOpen,
    bulkEditOpen,
    bulkMoveOpen,
    bulkUnstarOpen,
    editor,
    filtered,
    pendingUnstar,
    query,
    selectMode,
  ])

  const queryTag = useCallback((tag: string) => {
    const value = /[\s"]/.test(tag) ? `tag:"${tag.replace(/"/g, '')}"` : `tag:${tag}`
    setQuery((prev) => (prev.trim().toLowerCase() === value.toLowerCase() ? '' : value))
    searchRef.current?.focus()
  }, [])

  const filterCategory = useCallback((category: string) => {
    setScope({ kind: 'category', id: category })
  }, [])

  const renderGrid = (items: Entry[]) => (
    <div className="grid">
      {items.map((entry) => (
        <BookmarkCard
          key={entry.id}
          entry={entry}
          meta={get(entry.id)}
          onOpen={openEntry}
          onStar={toggleStar}
          onEdit={startEdit}
          onTag={queryTag}
          onCategory={filterCategory}
          selectMode={selectMode}
          selected={selected.has(entry.id)}
          onToggleSelect={toggleSelectEntry}
        />
      ))}
    </div>
  )

  const renderList = (items: Entry[], showHeader = true) => (
    <div className="rows">
      {showHeader ? <BookmarkListHeader /> : null}
      {items.map((entry) => (
        <BookmarkRow
          key={entry.id}
          entry={entry}
          meta={get(entry.id)}
          onOpen={openEntry}
          onStar={toggleStar}
          onEdit={startEdit}
          onTag={queryTag}
          onCategory={filterCategory}
          selectMode={selectMode}
          selected={selected.has(entry.id)}
          onToggleSelect={toggleSelectEntry}
        />
      ))}
    </div>
  )

  const emptyTitle = query
    ? 'No matches'
    : scope.kind === 'folder'
      ? 'This folder is empty'
      : scope.kind === 'starred'
        ? 'Nothing starred yet'
        : scope.kind === 'recent'
          ? 'Nothing opened yet'
          : scope.kind === 'duplicates'
            ? 'No duplicates'
            : scope.kind === 'category'
              ? `Nothing in ${scope.id}`
              : scope.kind === 'untagged'
                ? 'Nothing untagged'
                : 'No bookmarks yet'

  const emptyHint = query
    ? `Nothing matches "${query}". Try another term or clear the search.`
    : scope.kind === 'starred'
      ? 'Star any bookmark and it will appear here.'
      : scope.kind === 'recent'
        ? 'Open a bookmark from this dashboard and it will show up here.'
        : scope.kind === 'duplicates'
          ? 'Every bookmark has a unique URL.'
          : scope.kind === 'category'
            ? 'Run Auto-organize in the sidebar, or pick another category.'
            : scope.kind === 'untagged'
              ? 'Every bookmark has tags. Nothing left to organize.'
              : 'Save a bookmark in Chrome or add one here. It will show up instantly.'

  return (
    <>
      <div className="bg-grid" />
      <div className="bg-glow" />
      <div className="bg-noise" />
      <div className="cursor-glow" ref={glowRef} />

      <div className="app">
        <TopBar
          query={query}
          onQuery={setQuery}
          searchRef={searchRef}
          onNew={startNew}
          onOpenFirst={() => {
            if (filtered[0]) void openEntry(filtered[0])
          }}
          onAppearance={() => setAppearanceOpen(true)}
        />

        <Sidebar
          folders={folders}
          entries={entries}
          metas={metas}
          scope={scope}
          query={query}
          onScope={setScope}
          onDropBookmark={(bookmarkId, folderId) => void moveBookmark(bookmarkId, folderId)}
          onNewFolder={createFolder}
          onTag={queryTag}
          onOrganize={handleOrganize}
        />

        <main className="main">
          <div className="main-head">
            <div className="scope-block">
              <div className="scope-line">
                <span className="scope-dot" />
                <h1>{scopeTitle}</h1>
              </div>
              <p className="scope-sub">
                {scope.kind === 'github' ? (
                  <>live GitHub stars</>
                ) : (
                  <>
                    {formatNumber(filtered.length)} in view · {formatNumber(entries.length)} total ·{' '}
                    {formatNumber(taggedCount)} tagged
                    {query ? ' · filtered' : ''}
                    {scope.kind === 'folder' ? ' · includes subfolders' : ''}
                  </>
                )}
              </p>
            </div>

            {scope.kind !== 'github' ? (
              <div className="toolbar">
                <label className="control">
                <span>Sort</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                  <option value="recent">Recently added</option>
                  <option value="title">Title A to Z</option>
                  <option value="opens">Most opened</option>
                  <option value="folder">Folder</option>
                </select>
              </label>

              <button
                type="button"
                className={`btn btn-sm${selectMode ? ' is-on' : ''}`}
                aria-pressed={selectMode}
                title="Select bookmarks"
                onClick={toggleSelectMode}
              >
                <Icon name="check" size={13} />
                <span className="btn-label">Select</span>
              </button>

              <button
                type="button"
                className={`btn btn-sm${grouped ? ' is-on' : ''}`}
                aria-pressed={grouped}
                title="Group by folder"
                onClick={() => setGrouped(!grouped)}
              >
                <Icon name="folder" size={13} />
                <span className="btn-label">Group</span>
              </button>

              <div className="segmented" role="group" aria-label="View mode">
                <button
                  type="button"
                  className={view === 'grid' ? 'on' : ''}
                  aria-label="Grid view"
                  aria-pressed={view === 'grid'}
                  onClick={() => setView('grid')}
                >
                  <Icon name="grid" size={14} />
                </button>
                <button
                  type="button"
                  className={view === 'list' ? 'on' : ''}
                  aria-label="List view"
                  aria-pressed={view === 'list'}
                  onClick={() => setView('list')}
                >
                  <Icon name="list" size={14} />
                </button>
              </div>
            </div>
            ) : null}
          </div>

          <div className={`content${selectMode ? ' with-bulk-bar' : ''}`}>
            {scope.kind === 'github' ? (
              <GitHubPanel
                query={query}
                onQuery={setQuery}
                bookmarkedUrls={bookmarkedUrls}
                importing={ghImporting}
                onBookmark={bookmarkRepo}
                onImport={handleImportStars}
              />
            ) : error ? (
              <div className="empty">
                <div className="empty-icon">
                  <Icon name="bookmark" size={22} />
                </div>
                <h2>Bookmarks unavailable</h2>
                <p>{error}</p>
                <p className="hint-line">
                  Load the <code>dist</code> folder through <code>chrome://extensions</code>.
                </p>
              </div>
            ) : loading || !metaReady ? (
              <div className="grid" aria-busy="true" aria-label="Loading bookmarks">
                {Array.from({ length: 8 }, (_, index) => (
                  <div className="sk" key={index} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">
                  <Icon name={query ? 'search' : 'bookmark'} size={22} />
                </div>
                <h2>{emptyTitle}</h2>
                <p>{emptyHint}</p>
                {query ? (
                  <button type="button" className="btn" onClick={() => setQuery('')}>
                    Clear search
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={startNew}>
                    <Icon name="plus" size={14} /> New bookmark
                  </button>
                )}
              </div>
            ) : (
              <>
                {pinned.length > 0 ? (
                  <section
                    className={`group pinned-group${view === 'grid' ? ' pinned-grid' : ''}`}
                  >
                    <div className="group-head">
                      <span>Pinned</span>
                      <span className="count">{formatNumber(pinned.length)}</span>
                      <i className="line" />
                    </div>
                    {view === 'grid' ? renderGrid(pinned) : renderList(pinned, true)}
                  </section>
                ) : null}
                {groups.map((group, groupIndex) => (
                  <section className="group" key={group.key}>
                    {group.label ? (
                      <div className="group-head">
                        <span>{group.label}</span>
                        <span className="count">{formatNumber(group.items.length)}</span>
                        <i className="line" />
                      </div>
                    ) : null}
                    {view === 'grid'
                      ? renderGrid(group.items)
                      : renderList(group.items, pinned.length === 0 && groupIndex === 0)}
                  </section>
                ))}
              </>
            )}
          </div>
        </main>
      </div>

      <ModalPresence open={Boolean(editor && (editor.mode === 'new' || editingEntry))}>
        {editor && (editor.mode === 'new' || editingEntry) ? (
          <EditorDrawer
            key={editor.mode + (editor.id ?? 'new')}
            editor={editor}
            entry={editingEntry}
            meta={editor.id ? get(editor.id) : EMPTY_META}
            folders={folders}
            categories={categoryList}
            defaultFolderId={defaultFolderId}
            onClose={() => setEditor(null)}
            onSave={handleSave}
            onDelete={handleDelete}
          />
        ) : null}
      </ModalPresence>

      {selectMode && scope.kind !== 'github' ? (
        <BulkBar
          count={selectedEntries.length}
          total={filtered.length}
          allStarred={allSelectedStarred}
          onSelectAll={selectAllVisible}
          onClear={clearSelection}
          onExit={exitSelectMode}
          onOpen={() => void bulkOpen()}
          onStar={bulkStar}
          onEdit={() => setBulkEditOpen(true)}
          onMove={() => setBulkMoveOpen(true)}
          onDelete={() => setBulkDeleteOpen(true)}
        />
      ) : null}

      <ModalPresence open={Boolean(pendingUnstar)}>
        {pendingUnstar ? (
          <ConfirmDialog
            title="Unpin bookmark?"
            message={`Remove "${pendingUnstar.title}" from pinned?`}
            confirmLabel="Unpin"
            onClose={() => setPendingUnstar(null)}
            onConfirm={async () => {
              patch(pendingUnstar.id, { starred: false })
              setPendingUnstar(null)
            }}
          />
        ) : null}
      </ModalPresence>

      <ModalPresence open={bulkUnstarOpen && selectedEntries.length > 0}>
        {bulkUnstarOpen && selectedEntries.length > 0 ? (
          <ConfirmDialog
            title={`Unpin ${selectedEntries.length} ${
              selectedEntries.length === 1 ? 'bookmark' : 'bookmarks'
            }?`}
            message="These bookmarks will be removed from the pinned section."
            confirmLabel="Unpin"
            onClose={() => setBulkUnstarOpen(false)}
            onConfirm={async () => {
              for (const entry of selectedEntries) patch(entry.id, { starred: false })
              setBulkUnstarOpen(false)
              pushToast({ message: `${selectedEntries.length} bookmarks unpinned` })
            }}
          />
        ) : null}
      </ModalPresence>

      <ModalPresence open={bulkEditOpen && selectedEntries.length > 0}>
        {bulkEditOpen && selectedEntries.length > 0 ? (
          <BulkEditDialog
            count={selectedEntries.length}
            categories={categoryList}
            onClose={() => setBulkEditOpen(false)}
            onApply={bulkEdit}
          />
        ) : null}
      </ModalPresence>

      <ModalPresence open={bulkMoveOpen && selectedEntries.length > 0}>
        {bulkMoveOpen && selectedEntries.length > 0 ? (
          <BulkMoveDialog
            folders={folders}
            defaultFolderId={defaultFolderId}
            count={selectedEntries.length}
            onClose={() => setBulkMoveOpen(false)}
            onMove={bulkMove}
          />
        ) : null}
      </ModalPresence>

      <ModalPresence open={bulkDeleteOpen && selectedEntries.length > 0}>
        {bulkDeleteOpen && selectedEntries.length > 0 ? (
          <ConfirmDialog
            title={`Delete ${selectedEntries.length} ${
              selectedEntries.length === 1 ? 'bookmark' : 'bookmarks'
            }?`}
            message="These bookmarks will be removed from Chrome. This cannot be undone."
            confirmLabel="Delete"
            onClose={() => setBulkDeleteOpen(false)}
            onConfirm={bulkDelete}
          />
        ) : null}
      </ModalPresence>

      <ModalPresence open={appearanceOpen}>
        {appearanceOpen ? (
          <AppearancePanel
            theme={theme}
            style={style}
            categories={categoryList}
            categoryCounts={categoryCounts}
            onTheme={setTheme}
            onStyle={setStyle}
            onCreateCategory={createCategory}
            onRenameCategory={renameCategory}
            onDeleteCategory={deleteCategory}
            onClose={() => setAppearanceOpen(false)}
          />
        ) : null}
      </ModalPresence>

      <Toasts
        toasts={toasts}
        onDismiss={dismissToast}
        onAction={(toast) => {
          dismissToast(toast.id)
          toast.onAction?.()
        }}
      />
    </>
  )
}
