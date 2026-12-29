import type { El, Extra, Mat, Metas, Overlay, Palette, Prim, Project } from '../types'
import { MONTHS_GEN, WEEKDAYS, WEEKDAYS_FULL, isoWeek, monthGrid } from '../core/calendar'
import { artId, contrast, lum, mix, paletteFor, readable } from '../core/color'
import { eventLabel, eventsOn } from '../core/events'
import { pick, vividOf } from '../core/vivid'
import { holidaysFor, type Holiday, type HolidayKind } from '../core/holidays'
import { namesFor } from '../core/namedays'
import { badgeEl, decorOf } from './decor'
import { icons } from './icons'
import { mul, placeMatrix, rotAt } from './image'
import { H, W, coverEls, monthEls } from './layouts'
import { face, shape, width, wrap } from './text'

export { icons }
export const ART = 4000
export const scaleOf = (p: Project) => p.format === 'A3' ? 297 / 210 : 1
export const trimOf = (p: Project): [number, number] => p.format === 'A3' ? [297, 420] : [210, 297]
export interface Warn { page: number; el?: string; level: 'error' | 'warn'; msg: string }
export interface Scene { prims: Prim[]; els: El[]; warn: Warn[]; pal: Palette; bleed: number }
interface Ctx { p: Project; page: number; pal: Palette; metas: Metas; b: number; out: Prim[]; warn: Warn[] }
const n2 = (v: number) => String(Math.round(v * 1000) / 1000)
const rectD = (x: number, y: number, w: number, h: number) => `M${n2(x)} ${n2(y)}L${n2(x + w)} ${n2(y)}L${n2(x + w)} ${n2(y + h)}L${n2(x)} ${n2(y + h)}Z`
const K = 0.5523
export function roundD(x: number, y: number, w: number, h: number, r: number): string {
  r = Math.min(r, w / 2, h / 2); const q = r * (1 - K), a = (...v: number[]) => v.map(n2).join(' ')
  return `M${a(x + r, y)}L${a(x + w - r, y)}C${a(x + w - q, y, x + w, y + q, x + w, y + r)}L${a(x + w, y + h - r)}C${a(x + w, y + h - q, x + w - q, y + h, x + w - r, y + h)}L${a(x + r, y + h)}C${a(x + q, y + h, x, y + h - q, x, y + h - r)}L${a(x, y + r)}C${a(x, y + q, x + q, y, x + r, y)}Z`
}
function shapeD(kind: string | undefined, x: number, y: number, w: number, h: number, dy = 0): string {
  const a = (...v: number[]) => v.map(n2).join(' ')
  if (kind === 'wave') { const l = y + h * 0.955 + dy, r = y + h * 0.9 + dy * 0.55; return `M${a(x, y)}L${a(x + w, y)}L${a(x + w, r)}C${a(x + w * 0.74, r - h * 0.055, x + w * 0.52, l + h * 0.075, x, l - h * 0.035)}Z` }
  if (kind === 'diag') return `M${a(x, y)}L${a(x + w, y)}L${a(x + w, y + h * 0.82)}L${a(x, y + h)}Z`
  if (kind === 'round') return roundD(x, y, w, h, 5)
  if (kind === 'arch') { const r = Math.min(w / 2, h * 0.8), q = r * (1 - K), m = x + w / 2; return `M${a(x, y + h)}L${a(x, y + r)}C${a(x, y + q, x + q, y, m, y)}C${a(x + w - q, y, x + w, y + q, x + w, y + r)}L${a(x + w, y + h)}Z` }
  return rectD(x, y, w, h)
}
/** Ramka dotykająca krawędzi strony jest przedłużana na spad. */
function bled(e: El, b: number) {
  const x = e.x <= 0.05 ? -b : e.x, y = e.y <= 0.05 ? -b : e.y, r = e.x + e.w >= W - 0.05 ? W + b : e.x + e.w, d = e.y + e.h >= H - 0.05 ? H + b : e.y + e.h
  return e.rot ? { x: e.x, y: e.y, w: e.w, h: e.h } : { x, y, w: r - x, h: d - y }
}
function icon(c: Ctx, name: string, x: number, y: number, s: number, color: string, m?: Mat, sw = 2) {
  const d = icons[name]?.[1]; if (!d) return
  const t: Mat = [s / 24, 0, 0, s / 24, x, y]
  c.out.push({ t: 'path', d, stroke: color, sw, m: m ? mul(m, t) : t, txt: true })
}
function text(c: Ctx, s: string, font: string, size: number, x: number, y: number, fill: string, al: 'left' | 'center' | 'right' = 'left', ls = 0, m?: Mat) {
  if (!s.trim()) return
  const w = al === 'left' ? 0 : width(font, size, s, ls) - ls
  if (shape(font, s).missing) c.warn.push({ page: c.page, level: 'warn', msg: `Font nie ma jednego ze znaków w tekście „${s.slice(0, 30)}”.` })
  c.out.push({ t: 'text', s, font, size, x: al === 'left' ? x : al === 'center' ? x - w / 2 : x - w, y, fill, ls: ls || undefined, m })
}

