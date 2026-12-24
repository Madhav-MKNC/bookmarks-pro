import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Icon } from './icons'

interface CategoryPickerProps {
  value: string
  options: string[]
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  autoFocus?: boolean
}

type PickerItem =
  | { kind: 'uncategorized' }
  | { kind: 'option'; value: string }
  | { kind: 'create'; value: string }

export function CategoryPicker({
  value,
  options,
  onChange,
  placeholder = 'Uncategorized or type to search',
  ariaLabel = 'Category',
  autoFocus,
}: CategoryPickerProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)

  const trimmed = value.trim()
  const lower = trimmed.toLowerCase()

  const items = useMemo<PickerItem[]>(() => {
    const next: PickerItem[] = []
    if (!trimmed) next.push({ kind: 'uncategorized' })
    const matches = trimmed
      ? options.filter((option) => option.toLowerCase().includes(lower))
      : options
    for (const option of matches) next.push({ kind: 'option', value: option })
    const exact = options.some((option) => option.toLowerCase() === lower)
    if (trimmed && !exact) next.push({ kind: 'create', value: trimmed.replace(/\s+/g, ' ') })
    return next
  }, [options, trimmed, lower])

  useEffect(() => {
    if (active >= items.length) setActive(-1)
  }, [items, active])

  const choose = (item: PickerItem) => {
    if (item.kind === 'uncategorized') onChange('')
    else onChange(item.value)
    setOpen(false)
    setActive(-1)
    inputRef.current?.blur()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      if (!items.length) return
      setActive((current) => (current + 1) % items.length)
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      if (!items.length) return
      setActive((current) => (current <= 0 ? items.length - 1 : current - 1))
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      if (open && active >= 0 && items[active]) {
        choose(items[active])
        return
      }
      if (trimmed) {
        const exact = options.find((option) => option.toLowerCase() === lower)
        choose({ kind: 'option', value: exact ?? trimmed.replace(/\s+/g, ' ') })
      }
      setOpen(false)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (open) setOpen(false)
      else inputRef.current?.blur()
      return
    }
    if (event.key === 'Tab') setOpen(false)
  }

  return (
    <div className="category-picker">
      <div className="category-picker-control">
        <input
          ref={inputRef}
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls="category-picker-menu"
          value={value}
          onChange={(event) => {
            onChange(event.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={(event) => {
            setOpen(true)
            event.currentTarget.select()
          }}
          onBlur={() => {
            setOpen(false)
            setActive(-1)
          }}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          autoFocus={autoFocus}
          spellCheck={false}
          autoComplete="off"
        />
        {value ? (
          <button
            type="button"
            className="category-picker-clear"
            aria-label="Clear category"
            title="Clear category"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange('')
              setOpen(true)
              inputRef.current?.focus()
            }}
          >
            <Icon name="close" size={12} />
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="category-picker-menu" id="category-picker-menu" role="listbox">
          {items.length === 0 ? (
            <div className="category-picker-empty">No categories</div>
          ) : (
            items.map((item, index) => {
              const key =
                item.kind === 'create'
                  ? `create:${item.value}`
                  : item.kind === 'option'
                    ? `option:${item.value}`
                    : 'uncategorized'
              const isActive = index === active
              const isSelected =
                item.kind === 'uncategorized'
                  ? !value.trim()
                  : item.kind === 'option'
                    ? item.value.toLowerCase() === lower
                    : false
              const label =
                item.kind === 'uncategorized'
                  ? 'Uncategorized'
                  : item.kind === 'create'
                    ? `Create "${item.value}"`
                    : item.value
              return (
                <button
                  key={key}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`category-picker-option${isActive ? ' active' : ''}${
                    item.kind === 'create' ? ' create' : ''
                  }${item.kind === 'uncategorized' ? ' muted' : ''}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(item)}
                >
                  {item.kind === 'create' ? <Icon name="plus" size={12} /> : null}
                  <span>{label}</span>
                  {isSelected ? <Icon name="check" size={13} /> : null}
                </button>
              )
            })
          )}
        </div>
      ) : null}
    </div>
  )
}
