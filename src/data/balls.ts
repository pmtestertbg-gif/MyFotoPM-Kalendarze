/** Ikony własne w tej samej siatce 24×24 i kresce co Lucide: piłki, ząb, tarcza piły. */
const f = (v: number) => +v.toFixed(2), P = (r: number, a: number): [number, number] => [f(12 + r * Math.sin(a)), f(12 - r * Math.cos(a))]
const K = 5.523, circle = `M12 2C${12 + K} 2 22 ${12 - K} 22 12C22 ${12 + K} ${12 + K} 22 12 22C${12 - K} 22 2 ${12 + K} 2 12C2 ${12 - K} ${12 - K} 2 12 2Z`
const five = [0, 1, 2, 3, 4].map(i => i * 2 * Math.PI / 5)
const football = circle + 'M' + five.map(a => P(4, a).join(' ')).join('L') + 'Z' + five.map(a => { const v = P(4, a), w = P(7.3, a), l = P(9.9, a - 0.33), r = P(9.9, a + 0.33); return `M${v.join(' ')}L${w.join(' ')}M${l.join(' ')}L${w.join(' ')}L${r.join(' ')}` }).join('')
const T = 14, saw = 'M' + Array.from({ length: T }, (_, i) => { const a = i / T * 2 * Math.PI; return P(10, a).join(' ') + 'L' + P(7.9, a + 0.12).join(' ') }).join('L') + 'Z' + 'M12 9.2C13.55 9.2 14.8 10.45 14.8 12C14.8 13.55 13.55 14.8 12 14.8C10.45 14.8 9.2 13.55 9.2 12C9.2 10.45 10.45 9.2 12 9.2Z'
export const OWN_ICONS: Record<string, [string, string]> = {
  football: ['Piłka nożna', football],
  basketball: ['Piłka do koszykówki', circle + 'M12 2L12 22M2 12L22 12M5.2 4.7C8.4 8.6 8.4 15.4 5.2 19.3M18.8 4.7C15.6 8.6 15.6 15.4 18.8 19.3'],
  tennis: ['Piłka tenisowa', circle + 'M4.9 5C8.8 8.6 8.8 15.4 4.9 19M19.1 5C15.2 8.6 15.2 15.4 19.1 19'],
  tooth: ['Ząb', 'M12 5.2C10.3 4 8.8 3 7 3C4.4 3 3 5.200 3 8C3 10.800 4.500 12.200 5 14.800C5.500 17.500 5.600 21 7.600 21C9.900 21 9.300 15.500 12 15.500C14.700 15.500 14.100 21 16.400 21C18.400 21 18.500 17.500 19 14.800C19.500 12.200 21 10.800 21 8C21 5.200 19.600 3 17 3C15.200 3 13.700 4 12 5.2Z'],
  'saw-blade': ['Tarcza piły', saw],
}
