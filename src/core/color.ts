import { TOPICS } from '../data/topics'
import { pick, vividOf } from './vivid'
import type { ColorChoice, Metas, Palette, Project } from '../types'
type RGB = [number, number, number]
export const isHex = (s: unknown): s is string => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s)
export const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
export const hex = (c: number[]) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)) }
export function hsl(h: string): RGB {
  const [r, g, b] = rgb(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1)), H = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [H * 60, s, l]
}
export function fromHsl(h: number, s: number, l: number): string {
  const f = (n: number) => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) }
  return hex([f(0), f(8), f(4)])
}
export function lum(h: string): number {
  const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
/** Przesuwa jasność koloru, aż osiągnie wymagany kontrast z tłem (WCAG). */
export function readable(fg: string, bg: string, ratio = 4.5): string {
  if (contrast(fg, bg) >= ratio) return fg
  const [h, s, l] = hsl(fg), dark = lum(bg) > 0.18
  for (let i = 1; i <= 50; i++) { const c = fromHsl(h, s, dark ? l * (1 - i / 50) : l + (1 - l) * i / 50); if (contrast(c, bg) >= ratio) return c }
  return dark ? '#000000' : '#ffffff'
}
export const onColor = (bg: string) => contrast('#ffffff', bg) >= 3.2 ? '#ffffff' : '#1b1b1b'

/** Dominujące kolory: k-średnich na pikselach miniatury, w przestrzeni OKLab. Wynik deterministyczny. */
export function dominant(px: Uint8ClampedArray | Uint8Array, k = 6): string[] {
  const pts: number[][] = []
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) pts.push(oklab(px[i], px[i + 1], px[i + 2]))
  if (!pts.length) return ['#4a6a7c']
  const cs = [pts[pts.length >> 1]]
  while (cs.length < k) { let best = pts[0], bd = -1; for (const p of pts) { let m = 1e9; for (const c of cs) m = Math.min(m, d2(p, c)); if (m > bd) { bd = m; best = p } } if (bd < 1e-4) break; cs.push(best) }
  let n: number[] = []
  for (let it = 0; it < 12; it++) {
    const s = cs.map(() => [0, 0, 0]); n = cs.map(() => 0)
    for (const p of pts) { let b = 0, bd = 1e9; cs.forEach((c, i) => { const q = d2(p, c); if (q < bd) { bd = q; b = i } }); n[b]++; for (let j = 0; j < 3; j++) s[b][j] += p[j] }
    s.forEach((v, i) => { if (n[i]) cs[i] = v.map(x => x / n[i]) })
  }
  return cs.map((c, i) => ({ c: unlab(c), n: n[i] })).filter(x => x.n > pts.length * 0.01).sort((a, b) => b.n - a.n).map(x => x.c)
}
const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 * 2 + (a[2] - b[2]) ** 2 * 2
const lin = (v: number) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
const gam = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055)
function oklab(R: number, G: number, B: number) {
  const r = lin(R), g = lin(G), b = lin(B)
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b)
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]
}
function unlab([L, a, b]: number[]) {
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2915 * b) ** 3
  return hex([gam(4.0767 * l - 3.3077 * m + 0.231 * s), gam(-1.2684 * l + 2.6098 * m - 0.3413 * s), gam(-0.0042 * l - 0.7034 * m + 1.7076 * s)])
}

/** Harmonijna paleta: główny = najsilniejszy nasycony kolor, uzupełniający = pokrewny odcień, akcent = kolor kontrastowy ze zdjęcia albo dopełniający. */
export function harmony(colors: string[], paper = '#ffffff'): Palette {
  const c = colors.map((h, i) => ({ h, i, a: hsl(h) }))
  const score = (x: typeof c[0]) => x.a[1] * (1 - Math.abs(x.a[2] - 0.42) * 1.3) * (1 - x.i * 0.15)
  const s = [...c].sort((x, y) => score(y) - score(x)), p = s[0]
  const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
  const far = s.slice(1).find(x => gap(x.a[0], p.a[0]) > 55 && x.a[1] > 0.25)
  const near = s.slice(1).find(x => x !== far && x.a[1] > 0.12)
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
  const gray = p.a[1] < 0.08
  const primary = fromHsl(p.a[0], gray ? 0.05 : clamp(p.a[1], 0.3, 0.75), clamp(p.a[2], 0.24, 0.4))
  const accent = gray ? '#c0392b' : far ? fromHsl(far.a[0], clamp(far.a[1], 0.55, 0.9), clamp(far.a[2], 0.45, 0.58)) : fromHsl((p.a[0] + 180) % 360, 0.65, 0.5)
  const secondary = near ? fromHsl(near.a[0], clamp(near.a[1], 0.15, 0.6), clamp(near.a[2], 0.45, 0.62)) : fromHsl((p.a[0] + 28) % 360, gray ? 0.04 : 0.35, 0.55)
  return finish({ primary, secondary, accent, paper, text: fromHsl(p.a[0], 0.18, 0.13), soft: fromHsl(p.a[0], gray ? 0 : 0.35, 0.94) })
}
/** Kontrola kontrastu: tekst min. 7:1, kolor główny min. 4,5:1 względem papieru. */
export const finish = (p: Palette): Palette => ({ ...p, text: readable(p.text, p.paper, 7), primary: readable(p.primary, p.paper, 4.5) })

