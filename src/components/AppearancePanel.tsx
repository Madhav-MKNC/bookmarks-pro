import { STYLES, THEMES, type StyleId, type ThemeId } from '../lib/appearance'
import { Icon } from './icons'

interface AppearancePanelProps {
  theme: ThemeId
  style: StyleId
  onTheme: (theme: ThemeId) => void
  onStyle: (style: StyleId) => void
  onClose: () => void
}

export function AppearancePanel({
  theme,
  style,
  onTheme,
  onStyle,
  onClose,
}: AppearancePanelProps) {
  return (
    <div className="appearance-backdrop" onMouseDown={onClose}>
      <section
        className="appearance-panel"
        aria-label="Appearance"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="appearance-head">
          <div>
            <span className="eyebrow">Studio</span>
            <h2>Appearance</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close appearance" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </div>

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
      </section>
    </div>
  )
}
