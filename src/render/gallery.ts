import type { El, Gallery, PageState, Palette, Placement } from '../types'
import { mix, onColor } from '../core/color'
/** Kilka zdjęć na stronie miesiąca. Komórki podane są jako ułamki pola: [x, y, szerokość, wysokość]. */
type Cell = [number, number, number, number]
const t = 1 / 3, h = 0.5
export const ARRANGE: Record<number, { label: string; c: Cell[] }[]> = {
  2: [{ label: 'Obok siebie', c: [[0, 0, h, 1], [h, 0, h, 1]] }, { label: 'Duże i małe', c: [[0, 0, 2 * t, 1], [2 * t, 0, t, 1]] }, { label: 'Jedno nad drugim', c: [[0, 0, 1, h], [0, h, 1, h]] }],
  3: [{ label: 'Duże i dwa małe', c: [[0, 0, 2 * t, 1], [2 * t, 0, t, h], [2 * t, h, t, h]] }, { label: 'W rzędzie', c: [[0, 0, t, 1], [t, 0, t, 1], [2 * t, 0, t, 1]] }, { label: 'Panorama i dwa', c: [[0, 0, 1, 0.56], [0, 0.56, h, 0.44], [h, 0.56, h, 0.44]] }],
  4: [{ label: 'Siatka 2 × 2', c: [[0, 0, h, h], [h, 0, h, h], [0, h, h, h], [h, h, h, h]] }, { label: 'Duże i trzy małe', c: [[0, 0, 0.7, 1], [0.7, 0, 0.3, t], [0.7, t, 0.3, t], [0.7, 2 * t, 0.3, t]] }, { label: 'W rzędzie', c: [[0, 0, 0.25, 1], [0.25, 0, 0.25, 1], [h, 0, 0.25, 1], [0.75, 0, 0.25, 1]] }, { label: 'Schodki', c: [[0, 0, 0.6, h], [0.6, 0, 0.4, h], [0, h, 0.4, h], [0.4, h, 0.6, h]] }],
  5: [{ label: 'Dwa i trzy', c: [[0, 0, h, h], [h, 0, h, h], [0, h, t, h], [t, h, t, h], [2 * t, h, t, h]] }, { label: 'Duże i cztery małe', c: [[0, 0, h, 1], [h, 0, 0.25, h], [0.75, 0, 0.25, h], [h, h, 0.25, h], [0.75, h, 0.25, h]] }],
  6: [{ label: 'Siatka 3 × 2', c: [0, 1, 2, 3, 4, 5].map((i): Cell => [(i % 3) * t, i > 2 ? h : 0, t, h]) }, { label: 'Duże i pięć małych', c: [[0, 0, h, 2 * t], [h, 0, h, t], [h, t, h, t], [0, 2 * t, t, t], [t, 2 * t, t, t], [2 * t, 2 * t, t, t]] }],
}
export const FRAMES: Record<Gallery['style'], string> = { linia: 'Gładka', podwojna: 'Podwójna', passe: 'Passe-partout', polaroid: 'Polaroid', brak: 'Bez obwódki' }
export const MAX_PHOTOS = 6
export const newGallery = (): Gallery => ({ n: 1, arr: 0, gap: 4, width: 1.4, style: 'linia', color: null, radius: 2 })
export const arrangement = (g: Gallery) => (ARRANGE[g.n] ?? ARRANGE[2])[g.arr] ?? (ARRANGE[g.n] ?? ARRANGE[2])[0]
export const cellRect = (c: Cell, x: number, y: number, w: number, hh: number, gap: number) => ({ x: x + c[0] * (w + gap), y: y + c[1] * (hh + gap), w: c[2] * (w + gap) - gap, h: c[3] * (hh + gap) - gap })

