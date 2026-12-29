import { TOPICS } from '../data/topics'
import { fromHsl, hsl, mix } from '../core/color'
import { pick, vividSet } from '../core/vivid'
import { icons } from './icons'
import { drawing, rng } from './drawings'
import { object } from './objects'
type C = CanvasRenderingContext2D
const al = (h: string, a: number) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`
/** Trzy obiekty 3D motywu jak na zdjęciu produktowym: duży z przodu, dwa mniejsze z tyłu, z miękkim cieniem. Zwraca false, gdy obiekty nie są wczytane. */
function still(g: C, size: number, id: string, idx: number, halo: string, shade: string): boolean {
  const O = TOPICS[id].objs.map(k => object(k)); if (O.some(o => !o)) return false
  const cover = idx === 12, k0 = cover ? 0 : idx, mode = cover ? 0 : idx % 4
  // [x środka, y podstawy, bok pola, obrót], kolejność od tyłu; ostatni to obiekt główny
  const L: [number, number, number, number][] = cover ? [[0.31, 0.545, 0.2, -0.05], [0.69, 0.545, 0.2, 0.05], [0.5, 0.58, 0.3, 0]]
    : mode === 0 ? [[0.19, 0.6, 0.29, -0.06], [0.81, 0.6, 0.29, 0.06], [0.5, 0.665, 0.46, 0]]
    : mode === 1 ? [[0.62, 0.48, 0.25, 0.05], [0.83, 0.63, 0.29, 0.08], [0.33, 0.65, 0.46, -0.03]]
    : mode === 2 ? [[0.19, 0.62, 0.33, -0.05], [0.81, 0.62, 0.33, 0.05], [0.5, 0.65, 0.4, 0]]
    : [[0.38, 0.47, 0.25, -0.05], [0.17, 0.61, 0.28, -0.08], [0.67, 0.66, 0.47, 0.03]]
  const [hx, hb, hs] = L[2], hy = hb - hs * 0.46, e = g.createRadialGradient(hx, hy, 0, hx, hy, hs * 0.95)
  e.addColorStop(0, al(halo, 0.85)); e.addColorStop(0.45, al(halo, 0.42)); e.addColorStop(1, al(halo, 0)); g.fillStyle = e; g.fillRect(0, 0, 1, 1)
  L.forEach(([x, base, s, rot], i) => {
    const o = O[(k0 + [1, 2, 0][i]) % 3]!, f = Math.min(s * (o.w > o.h * 1.5 ? 1.12 : 1) / o.w, s * 0.89 / o.h), w = o.w * f, h = o.h * f
    // cień na podłożu
    g.save(); g.translate(x, base - 0.004); g.scale(1, 0.17); const q = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.62); q.addColorStop(0, al(shade, 0.55)); q.addColorStop(0.55, al(shade, 0.24)); q.addColorStop(1, al(shade, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, w * 0.62, 0, 7); g.fill(); g.restore()
    g.save(); g.translate(x, base - h / 2); g.rotate(rot); g.imageSmoothingQuality = 'high'; g.shadowColor = al(shade, 0.42); g.shadowBlur = size * s * 0.05; g.shadowOffsetX = size * s * 0.012; g.shadowOffsetY = size * s * 0.022; g.drawImage(o.im, -w / 2, -h / 2, w, h); g.restore()
  })
  return true
}
/** Plakat tematyczny w kwadracie: rysunek motywu, światło i duże symbole. idx 0-11 = miesiące, 12 = okładka. Każdy miesiąc ma inny układ, symbol i odcień. */
export function drawTopicArt(g: C, size: number, key: string, idx: number) {
  const id = key.replace('!', ''); if (key !== id) { vividArt(g, size, id, idx); return }
  const T = TOPICS[id]; if (!T) return
  const r = rng(idx * 91 + id.length * 17), [h0, s0, l0] = hsl(T.pal[0]), shift = [0, -10, 8, 14, -6, 18, 6, -14, 10, -18, 4, -4, 0][idx], main = fromHsl((h0 + shift + 360) % 360, Math.min(0.85, s0 * 1.02), Math.max(0.24, Math.min(0.4, l0))), dark = mix(main, '#05080d', 0.62), second = T.pal[1], acc = T.pal[2]
  const mode = idx === 12 ? 0 : idx % 4, n = T.icons.length, ic = (k: number) => icons[T.icons[(idx + k) % n]]?.[1] ?? ''
  g.save(); g.scale(size, size); g.lineCap = g.lineJoin = 'round'
  const a = -0.6 + r() * 1.2, q = g.createLinearGradient(0.5 - Math.sin(a) * 0.6, 0, 0.5 + Math.sin(a) * 0.6, 1); q.addColorStop(0, mix(main, '#ffffff', 0.12)); q.addColorStop(0.5, main); q.addColorStop(1, dark); g.fillStyle = q; g.fillRect(0, 0, 1, 1)
  const glow = (x: number, y: number, R: number, c: string, o: number) => { const e = g.createRadialGradient(x, y, 0, x, y, R); e.addColorStop(0, al(c, o)); e.addColorStop(1, al(c, 0)); g.fillStyle = e; g.fillRect(0, 0, 1, 1) }
  const hx = [0.5, 0.7, 0.32, 0.5][mode], hy = idx === 12 ? 0.432 : [0.45, 0.44, 0.46, 0.46][mode]
  glow(hx, hy, 0.62, second, 0.5); glow(1 - hx + 0.1, 0.9, 0.5, acc, 0.26)
  // rysunek motywu w dwóch planach
  const D = drawing(T.draw, 100, 100, idx + 1), plan = (k: number, dx: number, dy: number, c: string, o: number, w: number) => { g.save(); g.translate(0.5 + dx, 0.5 + dy); g.scale(k / 100, k / 100); g.translate(-50, -50); g.strokeStyle = al(c, o); for (const s of D) { g.lineWidth = s.sw * w; g.stroke(new Path2D(s.d)) } g.restore() }
  plan(1.55, 0.1 * (idx % 3 - 1), 0.04, '#ffffff', 0.09, 1.6); plan(1, 0, 0, '#ffffff', 0.32, 1)
  const icon = (d: string, x: number, y: number, s: number, c: string, sw = 1.5, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s / 24, s / 24); g.translate(-12, -12); g.strokeStyle = c; g.lineWidth = sw; g.stroke(new Path2D(d)); g.restore() }
  const v = g.createRadialGradient(0.5, 0.45, 0.45, 0.5, 0.5, 0.85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)')
  if (TOPICS[id].objs.every(object)) { g.fillStyle = v; g.fillRect(0, 0, 1, 1); still(g, size, id, idx, mix(second, '#ffffff', 0.35), '#04070c'); g.restore(); return }
  // drobne symbole unoszące się w tle
  for (let i = 0; i < 11; i++) { const x = r(), y = 0.08 + r() * 0.84; if (Math.hypot(x - hx, y - hy) < 0.27) continue; icon(ic(i + 1), x, y, 0.045 + r() * 0.05, al('#ffffff', 0.16 + r() * 0.2), 1.6, (r() - 0.5) * 0.7) }
  const disc = (x: number, y: number, R: number, d: string, ring = true) => {
    g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = size * 0.03; g.shadowOffsetY = size * 0.01; const e = g.createRadialGradient(x - R * 0.35, y - R * 0.45, R * 0.1, x, y, R); e.addColorStop(0, '#ffffff'); e.addColorStop(1, mix('#ffffff', second, 0.45)); g.fillStyle = e; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.restore()
    if (ring) { g.strokeStyle = al(acc, 1); g.lineWidth = R * 0.055; g.beginPath(); g.arc(x, y, R * 1.12, -2.5, 1.1); g.stroke(); g.strokeStyle = al('#ffffff', 0.7); g.lineWidth = R * 0.02; g.beginPath(); g.arc(x, y, R * 1.2, 0, 7); g.stroke() }
    icon(d, x + R * 0.035, y + R * 0.035, R * 1.22, al(acc, 0.9), 1.55); icon(d, x, y, R * 1.22, dark, 1.55)
  }
  if (mode === 0) disc(hx, hy, idx === 12 ? 0.142 : 0.17, ic(0))
  else if (mode === 1) { icon(ic(0), 0.74, 0.44, 0.62, al('#ffffff', 0.2), 0.7, -0.14); disc(0.3, 0.44, 0.15, ic(0)) }
  else if (mode === 2) { disc(0.5, 0.42, 0.135, ic(0)); disc(0.22, 0.5, 0.085, ic(1), false); disc(0.78, 0.5, 0.085, ic(2), false) }
  else { icon(ic(0), 0.262, 0.462, 0.5, al(acc, 0.95), 1.1, -0.1); icon(ic(0), 0.25, 0.45, 0.5, '#ffffff', 1.1, -0.1); disc(0.74, 0.46, 0.11, ic(1)) }
  g.fillStyle = v; g.fillRect(0, 0, 1, 1)
  g.restore()
}

/** Wersja żywa: przenikające się barwy, kolorowe kształty i tarcze, każdy miesiąc w innym kolorze. */
function vividArt(g: C, size: number, id: string, idx: number) {
  const T = TOPICS[id]; if (!T) return
  const V = vividSet(id), k0 = idx === 12 ? 0 : idx, col = (k: number) => pick(V, k0 + k), r = rng(idx * 57 + id.length * 29), n = T.icons.length, ic = (k: number) => icons[T.icons[(k0 + k) % n]]?.[1] ?? '', mode = idx === 12 ? 0 : idx % 4
  g.save(); g.scale(size, size); g.lineCap = g.lineJoin = 'round'
  // tło tylko z sąsiednich odcieni, żeby przejścia były czyste; barwy przeciwne są w tarczach, pierścieniu i konfetti
  const [H, , L] = hsl(col(0)), near = (d: number, l: number, sat = 0.88) => fromHsl((H + d + 360) % 360, sat, l), l0 = Math.max(0.46, Math.min(0.55, L + 0.02))
  const q = g.createLinearGradient(0.1, 0, 0.9, 1); q.addColorStop(0, near(-32, l0 + 0.1)); q.addColorStop(0.5, near(0, l0)); q.addColorStop(1, near(34, l0 - 0.12)); g.fillStyle = q; g.fillRect(0, 0, 1, 1)
  const glow = (x: number, y: number, R: number, c: string, o: number) => { const e = g.createRadialGradient(x, y, 0, x, y, R); e.addColorStop(0, al(c, o)); e.addColorStop(0.5, al(c, o * 0.4)); e.addColorStop(1, al(c, 0)); g.fillStyle = e; g.fillRect(0, 0, 1, 1) }
  glow(0.08 + r() * 0.2, 0.26 + r() * 0.12, 0.52, near(-48, 0.6), 0.9); glow(0.95 - r() * 0.15, 0.3 + r() * 0.2, 0.5, near(46, 0.58), 0.9); glow(0.5, 0.42, 0.42, near(-8, 0.72), 0.55)
  // duże miękkie koła i konfetti
  for (let i = 0; i < 6; i++) { g.fillStyle = al(i % 2 ? '#ffffff' : near(i * 24 - 48, 0.7), i % 2 ? 0.12 : 0.34); g.beginPath(); g.arc(r(), 0.1 + r() * 0.8, 0.07 + r() * 0.13, 0, 7); g.fill() }
  const D = drawing(T.draw, 100, 100, idx + 1), plan = (k: number, dx: number, dy: number, c: string, o: number, w: number) => { g.save(); g.translate(0.5 + dx, 0.5 + dy); g.scale(k / 100, k / 100); g.translate(-50, -50); g.strokeStyle = al(c, o); for (const s of D) { g.lineWidth = s.sw * w; g.stroke(new Path2D(s.d)) } g.restore() }
  plan(1.03, 0.005, 0.007, near(20, 0.18), 0.16, 1.2); plan(1.03, 0, 0, '#ffffff', 0.5, 1.15)
  const icon = (d: string, x: number, y: number, s: number, c: string, sw = 1.6, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s / 24, s / 24); g.translate(-12, -12); g.strokeStyle = c; g.lineWidth = sw; g.stroke(new Path2D(d)); g.restore() }
  if (TOPICS[id].objs.every(object)) {
    for (let i = 0; i < 40; i++) { const x = r(), y = 0.1 + r() * 0.5, s = 0.004 + r() * 0.008; g.save(); g.translate(x, y); g.rotate(r() * 6); g.fillStyle = al(i % 3 ? col(i) : '#ffffff', 0.9); g.beginPath(); if (i % 2) g.arc(0, 0, s * 0.7, 0, 7); else g.rect(-s, -s * 0.4, s * 2, s * 0.8); g.fill(); g.restore() }
    still(g, size, id, idx, '#ffffff', near(10, 0.13)); g.restore(); return
  }
  const hx = [0.5, 0.33, 0.5, 0.5][mode], hy = idx === 12 ? 0.432 : 0.45, HR = [idx === 12 ? 0.142 : 0.165, 0.155, 0.14, 0.13][mode]
  const drop = (on: boolean) => { g.shadowColor = on ? 'rgba(20,5,40,.38)' : 'transparent'; g.shadowBlur = on ? size * 0.025 : 0; g.shadowOffsetY = on ? size * 0.009 : 0 }
  const coin = (x: number, y: number, R: number, c: string, d: string, rot = 0) => { g.save(); drop(true); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.restore(); const e = g.createLinearGradient(x - R, y - R, x + R, y + R); e.addColorStop(0, mix(c, '#ffffff', 0.18)); e.addColorStop(1, mix(c, '#000000', 0.16)); g.fillStyle = e; g.beginPath(); g.arc(x, y, R * 0.88, 0, 7); g.fill(); icon(d, x, y, R * 1.08, '#ffffff', 1.9, rot) }
  for (let i = 0; i < 46; i++) { const x = r(), y = r(), s = 0.005 + r() * 0.009; if (Math.hypot(x - hx, y - hy) < HR * 1.3) continue; g.save(); g.translate(x, y); g.rotate(r() * 6); g.fillStyle = al(i % 3 ? col(i) : '#ffffff', 0.9); g.beginPath(); if (i % 2) g.arc(0, 0, s * 0.7, 0, 7); else g.rect(-s, -s * 0.4, s * 2, s * 0.8); g.fill(); g.restore() }
  // główna tarcza z wielobarwnym pierścieniem
  const hero = (x: number, y: number, R: number) => {
    g.save(); drop(true); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, R * 1.2, 0, 7); g.fill(); g.restore()
    V.forEach((_, i) => { const a = i / V.length * 6.2832 - 1.2; g.strokeStyle = col(i + 1); g.lineWidth = R * 0.12; g.lineCap = 'butt'; g.beginPath(); g.arc(x, y, R * 1.07, a + 0.035, a + 6.2832 / V.length - 0.035); g.stroke() }); g.lineCap = 'round'
    icon(ic(0), x + R * 0.04, y + R * 0.04, R * 1.22, col(3), 1.9); icon(ic(0), x, y, R * 1.22, mix(col(0), '#1b1240', 0.82), 1.9)
  }
  hero(hx, hy, HR)
  const spots: [number, number, number][] = mode === 1 ? [[0.67, 0.37, 0.088], [0.85, 0.5, 0.07], [0.655, 0.575, 0.06]] : mode === 2 ? [[0.2, 0.47, 0.085], [0.8, 0.47, 0.085]] : mode === 3 ? [[0.23, 0.38, 0.072], [0.77, 0.38, 0.072], [0.18, 0.56, 0.058], [0.82, 0.56, 0.058]] : idx === 12 ? [[0.24, 0.385, 0.052], [0.76, 0.385, 0.052], [0.25, 0.53, 0.046], [0.75, 0.53, 0.046]] : [[0.17, 0.4, 0.07], [0.83, 0.4, 0.07]]
  spots.forEach(([x, y, R], i) => coin(x, y, R, col([2, 3, 4, 1][i]), ic(i + 1), (i % 2 ? 1 : -1) * 0.12))
  g.restore()
}