const T = (primary: string, secondary: string, accent: string, paper = '#ffffff', soft = '#f1f3f2', text = '#1f2421'): Palette => finish({ primary, secondary, accent, paper, soft, text })
export const THEMES: Record<string, { label: string; p: Palette }> = {
  las: { label: 'Las o świcie', p: T('#2f5d3a', '#8aa872', '#d98e2b', '#ffffff', '#eef3ea') },
  jezioro: { label: 'Jezioro', p: T('#1f5673', '#7fb0c4', '#e2a03f', '#ffffff', '#e9f2f5') },
  maki: { label: 'Maki', p: T('#a8281e', '#5f7f3b', '#e4572e', '#ffffff', '#fbeeea') },
  zachod: { label: 'Zachód słońca', p: T('#7a3b5e', '#d98a6a', '#f0a33a', '#ffffff', '#f8eeee') },
  zima: { label: 'Zima', p: T('#33517a', '#9fb7d1', '#c44d58', '#ffffff', '#edf2f8') },
  jesien: { label: 'Złota jesień', p: T('#8a4b14', '#c98b3b', '#b2331f', '#fffdf8', '#f8efe0') },
  wrzos: { label: 'Wrzosowisko', p: T('#6a3f82', '#b792c2', '#3f8f7b', '#ffffff', '#f4eef7') },
  morze: { label: 'Bałtyk', p: T('#12606a', '#e0c79a', '#e8743b', '#ffffff', '#e8f3f3') },
  roz: { label: 'Pudrowy róż', p: T('#a3476a', '#e2b3bd', '#4f8a8b', '#ffffff', '#fbf0f2') },
  grafit: { label: 'Grafit', p: T('#33373b', '#9aa1a6', '#d0342c', '#ffffff', '#f0f1f2') },
  krem: { label: 'Kremowy papier', p: T('#5b4632', '#b59b78', '#9c4a2f', '#fbf6ea', '#f1e8d5', '#2b2118') },
  noc: { label: 'Nocne niebo', p: T('#a9c4ff', '#6f7fae', '#ffc857', '#161b2b', '#232a40', '#eef1fa') },
  czern: { label: 'Czerń galerii', p: T('#e6d3a8', '#8c8371', '#e6b94f', '#141414', '#242321', '#f3f0e8') },
  neon: { label: 'Miejski', p: T('#d3186f', '#4b4ded', '#00a99d', '#ffffff', '#f4f0fb') },
}
export const SEASON_THEME = ['zima', 'zima', 'wrzos', 'las', 'maki', 'morze', 'jezioro', 'zachod', 'wrzos', 'jesien', 'grafit', 'zima']

export function paletteFor(p: Project, page: number, metas: Metas): Palette {
  const st = page < 0 ? p.cover : p.months[page]
  const c: ColorChoice = st.color ?? p.color
  if (c.mode === 'custom') return finish(c.custom)
  if (c.mode === 'theme' && c.theme === 'temat') { const t = p.topic.id && TOPICS[p.topic.id], v = vividOf(p)
    if (v) { const k = Math.max(0, page), a = pick(v, k); return T(mix(a, '#000000', 0.12), pick(v, k + 1), pick(v, k + 3), '#ffffff', mix('#ffffff', a, 0.13)) }
    return t ? T(t.pal[0], t.pal[1], t.pal[2], '#ffffff', t.pal[3]) : THEMES.las.p }
  if (c.mode === 'theme') {
    const id = c.theme === 'sezony' ? SEASON_THEME[Math.max(0, page < 0 ? 5 : page)] : c.theme
    return (THEMES[id] ?? THEMES.las).p
  }
  const src = !st.color && p.color.scope === 'global' ? p.cover : st, idx = src === p.cover ? -1 : page
  if (src.gallery.n > 1) { // kilka zdjęć: kolory wszystkich, na przemian od najważniejszych
    const l = [src.photo, ...src.more.slice(0, src.gallery.n - 1)].flatMap(q => q.id && metas[q.id] ? [metas[q.id].colors] : [])
    if (l.length) return harmony(Array.from({ length: 6 }, (_, i) => l.flatMap(c => c[i] ?? [])).flat().slice(0, 7))
  }
  const m = (src.photo.id && metas[src.photo.id]) || metas[artId(idx, p)] || metas[artId(idx)]
  return harmony(m?.colors?.length ? m.colors : ['#2f5d3a', '#d98e2b'])
}
/** Ilustracja zastępcza: krajobraz albo – przy wybranym motywie – plakat tematyczny. */
export const artId = (page: number, p?: Project) => `art:${p?.topic.id && p.topic.art ? p.topic.id + (p.topic.tone === 'zywe' ? '!' : '') + ':' : ''}${page < 0 ? 12 : page}`
