import { MONTHS } from '../core/calendar'
import { slots } from '../render/gallery'
import type { Placement } from '../types'
import { getPhoto, putPhoto } from './db'
import { readPhoto } from './photos'
import { addMeta, edit, get, set, toast } from './store'
/** Zdjęcia autora leżą obok programu w folderze „przyklady” i są pobierane dopiero po kliknięciu przycisku. */
const S: [string, Partial<Placement>][] = [
  ['styczen', { py: 0.65 }], ['luty', { py: 0.95 }], ['marzec', { py: -0.6 }], ['kwiecien', { py: -0.3 }], ['maj', { py: -0.9 }], ['czerwiec', { py: 0.25 }],
  ['lipiec', { py: -0.62 }], ['sierpien', { px: -0.5 }], ['wrzesien', {}], ['pazdziernik', { py: 0.5 }], ['listopad', {}], ['grudzien', { py: -0.1 }],
]
export const sampleId = (k: string) => 'przyklad' + k
const script = (k: string) => new Promise<void>((ok, no) => {
  const s = document.createElement('script'); s.src = `${import.meta.env.DEV ? '/docs/' : ''}przyklady/${k}.js`
  s.onload = () => { s.remove(); ok() }; s.onerror = () => { s.remove(); no(new Error('Nie znaleziono zdjęć przykładowych. Folder „przyklady” musi leżeć obok pliku HTML z programem.')) }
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
/** Wypełnia tylko puste miesiące i pustą okładkę; własnych zdjęć nie rusza. Całość to jeden krok cofania. */
export async function loadSamples(progress: (n: number) => void) {
  for (const [i, [k]] of S.entries()) { progress(i); await load(k, MONTHS[i].toLowerCase()) }
  let n = 0
  edit(p => {
    for (const [k] of S) if (!p.photos.includes(sampleId(k))) p.photos.push(sampleId(k))
    const put = (i: number): Placement => ({ zoom: 1, px: 0, py: 0, rot: 0, ...S[i][1], id: sampleId(S[i][0]) })
    p.months.forEach((m, i) => { if (!slots(m).some(f => f.id)) { m.photo = put(i); n++ } })
    if (!p.cover.photo.id && n) p.cover.photo = { ...put(0), zoom: 1.28, px: -0.5, py: 1 }
  })
  if (n) { set({ view: 'all', sel: null }); toast(n === 12 ? 'Przykładowe zdjęcia są już w kalendarzu. Możesz cofnąć.' : `Przykładowe zdjęcia trafiły do pustych miesięcy (${n}). Twoje zostały bez zmian.`) }
  else toast('Wszystkie miesiące mają już zdjęcia, więc przykładowe dodałem tylko do biblioteki.')
}
