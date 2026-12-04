import type { Entry, Folder, Meta, SortMode } from '../types'

export interface TreeData {
  entries: Entry[]
  folders: Folder[]
}

export async function loadTree(): Promise<TreeData> {
  if (typeof chrome === 'undefined' || !chrome.bookmarks) {
    throw new Error('Chrome bookmarks API unavailable. Open this page as a loaded extension.')
  }

  const [root] = await chrome.bookmarks.getTree()
  const entries: Entry[] = []
  const folders: Folder[] = []

  const countAll = (node: chrome.bookmarks.BookmarkTreeNode): number => {
    let total = 0
    for (const child of node.children ?? []) {
      total += child.url ? 1 : countAll(child)
    }
    return total
  }

  const walk = (node: chrome.bookmarks.BookmarkTreeNode, trail: string[], depth: number) => {
    for (const child of node.children ?? []) {
      if (child.url) {
        entries.push({
          id: child.id,
          title: child.title || domainOf(child.url),
          url: child.url,
          parentId: node.id,
          folderPath: trail.join(' / '),
          dateAdded: child.dateAdded ?? 0,
        })
        continue
      }
      const nextTrail = node.id === '0' ? [child.title] : [...trail, child.title]
      folders.push({
        id: child.id,
        title: child.title,
        parentId: node.id === '0' ? null : node.id,
        depth,
        path: nextTrail.join(' / '),
        count: countAll(child),
      })
      walk(child, nextTrail, depth + 1)
    }
  }

  walk(root, [], 0)
  folders.sort((a, b) => a.path.localeCompare(b.path))
  return { entries, folders }
}

export function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || url
  } catch {
    return url
  }
}

export function faviconUrl(url: string): string {
  return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(url)}&size=64`)
}

export function folderSubtree(folders: Folder[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId])
  let changed = true
  while (changed) {
    changed = false
    for (const folder of folders) {
      if (folder.parentId && ids.has(folder.parentId) && !ids.has(folder.id)) {
        ids.add(folder.id)
        changed = true
      }
    }
  }
  return ids
}

export function duplicateIds(entries: Entry[]): Set<string> {
  const groups = new Map<string, string[]>()
  for (const entry of entries) {
    const key = normalizeBookmarkUrl(entry.url)
    const group = groups.get(key)
    if (group) group.push(entry.id)
    else groups.set(key, [entry.id])
  }
  const ids = new Set<string>()
  for (const group of groups.values()) {
    if (group.length > 1) for (const id of group) ids.add(id)
  }
  return ids
}

export function normalizeBookmarkUrl(url: string): string {
  try {
    const parsed = new URL(url)
    parsed.hash = ''
    let href = parsed.href
    if (href.endsWith('/')) href = href.slice(0, -1)
    return href.toLowerCase()
  } catch {
    return url.trim().toLowerCase()
  }
}

interface ParsedQuery {
  terms: string[]
  tags: string[]
  folders: string[]
  sites: string[]
  categories: string[]
}

function parseQuery(input: string): ParsedQuery {
  const terms: string[] = []
  const tags: string[] = []
  const folders: string[] = []
  const sites: string[] = []
  const categories: string[] = []
  const pattern = /([a-zA-Z]+:)?("[^"]*"|\S+)/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(input.trim()))) {
    const key = match[1]?.slice(0, -1).toLowerCase()
    let value = match[2] ?? ''
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)
    value = value.trim().toLowerCase()
    if (!value) continue
    if (key === 'tag' || key === 'tags') tags.push(value)
    else if (key === 'folder') folders.push(value)
    else if (key === 'site' || key === 'domain') sites.push(value)
    else if (key === 'category' || key === 'cat') categories.push(value)
    else if (key) terms.push(`${key}:${value}`)
    else terms.push(value)
  }
  return { terms, tags, folders, sites, categories }
}

export function filterEntries(
  entries: Entry[],
  metas: Map<string, Meta>,
  query: string,
): Entry[] {
  if (!query.trim()) return entries
  const { terms, tags, folders, sites, categories } = parseQuery(query)
  if (!terms.length && !tags.length && !folders.length && !sites.length && !categories.length) {
    return entries
  }

  return entries.filter((entry) => {
    const meta = metas.get(entry.id)
    if (tags.some((needle) => !(meta?.tags ?? []).some((tag) => tag.toLowerCase().includes(needle)))) {
      return false
    }
    if (folders.some((needle) => !entry.folderPath.toLowerCase().includes(needle))) return false
    if (sites.some((needle) => !domainOf(entry.url).toLowerCase().includes(needle))) return false
    if (
      categories.some((needle) => !(meta?.category ?? '').toLowerCase().includes(needle))
    ) {
      return false
    }
    if (terms.length) {
      const haystack = [
        entry.title,
        entry.url,
        entry.folderPath,
        ...(meta?.tags ?? []),
        meta?.note ?? '',
        meta?.category ?? '',
      ]
        .join('\n')
        .toLowerCase()
      if (!terms.every((term) => haystack.includes(term))) return false
    }
    return true
  })
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

export function sortEntries(entries: Entry[], metas: Map<string, Meta>, sort: SortMode): Entry[] {
  const sorted = [...entries]
  switch (sort) {
    case 'recent':
      sorted.sort((a, b) => b.dateAdded - a.dateAdded || collator.compare(a.title, b.title))
      break
    case 'title':
      sorted.sort((a, b) => collator.compare(a.title, b.title))
      break
    case 'opens':
      sorted.sort(
        (a, b) =>
          (metas.get(b.id)?.opens ?? 0) - (metas.get(a.id)?.opens ?? 0) ||
          collator.compare(a.title, b.title),
      )
      break
    case 'folder':
      sorted.sort(
        (a, b) =>
          collator.compare(a.folderPath, b.folderPath) || collator.compare(a.title, b.title),
      )
      break
  }
  return sorted
}
