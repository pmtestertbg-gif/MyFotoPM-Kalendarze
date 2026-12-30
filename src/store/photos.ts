import { dominant } from '../core/color'
import { addMeta, edit, toast } from './store'
import { putPhoto, type PhotoRec } from './db'
import { getSlot, setSlot } from '../render/gallery'
import { isSample, newId, placement } from './project'
/** Oryginał trafia do bazy bez zmian (potrzebny do druku), a na ekranie pracuje lekki podgląd 1600 px. */
export async function readPhoto(f: Blob & { name?: string }): Promise<PhotoRec> {
  let b: ImageBitmap
  try { b = await createImageBitmap(f) } catch { throw new Error(/hei[cf]$/i.test(f.name ?? '') || /hei[cf]/i.test(f.type) ? `„${f.name}”: ta przeglądarka nie odczytuje HEIC. Zapisz zdjęcie jako JPG.` : `„${f.name ?? 'plik'}” nie jest zdjęciem, które da się odczytać (użyj JPG, PNG lub WebP).`) }
  const k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k))
  const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height)
  let alpha = false
  if (!/jpe?g/i.test(f.type)) { const d = g.getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { alpha = true; break } }
  const t = document.createElement('canvas'); t.width = t.height = 56; const q = t.getContext('2d', { willReadFrequently: true })!; q.drawImage(c, 0, 0, 56, 56)
  const preview = await new Promise<Blob>((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('Brak pamięci na podgląd zdjęcia.')), alpha ? 'image/png' : 'image/jpeg', 0.88))
  const r: PhotoRec = { id: newId(), name: (f.name ?? 'zdjęcie').slice(0, 120), blob: f, preview, w: b.width, h: b.height, alpha, colors: dominant(q.getImageData(0, 0, 56, 56).data) }
  b.close(); return r
}
export async function importPhotos(files: Iterable<File>, then?: (ids: string[]) => void): Promise<string[]> {
  const ids: string[] = [], bad: string[] = []
  for (const f of files) try { const r = await readPhoto(f); await putPhoto(r); addMeta(r); ids.push(r.id) } catch (e) { bad.push((e as Error).message) }
  if (ids.length) { edit(p => { p.photos.push(...ids) }); then?.(ids) }
  if (bad.length) toast(bad.join(' '), true); else if (ids.length > 1) toast(`Dodano zdjęcia: ${ids.length}.`)
  return ids
}
/** Zdjęcia z biblioteki trafiają kolejno do miesięcy i na okładkę: w puste miejsca i w miejsce zdjęć przykładowych. */
export function distribute() {
  edit(p => {
    const used = new Set([p.cover, ...p.months].flatMap(s => [s.photo.id, ...s.more.map(f => f.id)])), free = p.photos.filter(i => !used.has(i) && i !== p.logo.photo && !isSample(i)), open = (id: string | null) => !id || isSample(id), first = free[0]
    // najpierw po jednym na stronę, potem kolejne ramki w miesiącach
    for (let i = 0; i < 6; i++) for (const s of i ? p.months : [...p.months, p.cover]) if (i < s.gallery.n && open(getSlot(s, i).id) && free.length) setSlot(s, i, placement(free.shift()!))
    if (first && isSample(p.cover.photo.id)) p.cover.photo = placement(first)
  })
}
