import { describe, expect, it } from 'vitest'
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream } from 'pdf-lib'
import { STYLES, MONTH_LAYOUTS } from '../src/render/layouts'
import { buildScene, trimOf } from '../src/render/scene'
import { FONTS, shape, width } from '../src/render/text'
import { placeMatrix } from '../src/render/image'
import { ARRANGE, FRAMES, fillSlots, getSlot, setCount, slots } from '../src/render/gallery'
import { CATEGORIES, TOPICS } from '../src/data/topics'
import { vividSet } from '../src/core/vivid'
import { DECORS } from '../src/render/decor'
import { drawing } from '../src/render/drawings'
import { icons } from '../src/render/icons'
import { contrast } from '../src/core/color'
import { DEFAULT_SUB, applyTopic, newProject, normalize } from '../src/store/project'
import { SLUG, buildPdf, type Env, type PdfKind } from '../src/export/pdf'
import { toCmyk } from '../src/export/cmyk'
import type { Metas, StyleId } from '../src/types'
const env: Env = { bitmaps: async () => ({ get: () => undefined, free() {} }), raster: { async strips(w, h, _m, white, _d, rows) { for (let y = 0; y < h; y += 64) { const n = Math.min(64, h - y), a = new Uint8ClampedArray(w * n * 4); for (let i = 0; i < a.length; i += 4) { a[i] = i / 4 % w / w * 255; a[i + 1] = (y / h) * 255; a[i + 2] = 120; a[i + 3] = white ? 255 : 128 } rows(a, n) } } } }

