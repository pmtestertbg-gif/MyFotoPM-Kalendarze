import raw from '../data/namedays.json'
import type { NameSource, Settings } from '../types'
import { daysInMonth, leapIndex, key } from './calendar'
const DB = raw as Record<'scienny' | 'rozszerzony' | 'api', string[][]>
export const NAME_SOURCES: Record<Exclude<NameSource, 'wlasne'>, { label: string; info: string; url: string }> = {
  scienny: { label: 'Kalendarz ścienny (2–4 imiona)', info: 'Tradycyjny wykaz z polskich kalendarzy ściennych i zdzieraków; każde imię sprawdzone przez autorów w dwóch niezależnych zestawieniach.', url: 'https://github.com/peterknezek/name-day-calendar' },
  rozszerzony: { label: 'Rozszerzony (dużo imion)', info: 'Obszerny wykaz z biblioteki „imieniny”, także z rzadkimi imionami słowiańskimi.', url: 'https://www.npmjs.com/package/imieniny' },
  api: { label: 'Nameday API (Polska)', info: 'Polska część międzynarodowej bazy Nameday API.', url: 'https://github.com/xnekv03/nameday-api' },
}
export function namesFor(s: Pick<Settings, 'nameSource' | 'customNames'>, m: number, d: number): string[] {
  const i = leapIndex(m, d)
  const db = s.nameSource === 'wlasne' ? s.customNames ?? DB.scienny : DB[s.nameSource]
  return (db[i] ?? []).filter(Boolean)
}
export function namesToCsv(s: Pick<Settings, 'nameSource' | 'customNames'>): string {
  const rows = ['data;imiona']
  for (let m = 0; m < 12; m++) for (let d = 1; d <= daysInMonth(2024, m); d++) rows.push(`${key(m, d)};${namesFor(s, m, d).join(', ')}`)
  return '\ufeff' + rows.join('\r\n')
}
/** Przyjmuje CSV „MM-DD;Imię, Imię” albo JSON {"MM-DD": ["Imię"]}. Wymaga kompletu 366 dni. */
export function parseNames(text: string): string[][] {
  const out: string[][] = Array.from({ length: 366 }, () => [])
  const put = (k: string, names: string[]) => {
    const x = /^\s*"?(\d{1,2})[-./](\d{1,2})"?\s*$/.exec(k); if (!x) return
    const m = +x[1] - 1, d = +x[2]
    if (m < 0 || m > 11 || d < 1 || d > daysInMonth(2024, m)) throw new Error(`Nieprawidłowa data „${k.trim()}” – użyj zapisu miesiąc-dzień, np. 03-19.`)
    out[leapIndex(m, d)] = names.map(n => n.replace(/["<>]/g, '').trim()).filter(Boolean).slice(0, 40).map(n => n.slice(0, 40))
  }
  const t = text.replace(/^\ufeff/, '').trim()
  if (t.startsWith('{')) { const o = JSON.parse(t); for (const k in o) put(k, Array.isArray(o[k]) ? o[k].map(String) : String(o[k]).split(',')) }
  else for (const line of t.split(/\r?\n/)) { const i = line.search(/[;\t]/); if (i > 0) put(line.slice(0, i), line.slice(i + 1).split(/[,;\t]/)) }
  const miss = out.filter(a => !a.length).length
  if (miss) throw new Error(`W pliku brakuje imion dla ${miss} z 366 dni. Pobierz plik CSV z programu, uzupełnij go i wczytaj ponownie.`)
  return out
}
