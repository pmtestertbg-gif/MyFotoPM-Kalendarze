import { MONTHS } from '../core/calendar'
import { slots } from '../render/gallery'
import type { Placement, Project } from '../types'
import { getPhoto, putPhoto } from './db'
import { readPhoto } from './photos'
import { isSample, photoRefs } from './project'
import { addMeta, edit, get, set, silentEdit, toast } from './store'
/** Zdjęcia autora leżą obok programu w folderze „przyklady” i wczytują się same przy pierwszym uruchomieniu albo po kliknięciu przycisku. */
const S: [string, Partial<Placement>][] = [
  ['styczen', { py: 0.65 }], ['luty', { py: 0.95 }], ['marzec', { py: -0.6 }], ['kwiecien', { py: -0.3 }], ['maj', { py: -0.9 }], ['czerwiec', { py: 0.25 }],
  ['lipiec', { py: -0.62 }], ['sierpien', { px: -0.5 }], ['wrzesien', {}], ['pazdziernik', { py: 0.5 }], ['listopad', {}], ['grudzien', { py: -0.1 }],
]
export const sampleId = (k: string) => 'przyklad' + k
class Missing extends Error {}
const script = (k: string) => new Promise<void>((ok, no) => {
  const s = document.createElement('script'); s.src = `${import.meta.env.DEV ? '/docs/' : ''}przyklady/${k}.js`
  s.onload = () => { s.remove(); ok() }; s.onerror = () => { s.remove(); no(new Missing('Nie znaleziono zdjęć przykładowych. Folder „przyklady” musi leżeć obok pliku HTML z programem.')) }
  document.head.append(s)
})
async function load(k: string, name: string) {
  const id = sampleId(k); if (get().metas[id]) return
  let r = await getPhoto(id)
  if (!r) {
    await script(k); const box = (self as any).MFPM_PRZYKLADY, b = atob(box[k]); delete box[k]
    const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i)
    r = { ...await readPhoto(new File([a], `Przykład – ${name}.jpg`, { type: 'image/jpeg' })), id }; await putPhoto(r)
  }
  addMeta(r)
}
const put = (i: number): Placement => ({ zoom: 1, px: 0, py: 0, rot: 0, ...S[i][1], id: sampleId(S[i][0]) })
const cover = (): Placement => ({ ...put(0), zoom: 1.28, px: -0.5, py: 1 })
/** Znacznik na tym urządzeniu: przykłady już były (wczytane w całości albo usunięte), więc same nie wracają. */
const FLAG = 'myfotopm-przyklady'
export const samplesSeen = () => { try { localStorage.setItem(FLAG, '1') } catch { /* brak pamięci – trudno */ } }
const seen = () => { try { return !!localStorage.getItem(FLAG) } catch { return false } }
/** Kalendarz bez własnych zdjęć i bez motywu, także zapisany wcześniej albo z wczytywaniem przerwanym w połowie. */
export const wantsSamples = (p: Project) => !p.topic.id && [...photoRefs(p)].every(i => isSample(i) || i === p.logo.photo)
/** Start programu: zdjęcia pojawiają się po kolei, a program od początku można obsługiwać. Zajmują tylko puste miejsca. */
export async function firstRun() {
  if (get().samples !== null || seen() || !wantsSamples(get().project)) return
  const id = get().project.id, on = () => get().project.id === id && !get().project.topic.id
  try {
    for (const [i, [k]] of S.entries()) {
      if (!on()) return
      set({ samples: i }); await load(k, MONTHS[i].toLowerCase()); if (!on()) return
      silentEdit(p => {
        if (p.topic.id) return
        const m = p.months[i]; if (!p.photos.includes(sampleId(k))) p.photos.push(sampleId(k))
        if (!slots(m).some(f => f.id)) m.photo = put(i)
        if (!i && !p.cover.photo.id) p.cover.photo = cover()
      })
    }
    samplesSeen(); toast('To przykładowe zdjęcia MyFotoPM. Swoje dodasz w zakładce Zdjęcia.')
  } catch (e) { if (!(e instanceof Missing)) toast(`Nie udało się wczytać przykładowych zdjęć: ${(e as Error).message}`, true) /* bez folderu „przyklady” zostają krajobrazy */ } finally { set({ samples: null }) }
}
/** Przycisk: wypełnia tylko puste miesiące i pustą okładkę; własnych zdjęć nie rusza. Całość to jeden krok cofania. */
export async function loadSamples() {
  if (get().samples !== null) return
  try { for (const [i, [k]] of S.entries()) { set({ samples: i }); await load(k, MONTHS[i].toLowerCase()) } } finally { set({ samples: null }) }
  samplesSeen(); let n = 0
  edit(p => {
    for (const [k] of S) if (!p.photos.includes(sampleId(k))) p.photos.push(sampleId(k))
    p.months.forEach((m, i) => { if (!slots(m).some(f => f.id)) { m.photo = put(i); n++ } })
    if (!p.cover.photo.id && n) p.cover.photo = cover()
  })
  if (n) { set({ view: 'all', sel: null }); toast(n === 12 ? 'Przykładowe zdjęcia są już w kalendarzu. Możesz cofnąć.' : `Przykładowe zdjęcia trafiły do pustych miesięcy (${n}). Twoje zostały bez zmian.`) }
  else toast('Wszystkie miesiące mają już zdjęcia, więc przykładowe dodałem tylko do biblioteki.')
}
