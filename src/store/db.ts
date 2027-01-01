/** The browser's own database: comics as they are, pictures as files. Nothing leaves the device. */
const NAME = 'stripsmith'
type Store = 'comics' | 'pictures'

let opened: Promise<IDBDatabase> | null = null
const open = (): Promise<IDBDatabase> =>
  (opened ??= new Promise((ok, no) => {
    const r = indexedDB.open(NAME, 1)
    r.onupgradeneeded = () => {
      r.result.createObjectStore('comics', { keyPath: 'id' })
      r.result.createObjectStore('pictures')
    }
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error ?? new Error('This browser does not keep data.'))
  }))

const run = async <T>(store: Store, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open()
  return new Promise((ok, no) => {
    const t = db.transaction(store, mode)
    const r = f(t.objectStore(store))
    t.oncomplete = () => ok(r.result)
    t.onerror = () => no(t.error ?? new Error('Saving did not work.'))
    t.onabort = () => no(t.error ?? new Error('There is no room left on this device.'))
  })
}

export const putOne = (store: Store, value: unknown, key?: string): Promise<unknown> => run(store, 'readwrite', (s) => (key === undefined ? s.put(value) : s.put(value, key)))
export const getOne = (store: Store, key: string): Promise<unknown> => run(store, 'readonly', (s) => s.get(key) as IDBRequest<unknown>)
export const getAll = (store: Store): Promise<unknown[]> => run(store, 'readonly', (s) => s.getAll() as IDBRequest<unknown[]>)
export const getKeys = (store: Store): Promise<IDBValidKey[]> => run(store, 'readonly', (s) => s.getAllKeys())
export const removeOne = (store: Store, key: string): Promise<unknown> => run(store, 'readwrite', (s) => s.delete(key))