describe('układ stron', () => {
  it('polskie znaki są w każdym foncie', () => { for (const f of Object.values(FONTS)) for (const n of [f.r, f.b]) expect(shape(n, 'Zażółć gęślą jaźń ŻÓŁĆ GĘŚLĄ JAŹŃ „…” – •').missing, n).toBe(false) })
  it('nic nie jest ucinane: każdy układ, wszystkie miesiące, 2024–2034, z numerami tygodni i bez', () => {
    for (const l of Object.keys(MONTH_LAYOUTS)) for (let y = 2024; y <= 2034; y++) {
      const p = newProject(y); p.settings.weekNumbers = y % 2 === 0; p.months.forEach(m => { m.layout = l })
      for (let i = 0; i < 12; i++) expect(buildScene(p, i, {}).warn, `${l} ${y}-${i + 1}`).toEqual([])
    }
  })
  it('teksty mieszczą się na stronie w każdym stylu', () => {
    for (const s of Object.keys(STYLES) as StyleId[]) { const p = newProject(2027, s); for (let i = -1; i < 12; i++) for (const q of buildScene(p, i, {}).prims) if (q.t === 'text' && !q.m) { expect(q.x).toBeGreaterThan(4); expect(q.x + width(q.font, q.size, q.s, q.ls)).toBeLessThan(206); expect(q.y).toBeLessThan(293); expect(q.size, q.s).toBeGreaterThan(1.5) } }
  })
  it('przepełniona komórka jest zgłaszana, a nie ucinana po cichu', () => { const p = newProject(2027); for (let i = 0; i < 7; i++) p.events.push({ id: 'ev' + i + 'aa', name: 'Bardzo długa nazwa wydarzenia numer ' + i, desc: '', day: 14, month: 4, year: 2027, yearly: true, color: '#7b3f98', icon: 'cake', since: null }); expect(buildScene(p, 4, {}).warn.some(w => w.msg.startsWith('14 maja'))).toBe(true) })
  it('zdjęcie zawsze zakrywa ramkę, także po obrocie', () => {
    for (const rot of [0, 7, -30, 90, 180]) for (const z of [1, 2.5]) for (const px of [-1, 0, 1]) for (const py of [-1, 1]) {
      const { m } = placeMatrix(3000, 2000, 10, 20, 150, 90, { id: 'x', zoom: z, px, py, rot }), D = m[0] * m[3] - m[1] * m[2]
      for (const [x, y] of [[10, 20], [160, 20], [10, 110], [160, 110]]) { const u = (m[3] * (x - m[4]) - m[2] * (y - m[5])) / D, v = (-m[1] * (x - m[4]) + m[0] * (y - m[5])) / D; expect(u).toBeGreaterThan(-0.01); expect(u).toBeLessThan(3000.01); expect(v).toBeGreaterThan(-0.01); expect(v).toBeLessThan(2000.01) }
    }
  })
  it('uszkodzony plik projektu nie wnosi obcego kodu', () => { const p = newProject(2027) as any; p.color.custom.primary = '"/><script>'; p.months[0].photo.id = '../x'; p.months[0].ov.month = { color: 'red;', x: NaN }; const q = normalize(JSON.parse(JSON.stringify(p))); expect(q.color.custom.primary).toMatch(/^#/); expect(q.months[0].photo.id).toBe(null); expect(q.months[0].ov.month).toEqual({}); expect(() => normalize({})).toThrow() })
})
describe('kilka zdjęć w miesiącu', () => {
  it('ramki nie nachodzą na siebie, na tytuł ani na kalendarium', () => {
    for (const l of Object.keys(MONTH_LAYOUTS)) for (const n of [2, 3, 4, 5, 6]) ARRANGE[n].forEach((_, arr) => {
      const p = newProject(2027), m = p.months[9]; m.layout = l; setCount(m, n); m.gallery.arr = arr
      const els = buildScene(p, 9, {}).els, g = els.filter(e => /^g\d$/.test(e.id)), rest = els.filter(e => ['month', 'grid', 'logo', 'year'].includes(e.id)); expect(g.length).toBe(n)
      const hit = (a: any, b: any) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01
      g.forEach((a, i) => { expect(a.x).toBeGreaterThanOrEqual(5); expect(a.x + a.w).toBeLessThanOrEqual(205.01); expect(Math.min(a.w, a.h)).toBeGreaterThan(18); g.slice(i + 1).forEach(b => expect(hit(a, b), `${l} ${n}/${arr}`).toBe(false)); rest.forEach(b => expect(hit(a, b), `${l} ${n}/${arr} ${b.id}`).toBe(false)) })
    })
  })
  it('obwódka otacza całe zdjęcie, także najgrubsza', () => { for (const style of Object.keys(FRAMES) as any[]) for (const width of [0.2, 6]) { const p = newProject(2027), m = p.months[0]; setCount(m, 6); Object.assign(m.gallery, { style, width, radius: 20 }); const s = buildScene(p, 0, {}); s.prims.filter(q => q.t === 'img').forEach((q, i) => { const e = s.els.find(x => x.id === 'g' + i)!; if (q.t !== 'img') return; expect(q.w).toBeGreaterThan(8); expect(q.h).toBeGreaterThan(8); const d = style === 'brak' ? -0.01 : 0.15; expect(q.x - e.x).toBeGreaterThan(d); expect(e.y + e.h - q.y - q.h).toBeGreaterThan(d) }) } })
  it('kilka plików naraz samo tworzy ramki i nie kasuje dodanych wcześniej', () => { const m = newProject(2027).months[0]; fillSlots(m, ['aaaa', 'bbbb', 'cccc', 'dddd'], 0); expect(m.gallery.n).toBe(4); expect(slots(m).map(f => f.id)).toEqual(['aaaa', 'bbbb', 'cccc', 'dddd']); setCount(m, 2); setCount(m, 4); expect(getSlot(m, 3).id).toBe('dddd') })
  it('starszy projekt bez zestawów otwiera się z jednym zdjęciem, nowy zapisuje się w całości', () => { const p = newProject(2027) as any; for (const s of [p.cover, ...p.months]) { delete s.more; delete s.gallery } expect(normalize(p).months[3].gallery.n).toBe(1); const q = newProject(2027); fillSlots(q.months[2], ['aaaa', 'bbbb', 'cccc'], 0); q.months[2].gallery.style = 'polaroid'; expect(normalize(JSON.parse(JSON.stringify(q))).months[2]).toEqual(q.months[2]) })
})
describe('motywy tematyczne', () => {
  it('każdy motyw jest kompletny: ikony, rysunek, kolory, daty świąt', () => {
    expect(CATEGORIES.length).toBeGreaterThanOrEqual(6)
    for (const [id, t] of Object.entries(TOPICS)) {
      t.icons.forEach(i => expect(icons[i], `${id}: ${i}`).toBeTruthy()); expect(new Set(t.icons).size).toBe(6)
      const d = drawing(t.draw, 210, 170, 3); expect(d.length, id).toBeGreaterThan(0); d.forEach(s => expect(s.d).not.toMatch(/NaN|undefined|Infinity|e-/))
      t.pal.forEach(c => expect(c).toMatch(/^#[0-9a-f]{6}$/)); t.days?.forEach(([m, day]) => { expect(m).toBeLessThanOrEqual(12); expect(day).toBeLessThanOrEqual(31) })
      const p = newProject(2027); applyTopic(p, id); for (const tone of ['zywe', 'spokojne'] as const) { p.topic.tone = tone; for (let i = -1; i < 12; i++) { const { pal } = buildScene(p, i, {}); expect(contrast(pal.primary, pal.paper)).toBeGreaterThanOrEqual(4.5); expect(contrast(pal.text, pal.soft)).toBeGreaterThan(7) } }
      const v = vividSet(id); expect(new Set(v).size, id).toBe(6)
    }
  })
  it('oprawa leży pod kalendarium i nie zmienia ani jednego tekstu', () => {
    for (const l of Object.keys(MONTH_LAYOUTS)) for (const decor of Object.keys(DECORS) as any[]) {
      const p = newProject(2027); p.months[4].layout = l; const q = structuredClone(p); applyTopic(q, 'pilka'); q.topic.decor = decor; q.topic.strength = 0.25; q.color = p.color; q.subtitle = p.subtitle
      const T = (x: typeof p) => buildScene(x, 4, {}).prims.flatMap(z => z.t === 'text' ? [z.s + z.x + z.y] : []); expect(T(q), l + decor).toEqual(T(p))
      const pr = buildScene(q, 4, {}).prims, last = pr.findLastIndex(z => z.t === 'path' && !!z.clip), first = pr.findIndex(z => z.t === 'text' && z.s === 'Pn' || z.t === 'text' && z.s === 'Poniedziałek'); expect(last).toBeLessThan(first); expect(last >= 0).toBe(decor !== 'brak')
    }
  })
  it('zmiana motywu zostawia własny podpis, a „Bez motywu” przywraca domyślny', () => { const p = newProject(2027); applyTopic(p, 'lekarz'); expect(p.subtitle).toBe(TOPICS.lekarz.sub); applyTopic(p, null); expect(p.subtitle).toBe(DEFAULT_SUB); expect(p.color.mode).toBe('auto'); p.subtitle = 'Oddział III'; applyTopic(p, 'pielegniarka'); expect(p.subtitle).toBe('Oddział III'); expect(normalize(JSON.parse(JSON.stringify(p))).topic).toEqual(p.topic); const o = JSON.parse(JSON.stringify(p)); o.topic = { id: 'constructor' }; expect(normalize(o).topic.id).toBe(null) })
})
describe('CMYK i PDF', () => {
  it('biel papieru bez farby, limit farby ≤ 320%', () => { const o = new Uint8Array(4); toCmyk(Uint8Array.of(255, 255, 255), 3, o, 1); expect([...o]).toEqual([0, 0, 0, 0]); let mx = 0; for (let i = 0; i < 20000; i++) { toCmyk(Uint8Array.of(i * 7 % 256, i * 13 % 256, i * 29 % 256), 3, o, 1); mx = Math.max(mx, o.reduce((a, b) => a + b, 0) / 2.55) } expect(mx).toBeLessThan(320) })
  for (const kind of ['rgb', 'cmyk', 'x4', 'x1a'] as PdfKind[]) for (const format of ['A4', 'A3'] as const) it(`${kind} ${format}`, async () => {
    const p = newProject(2027), metas: Metas = { logo1: { id: 'logo1', name: '', w: 400, h: 200, alpha: true, colors: [], url: '', bytes: 0 } }
    p.format = format; applyTopic(p, 'metal'); p.topic.decor = format === 'A4' ? 'rysunek' : 'ramka'; p.logo = { kind: 'image', photo: 'logo1' }
    const raw = await buildPdf(p, metas, { kind, bleed: true, marks: true, dpi: 40, quality: 80, pages: [-1, 0, 4] }, env), d = await PDFDocument.load(raw, { updateMetadata: false })
    expect(String.fromCharCode(...raw.slice(0, 8))).toBe(kind === 'x1a' ? '%PDF-1.4' : '%PDF-1.6')
    const [w, h] = trimOf(p); expect(d.getPageCount()).toBe(3)
    for (const g of d.getPages()) {
      const t = g.getTrimBox(), b = g.getBleedBox(), k = 72 / 25.4
      expect(t.width / k).toBeCloseTo(w, 2); expect(t.height / k).toBeCloseTo(h, 2); expect(b.width / k).toBeCloseTo(w + 6, 2); expect(g.getWidth() / k).toBeCloseTo(w + 6 + 2 * SLUG, 2)
    }
    const objs = d.context.enumerateIndirectObjects().map(o => o[1]), imgs = objs.filter((o): o is PDFRawStream => o instanceof PDFRawStream && o.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'))
    expect(imgs.length).toBeGreaterThan(3)
    if (kind !== 'rgb') { imgs.forEach(i => expect(String(i.dict.get(PDFName.of('ColorSpace')))).toMatch(/DeviceCMYK|DeviceGray/)); expect((d.catalog.lookup(PDFName.of('OutputIntents')) as PDFArray).size()).toBe(1) }
    const soft = imgs.some(i => i.dict.has(PDFName.of('SMask'))); expect(soft).toBe(kind !== 'x1a')
    if (kind === 'x1a') expect(d.getPages().some(g => g.node.has(PDFName.of('Group')))).toBe(false)
    const ff = objs.filter((o): o is PDFDict => o instanceof PDFDict && o.get(PDFName.of('Type')) === PDFName.of('FontDescriptor')); expect(ff.length).toBeGreaterThan(2); ff.forEach(f => { expect(f.has(PDFName.of('FontFile2'))).toBe(true); expect(String(f.get(PDFName.of('FontName')))).toMatch(/^\/[A-Z]{6}\+/) })
  })
})
