import type { RefObject } from 'react'
import { Icon } from './icons'

interface TopBarProps {
  query: string
  onQuery: (value: string) => void
  searchRef: RefObject<HTMLInputElement | null>
  onNew: () => void
  onOpenFirst: () => void
  onAppearance: () => void
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

export function TopBar({
  query,
  onQuery,
  searchRef,
  onNew,
  onOpenFirst,
  onAppearance,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">
          <Icon name="bookmark" size={15} />
        </div>
        <div className="brand-text">
          <span className="brand-name">Bookmarks</span>
          <span className="brand-sub">pro</span>
        </div>
        <span className="live" title="Changes sync with Chrome in realtime">
          <i />
          Live
        </span>
      </div>

      <div className="search">
        <Icon name="search" size={16} />
        <input
          ref={searchRef}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              onOpenFirst()
            }
          }}
          placeholder="Search your library"
          aria-label="Search bookmarks"
          title="Search titles, URLs, folders, tags, categories, and notes. Operators: tag:, folder:, site:, category:"
          spellCheck={false}
          autoComplete="off"
        />
        {query ? (
          <button
            type="button"
            className="search-clear"
            aria-label="Clear search"
            title="Clear search"
            onClick={() => {
              onQuery('')
              searchRef.current?.focus()
            }}
          >
            <Icon name="close" size={12} />
          </button>
        ) : null}
        <kbd>{isMac ? '⌘ K' : 'Ctrl K'}</kbd>
      </div>

      <button
        type="button"
        className="appearance-btn"
        aria-label="Settings"
        title="Settings: appearance and categories"
        onClick={onAppearance}
      >
        <Icon name="palette" size={17} />
      </button>

      <button type="button" className="btn btn-primary" onClick={onNew}>
        <Icon name="plus" size={15} />
        <span className="btn-label">New bookmark</span>
      </button>
    </header>
  )
}
