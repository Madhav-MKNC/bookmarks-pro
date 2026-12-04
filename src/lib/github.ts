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

const USER = 'madhav-mknc'
const CACHE_TTL = 10 * 60 * 1000

let cache: GithubRepo[] | null = null
let cacheAt = 0
let inflight: Promise<GithubRepo[]> | null = null

export function getCachedStars(): GithubRepo[] | null {
  if (!cache) return null
  if (Date.now() - cacheAt > CACHE_TTL) return null
  return cache
}

export async function getStarredRepos(force = false): Promise<GithubRepo[]> {
  if (!force) {
    const cached = getCachedStars()
    if (cached) return cached
  }
  if (inflight) return inflight

  inflight = (async () => {
    const all: GithubRepo[] = []
    const seen = new Set<string>()

    for (let page = 1; page <= 20; page += 1) {
      const response = await fetch(
        `https://api.github.com/users/${USER}/starred?per_page=100&page=${page}&sort=created&direction=desc`,
        { headers: { Accept: 'application/vnd.github+json' } },
      )
      if (!response.ok) {
        throw new Error(
          response.status === 403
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
        const [ownerFromName, nameFromFullName] = fullName.split('/')
        if (seen.has(url)) continue
        seen.add(url)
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

    cache = all
    cacheAt = Date.now()
    return all
  })()

  const pending = inflight.finally(() => {
    inflight = null
  })
  inflight = pending
  return pending
}
