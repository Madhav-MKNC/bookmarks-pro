const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const numberFormatter = new Intl.NumberFormat()

export function formatDate(timestamp: number): string {
  if (!timestamp) return 'unknown'
  return dateFormatter.format(new Date(timestamp))
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function normalizeUrl(input: string): string {
  const raw = input.trim()
  if (!raw) throw new Error('A URL is required.')
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`
  try {
    const parsed = new URL(candidate)
    if (!parsed.hostname && (parsed.protocol === 'http:' || parsed.protocol === 'https:')) {
      throw new Error('missing host')
    }
    return parsed.href
  } catch {
    throw new Error('Enter a valid URL, for example example.com')
  }
}

export function parseTags(input: string): string[] {
  const seen = new Set<string>()
  const tags: string[] = []
  for (const part of input.split(',')) {
    const tag = part.trim().replace(/\s+/g, ' ')
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    tags.push(tag)
  }
  return tags
}

export function tagHue(tag: string): number {
  let hash = 0
  for (let i = 0; i < tag.length; i += 1) {
    hash = (hash * 31 + tag.charCodeAt(i)) % 360
  }
  return hash
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}