/** Elementy strony po nałożeniu zmian użytkownika. */
export function elementsOf(p: Project, page: number, pal: Palette): El[] {
  const st = page < 0 ? p.cover : p.months[page]
  const base = [...(page < 0 ? coverEls(p, pal) : monthEls(p, page, pal)), ...badgeEl(p, page)]
  const els = base.map(e => {
    const o = st.ov[e.id]; if (!o) return e
    const r: El = { ...e }; let k: keyof typeof o
    for (k in o) if (o[k] !== undefined) (r as any)[k] = o[k]
    return r
  }).filter(e => !(e.type === 'logo' && p.logo.kind === 'none'))
  return [...els, ...st.extra.map((x: Extra): El => ({ id: x.id, label: x.kind === 'text' ? 'Tekst' : x.kind === 'icon' ? 'Ikona' : 'Dodatkowe zdjęcie', type: x.kind, extra: true, x: x.x, y: x.y, w: x.w, h: x.h, rot: x.rot, text: x.text, size: x.size, font: x.font, bold: x.bold, color: x.color, icon: x.icon, photo: x.photo, clip: x.round ? 'round' : 'rect', edit: x.kind === 'text' }))]
}

export function buildScene(p: Project, page: number, metas: Metas): Scene {
  const pal = paletteFor(p, page, metas), b = p.settings.bleed / scaleOf(p), els = elementsOf(p, page, pal)
  const c: Ctx = { p, page, pal, metas, b, out: [], warn: [] }
  c.out.push({ t: 'path', d: rectD(-b, -b, W + 2 * b, H + 2 * b), fill: pal.paper })
  const dec = decorOf(p, page, els, pal, b), decorate = () => {
    if (!dec) return
    const im = c.out[c.out.length - 1]
    if (dec.over) { if (im?.t === 'img') for (const k of dec.marks) im.over.push({ k: 'line', d: k.d, color: k.color, op: Math.min(0.5, (p.topic.decor === 'ramka' ? 0.35 : 0.06) + p.topic.strength * 1.1), sw: k.sw, m: k.m }) }
    else { const clip = rectD(...dec.clip); for (const k of dec.marks) c.out.push({ t: 'path', d: k.d, m: k.m, clip, ...(k.fill ? { fill: k.fill } : { stroke: k.color, sw: k.sw }) }) }
  }
  els.forEach((e, i) => {
    if (i === dec?.at) decorate()
    if (e.hidden) return
    const m = e.rot ? rotAt(e.rot, e.x + e.w / 2, e.y + e.h / 2) : undefined
    if (e.type === 'photo') photo(c, e, els, m)
    else if (e.type === 'shape') shape0(c, e, els, m)
    else if (e.type === 'text') textEl(c, e, m)
    else if (e.type === 'icon') icon(c, e.icon!, e.x, e.y, Math.min(e.w, e.h), e.color!, m)
    else if (e.type === 'logo') logo(c, e, m)
    else if (e.type === 'notes') notes(c, e, m)
    else if (e.type === 'grid') grid(c, e, m)
    else if (e.type === 'badge') badge(c, e, m)
    const s = p.settings.safe / scaleOf(p)
    if (e.type !== 'photo' && e.type !== 'shape' && !e.rot && (e.x < s - 0.05 || e.y < s - 0.05 || e.x + e.w > W - s + 0.05 || e.y + e.h > H - s + 0.05))
      c.warn.push({ page, el: e.id, level: 'warn', msg: `„${e.label}” wychodzi poza margines bezpieczeństwa.` })
  })
  return { prims: c.out, els, warn: c.warn, pal, bleed: b }
}
/** Wstążka pod falą; w żywym motywie są trzy, każda w innym kolorze. */
function ribbons(c: Ctx, e: El, f: { x: number; y: number; w: number; h: number }, m?: Mat) {
  const v = vividOf(c.p), k = Math.max(0, c.page), l: [number, string][] = v ? [[0.088, pick(v, k + 4)], [0.066, pick(v, k + 2)], [0.042, pick(v, k)]] : [[0.05, e.ribbon!]]
  for (const [d, fill] of l) c.out.push({ t: 'path', d: shapeD('wave', f.x, f.y, f.w, f.h, f.h * d), fill, m })
}
function shape0(c: Ctx, e: El, els: El[], m?: Mat) {
  const f = bled(e, c.b), P = panelRect(e, els)
  if (e.ribbon) ribbons(c, e, f, m)
  c.out.push({ t: 'path', d: shapeD(e.d, f.x, f.y, f.w, f.h), fill: e.color, m })
  if (P) c.out.push({ t: 'path', d: P, fill: c.pal.paper, m })
}
function panelRect(e: El, els: El[]): string | null {
  const ps = (e.panels ?? []).map(id => els.find(x => x.id === id && !x.hidden)).filter(Boolean) as El[]; if (!ps.length) return null
  const x = Math.min(...ps.map(q => q.x)) - 4, y = Math.min(...ps.map(q => q.y)) - 3, r = Math.max(...ps.map(q => q.x + q.w)) + 4, d = Math.max(...ps.map(q => q.y + q.h)) + 4
  return roundD(x, y, r - x, d - y, 4)
}
/** Ilustracja w pustych ramkach: za każdym razem inny wycinek tego samego krajobrazu. */
const ART_CROP: [number, number, number][] = [[1, 0, -0.5], [1.9, 0.55, -0.2], [2.4, -0.85, -0.35], [1.7, 0, -0.9], [2.6, 0.9, -0.5], [2.1, -0.3, 0.1]]
/** Obwódka wokół zdjęcia; zwraca pole, które zostaje na fotografię. */
function framed(c: Ctx, e: El, m?: Mat) {
  const F = e.frame!, lim = Math.min(e.w, e.h) * 0.2, w = Math.min(F.width, lim), r = Math.min(F.radius, e.w / 2, e.h / 2)
  const box = (i: number, fill: string, stroke?: string, sw?: number) => c.out.push({ t: 'path', d: roundD(e.x + i, e.y + i, e.w - 2 * i, e.h - 2 * i, Math.max(0, r - i)), fill, stroke, sw, m })
  let l = w, b = w
  if (F.style === 'brak') l = b = 0
  else if (F.style === 'linia') box(0, F.color)
  else if (F.style === 'podwojna') { box(0, F.color); box(w * 0.38, F.bg); box(w * 0.68, F.color) }
  else if (F.style === 'passe') { l = b = Math.min(w * 2.6, lim); box(0, c.pal.paper, F.color, 0.35); box(l - 0.35, F.color) }
  else { l = Math.min(w * 1.3, lim); b = Math.min(l * 3, e.h * 0.24); box(0, F.color, mix(F.color, '#000000', 0.2), 0.15) }
  const f = { x: e.x + l, y: e.y + l, w: e.w - 2 * l, h: e.h - l - b }
  return { f, clip: roundD(f.x, f.y, f.w, f.h, F.style === 'passe' || F.style === 'polaroid' ? Math.min(r * 0.4, 1.5) : Math.max(0, r - l)) }
}
function photo(c: Ctx, e: El, els: El[], m?: Mat) {
  const pl = e.photo!, meta = pl.id ? c.metas[pl.id] : undefined
  if (e.extra && !meta) { c.out.push({ t: 'path', d: shapeD(e.clip, e.x, e.y, e.w, e.h), fill: c.pal.soft, m }); return }
  const src = meta ? pl.id! : artId(e.art === 12 ? -1 : e.art!, c.p), iw = meta?.w ?? ART, ih = meta?.h ?? ART
  const fr = e.frame && framed(c, e, m), f = fr ? fr.f : bled(e, c.b), A = ART_CROP[e.slot ?? 0], one = (v: number) => Math.max(-1, Math.min(1, v)), at = meta ? pl : { ...pl, zoom: pl.zoom * A[0], px: one(pl.px + A[1]), py: one(pl.py + (c.p.topic.id && c.p.topic.art ? (e.slot ? A[2] + 0.5 : pl.py ? 0 : 0.1) : A[2])) }, over: Overlay[] = []
  if (e.ribbon) ribbons(c, e, f, m)
  const dark = '#0b0f14'
  for (const o of e.over ?? []) {
    if (o === 'top') over.push({ k: 'grad', x1: 0, y1: f.y, x2: 0, y2: f.y + f.h * 0.34, stops: [[0, dark, 0.5], [1, dark, 0]] })
    if (o === 'bottom') over.push({ k: 'grad', x1: 0, y1: f.y + f.h * 0.52, x2: 0, y2: f.y + f.h, stops: [[0, dark, 0], [1, dark, 0.62]] })
  }
  const P = panelRect(e, els); if (P) over.push({ k: 'fill', d: P, color: c.pal.paper, op: 0.9 })
  c.out.push({ t: 'img', src, clip: fr ? fr.clip : shapeD(e.clip, f.x, f.y, f.w, f.h), ...f, im: placeMatrix(iw, ih, f.x, f.y, f.w, f.h, at).m, iw, ih, over, alpha: !!meta?.alpha, m })
}
function badge(c: Ctx, e: El, m?: Mat) {
  const r = Math.min(e.w, e.h) / 2, x = e.x + e.w / 2, y = e.y + e.h / 2, on = contrast('#ffffff', c.pal.primary) >= 3 ? '#ffffff' : '#15181c', col = e.color ?? c.pal.primary
  const disc = (q: number, fill?: string, stroke?: string, sw?: number) => c.out.push({ t: 'path', d: roundD(x - q, y - q, 2 * q, 2 * q, q), fill, stroke, sw, m })
  disc(r, '#ffffff'); disc(r * 0.92, col); disc(r * 0.8, undefined, mix(col, on, 0.75), r * 0.03)
  const o = e.obj ? c.metas['obj:' + e.obj] : undefined
  if (o) { // obiekt 3D na jasnej tarczy
    disc(r * 0.8, mix(col, '#ffffff', 0.86)); const s = r * 1.5 / Math.max(o.w, o.h), w = o.w * s, h = o.h * s, X = x - w / 2, Y = y - h / 2
    c.out.push({ t: 'img', src: o.id, clip: rectD(X, Y, w, h), x: X, y: Y, w, h, im: [s, 0, 0, s, X, Y], iw: o.w, ih: o.h, over: [], alpha: true, m }); return
  }
  icon(c, e.icon!, x - r * 0.55, y - r * 0.55, r * 1.1, on, m, 1.7)
}
function textEl(c: Ctx, e: El, m?: Mat) {
  const f = face(e.font ?? c.p.fonts.body, e.bold), s = e.text ?? ''
  let size = e.size!; const max = Math.max(...s.split('\n').map(l => width(f, size, l, e.ls)))
  if (max > e.w) size *= e.w / max
  const al = e.align ?? 'left', x = al === 'left' ? e.x : al === 'center' ? e.x + e.w / 2 : e.x + e.w
  s.split('\n').forEach((l, i) => text(c, l, f, size, x, e.y + e.size! * 0.95 + i * size * 1.2, e.color!, al, e.ls, m))
}
const PEAKS = 'M0 40L18 22L24 27L42 6L50 15L56 10L72 27L78 23L100 40L84 32L77 31L70 36L56 20L50 26L42 14L30 31L23 34L18 30Z'
function logo(c: Ctx, e: El, m?: Mat) {
  const l = c.p.logo, meta = l.photo ? c.metas[l.photo] : undefined
  if (l.kind === 'image') {
    if (!meta) return
    const s = Math.min(e.w / meta.w, e.h / meta.h), w = meta.w * s, h = meta.h * s, x = e.x + (e.w - w) / 2, y = e.y + (e.h - h) / 2
    c.out.push({ t: 'img', src: meta.id, clip: rectD(x, y, w, h), x, y, w, h, im: [s, 0, 0, s, x, y], iw: meta.w, ih: meta.h, over: [], alpha: meta.alpha, m }); return
  }
  const k = e.w / 100, t: Mat = [k, 0, 0, k, e.x, e.y], f = 'Kaushan', z = 17 * k, y = e.y + e.h - 1.2 * k
  c.out.push({ t: 'path', d: PEAKS, fill: e.color, m: m ? mul(m, [k * 0.62, 0, 0, k * 0.62, e.x + 19 * k, e.y]) : mul([1, 0, 0, 1, 19 * k, 0], [k * 0.62, 0, 0, k * 0.62, t[4], t[5]]) })
  const a = width(f, z, 'MyFot'), o = 12 * k, d = width(f, z, 'PM'), g = 1.7 * k, h = -0.4 * k, x = e.x + (e.w - (a + o + d + g + h)) / 2
  text(c, 'MyFot', f, z, x, y, e.color!, 'left', 0, m); icon(c, 'aperture', x + a + g, y - o * 0.93, o, e.color!, m, 1.9); text(c, 'PM', f, z, x + a + o + g + h, y, e.color!, 'left', 0, m)
}
function notes(c: Ctx, e: El, m?: Mat) {
  const f = face(c.p.fonts.body), z = Math.min(3, e.h * 0.32), line = mix(e.color!, c.pal.paper, 0.72)
  text(c, 'Notatki', face(c.p.fonts.body, true), z, e.x, e.y + z, e.color!, 'left', 0, m)
  const step = Math.max(5, Math.min(7, (e.h - z) / Math.max(1, Math.floor((e.h - z) / 6)))), rows = Math.max(1, Math.floor((e.h - z + 0.1) / step))
  const tx = wrap(f, Math.min(3.4, step * 0.62), e.text ?? '', e.w).lines
  const cap = e.text ? Math.max(rows, 1) : 0
  for (let i = 0; i < rows; i++) {
    const y = e.y + z + (i + 1) * step - 0.4
    c.out.push({ t: 'path', d: `M${n2(e.x)} ${n2(y)}L${n2(e.x + e.w)} ${n2(y)}`, stroke: line, sw: 0.18, m })
    if (tx[i]) text(c, tx[i], f, Math.min(3.4, step * 0.62), e.x, y - step * 0.2, e.color!, 'left', 0, m)
  }
  if (cap && tx.length > cap) c.warn.push({ page: c.page, el: e.id, level: 'error', msg: 'Notatka nie mieści się w polu – skróć tekst albo powiększ pole.' })
}

