import { easter, shift, weekday } from './calendar'
export type HolidayKind = 'ustawowe' | 'panstwowe' | 'religijne' | 'zwyczajowe'
export interface Holiday { m: number; d: number; name: string; short: string; kind: HolidayKind; free: boolean; icon: string }
export const KIND_LABEL: Record<HolidayKind, string> = {
  ustawowe: 'Ustawowo wolne od pracy', panstwowe: 'Państwowe (dzień roboczy)', religijne: 'Religijne', zwyczajowe: 'Zwyczajowe',
}
export const HOLIDAY_SOURCE = 'Dni wolne: ustawa z 18 stycznia 1951 r. o dniach wolnych od pracy (Dz.U. 1951 nr 4 poz. 28 ze zm.), z Wigilią od 2025 r.'

/** Święta w Polsce dla danego roku. Lata wejścia świąt w życie są uwzględnione (np. Wigilia wolna od 2025). */
export function holidaysFor(y: number): Holiday[] {
  const out: Holiday[] = []
  const add = (m: number, d: number, kind: HolidayKind, name: string, icon: string, short = name) =>
    out.push({ m: m - 1, d, name, short, kind, free: kind === 'ustawowe', icon })
  const [em, ed] = easter(y)
  const mov = (n: number, kind: HolidayKind, name: string, icon: string, short?: string) => {
    const [, m, d] = shift(y, em, ed, n); add(m + 1, d, kind, name, icon, short)
  }
  // ——— ustawowo wolne ———
  add(1, 1, 'ustawowe', 'Nowy Rok', 'party-popper')
  add(1, 6, y >= 2011 || y <= 1960 ? 'ustawowe' : 'religijne', 'Święto Trzech Króli', 'crown', 'Trzech Króli')
  mov(0, 'ustawowe', 'Wielkanoc', 'egg')
  mov(1, 'ustawowe', 'Poniedziałek Wielkanocny', 'egg')
  if (y >= 1950) add(5, 1, 'ustawowe', 'Święto Pracy', 'flag')
  if (y >= 1990) add(5, 3, 'ustawowe', 'Święto Konstytucji 3 Maja', 'flag')
  mov(49, 'ustawowe', 'Zesłanie Ducha Świętego (Zielone Świątki)', 'church', 'Zielone Świątki')
  mov(60, 'ustawowe', 'Boże Ciało', 'church')
  add(8, 15, y >= 1989 || y <= 1960 ? 'ustawowe' : 'religijne', 'Wniebowzięcie NMP, Święto Wojska Polskiego', 'church', 'Wniebowzięcie NMP')
  add(11, 1, 'ustawowe', 'Wszystkich Świętych', 'flame')
  if (y >= 1989 || (y >= 1937 && y <= 1944)) add(11, 11, 'ustawowe', 'Narodowe Święto Niepodległości', 'flag', 'Święto Niepodległości')
  add(12, 24, y >= 2025 ? 'ustawowe' : 'zwyczajowe', 'Wigilia Bożego Narodzenia', 'tree-pine', 'Wigilia')
  add(12, 25, 'ustawowe', 'Boże Narodzenie (pierwszy dzień)', 'star', 'Boże Narodzenie')
  add(12, 26, 'ustawowe', 'Boże Narodzenie (drugi dzień)', 'star', 'Drugi dzień Świąt')
  // ——— państwowe, robocze ———
  if (y >= 2011) add(3, 1, 'panstwowe', 'Narodowy Dzień Pamięci „Żołnierzy Wyklętych”', 'flag', 'Dzień Żołnierzy Wyklętych')
  if (y >= 2018) add(3, 24, 'panstwowe', 'Narodowy Dzień Pamięci Polaków ratujących Żydów', 'shield', 'Pamięci Polaków ratujących Żydów')
  if (y >= 2019) add(4, 14, 'panstwowe', 'Święto Chrztu Polski', 'cross')
  if (y >= 2004) add(5, 2, 'panstwowe', 'Dzień Flagi RP', 'flag')
  if (y >= 2015) add(5, 8, 'panstwowe', 'Narodowy Dzień Zwycięstwa', 'flag', 'Dzień Zwycięstwa')
  if (y >= 2025) add(7, 11, 'panstwowe', 'Narodowy Dzień Pamięci o Polakach – Ofiarach Ludobójstwa (Wołyń)', 'flame', 'Pamięci Ofiar Wołynia')
  if (y >= 2010) add(8, 1, 'panstwowe', 'Narodowy Dzień Pamięci Powstania Warszawskiego', 'flag', 'Pamięci Powstania Warszawskiego')
  if (y >= 2005) add(8, 31, 'panstwowe', 'Dzień Solidarności i Wolności', 'flag')
  if (y >= 2021) add(12, 27, 'panstwowe', 'Narodowy Dzień Zwycięskiego Powstania Wielkopolskiego', 'flag', 'Powstania Wielkopolskiego')
  // ——— religijne ———
  add(2, 2, 'religijne', 'Ofiarowanie Pańskie (Matki Boskiej Gromnicznej)', 'flame', 'MB Gromnicznej')
  mov(-46, 'religijne', 'Środa Popielcowa', 'cross', 'Popielec')
  mov(-7, 'religijne', 'Niedziela Palmowa', 'leaf')
  mov(-3, 'religijne', 'Wielki Czwartek', 'cross')
  mov(-2, 'religijne', 'Wielki Piątek', 'cross')
  mov(-1, 'religijne', 'Wielka Sobota', 'egg')
  // Zwiastowanie: 25 marca, a gdy wypada między Niedzielą Palmową a oktawą Wielkanocy – poniedziałek po oktawie
  { const n = Math.round((Date.UTC(y, 2, 25) - Date.UTC(y, em, ed)) / 86400000); if (n >= -7 && n <= 7) mov(8, 'religijne', 'Zwiastowanie Pańskie', 'church'); else add(3, 25, 'religijne', 'Zwiastowanie Pańskie', 'church') }
  if (y >= 2000) mov(7, 'religijne', 'Niedziela Miłosierdzia Bożego', 'heart', 'Miłosierdzia Bożego')
  if (y >= 2004) mov(42, 'religijne', 'Wniebowstąpienie Pańskie', 'church'); else mov(39, 'religijne', 'Wniebowstąpienie Pańskie', 'church')
  mov(68, 'religijne', 'Najświętszego Serca Pana Jezusa', 'heart', 'Serca Jezusowego')
  add(6, 29, 'religijne', 'Świętych Apostołów Piotra i Pawła', 'church', 'Piotra i Pawła')
  add(8, 26, 'religijne', 'Najświętszej Maryi Panny Częstochowskiej', 'church', 'MB Częstochowskiej')
  add(9, 8, 'religijne', 'Narodzenie NMP (Matki Boskiej Siewnej)', 'church', 'Narodzenie NMP')
  add(11, 2, 'religijne', 'Dzień Zaduszny', 'flame', 'Zaduszki')
  add(12, 8, 'religijne', 'Niepokalane Poczęcie NMP', 'church')
  // pierwsza niedziela Adwentu: czwarta niedziela przed 25 grudnia
  { const wd = weekday(y, 11, 25); const [, m, d] = shift(y, 11, 25, -(wd + 1) - 21); add(m + 1, d, 'religijne', 'I Niedziela Adwentu', 'flame') }
  // ——— zwyczajowe ———
  add(1, 21, 'zwyczajowe', 'Dzień Babci', 'glasses')
  add(1, 22, 'zwyczajowe', 'Dzień Dziadka', 'glasses')
  add(2, 14, 'zwyczajowe', 'Walentynki', 'heart')
  mov(-52, 'zwyczajowe', 'Tłusty Czwartek', 'smile')
  mov(-47, 'zwyczajowe', 'Ostatki', 'music')
  add(3, 8, 'zwyczajowe', 'Dzień Kobiet', 'flower-2')
  add(4, 1, 'zwyczajowe', 'Prima Aprilis', 'smile')
  add(5, 26, 'zwyczajowe', 'Dzień Matki', 'heart')
  add(6, 1, 'zwyczajowe', 'Dzień Dziecka', 'baby')
  add(6, 23, 'zwyczajowe', 'Dzień Ojca', 'heart')
  add(9, 30, 'zwyczajowe', 'Dzień Chłopaka', 'smile')
  add(10, 14, 'zwyczajowe', 'Dzień Edukacji Narodowej (Dzień Nauczyciela)', 'graduation-cap', 'Dzień Nauczyciela')
  add(11, 29, 'zwyczajowe', 'Andrzejki (wieczór)', 'flame', 'Andrzejki')
  add(12, 4, 'zwyczajowe', 'Barbórka', 'hammer')
  add(12, 6, 'zwyczajowe', 'Mikołajki', 'gift')
  add(12, 31, 'zwyczajowe', 'Sylwester', 'party-popper')
  const rank: Record<HolidayKind, number> = { ustawowe: 0, panstwowe: 1, religijne: 2, zwyczajowe: 3 }
  return out.sort((a, b) => a.m - b.m || a.d - b.d || rank[a.kind] - rank[b.kind])
}
