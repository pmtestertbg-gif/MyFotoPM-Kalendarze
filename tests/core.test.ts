import { describe, expect, it } from 'vitest'
import { daysInMonth, easter, isLeap, isoWeek, monthGrid, weekday, key } from '../src/core/calendar'
import { holidaysFor } from '../src/core/holidays'
import { NAME_SOURCES, namesFor, namesToCsv, parseNames } from '../src/core/namedays'
import { eventLabel, eventsOn } from '../src/core/events'
import { THEMES, contrast, dominant, harmony } from '../src/core/color'
import type { CalEvent, NameSource } from '../src/types'

describe('daty', () => {
  it('lata przestępne', () => { expect([1900, 2000, 2023, 2024, 2100, 2400].map(isLeap)).toEqual([false, true, false, true, false, true]); expect(daysInMonth(2028, 1)).toBe(29); expect(daysInMonth(2027, 1)).toBe(28) })
  it('dni tygodnia zgodne z niezależnym wzorem Zellera, 1900–2200', () => {
    for (let y = 1900; y <= 2200; y++) for (let m = 0; m < 12; m++) for (const d of [1, 15, daysInMonth(y, m)]) {
      const M = m < 2 ? m + 13 : m + 1, Y = m < 2 ? y - 1 : y, h = (d + Math.floor(13 * (M + 1) / 5) + Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400)) % 7
      expect(weekday(y, m, d)).toBe((h + 5) % 7)
    }
  })
  it('siatka miesiąca zawiera każdy dzień we właściwej kolumnie', () => {
    for (const y of [2024, 2026, 2027, 2028]) for (let m = 0; m < 12; m++) {
      const g = monthGrid(y, m); expect(g.flat().filter(Boolean)).toEqual(Array.from({ length: daysInMonth(y, m) }, (_, i) => i + 1))
      g.forEach(r => { expect(r.length).toBe(7); r.forEach((d, i) => d && expect(weekday(y, m, d)).toBe(i)) })
    }
  })
  it('numery tygodni ISO', () => { expect(isoWeek(2027, 0, 1)).toBe(53); expect(isoWeek(2026, 0, 1)).toBe(1); expect(isoWeek(2024, 11, 30)).toBe(1); expect(isoWeek(2020, 11, 31)).toBe(53); expect(isoWeek(2027, 0, 4)).toBe(1) })
})
describe('święta', () => {
  it('Wielkanoc', () => { const E: Record<number, string> = { 2000: '04-23', 2008: '03-23', 2019: '04-21', 2024: '03-31', 2025: '04-20', 2026: '04-05', 2027: '03-28', 2028: '04-16', 2038: '04-25', 2100: '03-28' }; for (const y in E) expect(key(...easter(+y))).toBe(E[y]) })
  it('14 ustawowych dni wolnych w 2027', () => expect(holidaysFor(2027).filter(h => h.free).map(h => key(h.m, h.d))).toEqual(['01-01', '01-06', '03-28', '03-29', '05-01', '05-03', '05-16', '05-27', '08-15', '11-01', '11-11', '12-24', '12-25', '12-26']))
  it('Wigilia wolna dopiero od 2025', () => { const w = (y: number) => holidaysFor(y).find(h => h.short === 'Wigilia')!.free; expect(w(2024)).toBe(false); expect(w(2025)).toBe(true) })
  it('święta ruchome 2026', () => { const f = (n: string) => { const h = holidaysFor(2026).find(h => h.short === n)!; return key(h.m, h.d) }; expect([f('Boże Ciało'), f('Popielec'), f('Zielone Świątki'), f('Tłusty Czwartek'), f('I Niedziela Adwentu'), f('Wniebowstąpienie Pańskie')]).toEqual(['06-04', '02-18', '05-24', '02-12', '11-29', '05-17']) })
  it('Zwiastowanie przenoszone w Wielkim Tygodniu', () => { const f = (y: number) => { const h = holidaysFor(y).find(h => h.name === 'Zwiastowanie Pańskie')!; return key(h.m, h.d) }; expect([f(2024), f(2025), f(2027)]).toEqual(['04-08', '03-25', '04-05']) })
  it('Adwent zaczyna się w niedzielę 27.11–3.12', () => { for (let y = 1990; y < 2100; y++) { const h = holidaysFor(y).find(h => h.short === 'I Niedziela Adwentu')!; expect(weekday(y, h.m, h.d)).toBe(6); expect(['11-27', '11-28', '11-29', '11-30', '12-01', '12-02', '12-03']).toContain(key(h.m, h.d)) } })
})
describe('imieniny', () => {
  for (const src of Object.keys(NAME_SOURCES) as NameSource[]) it(`${src}: komplet 366 dni`, () => { for (let m = 0; m < 12; m++) for (let d = 1; d <= daysInMonth(2024, m); d++) { const n = namesFor({ nameSource: src, customNames: null }, m, d); expect(n.length).toBeGreaterThan(0); n.forEach(x => expect(x).toMatch(/^[A-ZŁŚŻŹĆ][a-ząćęłńóśźżé]+([ -][A-ZŁŚŻŹĆ][a-ząćęłńóśźż]+)*$/)) } })
  it('znane daty', () => { const f = (m: number, d: number) => namesFor({ nameSource: 'scienny', customNames: null }, m - 1, d); expect(f(3, 19)).toContain('Józef'); expect(f(6, 24)).toContain('Jan'); expect(f(6, 29)).toEqual(expect.arrayContaining(['Piotr', 'Paweł'])); expect(f(7, 26)).toContain('Anna'); expect(f(12, 4)).toContain('Barbara'); expect(f(11, 30)).toContain('Andrzej'); expect(f(12, 24)).toEqual(expect.arrayContaining(['Adam', 'Ewa'])) })
  it('CSV w obie strony i odrzucenie niekompletnego pliku', () => { const s = { nameSource: 'scienny' as const, customNames: null }, back = parseNames(namesToCsv(s)); expect(back[0]).toEqual(namesFor(s, 0, 1)); expect(back.length).toBe(366); expect(() => parseNames('01-01;Jan')).toThrow(/365/); expect(() => parseNames('02-31;Jan')).toThrow() })
})
describe('wydarzenia', () => {
  const e = (o: Partial<CalEvent>): CalEvent => ({ id: 'a', name: 'Urodziny Ani', desc: '', day: 14, month: 4, year: 2027, yearly: true, color: '#7b3f98', icon: 'cake', since: null, ...o })
  it('coroczne i jednorazowe', () => { expect(eventsOn([e({})], 2031, 4, 14).length).toBe(1); expect(eventsOn([e({ yearly: false })], 2028, 4, 14).length).toBe(0); expect(eventsOn([e({ yearly: false })], 2027, 4, 14).length).toBe(1) })
  it('29 lutego', () => { const l = [e({ day: 29, month: 1 })]; expect(eventsOn(l, 2028, 1, 29).length).toBe(1); expect(eventsOn(l, 2027, 1, 28).length).toBe(1); expect(eventsOn(l, 2028, 1, 28).length).toBe(0) })
  it('liczba lat', () => expect(eventLabel(e({ since: 1997 }), 2027)).toBe('Urodziny Ani (30)'))
})
describe('kolory', () => {
  it('motywy mają czytelny tekst i kolor główny', () => { expect(Object.keys(THEMES).length).toBeGreaterThanOrEqual(10); for (const t of Object.values(THEMES)) { expect(contrast(t.p.text, t.p.paper)).toBeGreaterThanOrEqual(7); expect(contrast(t.p.primary, t.p.paper)).toBeGreaterThanOrEqual(4.5) } })
  it('dominujący kolor zdjęcia trafia do palety', () => { const px = new Uint8ClampedArray(4000); for (let i = 0; i < 1000; i++) px.set(i < 700 ? [30, 90, 160, 255] : [230, 140, 40, 255], i * 4); const p = harmony(dominant(px)); expect(parseInt(p.primary.slice(5), 16)).toBeGreaterThan(parseInt(p.primary.slice(1, 3), 16)); expect(parseInt(p.accent.slice(1, 3), 16)).toBeGreaterThan(parseInt(p.accent.slice(5), 16)); expect(contrast(p.text, p.paper)).toBeGreaterThan(7) })
})

