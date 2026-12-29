import { PDFDocument, PDFHexString, PDFName, PDFString, type PDFFont, type PDFRef } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import type { Mat, Metas, Prim, Project } from '../types'
import { buildScene, scaleOf, trimOf } from '../render/scene'
import { drawImagePrim, drawPrims, type Bitmap } from '../render/canvas'
import { fontBytes, shape } from '../render/text'
import { rgb } from '../core/color'
import { hexCmyk, iccProfile, toCmyk } from './cmyk'
import { JpegEncoder } from './jpeg'

export type PdfKind = 'rgb' | 'cmyk' | 'x4' | 'x1a'
export const PDF_KINDS: Record<PdfKind, { label: string; desc: string }> = {
  rgb: { label: 'PDF RGB', desc: 'Do domu i drukarni internetowych, które same zamieniają kolory.' },
  cmyk: { label: 'PDF CMYK', desc: 'Zwykły PDF ze wszystkimi kolorami w CMYK (FOGRA39).' },
  x4: { label: 'PDF/X-4', desc: 'Współczesny standard drukarni: CMYK, profil FOGRA39, żywa przezroczystość.' },
  x1a: { label: 'PDF/X-1a', desc: 'Starszy, najbardziej zachowawczy standard: CMYK, przezroczystość spłaszczona.' },
}
export interface PdfOptions { kind: PdfKind; bleed: boolean; marks: boolean; dpi: number; quality: number; pages: number[] }
/** Rysuje obszar strony pasami. W przeglądarce to canvas, w testach – atrapa. */
export interface Raster { strips(w: number, h: number, m: Mat, white: boolean, draw: (c: CanvasRenderingContext2D) => void, rows: (rgba: Uint8ClampedArray, n: number) => void): Promise<void> }
export interface Env { raster: Raster; bitmaps(ids: string[]): Promise<{ get(id: string): Bitmap | undefined; free(): void }>; progress?(done: number, label: string): void; aborted?(): boolean }
const PT = 72 / 25.4, n = (v: number) => { const s = v.toFixed(4).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s }
export const SLUG = 9
const tag = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; let r = ''; for (let i = 0; i < 6; i++) { r += String.fromCharCode(65 + h % 26); h = Math.floor(h / 26) + i * 7 } return r }

