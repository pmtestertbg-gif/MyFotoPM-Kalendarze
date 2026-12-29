import type { El, Palette, Project, StyleId } from '../types'
import { MONTHS } from '../core/calendar'
import { contrast, mix, readable } from '../core/color'
import { withGallery } from './gallery'
/** Projekt w milimetrach formatu A4; A3 to ta sama geometria powiększona o √2. */
export const W = 210, H = 297
export const MONTH_LAYOUTS: Record<string, string> = { fala: 'Fala', premium: 'Premium', rodzinny: 'Rodzinny', minimal: 'Minimalistyczny', nowoczesny: 'Nowoczesny', pelne: 'Zdjęcie na całej stronie' }
export const COVER_LAYOUTS: Record<string, string> = { gorski: 'Pełne zdjęcie', premium: 'Premium', rodzinny: 'Rodzinna ramka', minimal: 'Minimalistyczna', nowoczesny: 'Nowoczesna', kolaz: 'Kolaż 12 miesięcy' }
export const STYLES: Record<StyleId, { label: string; desc: string; month: string | string[]; cover: string; theme: string; auto: boolean; fonts: Project['fonts'] }> = {
  przyrodniczy: { label: 'Przyrodniczy', desc: 'Krajobrazy, odręczne nazwy miesięcy i fala pod zdjęciem.', month: 'fala', cover: 'gorski', theme: 'las', auto: true, fonts: { title: 'Kaushan', body: 'Barlow', grid: 'Lato' } },
  premium: { label: 'Fotograficzny Premium', desc: 'Duże zdjęcia i elegancka typografia.', month: 'premium', cover: 'premium', theme: 'grafit', auto: false, fonts: { title: 'Cormorant', body: 'Barlow', grid: 'Playfair' } },
  rodzinny: { label: 'Rodzinny', desc: 'Czytelne pola i dużo miejsca na wydarzenia.', month: 'rodzinny', cover: 'rodzinny', theme: 'maki', auto: true, fonts: { title: 'Pacifico', body: 'Barlow', grid: 'Nunito' } },
  minimal: { label: 'Minimalistyczny', desc: 'Białe tło, prosta siatka, zdjęcie w ramce.', month: 'minimal', cover: 'minimal', theme: 'grafit', auto: false, fonts: { title: 'Montserrat', body: 'Barlow', grid: 'Montserrat' } },
  nowoczesny: { label: 'Nowoczesny', desc: 'Skośne cięcie, mocny kolor i duże cyfry.', month: 'nowoczesny', cover: 'nowoczesny', theme: 'neon', auto: true, fonts: { title: 'Oswald', body: 'Barlow', grid: 'Oswald' } },
  sezonowy: { label: 'Sezonowy', desc: 'Kolory i układ zmieniają się z porami roku.', month: ['pelne', 'pelne', 'fala', 'fala', 'fala', 'nowoczesny', 'nowoczesny', 'nowoczesny', 'premium', 'premium', 'premium', 'pelne'], cover: 'kolaz', theme: 'sezony', auto: false, fonts: { title: 'Kaushan', body: 'Barlow', grid: 'Nunito' } },
}
const T = (id: string, label: string, text: string, x: number, y: number, w: number, size: number, o: Partial<El> = {}): El =>
  ({ id, label, type: 'text', text, x, y, w, h: size * 1.25, size, edit: true, ...o })
const white = '#ffffff'

