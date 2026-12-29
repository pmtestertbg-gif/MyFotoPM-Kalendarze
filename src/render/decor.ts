import type { El, Mat, Palette, Project } from '../types'
import { TOPICS } from '../data/topics'
import { lum, mix } from '../core/color'
import { slots } from './gallery'
import { pick, vividOf } from '../core/vivid'
import { drawing } from './drawings'
import { icons } from './icons'
import { mul, rotAt } from './image'
/** Oprawa graficzna motywu: spokojny rysunek pod kalendarium. Kolor jest już wymieszany z tłem, więc druk nie potrzebuje przezroczystości. */
export const DECORS: Record<Project['topic']['decor'], string> = { tapeta: 'Tapeta z ikon', rysunek: 'Rysunek', znak: 'Znak wodny', ramka: 'Ramka', brak: 'Bez oprawy' }
export interface Mark { d: string; sw: number; m?: Mat; color: string; fill?: string }
type Reg = [number, number, number, number]
const MONTH: Record<string, Reg> = { fala: [0, 122, 210, 175], premium: [0, 158, 210, 139], rodzinny: [0, 0, 210, 297], minimal: [0, 0, 210, 297], nowoczesny: [0, 118, 210, 179] }
const COVER: Record<string, Reg> = { premium: [0, 210, 210, 87], rodzinny: [0, 0, 210, 297], minimal: [0, 0, 210, 297], nowoczesny: [0, 160, 210, 137], kolaz: [0, 0, 210, 297], gorski: [0, 0, 210, 297] }
export interface Decor { marks: Mark[]; clip: Reg; at: number; over: boolean }
export function decorOf(p: Project, page: number, els: El[], pal: Palette, bleed: number): Decor | null {
  const t = p.topic, T = t.id ? TOPICS[t.id] : null; if (!T || t.decor === 'brak') return null
  const layout = page < 0 ? p.cover.layout : p.months[page].layout, photoCover = page < 0 && layout === 'gorski'
  // plakat z obiektami 3D zostaje czysty, symbole kładłyby się na przedmiotach
  if (photoCover && t.art && !p.cover.photo.id && t.decor !== 'ramka') return null
  let reg = page < 0 ? COVER[layout] : MONTH[layout], at = els[0]?.id === 'bg' && layout !== 'nowoczesny' || (page < 0 && els[0]?.id === 'bg') ? 1 : 0, bg = pal.paper
  if (page >= 0 && layout === 'pelne') { // panel na zdjęciu
    const ps = els.filter(e => (e.id === 'grid' || e.id === 'notes') && !e.hidden); if (!ps.length) return null
    const x = Math.min(...ps.map(q => q.x)) - 4, y = Math.min(...ps.map(q => q.y)) - 3; reg = [x, y, Math.max(...ps.map(q => q.x + q.w)) + 4 - x, Math.max(...ps.map(q => q.y + q.h)) + 4 - y]
    at = els.findIndex(e => e.id === 'grid' || e.id === 'month')
  }
  if (page >= 0 && layout === 'rodzinny') bg = pal.soft
  if (page < 0 && (layout === 'rodzinny' || layout === 'nowoczesny')) bg = pal.primary
  if (photoCover) at = els.findIndex(e => e.id === 'photo') + 1
  if (!reg) return null
  const [X, Y, W, H] = reg, dark = lum(bg) < 0.25, ink = dark ? '#ffffff' : pal.primary, s = t.strength * (t.decor === 'znak' ? 1 : 1.6), tint = photoCover ? '#ffffff' : mix(bg, ink, Math.min(0.32, dark ? s * 0.9 : s)), strong = photoCover ? '#ffffff' : mix(bg, ink, Math.min(0.75, 0.3 + s * 1.6))
  // wersja żywa: każdy symbol i linia w innym kolorze motywu, a w rogach miękkie barwne plamy
  const V = vividOf(p), k0 = Math.max(0, page), col = (k: number, f: number) => !V ? '' : photoCover ? mix(pick(V, k0 + k), '#ffffff', 0.45) : dark ? mix(bg, mix(pick(V, k0 + k), '#ffffff', 0.45), Math.min(0.85, f * 1.3)) : mix(bg, pick(V, k0 + k), Math.min(0.85, f))
  const T1 = (k: number) => V ? col(k, t.strength * (t.decor === 'znak' ? 2 : 2.6)) : tint, T2 = (k: number) => V ? col(k, 0.55 + t.strength * 1.6) : strong
  const marks: Mark[] = [], ic = (k: number) => icons[T.icons[((k % T.icons.length) + T.icons.length) % T.icons.length]]?.[1] ?? ''
  const put = (d: string, cx: number, cy: number, z: number, color: string, sw: number, rot = 0) => marks.push({ d, sw, color, m: mul(rotAt(rot, cx, cy), [z / 24, 0, 0, z / 24, cx - z / 2, cy - z / 2]) })
  if (V && !photoCover) {
    const blob = (x: number, y: number, r: number, k: number) => { const q = r * 0.5523; marks.push({ d: `M${x} ${y - r}C${x + q} ${y - r} ${x + r} ${y - q} ${x + r} ${y}C${x + r} ${y + q} ${x + q} ${y + r} ${x} ${y + r}C${x - q} ${y + r} ${x - r} ${y + q} ${x - r} ${y}C${x - r} ${y - q} ${x - q} ${y - r} ${x} ${y - r}Z`, sw: 0, color: bg, fill: col(k, 0.05 + t.strength * 0.7) }) }
    blob(X + W * 0.98, Y + H * (Y ? 0.2 : 0.42), 40, 1); blob(X + W * 0.02, Y + H, 46, 2); blob(X + W * 0.74, Y + H * 1.02, 26, 4); if (!Y) blob(X, Y, 44, 3)
  }
  if (t.decor === 'tapeta') {
    const st = 20; let r = 0
    for (let y = Y + (Y ? 4 : 0) + st * 0.35; y < Y + H + st / 2; y += st * 0.86, r++) for (let c = 0, x = X + (r % 2 ? st * 0.1 : st * 0.6); x < X + W + st / 2; x += st, c++) put(ic(c + r * 2), x, y, 9, T1(c * 2 + r * 3), 1.8, ((c * 7 + r * 5) % 5 - 2) * 9)
  } else if (t.decor === 'rysunek') {
    const y = photoCover ? 0 : Y, h = photoCover ? H : H
    drawing(T.draw, W, h, page + 3).forEach((q, i) => marks.push({ d: q.d, sw: Math.max(0.14, q.sw * (V ? 0.75 : 0.55)), color: T1(i), m: [1, 0, 0, 1, X, y] }))
  } else if (t.decor === 'znak') {
    const z = Math.min(W * 0.78, H * 0.86), cy = Y + H * (Y ? 0.55 : page < 0 ? 0.5 : 0.66)
    put(ic(Math.max(0, page)), X + W / 2, cy, z, T1(0), 0.95, -8)
    put(ic(page + 2), X + W * 0.1, Y + H * 0.93, 26, T1(2), 1.3, 12); put(ic(page + 3), X + W * 0.91, cy - z * 0.42, 24, T1(3), 1.3, -12)
  } else {
    const inPanel = page >= 0 && layout === 'pelne', i = inPanel ? 1.6 : 5.6, x0 = X + i, x1 = X + W - i, y1 = Y + H - i, y0 = Y ? (inPanel ? Y + i : Y - 40) : i, rr = 4, k = rr * 0.4477
    const frame = (o: number) => { const a = x0 + o, b = x1 - o, c = y0 + o, d = y1 - o; return `M${a + rr} ${c}L${b - rr} ${c}C${b - k} ${c} ${b} ${c + k} ${b} ${c + rr}L${b} ${d - rr}C${b} ${d - k} ${b - k} ${d} ${b - rr} ${d}L${a + rr} ${d}C${a + k} ${d} ${a} ${d - k} ${a} ${d - rr}L${a} ${c + rr}C${a} ${c + k} ${a + k} ${c} ${a + rr} ${c}Z` }
    marks.push({ d: frame(0), sw: V ? 0.9 : 0.55, color: T2(0) }, { d: frame(V ? 1.6 : 1.3), sw: V ? 0.4 : 0.18, color: T2(2) })
    if (!inPanel) { // przerwy w ramce z symbolami motywu
      const gap = (cx: number, cy: number, w: number, h: number) => { if (!photoCover) marks.push({ d: `M${cx - w / 2} ${cy - h / 2}L${cx + w / 2} ${cy - h / 2}L${cx + w / 2} ${cy + h / 2}L${cx - w / 2} ${cy + h / 2}Z`, sw: 0, color: bg, fill: bg }) }
      const row = (cy: number) => { gap(X + W / 2, cy, 30, 5); [-1, 0, 1].forEach(j => put(ic(page + 1 + j), X + W / 2 + j * 8.6, cy, 5.4, T2(j + 2), 1.9)) }
      if (!photoCover) { row(y1 - 0.65); if (!Y) row(y0 + 0.65); const my = Y ? Y + H * 0.56 : Y + H * 0.7; [x0 + 0.65, x1 - 0.65].forEach((x, j) => { gap(x, my, 4, 8); put(ic(page + 3 + j), x, my, 5, T2(j + 4), 1.9) }) }
    }
  }
  const e = (v: number, b: number) => Math.abs(v - b) < 0.1
  return { marks, at: Math.max(0, at), over: photoCover, clip: [X - (e(X, 0) ? bleed : 0), Y - (e(Y, 0) ? bleed : 0), W + (e(X, 0) ? bleed : 0) + (e(X + W, 210) ? bleed : 0), H + (e(Y, 0) ? bleed : 0) + (e(Y + H, 297) ? bleed : 0)] }
}
/** Położenie okrągłego emblematu w rogu zdjęcia (można go przeciągnąć). */
const BM: Record<string, [number, number]> = { fala: [174, 11], premium: [174, 11], rodzinny: [168, 16], minimal: [160, 25], nowoczesny: [174, 11], pelne: [171, 128] }
const BC: Record<string, [number, number]> = { gorski: [174, 11], premium: [173, 11], rodzinny: [92.5, 7], minimal: [149, 40], nowoczesny: [173, 11], kolaz: [92.5, 97] }
export function badgeEl(p: Project, page: number): El[] {
  const t = p.topic, T = t.id ? TOPICS[t.id] : null; if (!T || !t.badge) return []
  // na plakacie motywu emblemat powtarzałby ten sam symbol, więc pojawia się dopiero na zdjęciach
  const st = page < 0 ? p.cover : p.months[page]; if (t.art && st.layout !== 'kolaz' && !slots(st).some(f => f.id)) return []
  const [x, y] = (page < 0 ? BC[p.cover.layout] : BM[p.months[page].layout]) ?? [172, 12]
  return [{ id: 'emblemat', label: 'Emblemat', type: 'badge', x, y, w: 25, h: 25, icon: T.icons[0], obj: T.objs[0] }]
}
