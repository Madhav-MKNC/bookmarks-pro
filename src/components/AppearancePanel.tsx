import { useState, type CSSProperties, type FormEvent } from 'react'
import { STYLES, THEMES, type StyleId, type ThemeId } from '../lib/appearance'
import { tagHue } from '../lib/format'
import { Icon } from './icons'

interface AppearancePanelProps {
  theme: ThemeId
  style: StyleId
  categories: string[]
  categoryCounts: Map<string, number>
  onTheme: (theme: ThemeId) => void
  onStyle: (style: StyleId) => void
  onCreateCategory: (name: string) => string | null
  onRenameCategory: (oldName: string, newName: string) => string | null
  onDeleteCategory: (name: string) => void
  onClose: () => void
}

export function AppearancePanel({
  theme,
  style,
  categories,
  categoryCounts,
  onTheme,
  onStyle,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  onClose,
}: AppearancePanelProps) {
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editError, setEditError] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)

  const submitCreate = (event: FormEvent) => {
    event.preventDefault()
    const error = onCreateCategory(newName)
    if (error) {
      setCreateError(error)
      return
    }
    setNewName('')
    setCreateError('')
  }

  const startRename = (name: string) => {
    setDeleting(null)
    setEditing(name)
    setEditValue(name)
    setEditError('')
  }

  const submitRename = () => {
    if (editing === null) return
    const error = onRenameCategory(editing, editValue)
    if (error) {
      setEditError(error)
      return
    }
    setEditing(null)
    setEditError('')
  }

  return (
    <div className="appearance-backdrop" onMouseDown={onClose}>
      <section
        className="appearance-panel settings-panel"
        aria-label="Settings"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="appearance-head">
          <div>
            <span className="eyebrow">Preferences</span>
            <h2>Settings</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close settings" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="settings-body">
          <div className="settings-col">
            <div className="appearance-section">
              <span className="appearance-label">Theme</span>
              <div className="theme-grid">
                {THEMES.map((option) => {
                  const active = option.id === theme
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={`theme-option${active ? ' active' : ''}`}
                      aria-pressed={active}
                      onClick={() => onTheme(option.id)}
                    >
                      <span className="theme-dots" aria-hidden="true">
                        {option.colors.map((color) => (
                          <i key={color} style={{ background: color }} />
                        ))}
                      </span>
                      <span className="theme-name">{option.name}</span>
                      {active ? <Icon name="check" size={13} /> : null}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="appearance-section">
              <span className="appearance-label">Style</span>
              <div className="style-grid">
                {STYLES.map((option) => {
                  const active = option.id === style
                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={`style-option${active ? ' active' : ''}`}
                      aria-pressed={active}
                      onClick={() => onStyle(option.id)}
                    >
                      <span className="style-preview" data-preview={option.id} aria-hidden="true">
                        <i />
                        <i />
                        <i />
                      </span>
                      <span className="style-meta">
                        <span className="style-name">{option.name}</span>
                        <span className="style-desc">{option.description}</span>
                      </span>
                      {active ? <Icon name="check" size={13} /> : null}
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="appearance-note">
              Themes change color and mood. Styles change structure, material, and type.
            </p>
          </div>

          <div className="settings-col categories-col">
            <div className="appearance-section categories-section">
              <span className="appearance-label">Categories</span>
              <form className="category-create" onSubmit={submitCreate}>
                <input
                  value={newName}
                  onChange={(event) => {
                    setNewName(event.target.value)
                    setCreateError('')
                  }}
                  placeholder="New category name"
                  aria-label="New category name"
                  spellCheck={false}
                />
                <button type="submit" className="btn btn-sm" disabled={!newName.trim()}>
                  <Icon name="plus" size={13} />
                  Add
                </button>
              </form>
              {createError ? <p className="category-error">{createError}</p> : null}

              <p className="appearance-note category-hint">
                Renaming updates every bookmark in that category. Deleting moves its bookmarks to
                Uncategorized and never deletes bookmarks.
              </p>

              <div className="category-manage-list">
                {categories.length === 0 ? (
                  <p className="side-empty">No categories yet</p>
                ) : (
                  categories.map((name) => {
                    const count = categoryCounts.get(name) ?? 0
                    const isEditing = editing === name
                    const isDeleting = deleting === name
                    return (
                      <div className="category-manage-row" key={name}>
                        {isEditing ? (
                          <div className="category-edit">
                            <input
                              value={editValue}
                              onChange={(event) => {
                                setEditValue(event.target.value)
                                setEditError('')
                              }}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault()
                                  submitRename()
                                }
                                if (event.key === 'Escape') {
                                  event.preventDefault()
                                  event.stopPropagation()
                                  setEditing(null)
                                  setEditError('')
                                }
                              }}
                              aria-label={`Rename ${name}`}
                              autoFocus
                              spellCheck={false}
                            />
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label="Save category name"
                              title="Save"
                              onClick={submitRename}
                            >
                              <Icon name="check" size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              aria-label="Cancel rename"
                              title="Cancel"
                              onClick={() => {
                                setEditing(null)
                                setEditError('')
                              }}
                            >
                              <Icon name="close" size={14} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <span
                              className="category-dot"
                              style={{ '--hue': tagHue(name) } as CSSProperties}
                              aria-hidden="true"
                            />
                            <span className="category-manage-name">{name}</span>
                            <span className="count">{count}</span>
                            <div className="category-manage-actions">
                              <button
                                type="button"
                                className="icon-btn"
                                aria-label={`Rename ${name}`}
                                title="Rename"
                                onClick={() => startRename(name)}
                              >
                                <Icon name="edit" size={13} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn danger"
                                aria-label={`Delete ${name}`}
                                title="Delete"
                                onClick={() => setDeleting(isDeleting ? null : name)}
                              >
                                <Icon name="trash" size={13} />
                              </button>
                            </div>
                          </>
                        )}
                        {isEditing && editError ? (
                          <p className="category-error">{editError}</p>
                        ) : null}
                        {isDeleting ? (
                          <div className="category-delete-confirm">
                            <span>
                              {count > 0
                                ? `Move ${count} ${count === 1 ? 'bookmark' : 'bookmarks'} to Uncategorized?`
                                : 'Delete this empty category?'}
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => {
                                onDeleteCategory(name)
                                setDeleting(null)
                              }}
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setDeleting(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : null}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
