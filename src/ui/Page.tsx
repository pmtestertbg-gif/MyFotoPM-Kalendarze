import { memo, useMemo } from 'react'
import type { Metas, Project } from '../types'
import { buildScene } from '../render/scene'
import { primsToSvg } from '../render/svg'
interface P { p: Project; page: number; metas: Metas; bleed?: number; label?: string }
/** Podgląd strony: ta sama lista prymitywów co w PDF. */
export const PageView = memo(function PageView({ p, page, metas, bleed = 0, label }: P) {
  const html = useMemo(() => primsToSvg(buildScene(p, page, metas).prims, id => metas[id]?.url), [p, page, metas])
  return <svg className="page" role="img" aria-label={label ?? 'Podgląd strony'} viewBox={`${-bleed} ${-bleed} ${210 + 2 * bleed} ${297 + 2 * bleed}`} dangerouslySetInnerHTML={{ __html: html }} />
}, (a, b) => a.page === b.page && a.metas === b.metas && a.bleed === b.bleed && same(a.p, b.p, a.page))
function same(a: Project, b: Project, i: number) {
  if (a === b) return true
  if (a.year !== b.year || a.format !== b.format || a.title !== b.title || a.subtitle !== b.subtitle || a.events !== b.events || a.settings !== b.settings || a.color !== b.color || a.topic !== b.topic || a.fonts !== b.fonts || a.logo !== b.logo || a.cover !== b.cover) return false
  return i < 0 ? a.months === b.months : a.months[i] === b.months[i]
}
