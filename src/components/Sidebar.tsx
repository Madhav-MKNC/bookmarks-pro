import {
  Fragment,
  useMemo,
  useState,
  type CSSProperties,
  type DragEvent,
  type ReactNode,
} from 'react'
import { duplicateIds } from '../lib/bookmarks'
import { formatNumber, tagHue } from '../lib/format'
import type { Entry, Folder, Meta, Scope } from '../types'
import { Icon } from './icons'

interface SidebarProps {
  folders: Folder[]
  entries: Entry[]
  metas: Map<string, Meta>
  scope: Scope
  query: string
  onScope: (scope: Scope) => void
  onDropBookmark: (bookmarkId: string, folderId: string) => void
  onNewFolder: (name: string) => Promise<void>
  onTag: (tag: string) => void
  onOrganize: () => void
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

function tagQueryValue(tag: string): string {
  return `tag:${/[\s"]/.test(tag) ? `"${tag.replace(/"/g, '')}"` : tag}`
}

function NavItem({
  active,
  icon,
  label,
  count,
  onClick,
}: {
  active: boolean
  icon: ReactNode
  label: string
  count?: number
  onClick: () => void
}) {
  return (
    <button type="button" className={`nav-item${active ? ' active' : ''}`} onClick={onClick}>
      {icon}
      <span>{label}</span>
      {count !== undefined ? <span className="count">{formatNumber(count)}</span> : null}
    </button>
  )
}

