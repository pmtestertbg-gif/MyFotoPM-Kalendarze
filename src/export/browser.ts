import type { Metas, Project } from '../types'
import { ART, buildScene, scaleOf, trimOf } from '../render/scene'
import { drawPrims, type Bitmap } from '../render/canvas'
import { drawArt } from '../render/art'
import { loadObject, loadObjects } from '../render/objects'
import { primsToSvg } from '../render/svg'
import { getPhoto } from '../store/db'
import { MONTHS } from '../core/calendar'
import type { Env, Raster } from './pdf'
import { JpegEncoder } from './jpeg'

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); if (!g) throw new Error('Przeglądarka nie przydzieliła pamięci na obraz. Zmniejsz rozdzielczość eksportu.'); return { c, g } }
const breathe = () => new Promise<void>(r => { const m = new MessageChannel(); m.port1.onmessage = () => { m.port1.close(); r() }; m.port2.postMessage(0) })
export const raster: Raster = {
  async strips(w, h, m, white, draw, rows) {
    const SH = Math.min(h, Math.max(64, Math.floor(3e6 / w))), { c, g } = canvas(w, SH)
    for (let y = 0; y < h; y += SH) {
      const n = Math.min(SH, h - y)
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, SH); if (white) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, SH) }
      g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5] - y); draw(g)
      rows(g.getImageData(0, 0, w, n).data, n); await breathe()
    }
    c.width = c.height = 0
  },
}
export async function loadBitmaps(ids: string[], size = ART): Promise<{ get(id: string): Bitmap | undefined; free(): void }> {
  const m = new Map<string, any>()
  for (const id of ids) {
    if (id.startsWith('obj:')) { const o = await loadObject(id.slice(4)); if (o) m.set(id, await createImageBitmap(o.blob)) }
    else if (id.startsWith('art:')) { const T = id.split(':'); if (T[2]) await loadObjects(T[1].replace('!', '')); const { c, g } = canvas(size, size); drawArt(g, size, id); m.set(id, c) }
    else { const r = await getPhoto(id); if (!r) throw new Error('Brak pliku jednego ze zdjęć. Dodaj je ponownie i powtórz eksport.'); m.set(id, await createImageBitmap(r.blob)) }
  }
  return { get: id => m.get(id), free: () => m.forEach(b => b.close ? b.close() : (b.width = b.height = 0)) }
}
export const env = (progress: Env['progress'], aborted: Env['aborted']): Env => ({ raster, bitmaps: ids => loadBitmaps(ids), progress, aborted })

export const pageName = (p: Project, i: number) => i < 0 ? `okladka-${p.year}` : `${String(i + 1).padStart(2, '0')}-${MONTHS[i].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l')}-${p.year}`

