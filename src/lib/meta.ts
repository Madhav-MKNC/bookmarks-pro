import type { Meta } from '../types'

interface MetaRecord extends Meta {
  id: string
}

const DB_NAME = 'bookmarks-pro'
const STORE = 'meta'
const VERSION = 1

let dbPromise: Promise<IDBDatabase> | null = null

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, VERSION)
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE, { keyPath: 'id' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }
  return dbPromise
}

function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        const request = action(tx.objectStore(STORE))
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      }),
  )
}

export async function loadAllMeta(): Promise<Map<string, Meta>> {
  const records = await run<MetaRecord[]>('readonly', (store) => store.getAll())
  const map = new Map<string, Meta>()
  for (const record of records) {
    const { id, ...meta } = record
    map.set(id, {
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      note: meta.note ?? '',
      starred: Boolean(meta.starred),
      opens: Number(meta.opens) || 0,
      lastOpened: Number(meta.lastOpened) || 0,
      category: typeof meta.category === 'string' ? meta.category : '',
    })
  }
  return map
}

export function putMetaRecord(id: string, meta: Meta): Promise<IDBValidKey> {
  return run('readwrite', (store) => store.put({ ...meta, id }))
}

export function putMetaRecords(records: Array<{ id: string; meta: Meta }>): Promise<void> {
  return openDb().then(
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite')
        const store = tx.objectStore(STORE)
        for (const record of records) store.put({ ...record.meta, id: record.id })
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error ?? new Error('Metadata write failed'))
        tx.onabort = () => reject(tx.error ?? new Error('Metadata write aborted'))
      }),
  )
}

export function deleteMetaRecord(id: string): Promise<undefined> {
  return run('readwrite', (store) => store.delete(id))
}
