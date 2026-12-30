import type { CalEvent, ColorChoice, Extra, FontId, Gallery, Override, PageState, Palette, Placement, Project, StyleId } from '../types'
import { MAX_YEAR, MIN_YEAR, daysInMonth } from '../core/calendar'
import { THEMES, isHex } from '../core/color'
import { TOPICS } from '../data/topics'
import { DECORS } from '../render/decor'
import { FONTS } from '../render/text'
import { COVER_LAYOUTS, MONTH_LAYOUTS, STYLES } from '../render/layouts'
import { ARRANGE, FRAMES, MAX_PHOTOS, newGallery } from '../render/gallery'
import { icons } from '../render/scene'
export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const placement = (id: string | null = null): Placement => ({ id, zoom: 1, px: 0, py: 0, rot: 0 })
const page = (layout: string): PageState => ({ layout, photo: placement(), more: [], gallery: newGallery(), ov: {}, extra: [], notes: '', color: null })
export const DEFAULT_SUB = 'Natura • Podróże • Fotografia'
export function newProject(year: number, style: StyleId = 'przyrodniczy'): Project {
  const now = Date.now()
  const p: Project = {
    v: 1, id: newId(), name: `Kalendarz ${year}`, year, format: 'A4', style, title: 'Kalendarz', subtitle: DEFAULT_SUB,
    cover: page('gorski'), months: Array.from({ length: 12 }, () => page('fala')), events: [],
    settings: { names: true, nameCount: 2, nameSource: 'scienny', customNames: null, customNamesLabel: '', state: true, religious: true, custom: true, weekNumbers: false, notes: true, descriptions: true, safe: 5, bleed: 3 },
    topic: { id: null, decor: 'tapeta', strength: 0.1, badge: true, art: true, tone: 'zywe' },
    color: { mode: 'auto', theme: 'las', custom: { ...THEMES.las.p }, scope: 'month' }, fonts: { ...STYLES[style].fonts }, logo: { kind: 'myfoto', photo: null }, photos: [], created: now, updated: now,
  }
  applyStyle(p, style); return p
}
/** Styl zmienia układy, fonty i kolory; zdjęcia, teksty, wydarzenia i dodane elementy zostają. */
export function applyStyle(p: Project, id: StyleId) {
  const s = STYLES[id]; p.style = id; p.fonts = { ...s.fonts }
  p.cover.layout = s.cover; p.cover.ov = {}; p.cover.color = null
  p.months.forEach((m, i) => { m.layout = typeof s.month === 'string' ? s.month : s.month[i]; m.ov = {}; m.color = null })
  p.color.mode = s.auto ? 'auto' : 'theme'; p.color.theme = s.theme; p.color.scope = 'month'
}
const num = (v: any, a: number, b: number, d: number) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d
const str = (v: any, d = '', max = 400) => typeof v === 'string' ? v.slice(0, max) : d
const bool = (v: any, d: boolean) => typeof v === 'boolean' ? v : d
const one = <T extends string>(v: any, o: readonly T[] | Record<string, unknown>, d: T): T => (Array.isArray(o) ? o.includes(v) : typeof v === 'string' && Object.hasOwn(o, v)) ? v : d
const idOk = (v: any): string | null => typeof v === 'string' && /^[a-z0-9]{4,40}$/i.test(v) ? v : null
const col = (v: any, d: string) => isHex(v) ? v : d
/** Każdy wczytany plik przechodzi przez tę funkcję: nieznane pola odpadają, liczby i kolory są sprawdzane. */
export function normalize(x: any): Project {
  if (!x || typeof x !== 'object' || !Array.isArray(x.months)) throw new Error('To nie jest plik projektu kalendarza.')
  const b = newProject(Math.round(num(x.year, MIN_YEAR, MAX_YEAR, 2027)))
  const place = (o: any): Placement => ({ id: idOk(o?.id), zoom: num(o?.zoom, 1, 8, 1), px: num(o?.px, -1, 1, 0), py: num(o?.py, -1, 1, 0), rot: num(o?.rot, -180, 180, 0) })
  const pal = (o: any, d: Palette): Palette => ({ primary: col(o?.primary, d.primary), secondary: col(o?.secondary, d.secondary), accent: col(o?.accent, d.accent), text: col(o?.text, d.text), paper: col(o?.paper, d.paper), soft: col(o?.soft, d.soft) })
  const choice = (o: any): ColorChoice => ({ mode: one(o?.mode, ['auto', 'theme', 'custom'] as const, 'auto'), theme: o?.theme === 'sezony' || o?.theme === 'temat' ? o.theme : one(o?.theme, THEMES, 'las'), custom: pal(o?.custom, THEMES.las.p) })
  const box = (o: any) => ({ x: num(o?.x, -400, 400, 20), y: num(o?.y, -400, 600, 20), w: num(o?.w, 2, 600, 40), h: num(o?.h, 2, 800, 20), rot: num(o?.rot, -180, 180, 0) })
  const ov = (o: any): Override => {
    const r: Override = {}
    if (typeof o?.x === 'number') r.x = num(o.x, -400, 400, 0); if (typeof o?.y === 'number') r.y = num(o.y, -400, 600, 0)
    if (typeof o?.w === 'number') r.w = num(o.w, 2, 600, 40); if (typeof o?.h === 'number') r.h = num(o.h, 2, 800, 20)
    if (typeof o?.rot === 'number') r.rot = num(o.rot, -180, 180, 0); if (typeof o?.size === 'number') r.size = num(o.size, 1, 200, 10)
    if (typeof o?.text === 'string') r.text = str(o.text); if (o?.font) r.font = one<FontId>(o.font, FONTS, 'Lato'); if (typeof o?.bold === 'boolean') r.bold = o.bold
    if (isHex(o?.color)) r.color = o.color; if (o?.hidden === true) r.hidden = true; if (o?.align) r.align = one(o.align, ['left', 'center', 'right'] as const, 'left')
    return r
  }
  const extra = (o: any): Extra => ({ id: idOk(o?.id) ?? newId(), kind: one(o?.kind, ['text', 'icon', 'photo'] as const, 'text'), ...box(o), text: str(o?.text), size: num(o?.size, 1, 200, 8), font: one<FontId>(o?.font, FONTS, 'Lato'), bold: bool(o?.bold, false), color: col(o?.color, '#1f2421'), icon: one(o?.icon, icons, 'heart'), photo: place(o?.photo), round: bool(o?.round, false) })
  const gal = (o: any): Gallery => { const d = newGallery(), n = Math.round(num(o?.n, 1, MAX_PHOTOS, 1)); return { n, arr: Math.round(num(o?.arr, 0, Math.max(0, (ARRANGE[n]?.length ?? 1) - 1), 0)), gap: num(o?.gap, 0, 15, d.gap), width: num(o?.width, 0.2, 6, d.width), style: one(o?.style, FRAMES, 'linia'), color: isHex(o?.color) ? o.color : null, radius: num(o?.radius, 0, 20, d.radius) } }
  const pg = (o: any, l: Record<string, string>, d: string): PageState => ({ layout: one(o?.layout, l, d), photo: place(o?.photo), more: (Array.isArray(o?.more) ? o.more : []).slice(0, MAX_PHOTOS - 1).map(place), gallery: gal(o?.gallery), ov: Object.fromEntries(Object.entries(o?.ov ?? {}).filter(([k]) => /^[a-z]+\d{0,2}$/.test(k)).slice(0, 40).map(([k, v]) => [k, ov(v)])), extra: (Array.isArray(o?.extra) ? o.extra : []).slice(0, 60).map(extra), notes: str(o?.notes, '', 2000), color: o?.color ? choice(o.color) : null })
  const s = x.settings ?? {}, d = b.settings, names = Array.isArray(s.customNames) && s.customNames.length === 366 ? s.customNames.map((a: any) => Array.isArray(a) ? a.map((q: any) => str(q, '', 40)).slice(0, 40) : []) : null
  return {
    v: 1, id: idOk(x.id) ?? b.id, name: str(x.name, b.name, 80), year: b.year, format: one(x.format, ['A4', 'A3'] as const, 'A4'), style: one<StyleId>(x.style, STYLES, 'przyrodniczy'),
    title: str(x.title, b.title, 80), subtitle: str(x.subtitle, '', 160), cover: pg(x.cover, COVER_LAYOUTS, 'gorski'), months: Array.from({ length: 12 }, (_, i) => pg(x.months[i], MONTH_LAYOUTS, 'fala')),
    events: (Array.isArray(x.events) ? x.events : []).slice(0, 1500).map((e: any): CalEvent => { const month = Math.round(num(e?.month, 0, 11, 0)); return { id: idOk(e?.id) ?? newId(), name: str(e?.name, 'Wydarzenie', 80), desc: str(e?.desc, '', 200), month, day: Math.round(num(e?.day, 1, daysInMonth(2024, month), 1)), year: Math.round(num(e?.year, MIN_YEAR, MAX_YEAR, b.year)), yearly: bool(e?.yearly, true), color: col(e?.color, '#7b3f98'), icon: one(e?.icon, icons, 'star'), since: typeof e?.since === 'number' ? Math.round(num(e.since, 1000, MAX_YEAR, b.year)) : null } }),
    settings: { names: bool(s.names, d.names), nameCount: Math.round(num(s.nameCount, 1, 12, 2)), nameSource: s.nameSource === 'wlasne' && !names ? 'scienny' : one(s.nameSource, ['scienny', 'rozszerzony', 'api', 'wlasne'] as const, 'scienny'), customNames: names, customNamesLabel: str(s.customNamesLabel, '', 80), state: bool(s.state, true), religious: bool(s.religious, true), custom: bool(s.custom, true), weekNumbers: bool(s.weekNumbers, false), notes: bool(s.notes, true), descriptions: bool(s.descriptions, true), safe: num(s.safe, 0, 20, 5), bleed: num(s.bleed, 0, 10, 3) },
    topic: { id: typeof x.topic?.id === 'string' && Object.hasOwn(TOPICS, x.topic.id) ? x.topic.id : null, decor: one(x.topic?.decor, DECORS, 'tapeta'), strength: num(x.topic?.strength, 0.03, 0.25, 0.1), badge: bool(x.topic?.badge, true), art: bool(x.topic?.art, true), tone: one(x.topic?.tone, ['zywe', 'spokojne'] as const, 'zywe') },
    color: { ...choice(x.color), scope: one(x.color?.scope, ['month', 'global'] as const, 'month') }, fonts: { title: one<FontId>(x.fonts?.title, FONTS, 'Kaushan'), body: one<FontId>(x.fonts?.body, FONTS, 'Barlow'), grid: one<FontId>(x.fonts?.grid, FONTS, 'Lato') },
    logo: { kind: one(x.logo?.kind, ['myfoto', 'image', 'none'] as const, 'myfoto'), photo: idOk(x.logo?.photo) }, photos: (Array.isArray(x.photos) ? x.photos : []).map(idOk).filter(Boolean) as string[], created: num(x.created, 0, 1e14, Date.now()), updated: num(x.updated, 0, 1e14, Date.now()),
  }
}
/** Wybór motywu: kolory i podpis okładki dopasowują się, zdjęcia i układy zostają. Własny podpis nie jest zmieniany. */
export function applyTopic(p: Project, id: string | null) {
  const known = [DEFAULT_SUB, ...Object.values(TOPICS).map(t => t.sub)], own = !known.includes(p.subtitle)
  if (id && p.topic.art) clearSamples(p)
  p.topic.id = id; if (!own) p.subtitle = id ? TOPICS[id].sub : DEFAULT_SUB
  if (id) { p.color.mode = 'theme'; p.color.theme = 'temat' } else if (p.color.theme === 'temat') { p.color.mode = 'auto'; p.color.theme = 'las' }
}
/** Zdjęcia przykładowe autora: mają stałe id, a własne zdjęcia użytkownika i plakaty motywów zajmują ich miejsce. */
export const isSample = (id: string | null | undefined) => !!id?.startsWith('przyklad')
export function clearSamples(p: Project) {
  for (const s of [p.cover, ...p.months]) { if (isSample(s.photo.id)) s.photo = placement(); s.more = s.more.map(f => isSample(f.id) ? placement() : f) }
  p.photos = p.photos.filter(i => !isSample(i))
}
export function photoRefs(p: Project): Set<string> {
  const s = new Set(p.photos)
  for (const q of [p.cover, ...p.months]) { for (const f of [q.photo, ...q.more]) if (f.id) s.add(f.id); q.extra.forEach(e => e.photo.id && s.add(e.photo.id)) }
  if (p.logo.photo) s.add(p.logo.photo); return s
}
