import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { domainOf } from '../lib/bookmarks'
import { normalizeUrl, parseTags, tagHue } from '../lib/format'
import type { EditorState, Entry, Folder, Meta, SaveData } from '../types'
import { CategoryPicker } from './CategoryPicker'
import { Icon } from './icons'

interface EditorDrawerProps {
  editor: EditorState
  entry?: Entry
  meta: Meta
  folders: Folder[]
  categories: string[]
  defaultFolderId: string
  onClose: () => void
  onSave: (data: SaveData) => Promise<void>
  onDelete: () => Promise<void>
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true })

export function EditorDrawer({
  editor,
  entry,
  meta,
  folders,
  categories,
  defaultFolderId,
  onClose,
  onSave,
  onDelete,
}: EditorDrawerProps) {
  const [title, setTitle] = useState(entry?.title ?? '')
  const [url, setUrl] = useState(entry?.url ?? '')
  const [parentId, setParentId] = useState(entry?.parentId ?? defaultFolderId)
  const [tagsText, setTagsText] = useState(meta.tags.join(', '))
  const [note, setNote] = useState(meta.note)
  const [starred, setStarred] = useState(meta.starred)
  const [category, setCategory] = useState(meta.category)
  const [confirmUnstar, setConfirmUnstar] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [armedAt, setArmedAt] = useState(0)

  useEffect(() => {
    if (!confirmDelete) return
    const timer = window.setTimeout(() => setConfirmDelete(false), 3000)
    return () => window.clearTimeout(timer)
  }, [confirmDelete])

  const sortedFolders = [...folders].sort((a, b) => collator.compare(a.path, b.path))
  const previewTags = parseTags(tagsText)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const normalized = normalizeUrl(url)
      const cleanTitle = title.trim() || domainOf(normalized)
      await onSave({
        title: cleanTitle,
        url: normalized,
        parentId,
        tags: parseTags(tagsText),
        note: note.trim(),
        starred,
        category,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save bookmark')
      setBusy(false)
    }
  }

  const remove = async () => {
    if (busy) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      setArmedAt(Date.now())
      return
    }
    if (Date.now() - armedAt < 400) return
    setBusy(true)
    setError('')
    try {
      await onDelete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete bookmark')
      setBusy(false)
    }
  }

  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside
        className="drawer"
        aria-label={editor.mode === 'new' ? 'New bookmark' : 'Edit bookmark'}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <span className="eyebrow">{editor.mode === 'new' ? 'Create' : 'Edit'}</span>
            <h2>{editor.mode === 'new' ? 'New bookmark' : 'Bookmark details'}</h2>
            {entry ? <span className="drawer-domain">{domainOf(entry.url)}</span> : null}
          </div>
          <button type="button" className="icon-btn" aria-label="Close editor" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>

        <form className="drawer-form" onSubmit={submit}>
          <div className="drawer-row">
            <label className="field">
              <span className="eyebrow">Title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Bookmark title"
                autoFocus
                spellCheck={false}
              />
            </label>

            <label className="field">
              <span className="eyebrow">URL</span>
              <input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="example.com"
                spellCheck={false}
                autoComplete="off"
                inputMode="url"
              />
            </label>
          </div>

          <div className="drawer-row">
            <label className="field">
              <span className="eyebrow">Folder</span>
              <select value={parentId} onChange={(event) => setParentId(event.target.value)}>
                {sortedFolders.length === 0 ? <option value={defaultFolderId}>Bookmarks</option> : null}
                {sortedFolders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.path}
                  </option>
                ))}
              </select>
            </label>

            <div className="field">
              <span className="eyebrow">Category</span>
              <CategoryPicker
                value={category}
                options={categories}
                onChange={setCategory}
                placeholder="Uncategorized or type to create"
              />
            </div>
          </div>

          <label className="field">
            <span className="eyebrow">Tags</span>
            <input
              value={tagsText}
              onChange={(event) => setTagsText(event.target.value)}
              placeholder="design, research, read later"
              spellCheck={false}
            />
          </label>

          {previewTags.length ? (
            <div className="editor-tags">
              {previewTags.map((tag) => (
                <span
                  key={tag}
                  className="tag"
                  style={{ '--hue': tagHue(tag) } as CSSProperties}
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          <label className="field field-note">
            <span className="eyebrow">Note</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Why this bookmark matters..."
              rows={4}
            />
          </label>

          <div className="drawer-foot">
          <div className="drawer-foot-left">
          <button
            type="button"
            className={`star-toggle${starred ? ' on' : ''}`}
            aria-pressed={starred}
            onClick={() => {
              if (starred) {
                setConfirmUnstar(true)
                return
              }
              setConfirmUnstar(false)
              setStarred(true)
            }}
          >
            <Icon name="star" size={15} />
            {starred ? 'Pinned' : 'Pin this bookmark'}
          </button>

          {confirmUnstar ? (
            <div className="inline-confirm">
              <span>Remove this bookmark from pinned?</span>
              <button
                type="button"
                onClick={() => {
                  setStarred(false)
                  setConfirmUnstar(false)
                }}
              >
                Unpin
              </button>
              <button type="button" onClick={() => setConfirmUnstar(false)}>
                Keep
              </button>
            </div>
          ) : null}
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <div className="drawer-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving...' : editor.mode === 'new' ? 'Add bookmark' : 'Save changes'}
            </button>
            {editor.mode === 'edit' ? (
              <button
                type="button"
                className={`btn btn-danger${confirmDelete ? ' confirm' : ''}`}
                onClick={() => void remove()}
                disabled={busy}
              >
                <Icon name="trash" size={14} />
                {confirmDelete ? 'Confirm delete' : 'Delete'}
              </button>
            ) : null}
          </div>
          </div>
        </form>
      </aside>
    </div>
  )
}
