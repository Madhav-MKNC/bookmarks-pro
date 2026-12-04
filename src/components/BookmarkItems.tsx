import {
  useEffect,
  useState,
  type CSSProperties,
  type DragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { domainOf, faviconUrl } from '../lib/bookmarks'
import { formatDate, tagHue } from '../lib/format'
import type { Entry, Meta } from '../types'
import { Icon } from './icons'

export function Favicon({ url, title, size = 20 }: { url: string; title: string; size?: number }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [url])

  const tile = size + 18
  const letter = (domainOf(url) || title || '?').charAt(0).toUpperCase()

  return (
    <div
      className="fav"
      style={{ width: tile, height: tile }}
    >
      {failed ? (
        <span className="fav-letter">{letter}</span>
      ) : (
        <img
          src={faviconUrl(url)}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}

export function TagChip({ tag, onClick }: { tag: string; onClick?: (tag: string) => void }) {
  return (
    <button
      type="button"
      className="tag"
      style={{ '--hue': tagHue(tag) } as CSSProperties}
      title={`Filter by ${tag}`}
      onClick={(event) => {
        event.stopPropagation()
        onClick?.(tag)
      }}
    >
      {tag}
    </button>
  )
}

interface ItemProps {
  entry: Entry
  meta: Meta
  onOpen: (entry: Entry) => void
  onStar: (entry: Entry) => void
  onEdit: (entry: Entry) => void
  onTag: (tag: string) => void
  onCategory: (category: string) => void
  selectMode: boolean
  selected: boolean
  onToggleSelect: (entry: Entry) => void
}

function folderLabel(entry: Entry): string {
  return entry.folderPath.split(' / ').pop() || 'Unfiled'
}

function stop(event: ReactMouseEvent) {
  event.stopPropagation()
}

function dragStart(event: DragEvent, entry: Entry) {
  event.dataTransfer.setData('application/x-bookmark-id', entry.id)
  event.dataTransfer.effectAllowed = 'move'
}

function trackLight(event: ReactPointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
  event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
}

export function BookmarkCard({
  entry,
  meta,
  onOpen,
  onStar,
  onEdit,
  onTag,
  onCategory,
  selectMode,
  selected,
  onToggleSelect,
}: ItemProps) {
  return (
    <article
      className={`card${selected ? ' selected' : ''}${selectMode ? ' selectable' : ''}`}
      role={selectMode ? 'checkbox' : undefined}
      aria-checked={selectMode ? selected : undefined}
      tabIndex={selectMode ? 0 : undefined}
      aria-label={selectMode ? `${entry.title} (${domainOf(entry.url)})` : undefined}
      title={entry.url}
      draggable={!selectMode}
      onDragStart={(event) => dragStart(event, entry)}
      onPointerMove={trackLight}
      onClick={selectMode ? () => onToggleSelect(entry) : undefined}
      onKeyDown={
        selectMode
          ? (event) => {
              if (event.target !== event.currentTarget) return
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onToggleSelect(entry)
              }
            }
          : undefined
      }
    >
      <div className="card-top">
        {selectMode ? (
          <span className={`select-box${selected ? ' on' : ''}`} aria-hidden="true">
            {selected ? <Icon name="check" size={12} /> : null}
          </span>
        ) : null}
        <Favicon url={entry.url} title={entry.title} />
        <div className="card-title-wrap">
          <button
            type="button"
            className="card-title title-link"
            onClick={(event) => {
              event.stopPropagation()
              if (selectMode) onToggleSelect(entry)
              else onOpen(entry)
            }}
          >
            {entry.title}
          </button>
          <span className="card-domain">{domainOf(entry.url)}</span>
        </div>
        <button
          type="button"
          className={`star${meta.starred ? ' on' : ''}`}
          aria-pressed={meta.starred}
          aria-label={meta.starred ? 'Unpin bookmark' : 'Pin bookmark'}
          title={meta.starred ? 'Unpin' : 'Pin'}
          onClick={(event) => {
            stop(event)
            onStar(entry)
          }}
        >
          <Icon name="star" size={14} />
        </button>
      </div>

      <div className="tag-row">
        {meta.category ? (
          <button
            type="button"
            className="category-chip"
            style={{ '--hue': tagHue(meta.category) } as CSSProperties}
            title={`Filter by ${meta.category}`}
            onClick={(event) => {
              stop(event)
              onCategory(meta.category)
            }}
          >
            {meta.category}
          </button>
        ) : null}
        {meta.tags.map((tag) => (
          <TagChip key={tag} tag={tag} onClick={onTag} />
        ))}
        {meta.note ? (
          <span className="note-mark" title={meta.note}>
            <Icon name="edit" size={10} /> note
          </span>
        ) : null}
      </div>

      <div className="card-foot">
        <span className="card-folder">
          <Icon name="folder" size={11} />
          <span>{folderLabel(entry)}</span>
        </span>
        <span className="card-right">
          <span className="card-date">{formatDate(entry.dateAdded)}</span>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Edit ${entry.title}`}
            title="Edit"
            onClick={(event) => {
              stop(event)
              onEdit(entry)
            }}
          >
            <Icon name="edit" size={13} />
          </button>
        </span>
      </div>
    </article>
  )
}

export function BookmarkRow({
  entry,
  meta,
  onOpen,
  onStar,
  onEdit,
  onTag,
  onCategory,
  selectMode,
  selected,
  onToggleSelect,
}: ItemProps) {
  return (
    <div
      className={`row${selected ? ' selected' : ''}${selectMode ? ' selectable' : ''}`}
      role={selectMode ? 'checkbox' : undefined}
      aria-checked={selectMode ? selected : undefined}
      tabIndex={selectMode ? 0 : undefined}
      aria-label={selectMode ? `${entry.title} (${domainOf(entry.url)})` : undefined}
      draggable={!selectMode}
      onDragStart={(event) => dragStart(event, entry)}
      onClick={selectMode ? () => onToggleSelect(entry) : undefined}
      onKeyDown={
        selectMode
          ? (event) => {
              if (event.target !== event.currentTarget) return
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onToggleSelect(entry)
              }
            }
          : undefined
      }
    >
      {selectMode ? (
        <span className={`select-box${selected ? ' on' : ''}`} aria-hidden="true">
          {selected ? <Icon name="check" size={12} /> : null}
        </span>
      ) : (
        <Favicon url={entry.url} title={entry.title} size={16} />
      )}
      <div className="row-main">
        <button
          type="button"
          className="row-title title-link"
          title={entry.title}
          onClick={(event) => {
            event.stopPropagation()
            if (selectMode) onToggleSelect(entry)
            else onOpen(entry)
          }}
        >
          {entry.title}
        </button>
        <div className="row-domain" title={entry.url}>
          {domainOf(entry.url)}
        </div>
      </div>
      <span className="row-folder c-folder" title={entry.folderPath || 'Unfiled'}>
        {folderLabel(entry)}
      </span>
      <span className="row-tags c-tags">
        {meta.category ? (
          <button
            type="button"
            className="category-chip"
            style={{ '--hue': tagHue(meta.category) } as CSSProperties}
            title={`Filter by ${meta.category}`}
            onClick={(event) => {
              stop(event)
              onCategory(meta.category)
            }}
          >
            {meta.category}
          </button>
        ) : null}
        {meta.tags.map((tag) => (
          <TagChip key={tag} tag={tag} onClick={onTag} />
        ))}
      </span>
      <span className="row-date c-date">{formatDate(entry.dateAdded)}</span>
      <span className="row-opens c-opens" title="Opened from this dashboard">
        {meta.opens || 0}
      </span>
      <span className="row-actions">
        <button
          type="button"
          className={`star${meta.starred ? ' on' : ''}`}
          aria-pressed={meta.starred}
          aria-label={meta.starred ? 'Unpin bookmark' : 'Pin bookmark'}
          title={meta.starred ? 'Unpin' : 'Pin'}
          onClick={(event) => {
            stop(event)
            onStar(entry)
          }}
        >
          <Icon name="star" size={13} />
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label={`Edit ${entry.title}`}
          title="Edit"
          onClick={(event) => {
            stop(event)
            onEdit(entry)
          }}
        >
          <Icon name="edit" size={13} />
        </button>
      </span>
    </div>
  )
}

export function BookmarkListHeader() {
  return (
    <div className="row row-head">
      <span />
      <span>Title</span>
      <span className="c-folder">Folder</span>
      <span className="c-tags">Tags</span>
      <span className="c-date">Added</span>
      <span className="c-opens">Opened</span>
      <span />
    </div>
  )
}