export async function buildPdf(p: Project, metas: Metas, o: PdfOptions, env: Env): Promise<Uint8Array> {
  const cmyk = o.kind !== 'rgb', x = o.kind === 'x4' || o.kind === 'x1a'
  const doc = await PDFDocument.create({ updateMetadata: false }), cx = doc.context
  doc.registerFontkit(fontkit as any)
  const fonts = new Map<string, { f: PDFFont; k: string }>()
  const getFont = async (name: string) => { let r = fonts.get(name); if (!r) { r = { f: await doc.embedFont(fontBytes(name), { subset: true, customName: `${tag(name)}+KAL${name}` }), k: 'F' + (fonts.size + 1) }; fonts.set(name, r) } return r }
  const col = (h: string, stroke: boolean, fine: boolean) => cmyk ? hexCmyk(h, fine).map(n).join(' ') + (stroke ? ' K' : ' k') : rgb(h).map(v => n(v / 255)).join(' ') + (stroke ? ' RG' : ' rg')
  const cs = cmyk ? 'DeviceCMYK' : 'DeviceRGB', ch = cmyk ? 4 : 3
  const pack = (px: Uint8ClampedArray, rows: number, w: number) => { const q = new Uint8Array(w * rows * ch); if (cmyk) toCmyk(px, 4, q, w * rows); else for (let i = 0, j = 0; j < q.length; i += 4) { q[j++] = px[i]; q[j++] = px[i + 1]; q[j++] = px[i + 2] } return q }
  const image = (d: Record<string, any>, bytes: Uint8Array) => cx.register(cx.stream(bytes, { Type: 'XObject', Subtype: 'Image', BitsPerComponent: 8, ...d }))

  const S = scaleOf(p), [tw, th] = trimOf(p), bl = o.bleed ? p.settings.bleed : 0, slug = o.marks ? SLUG : 0, off = bl + slug
  const mw = (tw + 2 * off) * PT, mh = (th + 2 * off) * PT, k = S * PT
  // środek projektu = środek arkusza (różnica proporcji A4/A3 to 0,04 mm, rozkładana po równo)
  const ox = (off + tw / 2) * PT - 105 * k, oy = mh - (off + th / 2) * PT + 148.5 * k

  for (let pi = 0; pi < o.pages.length; pi++) {
    const pageNo = o.pages[pi], sc = buildScene(p, pageNo, metas)
    env.progress?.(pi / o.pages.length, `Strona ${pi + 1} z ${o.pages.length}`)
    const bm = await env.bitmaps([...new Set(sc.prims.flatMap(q => q.t === 'img' ? [q.src] : []))])
    const page = doc.addPage([mw, mh]), xo: Record<string, PDFRef> = {}, used = new Set<string>(); let soft = false
    let c = `q ${n((slug) * PT)} ${n(slug * PT)} ${n((tw + 2 * bl) * PT)} ${n((th + 2 * bl) * PT)} re W n ${n(k)} 0 0 ${n(-k)} ${n(ox)} ${n(oy)} cm\n`
    const ppu = S / 25.4 * o.dpi // piksele na jednostkę projektu
    const put = (ref: PDFRef, X: number, Y: number, w: number, h: number) => { const id = 'I' + (Object.keys(xo).length + 1); xo[id] = ref; c += `q ${n(w)} 0 0 ${n(-h)} ${n(X)} ${n(Y + h)} cm /${id} Do Q\n` }
    const opaque = async (X: number, Y: number, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
      const W = Math.max(1, Math.round(w * ppu)), H = Math.max(1, Math.round(h * ppu)), j = new JpegEncoder(W, H, ch, o.quality, o.dpi)
      await env.raster.strips(W, H, [W / w, 0, 0, H / h, -X * W / w, -Y * H / h], true, draw, (px, rows) => j.push(pack(px, rows, W), rows))
      return image({ Width: W, Height: H, ColorSpace: cs, Filter: 'DCTDecode' }, j.finish())
    }
    for (let i = 0; i < sc.prims.length; i++) {
      const q: Prim = sc.prims[i]
      if (env.aborted?.()) { bm.free(); throw new Error('Przerwano eksport.') }
      const cut = q.t === 'path' && q.clip, wrap = q.m || cut ? `q ${cut ? ops(cut) + 'W n ' : ''}${q.m ? q.m.map(n).join(' ') + ' cm ' : ''}` : ''
      if (q.t === 'path') {
        const s = q.m ? Math.hypot(q.m[0], q.m[1]) : 1, fine = !!q.txt || (q.sw ?? 9) * s < 1
        c += wrap + (q.fill ? col(q.fill, false, fine) + ' ' : '') + (q.stroke ? `${col(q.stroke, true, fine)} ${n(q.sw ?? 0.2)} w 1 J 1 j ` : '') + ops(q.d) + (q.fill && q.stroke ? 'B' : q.fill ? 'f' : 'S') + (wrap ? ' Q' : '') + '\n'
      } else if (q.t === 'text') {
        const F = await getFont(q.font); used.add(q.font); let tj = ''
        const run = (s: string, extra: number) => { const hx = F.f.encodeText(s).asString(), a = shape(q.font, s).adj; for (let g = 0; g < a.length; g++) { tj += `<${hx.substr(g * 4, 4)}>`; const d = a[g] - extra; if (Math.abs(d) > 0.05) tj += n(d) } }
        if (q.ls) for (const s of q.s) run(s, q.ls / q.size * 1000); else run(q.s, 0)
        c += `${wrap}BT /${F.k} ${n(q.size)} Tf ${col(q.fill, false, true)} 1 0 0 -1 ${n(q.x)} ${n(q.y)} Tm [${tj}] TJ ET${wrap ? ' Q' : ''}\n`
      } else if (!q.alpha) {
        const ref = await opaque(q.x, q.y, q.w, q.h, g => drawImagePrim(g, q, bm.get(q.src)))
        c += `q ${q.m ? q.m.map(n).join(' ') + ' cm ' : ''}${ops(q.clip)}W n\n`; put(ref, q.x, q.y, q.w, q.h); c += 'Q\n'
      } else if (o.kind === 'x1a') { // PDF/X-1a nie dopuszcza przezroczystości: spłaszczamy wycinek razem z tłem
        const pts = [[q.x, q.y], [q.x + q.w, q.y], [q.x, q.y + q.h], [q.x + q.w, q.y + q.h]].map(([a, b]) => q.m ? [q.m[0] * a + q.m[2] * b + q.m[4], q.m[1] * a + q.m[3] * b + q.m[5]] : [a, b])
        const X = Math.min(...pts.map(v => v[0])), Y = Math.min(...pts.map(v => v[1])), w = Math.max(...pts.map(v => v[0])) - X, h = Math.max(...pts.map(v => v[1])) - Y
        put(await opaque(X, Y, w, h, g => drawPrims(g, sc.prims.slice(0, i + 1), id => bm.get(id))), X, Y, w, h)
      } else {
        soft = true
        const W = Math.max(1, Math.round(q.w * ppu)), H = Math.max(1, Math.round(q.h * ppu)), data = new Uint8Array(W * H * ch), al = new Uint8Array(W * H); let row = 0
        await env.raster.strips(W, H, [W / q.w, 0, 0, H / q.h, -q.x * W / q.w, -q.y * H / q.h], false, g => drawImagePrim(g, q, bm.get(q.src)), (px, rows) => { data.set(pack(px, rows, W), row * W * ch); for (let t = 0; t < W * rows; t++) al[row * W + t] = px[t * 4 + 3]; row += rows })
        const fl = (d: Uint8Array, dict: any) => cx.register(cx.flateStream(d, { Type: 'XObject', Subtype: 'Image', BitsPerComponent: 8, Width: W, Height: H, ...dict }))
        const mask = fl(al, { ColorSpace: 'DeviceGray' })
        c += `q ${q.m ? q.m.map(n).join(' ') + ' cm ' : ''}${ops(q.clip)}W n\n`; put(fl(data, { ColorSpace: cs, SMask: mask }), q.x, q.y, q.w, q.h); c += 'Q\n'
      }
    }
    bm.free(); c += 'Q\n'
    if (o.marks) c += marks(tw, th, bl, slug)
    const box = (d: number) => cx.obj([n((off - d) * PT), n((off - d) * PT), n((off + tw + d) * PT), n((off + th + d) * PT)].map(Number))
    page.node.set(PDFName.of('TrimBox'), box(0)); page.node.set(PDFName.of('BleedBox'), box(bl)); page.node.set(PDFName.of('CropBox'), cx.obj([0, 0, mw, mh]))
    page.node.set(PDFName.of('Contents'), cx.register(cx.flateStream(c)))
    if (soft && o.kind !== 'rgb') page.node.set(PDFName.of('Group'), cx.obj({ S: 'Transparency', CS: 'DeviceCMYK' }))
    const res: Record<string, any> = { XObject: xo, Font: Object.fromEntries([...used].map(u => [fonts.get(u)!.k, fonts.get(u)!.f.ref])) }
    if (o.marks) res.ColorSpace = { Reg: cx.register(cx.obj([PDFName.of('Separation'), PDFName.of('All'), PDFName.of(cs), cx.obj({ FunctionType: 2, Domain: [0, 1], C0: cmyk ? [0, 0, 0, 0] : [1, 1, 1], C1: cmyk ? [1, 1, 1, 1] : [0, 0, 0], N: 1 })])) }
    page.node.set(PDFName.of('Resources'), cx.obj(res as any))
  }
  env.progress?.(1, 'Składanie pliku PDF')
  meta(doc, p, o, x)
  if (cmyk) {
    const prof = cx.register(cx.flateStream(iccProfile(), { N: 4 }))
    doc.catalog.set(PDFName.of('OutputIntents'), cx.obj([cx.obj({ Type: 'OutputIntent', S: 'GTS_PDFX', OutputConditionIdentifier: PDFString.of('FOGRA39'), OutputCondition: PDFString.of('Offset, coated paper, ISO 12647-2:2004'), RegistryName: PDFString.of('http://www.color.org'), Info: PDFString.of('FOGRA39L Coated'), DestOutputProfile: prof })]))
  }
  const bytes = await doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false })
  bytes[7] = 48 + (o.kind === 'x1a' ? 4 : 6) // pdf-lib zawsze wpisuje 1.7, a PDF/X-1a:2003 wymaga 1.4, PDF/X-4 – 1.6
  return bytes
}
/** Ścieżka M/L/C/Q/Z → operatory PDF. */
export function ops(d: string): string {
  let r = '', X = 0, Y = 0
  for (const m of d.matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
    const a = (m[2].match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number), t = m[1]
    if (t === 'Z') { r += 'h '; continue }
    const st = t === 'C' ? 6 : t === 'Q' ? 4 : 2
    for (let i = 0; i + st <= a.length; i += st) {
      const v = a.slice(i, i + st)
      if (t === 'Q') r += [X + (v[0] - X) * 2 / 3, Y + (v[1] - Y) * 2 / 3, v[2] + (v[0] - v[2]) * 2 / 3, v[3] + (v[1] - v[3]) * 2 / 3, v[2], v[3]].map(n).join(' ') + ' c '
      else r += v.map(n).join(' ') + (t === 'C' ? ' c ' : t === 'L' || i ? ' l ' : ' m ')
      X = v[st - 2]; Y = v[st - 1]
    }
  }
  return r
}
function marks(tw: number, th: number, bl: number, slug: number): string {
  const o = bl + slug, g = Math.max(bl, 2) + 0.5, L = o - 1, s = (a: number, b: number, c: number, d: number) => `${n(a * PT)} ${n(b * PT)} m ${n(c * PT)} ${n(d * PT)} l S `
  let r = '/Reg CS 1 SCN 0.25 w '
  for (const x of [o, o + tw]) r += s(x, o - g, x, o - L) + s(x, o + th + g, x, o + th + L)
  for (const y of [o, o + th]) r += s(o - g, y, o - L, y) + s(o + tw + g, y, o + tw + L, y)
  // pasery na środku boków
  const c = 0.5523, R = 1.7
  for (const [x, y] of [[o + tw / 2, slug / 2 - 0.2], [o + tw / 2, 2 * o + th - slug / 2 + 0.2], [slug / 2 - 0.2, o + th / 2], [2 * o + tw - slug / 2 + 0.2, o + th / 2]]) {
    const P = (a: number, b: number) => `${n((x + a) * PT)} ${n((y + b) * PT)}`
    r += s(x - 2.8, y, x + 2.8, y) + s(x, y - 2.8, x, y + 2.8) + `${P(R, 0)} m ${P(R, R * c)} ${P(R * c, R)} ${P(0, R)} c ${P(-R * c, R)} ${P(-R, R * c)} ${P(-R, 0)} c ${P(-R, -R * c)} ${P(-R * c, -R)} ${P(0, -R)} c ${P(R * c, -R)} ${P(R, -R * c)} ${P(R, 0)} c S `
  }
  return r + '\n'
}
function meta(doc: PDFDocument, p: Project, o: PdfOptions, x: boolean) {
  const cx = doc.context, now = new Date(); now.setMilliseconds(0)
  const title = `${p.title} ${p.year}`, prod = 'Generator kalendarzy MyFotoPM', esc = (s: string) => s.replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`)
  doc.setTitle(title); doc.setCreator(prod); doc.setProducer(prod + ' (pdf-lib)'); doc.setCreationDate(now); doc.setModificationDate(now); doc.setLanguage('pl-PL')
  const info = cx.lookup(cx.trailerInfo.Info) as any
  info.set(PDFName.of('Trapped'), PDFName.of('False'))
  if (o.kind === 'x1a') info.set(PDFName.of('GTS_PDFXVersion'), PDFString.of('PDF/X-1a:2003'))
  const hexId = Array.from(crypto.getRandomValues(new Uint8Array(16)), v => v.toString(16).padStart(2, '0')).join('')
  cx.trailerInfo.ID = cx.obj([PDFHexString.of(hexId), PDFHexString.of(hexId)])
  const iso = now.toISOString().replace('.000Z', 'Z'), uuid = hexId.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5')
  const xmp = `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/" xmlns:pdfxid="http://www.npes.org/pdfx/ns/id/">
<dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(title)}</rdf:li></rdf:Alt></dc:title>
<xmp:CreateDate>${iso}</xmp:CreateDate><xmp:ModifyDate>${iso}</xmp:ModifyDate><xmp:MetadataDate>${iso}</xmp:MetadataDate><xmp:CreatorTool>${esc(prod)}</xmp:CreatorTool>
<pdf:Producer>${esc(prod)} (pdf-lib)</pdf:Producer><pdf:Trapped>False</pdf:Trapped>
<xmpMM:DocumentID>uuid:${uuid}</xmpMM:DocumentID><xmpMM:InstanceID>uuid:${uuid}</xmpMM:InstanceID><xmpMM:RenditionClass>default</xmpMM:RenditionClass><xmpMM:VersionID>1</xmpMM:VersionID>
${x ? `<pdfxid:GTS_PDFXVersion>${o.kind === 'x4' ? 'PDF/X-4' : 'PDF/X-1a:2003'}</pdfxid:GTS_PDFXVersion>` : ''}</rdf:Description></rdf:RDF></x:xmpmeta>\n${' '.repeat(1024)}\n<?xpacket end="w"?>`
  doc.catalog.set(PDFName.of('Metadata'), cx.register(cx.stream(new TextEncoder().encode(xmp), { Type: 'Metadata', Subtype: 'XML' })))
}
