export interface GithubRepo {
  id: string
  fullName: string
  owner: string
  name: string
  url: string
  description: string
  language: string
  stars: number
  avatar: string
}

const CACHE_TTL = 10 * 60 * 1000

interface CacheEntry {
  repos: GithubRepo[]
  at: number
}

const cache = new Map<string, CacheEntry>()
const inflight = new Map<string, Promise<GithubRepo[]>>()

export function normalizeGithubUsername(input: string): string {
  let value = input.trim()
  if (!value) return ''
  value = value.replace(/^https?:\/\/(?:www\.)?github\.com\//i, '')
  value = value.replace(/^github\.com\//i, '')
  value = value.replace(/^@/, '')
  value = value.split(/[/?#]/)[0].trim()
  return /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(value) ? value : ''
}

export function getCachedStars(username: string): GithubRepo[] | null {
  const clean = normalizeGithubUsername(username)
  if (!clean) return null
  const entry = cache.get(clean.toLowerCase())
  if (!entry) return null
  if (Date.now() - entry.at > CACHE_TTL) return null
  return entry.repos
}

export async function getStarredRepos(username: string, force = false): Promise<GithubRepo[]> {
  const clean = normalizeGithubUsername(username)
  if (!clean) throw new Error('Enter a valid GitHub username.')
  const key = clean.toLowerCase()

  if (!force) {
    const cached = getCachedStars(clean)
    if (cached) return cached
  }
  const pending = inflight.get(key)
  if (pending) return pending

  const promise = (async () => {
    const all: GithubRepo[] = []
    const seen = new Set<string>()

    for (let page = 1; page <= 20; page += 1) {
      const response = await fetch(
        `https://api.github.com/users/${encodeURIComponent(clean)}/starred?per_page=100&page=${page}&sort=created&direction=desc`,
        { headers: { Accept: 'application/vnd.github+json' } },
      )
      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? 'GitHub user not found.'
            : response.status === 403
              ? 'GitHub rate limit reached. Try again later.'
              : `GitHub API error ${response.status}`,
        )
      }
      const data = (await response.json()) as Array<{
        id: number
        full_name?: string
        name?: string
        html_url?: string
        description?: string | null
        language?: string | null
        stargazers_count?: number
        owner?: { login?: string; avatar_url?: string }
      }>
      if (!Array.isArray(data)) throw new Error('Unexpected GitHub response')

      for (const item of data) {
        if (!item.full_name || !item.html_url) continue
        const fullName = item.full_name
        const url = item.html_url
        if (seen.has(url)) continue
        seen.add(url)
        const [ownerFromName, nameFromFullName] = fullName.split('/')
        all.push({
          id: `star-${item.id}`,
          fullName,
          owner: item.owner?.login ?? ownerFromName ?? '',
          name: item.name ?? nameFromFullName ?? '',
          url,
          description: item.description ?? '',
          language: item.language ?? '',
          stars: item.stargazers_count ?? 0,
          avatar: item.owner?.avatar_url ?? '',
        })
      }

      if (data.length < 100) break
    }

    cache.set(key, { repos: all, at: Date.now() })
    return all
  })()

  inflight.set(key, promise)
  try {
    return await promise
  } finally {
    inflight.delete(key)
  }
}