export function Sidebar({
  folders,
  entries,
  metas,
  scope,
  query,
  onScope,
  onDropBookmark,
  onNewFolder,
  onTag,
  onOrganize,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set<string>())
  const [dragOver, setDragOver] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [folderName, setFolderName] = useState('')

  const counts = useMemo(() => {
    let starred = 0
    let untagged = 0
    let recent = 0
    for (const entry of entries) {
      const meta = metas.get(entry.id)
      if (meta?.starred) starred += 1
      if (!meta || meta.tags.length === 0) untagged += 1
      if ((meta?.lastOpened ?? 0) > 0) recent += 1
    }
    return { starred, untagged, recent, duplicates: duplicateIds(entries).size }
  }, [entries, metas])

  const topTags = useMemo(() => {
    const tagCounts = new Map<string, number>()
    for (const entry of entries) {
      const meta = metas.get(entry.id)
      if (!meta) continue
      for (const tag of meta.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1)
    }
    return [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12)
  }, [entries, metas])

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    let uncategorized = 0
    for (const entry of entries) {
      const category = metas.get(entry.id)?.category
      if (category) counts.set(category, (counts.get(category) ?? 0) + 1)
      else uncategorized += 1
    }
    return {
      list: [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
      uncategorized,
    }
  }, [entries, metas])

  const childrenOf = useMemo(() => {
    const map = new Map<string | null, Folder[]>()
    for (const folder of folders) {
      const list = map.get(folder.parentId) ?? []
      list.push(folder)
      map.set(folder.parentId, list)
    }
    for (const list of map.values()) list.sort((a, b) => collator.compare(a.title, b.title))
    return map
  }, [folders])

  const select = (next: Scope) => {
    onScope(next)
  }

  const toggleCollapsed = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleDragOver = (event: DragEvent, folderId: string) => {
    if (Array.from(event.dataTransfer.types).includes('application/x-bookmark-id')) {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      if (dragOver !== folderId) setDragOver(folderId)
    }
  }

  const handleDrop = (event: DragEvent, folderId: string) => {
    event.preventDefault()
    setDragOver(null)
    const bookmarkId = event.dataTransfer.getData('application/x-bookmark-id')
    if (bookmarkId) onDropBookmark(bookmarkId, folderId)
  }

  const submitFolder = async () => {
    const name = folderName.trim()
    setCreating(false)
    setFolderName('')
    if (name) await onNewFolder(name)
  }

  const renderNodes = (parentId: string | null): ReactNode[] =>
    (childrenOf.get(parentId) ?? []).map((folder) => {
      const kids = childrenOf.get(folder.id) ?? []
      const isActive = scope.kind === 'folder' && scope.id === folder.id
      return (
        <Fragment key={folder.id}>
          <div
            className={`folder-row${isActive ? ' active' : ''}${
              dragOver === folder.id ? ' drop' : ''
            }`}
            style={{ paddingLeft: 4 + folder.depth * 14 }}
            onDragOver={(event) => handleDragOver(event, folder.id)}
            onDragLeave={() => setDragOver((current) => (current === folder.id ? null : current))}
            onDrop={(event) => handleDrop(event, folder.id)}
          >
            <button
              type="button"
              className="chevron-btn"
              aria-label={collapsed.has(folder.id) ? `Expand ${folder.title}` : `Collapse ${folder.title}`}
              aria-expanded={!collapsed.has(folder.id)}
              onClick={() => toggleCollapsed(folder.id)}
              style={{ visibility: kids.length ? 'visible' : 'hidden' }}
            >
              <Icon
                name="chevron"
                size={12}
                className={collapsed.has(folder.id) ? 'chevron' : 'chevron open'}
              />
            </button>
            <button
              type="button"
              className="folder-main"
              onClick={() => select({ kind: 'folder', id: folder.id })}
              title={folder.path}
            >
              <Icon name="folder" size={14} />
              <span className="folder-title">{folder.title}</span>
              <span className="count">{formatNumber(folder.count)}</span>
            </button>
          </div>
          {!collapsed.has(folder.id) ? renderNodes(folder.id) : null}
        </Fragment>
      )
    })

  return (
    <aside className="sidebar">
        <div className="side-section">
          <div className="side-head">
            <span className="eyebrow">Library</span>
          </div>
          <NavItem
            active={scope.kind === 'all'}
            icon={<Icon name="layers" size={14} />}
            label="All bookmarks"
            count={entries.length}
            onClick={() => select({ kind: 'all' })}
          />
          <NavItem
            active={scope.kind === 'starred'}
            icon={<Icon name="star" size={14} />}
            label="Starred"
            count={counts.starred}
            onClick={() => select({ kind: 'starred' })}
          />
          <NavItem
            active={scope.kind === 'recent'}
            icon={<Icon name="clock" size={14} />}
            label="Recently opened"
            count={counts.recent}
            onClick={() => select({ kind: 'recent' })}
          />
          <NavItem
            active={scope.kind === 'duplicates'}
            icon={<Icon name="copy" size={14} />}
            label="Duplicates"
            count={counts.duplicates}
            onClick={() => select({ kind: 'duplicates' })}
          />
          <NavItem
            active={scope.kind === 'github'}
            icon={<Icon name="github" size={14} />}
            label="GitHub"
            onClick={() => select({ kind: 'github' })}
          />
          <NavItem
            active={scope.kind === 'untagged'}
            icon={<Icon name="hashtag" size={14} />}
            label="Untagged"
            count={counts.untagged}
            onClick={() => select({ kind: 'untagged' })}
          />
        </div>

        <div className="side-section">
          <div className="side-head">
            <span className="eyebrow">Categories</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Auto-organize bookmarks"
              title="Auto-organize bookmarks"
              onClick={onOrganize}
            >
              <Icon name="sparkles" size={14} />
            </button>
          </div>
          {categoryCounts.list.length === 0 && categoryCounts.uncategorized === 0 ? (
            <p className="side-empty">No bookmarks</p>
          ) : (
            <div className="category-grid">
              {categoryCounts.list.map(([category, count]) => {
                const active = scope.kind === 'category' && scope.id === category
                return (
                  <button
                    key={category}
                    type="button"
                    className={`category-filter${active ? ' active' : ''}`}
                    onClick={() =>
                      select(active ? { kind: 'all' } : { kind: 'category', id: category })
                    }
                  >
                    <span
                      className="category-dot"
                      style={{ '--hue': tagHue(category) } as CSSProperties}
                      aria-hidden="true"
                    />
                    <span className="category-name">{category}</span>
                    <span className="count">{formatNumber(count)}</span>
                  </button>
                )
              })}
              {categoryCounts.uncategorized > 0 ? (
                <button
                  type="button"
                  className={`category-filter${
                    scope.kind === 'category' && scope.id === 'Uncategorized' ? ' active' : ''
                  }`}
                  onClick={() =>
                    select(
                      scope.kind === 'category' && scope.id === 'Uncategorized'
                        ? { kind: 'all' }
                        : { kind: 'category', id: 'Uncategorized' },
                    )
                  }
                >
                  <span className="category-dot muted" aria-hidden="true" />
                  <span className="category-name">Uncategorized</span>
                  <span className="count">{formatNumber(categoryCounts.uncategorized)}</span>
                </button>
              ) : null}
            </div>
          )}
        </div>

        {topTags.length ? (
          <div className="side-section">
            <div className="side-head">
              <span className="eyebrow">Tags</span>
            </div>
            <div className="tag-list">
              {topTags.map(([tag, count]) => {
                const active = query.trim().toLowerCase() === tagQueryValue(tag).toLowerCase()
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`tag-filter${active ? ' active' : ''}`}
                    onClick={() => {
                      onTag(tag)
                    }}
                  >
                    <span
                      className="tag-dot"
                      style={{ '--hue': tagHue(tag) } as CSSProperties}
                      aria-hidden="true"
                    />
                    <span className="tag-filter-name">{tag}</span>
                    <span className="count">{formatNumber(count)}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        <div className="side-section">
          <div className="side-head">
            <span className="eyebrow">Folders</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="New folder"
              title="New folder"
              onClick={() => setCreating((value) => !value)}
            >
              <Icon name="plus" size={14} />
            </button>
          </div>

          {folders.length === 0 ? <p className="side-empty">No folders</p> : null}
          {renderNodes(null)}

          {creating ? (
            <input
              className="folder-input"
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void submitFolder()
                if (event.key === 'Escape') {
                  setCreating(false)
                  setFolderName('')
                }
              }}
              onBlur={() => {
                setCreating(false)
                setFolderName('')
              }}
              placeholder="Folder name"
              aria-label="New folder name"
              autoFocus
              spellCheck={false}
            />
          ) : null}
        </div>

        <div className="side-foot">
          <span className="hint">
            <Icon name="folder" size={11} /> Drag a bookmark onto a folder to move it
          </span>
          <span className="hint">
            <kbd>Ctrl K</kbd> search <kbd>/</kbd> focus
          </span>
        </div>
      </aside>
  )
}