describe('obiekty 3D motywów', () => {
  it('każdy obiekt motywu ma plik w docs/obiekty, a pierwszy z nich miniaturę', async () => {
    const { existsSync } = await import('node:fs'), { TOPICS } = await import('../src/data/topics'), { THUMBS } = await import('../src/data/thumbs')
    for (const [k, t] of Object.entries(TOPICS)) {
      expect(new Set(t.objs).size, k).toBe(3); expect(THUMBS[t.objs[0]], k).toBeTruthy()
      for (const o of t.objs) expect(existsSync(new URL(`../docs/obiekty/${o}.js`, import.meta.url)), o).toBe(true)
    }
  })
})

describe('zdjęcia przykładowe', () => {
  it('motyw i usuwanie zdejmują tylko przykładowe, własne zostają', async () => {
    const { newProject, clearSamples, applyTopic, placement } = await import('../src/store/project')
    const p = newProject(2027); p.photos = ['przykladmaj', 'moje']; p.months[4].photo = placement('przykladmaj'); p.months[5].photo = placement('moje')
    const q = structuredClone(p); clearSamples(p); applyTopic(q, 'pilka')
    for (const x of [p, q]) { expect(x.photos).toEqual(['moje']); expect(x.months[4].photo.id).toBeNull(); expect(x.months[5].photo.id).toBe('moje') }
  })
})
