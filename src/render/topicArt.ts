import { TOPICS } from '../data/topics'
import { fromHsl, hsl, mix } from '../core/color'
import { icons } from './icons'
import { drawing, rng } from './drawings'
type C = CanvasRenderingContext2D
const al = (h: string, a: number) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`
/** Plakat tematyczny w kwadracie: rysunek motywu, światło i duże symbole. idx 0-11 = miesiące, 12 = okładka. Każdy miesiąc ma inny układ, symbol i odcień. */
export function drawTopicArt(g: C, size: number, id: string, idx: number) {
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
  const v = g.createRadialGradient(0.5, 0.45, 0.45, 0.5, 0.5, 0.85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = v; g.fillRect(0, 0, 1, 1)
  g.restore()
}
