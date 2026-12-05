import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react'
import { useStoredState } from '../hooks/useStoredState'
import { normalizeBookmarkUrl } from '../lib/bookmarks'
import { formatNumber, tagHue } from '../lib/format'
import {
  getCachedStars,
  getStarredRepos,
  normalizeGithubUsername,
  type GithubRepo,
} from '../lib/github'
import { Icon } from './icons'

type RepoLayout = 'grid' | 'list'
type RepoSort = 'recent' | 'stars' | 'name'

interface GitHubPanelProps {
  query: string
  onQuery: (value: string) => void
  bookmarkedUrls: Set<string>
  importing: boolean
  onBookmark: (repo: GithubRepo) => Promise<void>
  onImport: (username: string) => Promise<void>
}

export function GitHubPanel({
  query,
  onQuery,
  bookmarkedUrls,
  importing,
  onBookmark,
  onImport,
}: GitHubPanelProps) {
  const [username, setUsername] = useStoredState<string>('bp.gh.user', '')
  const [input, setInput] = useState(username)
  const [stars, setStars] = useState<GithubRepo[]>(() =>
    username ? (getCachedStars(username) ?? []) : [],
  )
  const [loading, setLoading] = useState(
    () => Boolean(username) && !getCachedStars(username),
  )
  const [error, setError] = useState('')
  const [saved, setSaved] = useState<Set<string>>(() => new Set<string>())
  const [layout, setLayout] = useStoredState<RepoLayout>('bp.gh.layout', 'grid')
  const [sort, setSort] = useStoredState<RepoSort>('bp.gh.sort', 'recent')
  const requestRef = useRef(0)

  const load = useCallback(async (user: string, force = false) => {
    const clean = normalizeGithubUsername(user)
    const requestId = ++requestRef.current
    if (!clean) {
      setStars([])
      setError('')
      setLoading(false)
      return
    }
    if (!force) {
      const cached = getCachedStars(clean)
      if (cached) {
        setStars(cached)
        setError('')
        setLoading(false)
        return
      }
    }
    setLoading(true)
    setError('')
    try {
      const data = await getStarredRepos(clean, force)
      if (requestRef.current === requestId) setStars(data)
    } catch (err) {
      if (requestRef.current === requestId) {
        setError(err instanceof Error ? err.message : 'Could not load GitHub stars')
      }
    } finally {
      if (requestRef.current === requestId) setLoading(false)
    }
  }, [])

  useEffect(() => {
    setInput(username)
    setSaved(new Set<string>())
    if (username) {
      const cached = getCachedStars(username)
      setStars(cached ?? [])
      setLoading(!cached)
      void load(username)
    } else {
      requestRef.current += 1
      setStars([])
      setError('')
      setLoading(false)
    }
  }, [username, load])

  const submitUser = (event: FormEvent) => {
    event.preventDefault()
    const clean = normalizeGithubUsername(input)
    if (!clean) {
      setError('Enter a valid GitHub username.')
      return
    }
    setInput(clean)
    if (clean.toLowerCase() === username.toLowerCase()) {
      void load(clean, true)
    } else {
      setUsername(clean)
    }
  }

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = needle
      ? stars.filter((repo) =>
          `${repo.fullName} ${repo.description} ${repo.language}`
            .toLowerCase()
            .includes(needle),
        )
      : [...stars]
    if (sort === 'stars') list.sort((a, b) => b.stars - a.stars)
    if (sort === 'name') list.sort((a, b) => a.fullName.localeCompare(b.fullName))
    return list
  }, [stars, query, sort])

  const isSaved = (repo: GithubRepo) =>
    saved.has(repo.url) || bookmarkedUrls.has(normalizeBookmarkUrl(repo.url))

  const saveRepo = async (repo: GithubRepo) => {
    if (isSaved(repo)) return
    try {
      await onBookmark(repo)
      setSaved((prev) => new Set(prev).add(repo.url))
    } catch {
      // App shows the failure toast
    }
  }

  const runImport = async () => {
    if (!username) return
    try {
      await onImport(username)
      setSaved(new Set(stars.map((repo) => repo.url)))
    } catch {
      // App shows the failure toast
    }
  }

  return (
    <section className="github-view">
      <div className="github-head">
        <div className="github-title">
          <Icon name="github" size={19} />
          <span className="github-sub">{username ? `@${username}` : 'not connected'}</span>
          <span className="github-count">
            {formatNumber(stars.length)} {stars.length === 1 ? 'star' : 'stars'}
          </span>
        </div>
        <div className="github-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              if (username) void load(username, true)
            }}
            disabled={!username || loading || importing}
          >
            <Icon name="refresh" size={13} />
            Refresh
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => void runImport()}
            disabled={!username || importing || loading}
          >
            {importing ? 'Importing...' : 'Fetch GH stars -> Bookmarks'}
          </button>
        </div>
      </div>

      <div className="gh-toolbar">
        <form className="gh-user" onSubmit={submitUser}>
          <Icon name="github" size={14} />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="GitHub username"
            aria-label="GitHub username"
            spellCheck={false}
          />
          <button type="submit" className="btn btn-sm">
            Load
          </button>
        </form>

        <div className="gh-search">
          <Icon name="search" size={15} />
          <input
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="Search starred repos"
            spellCheck={false}
            aria-label="Search starred repositories"
          />
        </div>

        <label className="control">
          <span>Sort</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as RepoSort)}>
            <option value="recent">Recently starred</option>
            <option value="stars">Most stars</option>
            <option value="name">Name</option>
          </select>
        </label>

        <div className="segmented" role="group" aria-label="Repository layout">
          <button
            type="button"
            className={layout === 'grid' ? 'on' : ''}
            aria-label="Grid layout"
            aria-pressed={layout === 'grid'}
            onClick={() => setLayout('grid')}
          >
            <Icon name="grid" size={14} />
          </button>
          <button
            type="button"
            className={layout === 'list' ? 'on' : ''}
            aria-label="List layout"
            aria-pressed={layout === 'list'}
            onClick={() => setLayout('list')}
          >
            <Icon name="list" size={14} />
          </button>
        </div>
      </div>

      <div className="github-section">
        <div className="repo-list" data-layout={layout}>
          {!username ? (
            <p className="repo-status">
              {error || 'Enter your GitHub username to load your public starred repositories.'}
            </p>
          ) : loading ? (
            <p className="repo-status">Loading starred repositories...</p>
          ) : error ? (
            <div className="repo-status error">
              <span>{error}</span>
              <button type="button" onClick={() => void load(username, true)}>
                Retry
              </button>
            </div>
          ) : visible.length === 0 ? (
            <p className="repo-status">
              {query.trim()
                ? 'No starred repositories match this search.'
                : `No public stars found for @${username}.`}
            </p>
          ) : (
            visible.map((repo) => (
              <article className="repo-card" key={repo.id}>
                {repo.avatar ? (
                  <img className="repo-avatar" src={repo.avatar} alt="" loading="lazy" />
                ) : (
                  <span className="repo-avatar fallback" aria-hidden="true">
                    {repo.owner.slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="repo-main">
                  <a className="repo-name" href={repo.url} target="_blank" rel="noreferrer">
                    {repo.fullName}
                  </a>
                  {repo.description ? <p className="repo-desc">{repo.description}</p> : null}
                  <div className="repo-meta">
                    {repo.language ? (
                      <span>
                        <i
                          className="repo-lang-dot"
                          style={{ '--hue': tagHue(repo.language) } as CSSProperties}
                        />
                        {repo.language}
                      </span>
                    ) : null}
                    <span>
                      <Icon name="star" size={10} /> {formatNumber(repo.stars)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className={`repo-save${isSaved(repo) ? ' saved' : ''}`}
                  disabled={isSaved(repo)}
                  onClick={() => void saveRepo(repo)}
                >
                  {isSaved(repo) ? 'Saved' : 'Bookmark'}
                </button>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
