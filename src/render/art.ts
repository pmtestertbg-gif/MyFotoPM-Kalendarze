/** Dwanaście rysowanych krajobrazów (plus okładka), które wypełniają kalendarz, dopóki użytkownik nie doda własnych zdjęć. */
import { drawTopicArt } from './topicArt'
type C = CanvasRenderingContext2D
interface A { sky: [number, string][]; sun?: [number, number, number, string]; moon?: boolean; far: string[]; land: string; pine: string; lake?: string; snow?: boolean; flowers?: string[]; leaves?: string[]; peak?: boolean; stars?: boolean; cabin?: boolean; boat?: boolean; pier?: boolean; mist?: number; rays?: boolean; blossom?: boolean }
const S: A[] = [
  { sky: [[0, '#3f6aa5'], [0.35, '#8fb3d8'], [0.52, '#f6cfa6']], sun: [0.68, 0.43, 0.03, '#fff1cf'], far: ['#a9bfda', '#86a2c6', '#6482ab'], land: '#eef4fb', pine: '#2d4663', snow: true, rays: true },
  { sky: [[0, '#5d5f96'], [0.3, '#c98fa5'], [0.52, '#ffd2a0']], sun: [0.4, 0.46, 0.028, '#fff0c9'], far: ['#b48ba6', '#8a7097', '#5f5a80'], land: '#e6ebf5', pine: '#34385a', snow: true, lake: '#b9a5c0' },
  { sky: [[0, '#5b93c9'], [0.4, '#b9d9ea'], [0.55, '#f3f3df']], far: ['#a8c1cf', '#7ea2a6', '#587f6c'], land: '#6f9a46', pine: '#2f5238', flowers: ['#7a4fc0', '#9a72dd', '#6138a8', '#f1c744'], peak: true },
  { sky: [[0, '#6fb0dd'], [0.5, '#e4f1ee']], sun: [0.3, 0.36, 0.03, '#ffffff'], far: ['#b6d1cf', '#8fb99b', '#6a9c67'], land: '#86b34d', pine: '#3d6a3a', blossom: true, flowers: ['#ffffff', '#f8c6d8', '#f5e06b'] },
  { sky: [[0, '#4a94d2'], [0.5, '#cfe7ee']], far: ['#a4c6cb', '#79a884', '#5a8c4e'], land: '#7aa53c', pine: '#2f5c2f', flowers: ['#e2321f', '#f0492e', '#c41d15', '#ffffff'] },
  { sky: [[0, '#2f85c8'], [0.5, '#bfe3ef']], far: ['#8fb9c9', '#5f9484', '#3f7450'], land: '#4c8040', pine: '#224a32', lake: '#3f8fb8', boat: true },
  { sky: [[0, '#3b3f73'], [0.28, '#a85d7d'], [0.46, '#ff9f5a'], [0.55, '#ffd98a']], sun: [0.62, 0.48, 0.034, '#fff2c0'], far: ['#94637f', '#614a6e', '#3b3555'], land: '#2a2b40', pine: '#1b1d30', lake: '#e08a5f', pier: true },
  { sky: [[0, '#3b78b8'], [0.5, '#d5e6e4']], far: ['#9db9c6', '#6f978f', '#4d7a55'], land: '#6d9440', pine: '#2b5131', peak: true, flowers: ['#e6c33a', '#c37bd0', '#ffffff'] },
  { sky: [[0, '#5e7fa0'], [0.35, '#c4c9cc'], [0.55, '#f3dcb8']], sun: [0.3, 0.4, 0.03, '#fff3d6'], far: ['#a9b6bd', '#7f949c', '#5a737a'], land: '#6b6a3a', pine: '#2c4240', mist: 0.55, flowers: ['#a05aa8', '#b877bd', '#7f3f8a'] },
  { sky: [[0, '#7f93a3'], [0.3, '#e0b878'], [0.55, '#ffe0a0']], sun: [0.55, 0.4, 0.035, '#fff6d8'], far: ['#c99e64', '#a8712f', '#7f4c1c'], land: '#a8641c', pine: '#5a3413', leaves: ['#e08a1e', '#c8501a', '#f0b32e', '#a8371a'], rays: true },
  { sky: [[0, '#4b5568'], [0.35, '#a58c86'], [0.55, '#f0b888']], sun: [0.48, 0.47, 0.03, '#ffe9c4'], far: ['#9a8b8f', '#6d6670', '#494a58'], land: '#5b4d38', pine: '#262a35', mist: 0.7 },
  { sky: [[0, '#0f1f45'], [0.35, '#2f4f86'], [0.55, '#8fa9cf']], moon: true, stars: true, far: ['#6f8bb8', '#4a6596', '#334b78'], land: '#dfe9f7', pine: '#1a2b4c', snow: true, cabin: true },
  { sky: [[0, '#2c3a6b'], [0.22, '#5d5488'], [0.36, '#c56a6e'], [0.47, '#ffae5c'], [0.55, '#ffd98f']], sun: [0.58, 0.455, 0.03, '#fff5d0'], far: ['#7e6a97', '#574f80', '#3b3f69'], land: '#38402f', pine: '#141a26', flowers: ['#b0479a', '#d467b0', '#8a3b9a', '#e8a23c'], rays: true },
]
const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const al = (h: string, a: number) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`
export function drawArt(g: C, size: number, id: string) {
  const [, a1, a2] = id.split(':'); if (a2) { drawTopicArt(g, size, a1, +a2); return }
  landscape(g, size, +a1)
}
function landscape(g: C, size: number, idx: number) {
  const a = S[idx], r = rng(idx * 977 + 5)
  g.save(); g.scale(size, size)
  const lg = (y0: number, y1: number, st: [number, string][]) => { const q = g.createLinearGradient(0, y0, 0, y1); st.forEach(s => q.addColorStop(s[0], s[1])); return q }
  g.fillStyle = lg(0, 1, a.sky.map(s => [s[0], s[1]])); g.fillRect(0, 0, 1, 1)
  if (a.stars) for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`; g.beginPath(); g.arc(r(), r() * 0.5, 0.0006 + r() * 0.0012, 0, 7); g.fill() }
  if (a.moon) { g.fillStyle = '#f7f3dc'; g.beginPath(); g.arc(0.74, 0.35, 0.03, 0, 7); g.fill(); const q = g.createRadialGradient(0.74, 0.35, 0.03, 0.74, 0.35, 0.17); q.addColorStop(0, 'rgba(255,250,220,.35)'); q.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = q; g.fillRect(0, 0, 1, 1) }
  // chmury: miękkie pasma
  for (let i = 0; i < 9; i++) { const x = r(), y = 0.08 + r() * 0.34, w = 0.12 + r() * 0.25; for (let j = 0; j < 7; j++) { const cx = x + (r() - 0.5) * w, cy = y + (r() - 0.5) * 0.02, R = w * (0.2 + r() * 0.2); g.save(); g.translate(cx, cy); g.scale(1, 0.16); const q = g.createRadialGradient(0, 0, 0, 0, 0, R), c = a.sun ? a.sun[3] : '#ffffff'; q.addColorStop(0, al(c, a.stars ? 0.08 : 0.3)); q.addColorStop(1, al(c, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore() } }
  if (a.sun) { const [x, y, R, c] = a.sun; let q = g.createRadialGradient(x, y, 0, x, y, 0.42); q.addColorStop(0, al(c, 0.85)); q.addColorStop(0.15, al(c, 0.4)); q.addColorStop(1, al(c, 0)); g.fillStyle = q; g.fillRect(0, 0, 1, 1); g.fillStyle = c; g.beginPath(); g.arc(x, y, R * 0.8, 0, 7); g.fill() }
  const noise = (seed: number, f: number) => { const q = rng(seed), v = Array.from({ length: 80 }, () => q()); return (x: number) => { let s = 0, m = 0.5, F = f; for (let o = 0; o < 5; o++) { const t = x * F + o * 7, i = Math.floor(t), k = t - i, u = k * k * (3 - 2 * k); s += m * (v[i % 80] * (1 - u) + v[(i + 1) % 80] * u); m *= 0.5; F *= 2 } return s } }
  const ridge = (y: number, amp: number, f: number, seed: number, st: [number, string][]) => {
    const n = noise(seed, f), top = (x: number) => y - amp * n(x)
    g.beginPath(); g.moveTo(0, 1); for (let x = 0; x <= 1.0001; x += 0.002) g.lineTo(x, top(x)); g.lineTo(1, 1); g.fillStyle = lg(y - amp, y + 0.12, st); g.fill(); return top
  }
  const mistTo = a.sky[a.sky.length - 1][1]
  if (a.peak) { // masyw z oświetloną i zacienioną stroną oraz śniegiem przy szczytach
    const q = rng(idx + 90)
    for (const [cx, top, w] of [[0.18, 0.43, 0.26], [0.86, 0.41, 0.3], [0.36, 0.36, 0.3], [0.66, 0.33, 0.34], [0.52, 0.29, 0.38]]) {
      const base = 0.6, jag = (s: number, k: number) => Array.from({ length: k + 1 }, (_, i): [number, number] => { const t = i / k; return [cx + s * w * t ** 1.12 + (q() - 0.5) * 0.016 * (i ? 1 : 0), top + (base - top) * t + (q() - 0.5) * 0.02 * (i && i < k ? 1 : 0)] })
      const L = jag(-1, 13), R = jag(1, 13), M = jag(0.12, 13), poly = (A: [number, number][], B: [number, number][]) => { g.beginPath(); A.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); [...B].reverse().forEach(v => g.lineTo(...v)); g.fill() }
      g.fillStyle = lg(top, base, [[0, a.far[1]], [1, mistTo]]); poly(L, M); g.fillStyle = lg(top, base, [[0, a.pine], [0.15, a.far[2]], [1, mistTo]]); g.globalAlpha = 0.85; poly(M, R); g.globalAlpha = 1
      g.fillStyle = 'rgba(255,255,255,.8)'; poly(L.slice(0, 4), M.slice(0, 3)); g.fillStyle = 'rgba(214,228,242,.6)'; poly(M.slice(0, 4), R.slice(0, 3))
    }
  }
  a.far.forEach((c, i) => ridge(0.52 + i * 0.045, 0.16 - i * 0.03, 2.2 + i * 1.3, idx * 13 + i * 31 + 1, [[0, c], [1, al(mistTo, 1)]]))
  // las na horyzoncie
  const pine = (x: number, y: number, h: number, c: string, snow = false) => {
    g.fillStyle = c; g.fillRect(x - h * 0.018, y - h * 0.12, h * 0.036, h * 0.13)
    const L = 9
    for (let i = 0; i < L; i++) { const t = i / L, yy = y - h * (0.08 + 0.92 * t), w = h * 0.22 * (1 - t) + h * 0.012, hh = h * 0.2 * (1 - t * 0.4), j = (r() - 0.5) * w * 0.3
      g.fillStyle = c; g.beginPath(); g.moveTo(x - w + j, yy); g.quadraticCurveTo(x - w * 0.35, yy - hh * 0.35, x, yy - hh); g.quadraticCurveTo(x + w * 0.35, yy - hh * 0.35, x + w + j, yy); g.quadraticCurveTo(x, yy - hh * 0.18, x - w + j, yy); g.fill()
      if (snow) { g.fillStyle = 'rgba(240,247,255,.86)'; g.beginPath(); g.moveTo(x - w * 0.9 + j, yy - hh * 0.03); g.quadraticCurveTo(x - w * 0.3, yy - hh * 0.4, x, yy - hh); g.quadraticCurveTo(x + w * 0.1, yy - hh * 0.4, x + w * 0.25, yy - hh * 0.22); g.quadraticCurveTo(x - w * 0.2, yy - hh * 0.2, x - w * 0.9 + j, yy - hh * 0.03); g.fill() } }
  }
  const round = (x: number, y: number, h: number, cs: string[]) => {
    g.fillStyle = a.pine; g.beginPath(); g.moveTo(x - h * 0.02, y); g.lineTo(x - h * 0.008, y - h * 0.6); g.lineTo(x + h * 0.008, y - h * 0.6); g.lineTo(x + h * 0.02, y); g.fill()
    for (let i = 0; i < 130; i++) { const t = r() * 6.28, q = Math.sqrt(r()); g.fillStyle = al(cs[Math.floor(r() * cs.length)], 0.75); g.beginPath(); g.ellipse(x + Math.cos(t) * q * h * 0.27, y - h * 0.66 + Math.sin(t) * q * h * 0.34, h * 0.035, h * 0.028, t, 0, 7); g.fill() }
  }
  const mid = a.far[2]
  for (let i = 0; i < 90; i++) { const x = i / 88 + (r() - 0.5) * 0.01, h = 0.03 + r() * 0.035; if (a.leaves && r() > 0.35) { g.fillStyle = al(a.leaves[Math.floor(r() * 4)], 0.9); g.beginPath(); g.ellipse(x, 0.612 - h * 0.4, h * 0.34, h * 0.5, 0, 0, 7); g.fill() } else pine(x, 0.625, h, mid) }
  if (a.mist) { g.fillStyle = lg(0.45, 0.7, [[0, al(mistTo, 0)], [0.6, al(mistTo, a.mist)], [1, al(mistTo, 0)]]); g.fillRect(0, 0.45, 1, 0.25) }
  if (a.lake) {
    g.fillStyle = lg(0.62, 1, [[0, mistTo], [0.18, a.lake], [1, al(a.pine, 1)]]); g.fillRect(0, 0.62, 1, 0.38)
    for (let i = 0; i < 150; i++) { const y = 0.625 + r() ** 1.6 * 0.33, x = a.sun && r() > 0.45 ? a.sun[0] + (r() - 0.5) * (0.05 + (y - 0.6) * 0.5) : r(), w = 0.01 + (y - 0.6) * 0.14 * r(); g.fillStyle = al(a.sun?.[3] ?? '#ffffff', 0.12 + r() * 0.25); g.beginPath(); g.ellipse(x, y, w, 0.0009 + (y - 0.6) * 0.004, 0, 0, 7); g.fill() }
    if (a.boat) { const x = 0.66, y = 0.7; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - 0.16); g.quadraticCurveTo(x + 0.06, y - 0.08, x + 0.055, y - 0.018); g.lineTo(x + 0.002, y - 0.018); g.fill(); g.fillStyle = '#e8eef2'; g.beginPath(); g.moveTo(x - 0.005, y - 0.145); g.quadraticCurveTo(x - 0.03, y - 0.06, x - 0.045, y - 0.018); g.lineTo(x - 0.005, y - 0.018); g.fill(); g.fillStyle = '#8b2f22'; g.beginPath(); g.moveTo(x - 0.055, y - 0.012); g.lineTo(x + 0.068, y - 0.012); g.quadraticCurveTo(x + 0.05, y + 0.012, x + 0.03, y + 0.012); g.lineTo(x - 0.035, y + 0.012); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(x, y + 0.04, 0.035, 0.03, 0, 0, 7); g.fill() }
    if (a.pier) { g.fillStyle = '#1d1a26'; g.beginPath(); g.moveTo(0.1, 0.9); g.lineTo(0.3, 0.9); g.lineTo(0.42, 0.7); g.lineTo(0.385, 0.7); g.fill(); g.strokeStyle = 'rgba(255,180,120,.35)'; g.lineWidth = 0.0018; for (let i = 1; i < 14; i++) { const t = 1 - (1 - i / 14) ** 1.6, y = 0.9 - 0.2 * t; g.beginPath(); g.moveTo(0.1 + 0.285 * t, y); g.lineTo(0.3 + 0.12 * t, y); g.stroke() } g.fillStyle = '#1d1a26'; for (const [x, y, h] of [[0.31, 0.89, 0.06], [0.355, 0.81, 0.045], [0.39, 0.75, 0.035], [0.2, 0.83, 0.04]]) g.fillRect(x, y - h * 0.4, 0.008, h) }
  } else {
    ridge(0.67, 0.05, 1.7, idx + 300, [[0, a.land], [1, a.land]])
    const n = noise(idx + 301, 1.4)
    if (a.snow) for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(120,150,195,.10)'; g.beginPath(); const y = 0.7 + r() * 0.3; g.ellipse(r(), y, 0.1 + r() * 0.2, 0.006 + r() * 0.012, 0, 0, 7); g.fill() }
    else for (let i = 0; i < 2600; i++) { const y = 0.655 + r() ** 0.8 * 0.35, h = 0.004 + (y - 0.62) * 0.07 * r(); g.strokeStyle = al(r() > 0.5 ? a.pine : '#ffe9a8', 0.1 + r() * 0.18); g.lineWidth = 0.0008 + (y - 0.62) * 0.002; const x = r() * 1.02 - 0.01; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * 0.6, x + (n(x) - 0.4) * h, y - h); g.stroke() }
  }
  if (a.cabin) { const x = 0.58, y = 0.735; g.fillStyle = '#4a2c20'; g.fillRect(x, y - 0.055, 0.13, 0.055); g.fillStyle = '#eef4fc'; g.beginPath(); g.moveTo(x - 0.02, y - 0.05); g.lineTo(x + 0.03, y - 0.115); g.lineTo(x + 0.105, y - 0.115); g.lineTo(x + 0.15, y - 0.05); g.fill(); for (const q of [0.018, 0.078]) { const G = g.createRadialGradient(x + q + 0.016, y - 0.03, 0, x + q + 0.016, y - 0.03, 0.07); G.addColorStop(0, 'rgba(255,196,92,.75)'); G.addColorStop(1, 'rgba(255,196,92,0)'); g.fillStyle = G; g.fillRect(x - 0.1, y - 0.12, 0.35, 0.2); g.fillStyle = '#ffd37a'; g.fillRect(x + q, y - 0.042, 0.03, 0.024) } }
  if (a.flowers) for (let i = 0; i < 1500; i++) { const t = r() ** 0.85, y = 0.672 + t * 0.328, x = r(), s = 0.0015 + t ** 1.6 * 0.011 * (0.6 + r() * 0.7), c = a.flowers[Math.floor(r() ** 1.5 * a.flowers.length)]; g.strokeStyle = al(a.pine, 0.5); g.lineWidth = s * 0.16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 0.3, y + s * 3); g.stroke(); for (let j = 0; j < 5; j++) { const q = j * 1.257 + i; g.fillStyle = al(c, 0.92); g.beginPath(); g.ellipse(x + Math.cos(q) * s * 0.55, y + Math.sin(q) * s * 0.42, s * 0.55, s * 0.4, q, 0, 7); g.fill() } g.fillStyle = al('#3a2a10', 0.55); g.beginPath(); g.arc(x, y, s * 0.2, 0, 7); g.fill() }
  // pierwszy plan po bokach
  const side = a.leaves ? (x: number, y: number, h: number) => round(x, y, h, a.leaves!) : a.blossom ? (x: number, y: number, h: number) => round(x, y, h, ['#ffffff', '#fbd7e3', '#f4b6cc', '#ffeef4']) : (x: number, y: number, h: number) => pine(x, y, h, a.pine, a.snow)
  for (const [x, y, h] of [[0.045, 0.82, 0.42], [0.13, 0.78, 0.3], [0.2, 0.755, 0.2], [0.955, 0.83, 0.38], [0.88, 0.775, 0.25], [0.265, 0.73, 0.13], [0.82, 0.74, 0.15]]) side(x + (r() - 0.5) * 0.03, y, h * (0.9 + r() * 0.25))
  if (a.rays && a.sun) { const [x, y, , c] = a.sun; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283 + 0.2, l = 0.09 + (i % 2) * 0.07; const q = g.createRadialGradient(x, y, 0, x, y, l); q.addColorStop(0, al(c, 0.5)); q.addColorStop(1, al(c, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(x + Math.cos(t + 1.57) * 0.003, y + Math.sin(t + 1.57) * 0.003); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.lineTo(x - Math.cos(t + 1.57) * 0.003, y - Math.sin(t + 1.57) * 0.003); g.fill() } g.globalCompositeOperation = 'source-over' }
  if (a.snow) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`; g.beginPath(); g.arc(r(), r(), 0.0008 + r() ** 3 * 0.0035, 0, 7); g.fill() }
  g.restore()
}