/** Kolory rodzajów świąt; każdy doprowadzany do czytelności na danym papierze. */
export const KIND_COLOR: Record<HolidayKind, string> = { ustawowe: '#d0101f', panstwowe: '#1d5c9e', religijne: '#7b3f98', zwyczajowe: '#0b7a69' }
export interface GridGeo { x: number; y: number; w: number; h: number; cw: number; ch: number; top: number; wk: number; rows: (number | null)[][] }
export function gridGeo(p: Project, page: number, e: El): GridGeo {
  const rows = monthGrid(p.year, page), wk = p.settings.weekNumbers ? 7 : 0, top = Math.min(9, e.h * 0.085)
  return { x: e.x + wk, y: e.y + top, w: e.w - wk, h: e.h - top, cw: (e.w - wk) / 7, ch: (e.h - top) / rows.length, top, wk, rows }
}
type Item = { s: string; font: string; color: string; k: number; pr: number }
function grid(c: Ctx, e: El, m?: Mat) {
  const { p, page, pal } = c, S = p.settings, look = e.grid!, g = gridGeo(p, page, e), paper = pal.paper
  const fam = p.fonts.grid, fB = face(fam, true), tR = face(p.fonts.body), tB = face(p.fonts.body, true)
  const red = readable(KIND_COLOR.ustawowe, paper), head = look.head === 'bar' ? (contrast('#ffffff', pal.primary) >= 3.2 ? '#ffffff' : '#1b1b1b') : pal.text
  const hol = new Map<number, Holiday[]>()
  for (const h of holidaysFor(p.year)) if (h.m === page && (h.free || (h.kind === 'panstwowe' ? S.state : h.kind === 'religijne' ? S.religious : S.custom))) hol.set(h.d, [...hol.get(h.d) ?? [], h])
  if (look.lines === 'cells') c.out.push({ t: 'path', d: rectD(e.x, g.y, e.w, g.h), fill: paper, m })
  const viv = vividOf(p), bar = (i: number) => mix(pick(viv!, page + i), '#000000', 0.14)
  if (look.head === 'bar') {
    if (!viv) c.out.push({ t: 'path', d: roundD(e.x, e.y, e.w, g.top - 1, 1.2), fill: pal.primary, m })
    else for (let i = 0; i < 7; i++) c.out.push({ t: 'path', d: roundD(g.x + g.cw * i + 0.3, e.y, g.cw - 0.6, g.top - 1, 1.4), fill: bar(i), m })
  }
  const hs = Math.min(g.top * 0.46, 4.1), hy = e.y + g.top * (look.head === 'bar' ? 0.6 : 0.62)
  const hl = g.cw >= 23 && WEEKDAYS_FULL.every(w => width(fB, hs * 0.8, w) < g.cw - 1.5) && look.lines === 'cells' ? WEEKDAYS_FULL : WEEKDAYS
  const hz = hl === WEEKDAYS ? hs : hs * 0.8
  hl.forEach((d, i) => {
    const col = viv && look.head === 'bar' ? contrast('#ffffff', bar(i)) >= 3 ? '#ffffff' : '#1b1b1b' : viv && i < 6 ? readable(pick(viv, page + i), paper) : i === 6 ? (look.head === 'bar' ? readable('#ffd0d0', pal.primary, 3) : red) : head
    text(c, d, fB, hz, g.x + g.cw * i + (look.align === 'left' ? 1.8 : g.cw / 2), hy, !viv && look.head === 'bar' && lum(pal.primary) > 0.3 ? head : col, look.align === 'left' ? 'left' : 'center', 0, m)
  })
  if (look.head === 'line') c.out.push({ t: 'path', d: `M${n2(e.x)} ${n2(g.y - 1.2)}L${n2(e.x + e.w)} ${n2(g.y - 1.2)}`, stroke: pal.primary, sw: 0.35, m })
  const rule = mix(pal.text, paper, 0.78)
  if (look.lines !== 'none') for (let r = 1; r < g.rows.length; r++) c.out.push({ t: 'path', d: `M${n2(e.x)} ${n2(g.y + g.ch * r)}L${n2(e.x + e.w)} ${n2(g.y + g.ch * r)}`, stroke: rule, sw: 0.18, m })
  if (look.lines === 'cells') {
    for (let i = g.wk ? 0 : 1; i < 7; i++) c.out.push({ t: 'path', d: `M${n2(g.x + g.cw * i)} ${n2(g.y)}L${n2(g.x + g.cw * i)} ${n2(g.y + g.h)}`, stroke: rule, sw: 0.18, m })
    c.out.push({ t: 'path', d: rectD(e.x, g.y, e.w, g.h), stroke: rule, sw: 0.25, m })
  }
  g.rows.forEach((row, r) => {
    const y = g.y + g.ch * r
    if (g.wk) { const i = row.findIndex(d => d !== null); text(c, String(isoWeek(p.year, page, row[i]!)), tR, Math.min(2.6, g.ch * 0.2), e.x + g.wk / 2, y + Math.min(g.ch * 0.4, 6), mix(pal.text, paper, 0.4), 'center', 0, m) }
    row.forEach((d, i) => { if (d) cell(d, i, g.x + g.cw * i, y) })
  })
  function cell(d: number, wd: number, x: number, y: number) {
    const ev = eventsOn(p.events, p.year, page, d), hs = hol.get(d) ?? [], free = hs.some(h => h.free), left = look.align === 'left'
    const names = S.names ? namesFor(S, page, d).slice(0, S.nameCount) : []
    const pad = 1.1, ns = Math.min(g.ch * 0.36, g.cw * 0.3, 8.5) * (look.numK ?? 1), top = y + 0.9
    let bg = paper
    if (ev.length) {
      bg = mix(paper, ev[0].color, 0.13)
      c.out.push({ t: 'path', d: roundD(x + 0.4, y + 0.4, g.cw - 0.8, g.ch - 0.8, 1.6), fill: bg, stroke: mix(paper, ev[0].color, 0.55), sw: 0.25, m })
    }
    const on = (col: string) => readable(col, bg)
    const num = free || wd === 6 ? on(KIND_COLOR.ustawowe) : ev.length ? on(ev[0].color) : on(pal.text)
    const nx = left ? x + pad + 0.6 : x + g.cw / 2, by = top + ns * 0.8
    text(c, String(d), fB, ns, nx, by, num, left ? 'left' : 'center', 0, m)
    const nw = width(fB, ns, String(d)), ic: [string, string][] = [...ev.map(q => [q.icon, on(q.color)] as [string, string]), ...hs.map(h => [h.icon, on(KIND_COLOR[h.kind])] as [string, string])]
    const is = ns * 0.62, x0 = left ? x + g.cw - pad - 0.4 : nx + nw / 2 + 0.7, room = left ? g.cw - nw - 2 * pad - 1.6 : g.cw / 2 - nw / 2 - 1.4
    const fit = Math.min(ic.length, 3, Math.floor(room / (is + 0.4)))
    for (let i = 0; i < fit; i++) icon(c, ic[i][0], left ? x0 - (is + 0.4) * (i + 1) + 0.4 : x0 + (is + 0.4) * i, top + (ns * 0.8 - is) / 2 + 0.1, is, ic[i][1], m)
    const items: Item[] = []
    for (const q of ev) { items.push({ s: eventLabel(q, p.year), font: tB, color: on(q.color), k: 1.12, pr: 0 }); if (S.descriptions && q.desc) items.push({ s: q.desc, font: tR, color: on(q.color), k: 0.95, pr: 3 }) }
    for (const h of hs) items.push({ s: h.short, font: h.free ? tB : tR, color: on(KIND_COLOR[h.kind]), k: 1, pr: h.free ? 0 : h.kind === 'zwyczajowe' ? 2 : 1 })
    if (names.length) items.push({ s: names.join(', '), font: tR, color: on(mix(pal.text, bg, 0.22)), k: 1, pr: 1.5 })
    const y0 = by + Math.min(1.1, g.ch * 0.05), room2 = y + g.ch - 0.8 - y0, mw = g.cw - 2 * pad - (ev.length ? 0.6 : 0), MIN = 1.62
    const lay = (its: Item[], z: number) => { let h = 0, ok = true; const l = its.map(t => { const q = wrap(t.font, z * t.k, t.s, mw); ok &&= q.ok; h += q.lines.length * z * t.k * 1.12; return q.lines }); return { l, h, ok: ok && h <= room2 } }
    let its = items, z = Math.min(3.15, g.ch * 0.15 + 0.5), L = lay(its, z), cut = 0
    const shrink = () => { z = Math.min(3.15, g.ch * 0.15 + 0.5); L = lay(its, z); while (!L.ok && z > MIN) { z = Math.max(MIN, z * 0.95); L = lay(its, z) } }
    shrink()
    // brak miejsca: najpierw mniej imion, potem opisy i święta zwyczajowe; reszta jest zgłaszana w kontroli przed drukiem
    for (let k = names.length - 1; !L.ok && k >= 1; k--) { its = items.map(t => t.pr === 1.5 ? { ...t, s: names.slice(0, k).join(', ') } : t); shrink() }
    for (const pr of [3, 2, 1.5, 1]) if (!L.ok && its.some(t => t.pr === pr) && its.some(t => t.pr !== pr)) { cut += its.filter(t => t.pr === pr && pr !== 3).length; its = its.filter(t => t.pr !== pr); shrink() }
    if (!L.ok) { // ostateczność: skrócenie z wielokropkiem, nigdy wyjście poza pole
      cut++
      let left2 = Math.max(1, Math.floor(room2 / (z * 1.25 * 1.12)))
      L.l = its.map((t, i) => { const q = L.l[i].slice(0, Math.max(0, left2)); left2 -= q.length; return q.map((s, j) => { const last = j === q.length - 1 && q.length < L.l[i].length; let v = last ? s + '…' : s; while (width(t.font, z * t.k, v) > mw && v.length > 2) v = v.replace(/…$/, '').slice(0, -1) + '…'; return v }) })
    }
    if (cut) c.warn.push({ page, el: 'grid', level: 'warn', msg: `${d} ${MONTHS_GEN[page]}: za dużo wpisów – część tekstu pominięto lub skrócono.` })
    let ty = y0
    its.forEach((t, i) => { const q = z * t.k; for (const s of L.l[i]) { ty += q * 1.12; text(c, s, t.font, q, left ? x + pad + 0.6 : x + g.cw / 2, ty - q * 0.26, t.color, left ? 'left' : 'center', 0, m) } })
  }
}
