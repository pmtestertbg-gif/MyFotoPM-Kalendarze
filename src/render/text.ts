import fontkit from '@pdf-lib/fontkit'
import data from '../data/fonts.json'
import type { FontId } from '../types'
/** Fonty OFL wbudowane w program. Ten sam silnik układu (fontkit) mierzy tekst, rysuje podgląd i składa PDF. */
const B64 = data as Record<string, string>
export const FONTS: Record<FontId, { label: string; r: string; b: string; kind: string }> = {
  Kaushan: { label: 'Kaushan Script', r: 'Kaushan', b: 'Kaushan', kind: 'odręczny pędzel' },
  Pacifico: { label: 'Pacifico', r: 'Pacifico', b: 'Pacifico', kind: 'odręczny, okrągły' },
  Caveat: { label: 'Caveat', r: 'Caveat-Bold', b: 'Caveat-Bold', kind: 'notatka' },
  Playfair: { label: 'Playfair Display', r: 'Playfair-Regular', b: 'Playfair-Bold', kind: 'elegancki szeryf' },
  Cormorant: { label: 'Cormorant Garamond', r: 'Cormorant-Regular', b: 'Cormorant-Bold', kind: 'lekki szeryf' },
  Montserrat: { label: 'Montserrat', r: 'Montserrat-Regular', b: 'Montserrat-Bold', kind: 'nowoczesny' },
  Lato: { label: 'Lato', r: 'Lato-Regular', b: 'Lato-Bold', kind: 'uniwersalny' },
  Oswald: { label: 'Oswald', r: 'Oswald-Regular', b: 'Oswald-Bold', kind: 'wąski, mocny' },
  Barlow: { label: 'Barlow Semi Condensed', r: 'Barlow-Regular', b: 'Barlow-Bold', kind: 'wąski, czytelny' },
  Nunito: { label: 'Nunito', r: 'Nunito-Regular', b: 'Nunito-Bold', kind: 'zaokrąglony' },
}
export const face = (f: FontId, bold = false) => (FONTS[f] ?? FONTS.Lato)[bold ? 'b' : 'r']
export function fontBytes(name: string): Uint8Array {
  const s = atob(B64[name]), a = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i)
  return a
}
interface Shaped { w: number; d: string; adj: number[]; missing: boolean }
const fonts = new Map<string, any>(), cache = new Map<string, Shaped>()
export function fontOf(name: string): any {
  let f = fonts.get(name)
  if (!f) { f = (fontkit as any).create(fontBytes(name)); fonts.set(name, f) }
  return f
}
/** Szerokość i obrys w jednostkach em; adj = korekta kerningu za każdym glifem (‰ em) do operatora TJ w PDF. */
export function shape(name: string, s: string): Shaped {
  const k = name + '|' + s; let r = cache.get(k)
  if (r) return r
  const f = fontOf(name), u = f.unitsPerEm, run = f.layout(s), n = (v: number) => String(Math.round(v * 10) / 10)
  let x = 0, d = '', missing = false; const adj: number[] = []
  run.glyphs.forEach((g: any, i: number) => {
    if (g.id === 0) missing = true
    const p = run.positions[i], ox = x + (p.xOffset || 0), oy = p.yOffset || 0, X = (v: number) => n(v + ox), Y = (v: number) => n(-(v + oy))
    for (const c of g.path.commands) {
      const a = c.args
      d += c.command === 'moveTo' ? `M${X(a[0])} ${Y(a[1])}` : c.command === 'lineTo' ? `L${X(a[0])} ${Y(a[1])}`
        : c.command === 'quadraticCurveTo' ? `Q${X(a[0])} ${Y(a[1])} ${X(a[2])} ${Y(a[3])}`
        : c.command === 'bezierCurveTo' ? `C${X(a[0])} ${Y(a[1])} ${X(a[2])} ${Y(a[3])} ${X(a[4])} ${Y(a[5])}` : 'Z'
    }
    adj.push((g.advanceWidth - p.xAdvance) * 1000 / u); x += p.xAdvance
  })
  r = { w: x / u, d, adj, missing }
  if (cache.size > 20000) cache.clear()
  cache.set(k, r); return r
}
export const upem = (name: string): number => fontOf(name).unitsPerEm
export const width = (name: string, size: number, s: string, ls = 0) => shape(name, s).w * size + ls * [...s].length
export function wrap(name: string, size: number, s: string, max: number): { lines: string[]; ok: boolean } {
  const lines: string[] = []; let ok = true
  for (const para of s.split('\n')) {
    let cur = ''
    for (const w of para.split(' ')) {
      const t = cur ? cur + ' ' + w : w
      if (!cur || width(name, size, t) <= max) cur = t; else { lines.push(cur); cur = w }
      if (width(name, size, cur) > max + 0.01) ok = false
    }
    lines.push(cur)
  }
  return { lines, ok }
}
