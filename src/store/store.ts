import { produce } from 'immer'
import { useSyncExternalStore } from 'react'
import type { El, Metas, Override, PageState, PhotoMeta, Project } from '../types'
import { drawArt } from '../render/art'
import { loadObjects, object } from '../render/objects'
import { TOPICS } from '../data/topics'
import { ART } from '../render/scene'
import { dominant } from '../core/color'
import * as db from './db'
import { newProject, normalize, photoRefs } from './project'

export type Nav = 'projekt' | 'motyw' | 'strona' | 'zdjecia' | 'wydarzenia' | 'kolory' | 'czcionki' | 'eksport'
interface State {
  project: Project; metas: Metas; page: number; sel: string | null; nav: Nav; view: 'page' | 'all'; zoom: number; guides: boolean; spiral: boolean; frameMode: boolean
  save: 'ok' | 'busy' | 'memory' | 'error'; toast: { msg: string; bad?: boolean } | null; projects: Project[]; ready: boolean; day: [number, number] | null; editEvent: string | null; panel: boolean; samples: number | null
}
const thisYear = new Date().getFullYear() + (new Date().getMonth() >= 6 ? 1 : 0)
let S: State = { project: newProject(thisYear), metas: {}, page: -1, sel: null, nav: 'projekt', view: 'page', zoom: 1, guides: false, spiral: false, frameMode: false, save: 'ok', toast: null, projects: [], ready: false, day: null, editEvent: null, panel: true, samples: null }
let past: Project[] = [], future: Project[] = [], lastKey = '', lastAt = 0
const subs = new Set<() => void>()
export const get = () => S
export const set = (o: Partial<State>) => { S = { ...S, ...o }; subs.forEach(f => f()) }
export const useApp = <T,>(f: (s: State) => T): T => useSyncExternalStore(c => (subs.add(c), () => subs.delete(c)), () => f(S))
export const canUndo = () => past.length > 0, canRedo = () => future.length > 0
let tt = 0
export const toast = (msg: string, bad = false) => { set({ toast: { msg, bad } }); clearTimeout(tt); tt = window.setTimeout(() => set({ toast: null }), bad ? 8000 : 3500) }

/** Każda zmiana projektu. Kolejne zmiany z tym samym kluczem (np. ciągnięcie suwaka) to jeden krok cofania. */
export function edit(fn: (p: Project) => void, key = '') {
  const next = produce(S.project, d => { fn(d as Project) }); if (next === S.project) return
  const now = Date.now()
  if (!key || key !== lastKey || now - lastAt > 1200) { past.push(S.project); if (past.length > 150) past.shift() }
  future = []; lastKey = key; lastAt = now
  S = { ...S, project: { ...next, updated: now } }; subs.forEach(f => f()); autosave()
}
/** Zmiana programu, a nie użytkownika: bez kroku cofania, dopisana też do wcześniejszych kroków. */
export function silentEdit(fn: (p: Project) => void) {
  const f = (p: Project) => produce(p, d => { fn(d as Project) }); past = past.map(f); future = future.map(f); lastKey = ''
  set({ project: { ...f(S.project), updated: Date.now() } }); autosave()
}
const travel = (from: Project[], to: Project[]) => { const p = from.pop(); if (!p) return; to.push(S.project); lastKey = ''; set({ project: p }); autosave() }
export const undo = () => travel(past, future), redo = () => travel(future, past)

let timer = 0
function autosave() { if (S.save !== 'memory') S = { ...S, save: 'busy' }; clearTimeout(timer); timer = window.setTimeout(saveNow, 700) }
export async function saveNow() {
  clearTimeout(timer)
  try { await db.putProject(S.project); remember(S.project.id); set({ save: db.persistent ? 'ok' : 'memory', projects: [...S.projects.filter(p => p.id !== S.project.id), S.project].sort((a, b) => b.updated - a.updated) }) }
  catch { set({ save: 'error' }); toast('Nie udało się zapisać w przeglądarce – prawdopodobnie brakuje miejsca. Pobierz kopię projektu w zakładce Projekt.', true) }
}
const remember = (id: string) => { try { localStorage.setItem('myfotopm-ostatni', id) } catch { /* brak pamięci – trudno */ } }
const recall = () => { try { return localStorage.getItem('myfotopm-ostatni') } catch { return null } }

