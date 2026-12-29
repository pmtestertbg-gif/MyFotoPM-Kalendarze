import type { Project } from '../types'
/** Dane trzymane wyłącznie w przeglądarce (IndexedDB). Gdy jest niedostępna, program działa w pamięci i mówi o tym. */
export interface PhotoRec { id: string; name: string; blob: Blob; preview: Blob; w: number; h: number; alpha: boolean; colors: string[] }
const mem = { photos: new Map<string, PhotoRec>(), projects: new Map<string, Project>() }
export let persistent = true
let dbp: Promise<IDBDatabase | null> | null = null
const open = () => dbp ??= new Promise(ok => {
  try {
    const r = indexedDB.open('myfotopm-kalendarze', 1), t = setTimeout(() => { persistent = false; ok(null) }, 4000)
    r.onupgradeneeded = () => { r.result.createObjectStore('photos', { keyPath: 'id' }); r.result.createObjectStore('projects', { keyPath: 'id' }) }
    r.onsuccess = () => { clearTimeout(t); ok(r.result) }; r.onerror = () => { clearTimeout(t); persistent = false; ok(null) }
  } catch { persistent = false; ok(null) }
})
async function run<T>(store: 'photos' | 'projects', mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>, fall: () => T): Promise<T> {
  const db = await open(); if (!db) return fall()
  return new Promise((ok, no) => { const t = db.transaction(store, mode), r = f(t.objectStore(store)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error ?? new Error('Błąd zapisu')) })
}
export const getPhoto = (id: string) => run<PhotoRec | undefined>('photos', 'readonly', s => s.get(id), () => mem.photos.get(id))
export const putPhoto = (r: PhotoRec) => run<any>('photos', 'readwrite', s => s.put(r), () => mem.photos.set(r.id, r))
export const delPhoto = (id: string) => run<any>('photos', 'readwrite', s => s.delete(id), () => mem.photos.delete(id))
export const photoKeys = () => run<any[]>('photos', 'readonly', s => s.getAllKeys() as any, () => [...mem.photos.keys()])
export const listProjects = () => run<Project[]>('projects', 'readonly', s => s.getAll(), () => [...mem.projects.values()])
export const putProject = (p: Project) => run<any>('projects', 'readwrite', s => s.put(p), () => mem.projects.set(p.id, p))
export const delProject = (id: string) => run<any>('projects', 'readwrite', s => s.delete(id), () => mem.projects.delete(id))
