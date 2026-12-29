import { TOPICS } from '../data/topics'
import type { Project } from '../types'
import { fromHsl, hsl } from './color'
const CANDY = ['#ff4d57', '#ff8a1f', '#ffc61a', '#35c463', '#10b8b4', '#2a86ff', '#8450ff', '#ff4aa0']
const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180), memo = new Map<string, string[]>()
/** Sześć żywych kolorów motywu: główny, a dalej kolejne odcienie po kole barw, więc sąsiednie dobrze się przenikają. */
export function vividSet(id: string): string[] {
  let r = memo.get(id); if (r) return r
  const T = TOPICS[id], up = (c: string) => { const [h, , l] = hsl(c); return fromHsl(h, 0.82, Math.max(0.45, Math.min(0.55, l + 0.12))) }
  r = [up(T.pal[0])]; const a = up(T.pal[2]); if (gap(hsl(a)[0], hsl(r[0])[0]) > 28) r.push(a)
  const far = (c: string) => Math.min(...r!.map(x => gap(hsl(x)[0], hsl(c)[0])))
  while (r.length < 6) r.push([...CANDY].sort((x, y) => far(y) - far(x))[0])
  const h0 = hsl(r[0])[0], turn = (c: string) => (hsl(c)[0] - h0 + 360) % 360
  r = [r[0], ...r.slice(1).sort((x, y) => turn(x) - turn(y))]; memo.set(id, r); return r
}
export const vividOf = (p: Project): string[] | null => p.topic.id && TOPICS[p.topic.id] && p.topic.tone === 'zywe' ? vividSet(p.topic.id) : null
/** Kolor na daną stronę: okładka ma kolor główny, miesiące przechodzą przez cały zestaw. */
export const pick = (v: string[], k: number) => v[((k % v.length) + v.length) % v.length]
