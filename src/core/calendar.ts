/** Czysta arytmetyka kalendarza gregoriańskiego (UTC – brak wpływu strefy czasowej i zmiany czasu). */
export const MONTHS = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień']
export const MONTHS_GEN = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia']
export const WEEKDAYS = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd']
export const WEEKDAYS_FULL = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela']
export const MIN_YEAR = 1900, MAX_YEAR = 2200
const DAY = 86400000
export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
export const daysInMonth = (y: number, m: number) => m === 1 ? (isLeap(y) ? 29 : 28) : [3, 5, 8, 10].includes(m) ? 30 : 31
/** Dzień tygodnia: 0 = poniedziałek … 6 = niedziela */
export const weekday = (y: number, m: number, d: number) => (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7
export const key = (m: number, d: number) => `${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
export function shift(y: number, m: number, d: number, n: number): [number, number, number] {
  const t = new Date(Date.UTC(y, m, d) + n * DAY)
  return [t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()]
}
export function isoWeek(y: number, m: number, d: number): number {
  const th = Date.UTC(y, m, d) + (3 - weekday(y, m, d)) * DAY
  const ty = new Date(th).getUTCFullYear()
  return 1 + Math.floor((th - Date.UTC(ty, 0, 1)) / (7 * DAY))
}
/** Wielkanoc – algorytm Meeusa/Jonesa/Butchera. Zwraca [miesiąc 0-11, dzień]. */
export function easter(y: number): [number, number] {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114
  return [Math.floor(n / 31) - 1, (n % 31) + 1]
}
/** Siatka miesiąca: tygodnie od poniedziałku, null = puste pole. */
export function monthGrid(y: number, m: number): (number | null)[][] {
  const cells: (number | null)[] = Array(weekday(y, m, 1)).fill(null)
  for (let d = 1; d <= daysInMonth(y, m); d++) cells.push(d)
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}
/** Indeks 0-365 w bazie imienin (zawsze z miejscem na 29 lutego). */
export function leapIndex(m: number, d: number): number {
  let n = d - 1
  for (let i = 0; i < m; i++) n += daysInMonth(2024, i)
  return n
}