export async function pageImage(p: Project, metas: Metas, page: number, type: 'png' | 'jpg', dpi: number, bleed: boolean): Promise<Uint8Array> {
  const S = scaleOf(p), b = bleed ? p.settings.bleed : 0, [tw, th] = trimOf(p), sc = buildScene(p, page, metas)
  const w = Math.round((tw + 2 * b) / 25.4 * dpi), h = Math.round((th + 2 * b) / 25.4 * dpi), k = S / 25.4 * dpi
  const m: [number, number, number, number, number, number] = [k, 0, 0, k, w / 2 - 105 * k, h / 2 - 148.5 * k]
  const bm = await loadBitmaps([...new Set(sc.prims.flatMap(q => q.t === 'img' ? [q.src] : []))])
  try {
    if (type === 'jpg') { const j = new JpegEncoder(w, h, 3, 92, dpi), q = (px: Uint8ClampedArray, n: number) => { const o = new Uint8Array(w * n * 3); for (let i = 0, t = 0; t < o.length; i += 4) { o[t++] = px[i]; o[t++] = px[i + 1]; o[t++] = px[i + 2] } j.push(o, n) }; await raster.strips(w, h, m, true, g => drawPrims(g, sc.prims, id => bm.get(id)), q); return j.finish() }
    const png = new PngWriter(w, h, dpi)
    await raster.strips(w, h, m, true, g => drawPrims(g, sc.prims, id => bm.get(id)), (px, n) => png.push(px, n))
    return await png.finish()
  } finally { bm.free() }
}
/** Zapis PNG pasami przez CompressionStream – omija limit rozmiaru canvas w telefonach. */
class PngWriter {
  private cs = new CompressionStream('deflate'); private wr = this.cs.writable.getWriter(); private res = new Response(this.cs.readable).arrayBuffer()
  constructor(private w: number, private h: number, private dpi: number) {}
  push(px: Uint8ClampedArray, n: number) {
    const L = this.w * 3 + 1, o = new Uint8Array(L * n)
    for (let y = 0; y < n; y++) { let t = y * L, i = y * this.w * 4; o[t++] = 1; let a = 0, b = 0, c = 0; for (let x = 0; x < this.w; x++, i += 4) { o[t++] = px[i] - a; o[t++] = px[i + 1] - b; o[t++] = px[i + 2] - c; a = px[i]; b = px[i + 1]; c = px[i + 2] } }
    void this.wr.write(o)
  }
  async finish() {
    await this.wr.close(); const d = new Uint8Array(await this.res), u = (v: number) => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255], ppm = Math.round(this.dpi / 0.0254)
    const ch = (t: string, b: Uint8Array) => { const o = new Uint8Array(b.length + 12); o.set(u(b.length)); for (let i = 0; i < 4; i++) o[4 + i] = t.charCodeAt(i); o.set(b, 8); o.set(u(crc(o.subarray(4, 8 + b.length))), 8 + b.length); return o }
    const parts = [Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10), ch('IHDR', Uint8Array.from([...u(this.w), ...u(this.h), 8, 2, 0, 0, 0])), ch('sRGB', Uint8Array.of(0)), ch('pHYs', Uint8Array.from([...u(ppm), ...u(ppm), 1])), ch('IDAT', d), ch('IEND', new Uint8Array())]
    const r = new Uint8Array(parts.reduce((s, q) => s + q.length, 0)); let o = 0; for (const q of parts) { r.set(q, o); o += q.length } return r
  }
}
const CT = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

const dataUrl = (b: Blob) => new Promise<string>((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result as string); f.onerror = () => no(f.error); f.readAsDataURL(b) })
export async function pageSvg(p: Project, metas: Metas, page: number, bleed: boolean): Promise<string> {
  const S = scaleOf(p), b = bleed ? p.settings.bleed / S : 0, [tw, th] = trimOf(p), sc = buildScene(p, page, metas), map = new Map<string, string>()
  for (const q of sc.prims) if (q.t === 'img' && !map.has(q.src)) {
    if (q.src.startsWith('art:')) { const bm = await loadBitmaps([q.src], 2400); map.set(q.src, (bm.get(q.src) as HTMLCanvasElement).toDataURL('image/jpeg', 0.92)); bm.free() }
    else if (q.src.startsWith('obj:')) { const o = await loadObject(q.src.slice(4)); if (o) map.set(q.src, await dataUrl(o.blob)) }
    else { const r = await getPhoto(q.src); if (r) map.set(q.src, await dataUrl(r.blob)) }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${tw + 2 * b * S}mm" height="${th + 2 * b * S}mm" viewBox="${-b} ${-b} ${210 + 2 * b} ${297 + 2 * b}">${primsToSvg(sc.prims, id => map.get(id))}</svg>`
}
/** Jeden obraz z miniaturami wszystkich 13 stron. */
export async function contactSheet(p: Project, metas: Metas): Promise<Blob> {
  const w = 420, h = 594, g = 36, cols = 5, W = cols * w + (cols + 1) * g, H = 3 * h + 4 * g, { c, g: x } = canvas(W, H)
  x.fillStyle = '#e9e9e7'; x.fillRect(0, 0, W, H)
  for (let i = -1; i < 12; i++) {
    const sc = buildScene(p, i, metas), bm = await loadBitmaps([...new Set(sc.prims.flatMap(q => q.t === 'img' ? [q.src] : []))], 900), n = i + 1
    x.save(); x.translate(g + (n % cols) * (w + g), g + Math.floor(n / cols) * (h + g)); x.beginPath(); x.rect(0, 0, w, h); x.clip(); x.scale(w / 210, h / 297); drawPrims(x, sc.prims, id => bm.get(id)); x.restore(); bm.free(); await breathe()
  }
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Nie udało się zapisać obrazu.')), 'image/jpeg', 0.92))
}
