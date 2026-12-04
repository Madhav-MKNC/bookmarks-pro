import { useCallback, useEffect, useRef, useState } from 'react'
import { deleteMetaRecord, loadAllMeta, putMetaRecord, putMetaRecords } from '../lib/meta'
import { EMPTY_META, type Meta } from '../types'

export function useMeta() {
  const [metas, setMetas] = useState<Map<string, Meta>>(new Map())
  const [ready, setReady] = useState(false)
  const ref = useRef(metas)

  useEffect(() => {
    let alive = true
    loadAllMeta()
      .then((loaded) => {
        if (!alive) return
        ref.current = loaded
        setMetas(loaded)
      })
      .catch(() => {
        // metadata is an enhancement; the dashboard still works without it
      })
      .finally(() => {
        if (alive) setReady(true)
      })
    return () => {
      alive = false
    }
  }, [])

  const get = useCallback((id: string): Meta => ref.current.get(id) ?? EMPTY_META, [])

  const patch = useCallback((id: string, changes: Partial<Meta>): Meta => {
    const next = { ...(ref.current.get(id) ?? EMPTY_META), ...changes }
    const map = new Map(ref.current)
    map.set(id, next)
    ref.current = map
    setMetas(map)
    void putMetaRecord(id, next).catch(() => {})
    return next
  }, [])

  const bulkPatch = useCallback(
    (updates: Array<{ id: string; changes: Partial<Meta> }>): number => {
      if (!updates.length) return 0
      const map = new Map(ref.current)
      const records: Array<{ id: string; meta: Meta }> = []
      for (const update of updates) {
        const next = { ...(map.get(update.id) ?? EMPTY_META), ...update.changes }
        map.set(update.id, next)
        records.push({ id: update.id, meta: next })
      }
      ref.current = map
      setMetas(map)
      void putMetaRecords(records).catch(() => {})
      return updates.length
    },
    [],
  )

  const remove = useCallback((id: string) => {
    const map = new Map(ref.current)
    map.delete(id)
    ref.current = map
    setMetas(map)
    void deleteMetaRecord(id).catch(() => {})
  }, [])

  return { metas, get, patch, bulkPatch, remove, ready }
}
