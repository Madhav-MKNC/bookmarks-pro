export type ThemeId =
  | 'aurora'
  | 'ember'
  | 'mint'
  | 'ocean'
  | 'crimson'
  | 'mono'
  | 'solar'
  | 'violet'
  | 'forest'
  | 'ice'
  | 'rose'
  | 'sand'

export type StyleId = 'liquid' | 'cyber' | 'minimal' | 'swiss' | 'aura'

export interface ThemeOption {
  id: ThemeId
  name: string
  colors: [string, string, string]
}

export interface StyleOption {
  id: StyleId
  name: string
  description: string
}

export const THEMES: ThemeOption[] = [
  { id: 'aurora', name: 'Aurora', colors: ['#8be9ff', '#8f9dff', '#f0a6ff'] },
  { id: 'ember', name: 'Ember', colors: ['#ffb078', '#ff708c', '#ffce96'] },
  { id: 'mint', name: 'Mint', colors: ['#78f0c8', '#78b4ff', '#beffaa'] },
  { id: 'ocean', name: 'Ocean', colors: ['#5ac8ff', '#4678ff', '#8cffe6'] },
  { id: 'crimson', name: 'Crimson', colors: ['#ff7896', '#c864ff', '#ffaa78'] },
  { id: 'mono', name: 'Mono', colors: ['#f0f0f5', '#aaafbe', '#d2d2e1'] },
  { id: 'solar', name: 'Solar', colors: ['#ffd666', '#ff9f43', '#ff785a'] },
  { id: 'violet', name: 'Violet', colors: ['#c4b5fd', '#8b5cf6', '#f472b6'] },
  { id: 'forest', name: 'Forest', colors: ['#86efac', '#2dd4bf', '#bef264'] },
  { id: 'ice', name: 'Ice', colors: ['#e0f2fe', '#7dd3fc', '#a5f3fc'] },
  { id: 'rose', name: 'Rose', colors: ['#fda4af', '#f472b6', '#fbcfe8'] },
  { id: 'sand', name: 'Sand', colors: ['#e7cba4', '#c4a484', '#d6bc82'] },
]

export const STYLES: StyleOption[] = [
  { id: 'liquid', name: 'Liquid Glass', description: 'Iridescent glass, pointer light' },
  { id: 'cyber', name: 'Cyberpunk', description: 'Neon HUD, scanlines, sharp terminals' },
  { id: 'minimal', name: 'Minimal', description: 'Restrained, no blur, no glow' },
  { id: 'swiss', name: 'Swiss', description: 'Helvetica grid, rules, monochrome' },
  { id: 'aura', name: 'Aura', description: 'Soft light, blurred color fields' },
]
