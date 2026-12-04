import { useCallback, useEffect, useState } from 'react'
import { loadTree } from '../lib/bookmarks'
import type { Entry, Folder } from '../types'

export function useBookmarks() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [folders, setFolders] = useState<Folder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const data = await loadTree()
      setEntries(data.entries)
      setFolders(data.folders)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookmarks')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
    if (typeof chrome === 'undefined' || !chrome.bookmarks) return

    let timer = 0
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void reload(), 100)
    }

    chrome.bookmarks.onCreated.addListener(schedule)
    chrome.bookmarks.onRemoved.addListener(schedule)
    chrome.bookmarks.onChanged.addListener(schedule)
    chrome.bookmarks.onMoved.addListener(schedule)
    chrome.bookmarks.onChildrenReordered.addListener(schedule)
    chrome.bookmarks.onImportEnded.addListener(schedule)

    return () => {
      window.clearTimeout(timer)
      chrome.bookmarks.onCreated.removeListener(schedule)
      chrome.bookmarks.onRemoved.removeListener(schedule)
      chrome.bookmarks.onChanged.removeListener(schedule)
      chrome.bookmarks.onMoved.removeListener(schedule)
      chrome.bookmarks.onChildrenReordered.removeListener(schedule)
      chrome.bookmarks.onImportEnded.removeListener(schedule)
    }
  }, [reload])

  return { entries, folders, loading, error }
}
