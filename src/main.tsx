import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { STYLES, THEMES } from './lib/appearance'
import './styles.css'

function readId<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null') as T | null
    return value && allowed.includes(value) ? value : fallback
  } catch {
    return fallback
  }
}

document.documentElement.dataset.theme = readId(
  'bp.theme',
  THEMES.map((theme) => theme.id),
  'aurora',
)
document.documentElement.dataset.style = readId(
  'bp.style.v4',
  STYLES.map((style) => style.id),
  'liquid',
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