/** „photo” i „g0” to główne zdjęcie strony, „g1”… to kolejne. */
export const slotOf = (id: string | null | undefined): number => id === 'photo' ? 0 : id && /^g\d$/.test(id) ? +id[1] : -1
const blank = (): Placement => ({ id: null, zoom: 1, px: 0, py: 0, rot: 0 })
export const getSlot = (s: PageState, i: number): Placement => i <= 0 ? s.photo : s.more[i - 1] ?? blank()
export function setSlot(s: PageState, i: number, p: Placement) { if (i <= 0) { s.photo = p; return } while (s.more.length < i) s.more.push(blank()); s.more[i - 1] = p }
/** To samo co getSlot, ale do zmieniania: tworzy brakujące miejsce. */
export function editSlot(s: PageState, i: number): Placement { if (i > 0 && s.more.length < i) setSlot(s, i, blank()); return i <= 0 ? s.photo : s.more[i - 1] }
export const slots = (s: PageState): Placement[] => Array.from({ length: s.gallery.n }, (_, i) => getSlot(s, i))
/** Miejsce na wybrane zdjęcie: zaznaczona ramka, potem pierwsza pusta, na końcu główna. */
export const target = (s: PageState, sel: string | null) => { const i = slotOf(sel); return i >= 0 && i < s.gallery.n ? i : Math.max(0, slots(s).findIndex(p => !p.id)) }
export function setCount(s: PageState, n: number) { s.gallery.n = n; s.gallery.arr = 0; clearCells(s) }
export function clearCells(s: PageState) { for (const k of Object.keys(s.ov)) if (/^g\d$/.test(k)) delete s.ov[k] }
/** Kolejne zdjęcia trafiają do pustych ramek, zaczynając od zaznaczonej; w razie potrzeby ramek przybywa (do 6). */
export function fillSlots(s: PageState, ids: string[], start: number) {
  if (ids.length > 1) {
    const free = slots(s).filter((p, i) => i !== start && !p.id).length + 1
    if (free < ids.length) setCount(s, Math.min(MAX_PHOTOS, s.gallery.n + ids.length - free))
  }
  let i = start
  for (const id of ids) { setSlot(s, i, { ...blank(), id }); i = slots(s).findIndex(p => !p.id); if (i < 0) break }
}

/** Pole na zdjęcia i podkład w każdym układzie miesiąca; tytuł i kalendarium zostają odsłonięte. */
const AREA: Record<string, { a: [number, number, number, number]; mat?: 'primary' | 'soft' }> = {
  fala: { a: [11, 11, 188, 84], mat: 'primary' }, premium: { a: [13, 13, 184, 140], mat: 'soft' }, rodzinny: { a: [10, 10, 190, 101] },
  minimal: { a: [20, 20, 170, 112] }, nowoczesny: { a: [12, 12, 186, 101], mat: 'primary' }, pelne: { a: [14, 46, 182, 93], mat: 'primary' },
}
export function withGallery(els: El[], s: PageState, pal: Palette, art: number): El[] {
  const g = s.gallery; if (g.n < 2) return els
  const q = AREA[s.layout] ?? AREA.fala, [x, y, w, hh] = q.a, bg = q.mat === 'primary' ? pal.primary : q.mat === 'soft' ? pal.soft : pal.paper
  const color = g.color ?? (g.style === 'polaroid' ? '#ffffff' : q.mat === 'primary' ? onColor(pal.primary) === '#ffffff' ? '#ffffff' : pal.paper : pal.primary), on = onColor(pal.primary)
  return els.flatMap((e): El[] => {
    if (s.layout === 'pelne' && e.id === 'month') return [{ ...e, y: e.y - 5, color: on }]
    if (e.id !== 'photo') return q.mat === 'primary' && e.color === '#ffffff' ? [{ ...e, color: on }] : [e]
    const cells = arrangement(g).c.map((c, i): El => ({ id: 'g' + i, label: `Zdjęcie ${i + 1}`, type: 'photo', ...cellRect(c, x, y, w, hh, g.gap), rot: g.style === 'polaroid' ? [-1.6, 1.3, 1.1, -1.4, 1.6, -1.1][i] : 0, photo: getSlot(s, i), art, slot: i, frame: { style: g.style, width: g.width, color, radius: g.radius, bg } }))
    return q.mat ? [{ id: 'mat', label: 'Podkład', type: 'shape', x: e.x, y: e.y, w: e.w, h: e.h, d: e.clip ?? 'rect', color: bg, ribbon: e.ribbon ? mix(pal.secondary, pal.paper, 0.15) : undefined, panels: e.panels }, ...cells] : cells
  })
}
