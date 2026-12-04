import { useState } from 'react'
import { CATEGORIES } from '../lib/categorize'
import { parseTags } from '../lib/format'
import type { Folder } from '../types'
import { Icon } from './icons'

interface BulkBarProps {
  count: number
  total: number
  allStarred: boolean
  onSelectAll: () => void
  onClear: () => void
  onExit: () => void
  onOpen: () => void
  onStar: () => void
  onEdit: () => void
  onMove: () => void
  onDelete: () => void
}

export function BulkBar({
  count,
  total,
  allStarred,
  onSelectAll,
  onClear,
  onExit,
  onOpen,
  onStar,
  onEdit,
  onMove,
  onDelete,
}: BulkBarProps) {
  return (
    <div className="bulk-bar" role="toolbar" aria-label="Selection actions">
      <span className="bulk-count">{count} selected</span>
      <span className="bulk-sep" />
      <button type="button" onClick={onSelectAll} disabled={count >= total || total === 0}>
        Select all
      </button>
      <button type="button" onClick={onOpen} disabled={count === 0}>
        Open
      </button>
      <button type="button" onClick={onStar} disabled={count === 0}>
        {allStarred ? 'Unstar' : 'Star'}
      </button>
      <button type="button" onClick={onEdit} disabled={count === 0}>
        Tag
      </button>
      <button type="button" onClick={onMove} disabled={count === 0}>
        Move
      </button>
      <button type="button" className="danger" onClick={onDelete} disabled={count === 0}>
        Delete
      </button>
      <span className="bulk-sep" />
      <button type="button" onClick={onClear} disabled={count === 0}>
        Clear
      </button>
      <button type="button" className="bulk-done" onClick={onExit}>
        Done
      </button>
    </div>
  )
}

interface BulkEditDialogProps {
  count: number
  onClose: () => void
  onApply: (category: string | null, tags: string[]) => Promise<void>
}

export function BulkEditDialog({ count, onClose, onApply }: BulkEditDialogProps) {
  const [category, setCategory] = useState('__keep')
  const [tagsText, setTagsText] = useState('')
  const [busy, setBusy] = useState(false)
  const tags = parseTags(tagsText)
  const nothingToDo = category === '__keep' && tags.length === 0

  const submit = async () => {
    if (busy || nothingToDo) return
    setBusy(true)
    try {
      await onApply(category === '__keep' ? null : category, tags)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Edit selected bookmarks"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h3>
            Edit {count} {count === 1 ? 'bookmark' : 'bookmarks'}
          </h3>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="close" size={15} />
          </button>
        </div>

        <label className="field">
          <span className="eyebrow">Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="__keep">Keep current category</option>
            <option value="">Uncategorized</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="eyebrow">Add tags</span>
          <input
            value={tagsText}
            onChange={(event) => setTagsText(event.target.value)}
            placeholder="design, read later, research"
            spellCheck={false}
          />
        </label>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void submit()}
            disabled={busy || nothingToDo}
          >
            {busy ? 'Applying...' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  )
}

interface BulkMoveDialogProps {
  folders: Folder[]
  defaultFolderId: string
  count: number
  onClose: () => void
  onMove: (folderId: string) => Promise<void>
}

export function BulkMoveDialog({
  folders,
  defaultFolderId,
  count,
  onClose,
  onMove,
}: BulkMoveDialogProps) {
  const [folderId, setFolderId] = useState(defaultFolderId)
  const [busy, setBusy] = useState(false)
  const sortedFolders = [...folders].sort((a, b) => a.path.localeCompare(b.path))

  const submit = async () => {
    if (busy || !folderId) return
    setBusy(true)
    try {
      await onMove(folderId)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Move bookmarks"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h3>
            Move {count} {count === 1 ? 'bookmark' : 'bookmarks'}
          </h3>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="close" size={15} />
          </button>
        </div>

        <label className="field">
          <span className="eyebrow">Destination folder</span>
          <select value={folderId} onChange={(event) => setFolderId(event.target.value)}>
            {sortedFolders.length === 0 ? <option value={defaultFolderId}>Bookmarks</option> : null}
            {sortedFolders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.path}
              </option>
            ))}
          </select>
        </label>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void submit()}
            disabled={busy || !folderId}
          >
            {busy ? 'Moving...' : 'Move'}
          </button>
        </div>
      </div>
    </div>
  )
}

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    if (busy) return
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="close" size={15} />
          </button>
        </div>
        <p className="modal-text">{message}</p>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={() => void submit()} disabled={busy}>
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