export const monthEls = (p: Project, i: number, pal: Palette): El[] => withGallery(monthBase(p, i, pal), p.months[i], pal, i)
function monthBase(p: Project, i: number, pal: Palette): El[] {
  const name = MONTHS[i], yr = String(p.year), st = p.months[i], f = p.fonts, n = p.settings.notes, ink = pal.text
  const photo = (x: number, y: number, w: number, h: number, o: Partial<El> = {}): El => ({ id: 'photo', label: 'Zdjęcie', type: 'photo', x, y, w, h, photo: st.photo, art: i, ...o })
  const notes = (x: number, y: number, w: number, h: number, color = ink): El[] => n ? [{ id: 'notes', label: 'Notatki', type: 'notes', x, y, w, h, color, text: st.notes }] : []
  const logo = (x: number, y: number, w: number, color: string): El => ({ id: 'logo', label: 'Logo', type: 'logo', x, y, w, h: w * 0.42, color })
  const accentOn = (bg: string) => contrast(pal.accent, bg) >= 3 ? pal.accent : readable(pal.accent, bg, 3)
  switch (st.layout) {
    case 'premium': return [
      photo(0, 0, W, 164),
      T('month', 'Nazwa miesiąca', name, 14, 168, 130, 21, { font: f.title, color: pal.primary }),
      T('year', 'Rok', yr, 146, 174, 50, 12, { font: f.title, color: accentOn(pal.paper), align: 'right' }),
      { id: 'grid', label: 'Kalendarium', type: 'grid', x: 13, y: 196, w: 184, h: n ? 80 : 90, grid: { lines: 'none', align: 'center', head: 'line' } },
      ...notes(14, 278, 148, 11), logo(174, 278, 24, pal.primary)]
    case 'rodzinny': return [
      { id: 'bg', label: 'Tło', type: 'shape', x: 0, y: 0, w: W, h: H, d: 'rect', color: pal.soft },
      photo(10, 10, 190, 101, { clip: 'round' }),
      T('month', 'Nazwa miesiąca', name, 12, 115.5, 126, 14, { font: f.title, color: readable(pal.primary, pal.soft) }),
      T('year', 'Rok', yr, 146, 117.5, 52, 12, { font: f.grid, bold: true, color: readable(pal.primary, pal.soft), align: 'right' }),
      { id: 'grid', label: 'Kalendarium', type: 'grid', x: 10, y: 135, w: 190, h: n ? 128 : 140, grid: { lines: 'cells', align: 'left', head: 'bar' } },
      ...notes(12, 267, 150, 22), logo(172, 276, 27, readable(pal.primary, pal.soft))]
    case 'minimal': return [
      photo(20, 20, 170, 112),
      T('month', 'Nazwa miesiąca', name.toUpperCase(), 20, 139, 130, 10, { font: f.title, bold: true, color: ink, ls: 0.9 }),
      T('year', 'Rok', yr, 150, 139, 40, 10, { font: f.title, color: readable(pal.secondary, pal.paper, 3), align: 'right' }),
      { id: 'grid', label: 'Kalendarium', type: 'grid', x: 18, y: 156, w: 174, h: n ? 102 : 116, grid: { lines: 'rows', align: 'center', head: 'plain', numK: 0.92 } },
      ...notes(20, 262, 142, 19), logo(168, 272, 22, readable(pal.secondary, pal.paper, 3))]
    case 'nowoczesny': return [
      { id: 'bg', label: 'Pas koloru', type: 'shape', x: 0, y: 0, w: W, h: 153, d: 'diag', color: pal.primary },
      photo(0, 0, W, 145, { clip: 'diag' }),
      T('num', 'Numer miesiąca', String(i + 1).padStart(2, '0'), 150, 117, 48, 33, { font: f.title, bold: true, color: pal.accent, align: 'right' }),
      T('month', 'Nazwa miesiąca', name.toUpperCase(), 13, 155.5, 125, 14.5, { font: f.title, bold: true, color: pal.primary }),
      T('year', 'Rok', yr, 158, 159.5, 39.5, 9, { font: f.title, color: ink, align: 'right' }),
      { id: 'grid', label: 'Kalendarium', type: 'grid', x: 12, y: 175, w: 186, h: n ? 94 : 104, grid: { lines: 'rows', align: 'left', head: 'bar' } },
      ...notes(13, 272, 148, 17), logo(172, 276, 26, pal.primary)]
    case 'pelne': return [
      photo(0, 0, W, H, { over: ['top'], panels: ['grid', 'notes'] }),
      T('month', 'Nazwa miesiąca', name, 14, 12, 140, 26, { font: f.title, color: white }),
      T('year', 'Rok', yr, 146, 18, 50, 14, { font: f.title, color: white, align: 'right' }),
      { id: 'grid', label: 'Kalendarium', type: 'grid', x: 14, y: 160, w: 182, h: n ? 104 : 118, grid: { lines: 'none', align: 'center', head: 'line', onPanel: true } },
      ...notes(14, 269, 182, 14), logo(16, 142, 28, white)]
    default: return [ // fala – układ z wzoru
      photo(0, 0, W, 136, { clip: 'wave', ribbon: pal.primary, over: ['bottom'] }),
      T('month', 'Nazwa miesiąca', name, 13, 98, 135, 25, { font: f.title, color: white }),
      T('year', 'Rok', yr, 160, 106.5, 38, 10, { font: f.grid, bold: true, color: white, align: 'right' }),
      { id: 'grid', label: 'Kalendarium', type: 'grid', x: 11, y: 145, w: 188, h: n ? 121 : 134, grid: { lines: 'none', align: 'center', head: 'plain' } },
      ...notes(13, 270, 146, 18), logo(170, 275, 28, mix(pal.primary, pal.paper, 0.25))]
  }
}
export function coverEls(p: Project, pal: Palette): El[] {
  const st = p.cover, f = p.fonts, yr = String(p.year)
  const photo = (x: number, y: number, w: number, h: number, o: Partial<El> = {}): El => ({ id: 'photo', label: 'Zdjęcie główne', type: 'photo', x, y, w, h, photo: st.photo, art: 12, ...o })
  const logo = (x: number, y: number, w: number, color: string): El => ({ id: 'logo', label: 'Logo', type: 'logo', x, y, w, h: w * 0.42, color })
  const title = (x: number, y: number, w: number, s: number, o: Partial<El>) => T('month', 'Tytuł', p.title, x, y, w, s, { font: f.title, ...o })
  const year = (x: number, y: number, w: number, s: number, o: Partial<El>) => T('year', 'Rok', yr, x, y, w, s, { font: f.title, ...o })
  const sub = (x: number, y: number, w: number, s: number, o: Partial<El>) => T('sub', 'Podpis', p.subtitle, x, y, w, s, { font: f.body, ...o })
  switch (st.layout) {
    case 'premium': return [
      photo(0, 0, W, 214), title(16, 224, 178, 24, { color: pal.primary }),
      year(16, 250, 100, 22, { color: contrast(pal.accent, pal.paper) >= 3 ? pal.accent : readable(pal.accent, pal.paper, 3) }), sub(16, 277, 120, 5.2, { color: pal.text }), logo(154, 262, 42, pal.primary)]
    case 'rodzinny': return [
      { id: 'bg', label: 'Tło', type: 'shape', x: 0, y: 0, w: W, h: H, d: 'rect', color: pal.primary },
      photo(16, 16, 178, 178, { clip: 'arch' }), title(16, 202, 178, 27, { color: white, align: 'center' }),
      year(16, 234, 178, 21, { font: f.grid, bold: true, color: readable(pal.accent, pal.primary, 3), align: 'center' }), sub(16, 262, 178, 5.6, { color: white, align: 'center' }), logo(88, 272, 34, white)]
    case 'minimal': return [
      photo(30, 34, 150, 150), title(30, 200, 150, 15, { bold: true, color: pal.text }), year(30, 219, 150, 15, { color: readable(pal.secondary, pal.paper, 3) }),
      sub(30, 244, 110, 4.6, { color: pal.text }), logo(148, 252, 32, pal.text)]
    case 'nowoczesny': return [
      { id: 'bg', label: 'Tło', type: 'shape', x: 0, y: 0, w: W, h: H, d: 'rect', color: pal.primary },
      photo(0, 0, W, 208, { clip: 'diag' }), year(12, 176, 186, 74, { bold: true, color: readable(pal.accent, pal.primary, 3), align: 'right' }),
      title(14, 250, 130, 20, { bold: true, color: white, text: p.title.toUpperCase() }), sub(14, 275, 125, 5.4, { color: white }), logo(156, 266, 40, white)]
    case 'kolaz': {
      const c = 3, g = 3, x0 = 12, w = (W - 24 - g * 2) / c, h = 46
      return [...Array.from({ length: 12 }, (_, i): El => ({ id: 'k' + i, label: MONTHS[i], type: 'photo', x: x0 + (i % c) * (w + g), y: 12 + Math.floor(i / c) * (h + g), w, h, photo: { ...p.months[i].photo, zoom: 1, px: 0, py: 0 }, art: i })),
        title(12, 213, 186, 26, { color: pal.primary, align: 'center' }), year(12, 242, 186, 24, { font: f.grid, bold: true, color: contrast(pal.accent, pal.paper) >= 3 ? pal.accent : readable(pal.accent, pal.paper, 3), align: 'center' }),
        sub(12, 270, 186, 5.2, { color: pal.text, align: 'center' }), logo(90, 277, 30, pal.primary)]
    }
    default: return [ // pełne zdjęcie – okładka z wzoru
      photo(0, 0, W, H, { over: ['top', 'bottom'] }), logo(55, 34, 100, white),
      title(20, 180, 170, 38, { color: white, align: 'center', rot: -5 }), year(20, 214, 170, 50, { color: '#f6c445', align: 'center', rot: -5 }),
      sub(20, 274, 170, 6, { color: white, align: 'center' })]
  }
}
