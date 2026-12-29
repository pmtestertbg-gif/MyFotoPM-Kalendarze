import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import type { Project } from '../types'
import { getPhoto, putPhoto, putProject, listProjects, type PhotoRec } from './db'
import { newId, normalize, photoRefs } from './project'
import { readPhoto } from './photos'
let dl: Promise<any> | null = null
export const initDownloads = () => { const c = (window as any).claude; if (c?.use) dl = c.use('downloads').catch(() => null) }
/** Zapis pliku: zwykłe pobranie w przeglądarce albo – na stronie claude.ai – jej okno zapisu. */
export async function saveFile(data: Blob | Uint8Array | string, name: string, type = 'application/octet-stream') {
  const file = name.replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim() || 'kalendarz'
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type })
  if (dl) {
    const d = await dl; if (!d) throw new Error('Zapis plików nie działa w tym widoku. Otwórz program z pliku HTML na komputerze.')
    try { await d.save({ filename: file, data: blob }) } catch (e: any) { throw new Error(e?.code === 'declined' ? 'Zapis pliku anulowano.' : e?.code === 'host_unavailable' ? 'Ta aplikacja nie zapisuje plików – otwórz stronę w przeglądarce.' : e?.code === 'rate_limited' ? 'Poczekaj chwilę i spróbuj ponownie.' : `Nie udało się zapisać pliku (${e?.message ?? e}).`) }
    return
  }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000)
}
export const zipFiles = (f: Record<string, Uint8Array>) => zipSync(f, { level: 0 })
async function pack(ps: Project[]): Promise<Uint8Array> {
  const files: Record<string, Uint8Array> = { 'kalendarze.json': strToU8(JSON.stringify({ app: 'myfotopm-kalendarz', v: 1, projects: ps })) }
  const names: Record<string, string> = {}
  for (const id of new Set(ps.flatMap(p => [...photoRefs(p)]))) { const r = await getPhoto(id); if (r) { files[`zdjecia/${id}`] = new Uint8Array(await r.blob.arrayBuffer()); names[id] = JSON.stringify([r.name, r.blob.type]) } }
  files['zdjecia.json'] = strToU8(JSON.stringify(names)); return zipFiles(files)
}
const stamp = () => new Date().toLocaleDateString('sv')
export const exportProject = async (p: Project) => saveFile(await pack([p]), `${p.name} projekt.zip`, 'application/zip')
export const backupAll = async () => saveFile(await pack(await listProjects()), `Kopia kalendarzy ${stamp()}.zip`, 'application/zip')
/** Wczytuje projekt lub kopię jako nowe wpisy – niczego nie nadpisuje. */
export async function importFile(f: File): Promise<Project[]> {
  let z: Record<string, Uint8Array>
  try { z = unzipSync(new Uint8Array(await f.arrayBuffer())) } catch { throw new Error('To nie jest plik ZIP z projektem kalendarza.') }
  if (!z['kalendarze.json']) throw new Error('W tym pliku ZIP nie ma projektu kalendarza.')
  const j = JSON.parse(strFromU8(z['kalendarze.json'])), names = z['zdjecia.json'] ? JSON.parse(strFromU8(z['zdjecia.json'])) : {}, map = new Map<string, string>()
  for (const k in z) if (k.startsWith('zdjecia/') && z[k].length) {
    const id = k.slice(8); let nm = 'zdjęcie', ty = ''; try { [nm, ty] = JSON.parse(names[id]) } catch { /* bez nazwy */ }
    try { const r: PhotoRec = await readPhoto(new File([z[k] as BlobPart], String(nm), { type: /^image\/(jpeg|png|webp)$/.test(ty) ? ty : '' })); await putPhoto(r); map.set(id, r.id) } catch { /* uszkodzone zdjęcie pomijamy */ }
  }
  const out: Project[] = [], re = (id: string | null) => id ? map.get(id) ?? null : null
  for (const raw of Array.isArray(j.projects) ? j.projects : []) {
    const p = normalize(raw); p.id = newId()
    for (const s of [p.cover, ...p.months]) { s.photo.id = re(s.photo.id); s.more.forEach(f => { f.id = re(f.id) }); s.extra.forEach(e => { e.photo.id = re(e.photo.id) }) }
    p.logo.photo = re(p.logo.photo); if (p.logo.kind === 'image' && !p.logo.photo) p.logo.kind = 'myfoto'
    p.photos = p.photos.map(re).filter(Boolean) as string[]; await putProject(p); out.push(p)
  }
  if (!out.length) throw new Error('Plik nie zawiera żadnego projektu.')
  return out
}
