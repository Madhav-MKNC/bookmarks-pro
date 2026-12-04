import { domainOf } from '../lib/bookmarks'
import type { Entry } from '../types'
import { Favicon } from './BookmarkItems'
import { Icon } from './icons'

interface PinnedStripProps {
  entries: Entry[]
  onOpen: (entry: Entry) => void
  onUnpin: (entry: Entry) => void
}

export function PinnedStrip({ entries, onOpen, onUnpin }: PinnedStripProps) {
  if (entries.length === 0) return null
  return (
    <section className="pinned-section" aria-label="Pinned bookmarks">
      <div className="pinned-head">
        <Icon name="star" size={13} />
        <span>Pinned</span>
        <span className="pinned-count">{entries.length}</span>
      </div>
      <div className="pinned-list">
        {entries.map((entry) => (
          <div className="pin-card" key={entry.id}>
            <button type="button" className="pin-main" onClick={() => onOpen(entry)}>
              <Favicon url={entry.url} title={entry.title} size={14} />
              <span className="pin-text">
                <span className="pin-title">{entry.title}</span>
                <span className="pin-domain">{domainOf(entry.url)}</span>
              </span>
            </button>
            <button
              type="button"
              className="pin-star"
              aria-label={`Unpin ${entry.title}`}
              title="Unpin"
              onClick={() => onUnpin(entry)}
            >
              <Icon name="star" size={12} />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