const metaOf = (r: db.PhotoRec): PhotoMeta => ({ id: r.id, name: r.name, w: r.w, h: r.h, alpha: r.alpha, colors: r.colors, url: URL.createObjectURL(r.preview), bytes: r.blob.size })
export async function loadMetas(p: Project) {
  const add: Metas = {}
  for (const id of photoRefs(p)) if (!S.metas[id]) { const r = await db.getPhoto(id).catch(() => undefined); if (r) add[id] = metaOf(r) }
  if (Object.keys(add).length) set({ metas: { ...S.metas, ...add } })
}
export const addMeta = (r: db.PhotoRec) => set({ metas: { ...S.metas, [r.id]: metaOf(r) } })
export async function openProject(p: Project) {
  await loadMetas(p); past = []; future = []; lastKey = ''
  set({ project: p, page: -1, sel: null, view: 'page' }); remember(p.id)
}
async function makeArt(pre: string) {
  for (let i = 0; i < 13; i++) {
    const c = document.createElement('canvas'); c.width = c.height = 1100; const g = c.getContext('2d')!; drawArt(g, 1100, pre + i)
    const t = document.createElement('canvas'); t.width = t.height = 56; const q = t.getContext('2d', { willReadFrequently: true })!; q.drawImage(c, 0, 0, 56, 56)
    const colors = dominant(q.getImageData(0, 0, 56, 56).data), url = await new Promise<string>(ok => c.toBlob(b => ok(b ? URL.createObjectURL(b) : c.toDataURL()), 'image/jpeg', 0.9))
    S.metas[pre + i] = { id: pre + i, name: '', w: ART, h: ART, alpha: false, colors, url, bytes: 0 }
  }
}
/** Plakaty wybranego motywu powstają dopiero przy pierwszym użyciu. */
const busyArt = new Set<string>()
export async function ensureTopicArt(id: string | null) {
  if (!id || busyArt.has(id)) return; busyArt.add(id)
  const k = id.replace('!', ''), ok = await loadObjects(k)
  for (const n of TOPICS[k]?.objs ?? []) { const o = object(n); if (o) S.metas['obj:' + n] = { id: 'obj:' + n, name: '', w: o.w, h: o.h, alpha: true, colors: [], url: o.url, bytes: 0 } }
  set({ metas: { ...S.metas } }); await new Promise(r => setTimeout(r, 0)); await makeArt(`art:${id}:`); set({ metas: { ...S.metas } })
  if (!ok) { busyArt.delete(id); toast('Nie znaleziono obrazów motywu, więc użyłem prostych ikon. Folder „obiekty” musi leżeć obok pliku HTML z programem.') }
}
/** Zwraca prawdę przy pierwszym uruchomieniu, czyli gdy nie ma jeszcze żadnego zapisanego kalendarza. */
export async function boot(): Promise<boolean> {
  let first = false
  await makeArt('art:')
  S = { ...S, metas: { ...S.metas } }
  try {
    const all = (await db.listProjects()).map(p => { try { return normalize(p) } catch { return null } }).filter(Boolean) as Project[]
    first = !all.length
    all.sort((a, b) => b.updated - a.updated)
    const id = recall(), last = all.find(p => p.id === id) ?? all[0]
    set({ projects: all, save: db.persistent ? 'ok' : 'memory' })
    if (last) await openProject(last)
    // porządki: pliki zdjęć, których nie używa już żaden projekt
    const used = new Set(all.flatMap(p => [...photoRefs(p)])); for (const k of await db.photoKeys()) if (!used.has(k)) await db.delPhoto(k)
  } catch { set({ save: 'memory' }) }
  set({ ready: true }); return first
}
// ——— pomocnicze zmiany na stronie ———
export const pageOf = (p: Project, i: number): PageState => i < 0 ? p.cover : p.months[i]
export function patchEl(page: number, e: El, o: Override, key: string) {
  edit(p => { const st = pageOf(p, page); if (e.extra) { const x = st.extra.find(q => q.id === e.id); if (x) Object.assign(x, o) } else st.ov[e.id] = { ...st.ov[e.id], ...o } }, key)
}
