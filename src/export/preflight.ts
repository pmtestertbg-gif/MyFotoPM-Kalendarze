import type { Metas, Project } from '../types'
import { MONTHS } from '../core/calendar'
import { isSample } from '../store/project'
import { buildScene, scaleOf, type Warn } from '../render/scene'
/** Kontrola przed drukiem: rozdzielczość zdjęć, marginesy, teksty, które się nie mieszczą, brakujące zdjęcia. */
export function preflight(p: Project, metas: Metas): Warn[] {
  const out: Warn[] = [], art: string[] = [], demo = new Map<string, number>()
  for (let i = -1; i < 12; i++) {
    const sc = buildScene(p, i, metas); out.push(...sc.warn)
    for (const q of sc.prims) if (q.t === 'img') {
      if (q.src.startsWith('art:')) { if (i >= 0 || p.cover.layout !== 'kolaz') art.push(i < 0 ? 'okładka' : MONTHS[i].toLowerCase()); continue }
      if (isSample(q.src)) demo.set(i < 0 ? 'okładka' : MONTHS[i].toLowerCase(), i)
      const dpi = Math.round(25.4 / (Math.hypot(q.im[0], q.im[1]) * scaleOf(p)))
      if (dpi < 240) out.push({ page: i, level: dpi < 150 ? 'error' : 'warn', msg: `Zdjęcie ma w druku ${p.format} tylko ${dpi} DPI${dpi < 150 ? ' – będzie nieostre' : ' (zalecane 300)'}.` })
    }
  }
  if (art.length) out.push({ page: art[0] === 'okładka' ? -1 : MONTHS.findIndex(m => m.toLowerCase() === art[0]), level: 'warn', msg: `Ilustracja zamiast zdjęcia: ${[...new Set(art)].join(', ')}.` })
  if (demo.size) out.unshift({ page: [...demo.values()][0], level: 'warn', msg: `Zostały przykładowe zdjęcia zamiast Twoich: ${[...demo.keys()].join(', ')}.` })
  return out
}
