import type { DrawKind } from '../data/topics'
/** Rysunki liniowe motywów. Zwracają ścieżki M/L/C/Z w polu w×h, więc ta sama kreska trafia do podglądu, ilustracji i PDF. */
export interface Stroke { d: string; sw: number }
const n = (v: number) => +v.toFixed(2)
type Pt = [number, number]
const poly = (p: Pt[], close = false) => 'M' + p.map(q => `${n(q[0])} ${n(q[1])}`).join('L') + (close ? 'Z' : '')
/** Gładka krzywa przez punkty (Catmull–Rom → Bézier). */
const smooth = (p: Pt[]) => { let d = `M${n(p[0][0])} ${n(p[0][1])}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c; d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}` } return d }
const ell = (x: number, y: number, rx: number, ry = rx) => { const k = 0.5523, X = rx * k, Y = ry * k; return `M${n(x)} ${n(y - ry)}C${n(x + X)} ${n(y - ry)} ${n(x + rx)} ${n(y - Y)} ${n(x + rx)} ${n(y)}C${n(x + rx)} ${n(y + Y)} ${n(x + X)} ${n(y + ry)} ${n(x)} ${n(y + ry)}C${n(x - X)} ${n(y + ry)} ${n(x - rx)} ${n(y + Y)} ${n(x - rx)} ${n(y)}C${n(x - rx)} ${n(y - Y)} ${n(x - X)} ${n(y - ry)} ${n(x)} ${n(y - ry)}Z` }
const arc = (x: number, y: number, r: number, a: number, b: number, k = 24) => smooth(Array.from({ length: k + 1 }, (_, i): Pt => { const t = a + (b - a) * i / k; return [x + r * Math.cos(t), y + r * Math.sin(t)] }))
const box = (x: number, y: number, w: number, h: number) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true)
const line = (a: number, b: number, c: number, d: number) => `M${n(a)} ${n(b)}L${n(c)} ${n(d)}`
export const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const gear = (x: number, y: number, r: number, t: number, rot = 0) => { const p: Pt[] = [], at = (R: number, a: number) => p.push([x + R * Math.cos(a), y + R * Math.sin(a)]); for (let i = 0; i < t; i++) { const a = rot + i / t * 2 * Math.PI, s = 2 * Math.PI / t; at(r * 0.84, a); at(r * 0.84, a + s * 0.28); at(r, a + s * 0.38); at(r, a + s * 0.72); at(r * 0.84, a + s * 0.82) } return poly(p, true) }

export function drawing(kind: DrawKind, w: number, h: number, seed = 1): Stroke[] {
  const r = rng(seed * 131 + 7), u = Math.min(w, h) / 100, out: Stroke[] = [], add = (d: string, sw = 0.6) => out.push({ d, sw: sw * u }), S = Array.from.bind(Array) as typeof Array.from
  const grid = (s: number, sw = 0.12) => { let d = ''; for (let x = 0; x <= w; x += s) d += line(x, 0, x, h); for (let y = 0; y <= h; y += s) d += line(0, y, w, y); add(d, sw) }
  const wave = (y: number, a: number, l: number, ph: number) => smooth(S({ length: Math.ceil(w / l * 4) + 3 }, (_, i): Pt => [(i - 1) * l / 4, y + a * Math.sin(i * Math.PI / 2 + ph)]))
  switch (kind) {
    case 'ecg': case 'sleep': {
      grid(5 * u, 0.1); const rows = Math.max(2, Math.round(h / (38 * u)))
      for (let k = 0; k < rows; k++) {
        const y = h * (k + 0.55) / rows, L = 52 * u, x0 = -r() * L, p: string[] = []
        if (kind === 'sleep' && k % 2) { add(wave(y, 7 * u, 44 * u, k), 0.9); continue }
        for (let x = x0; x < w + L; x += L) p.push(...([[0, 0], [12, 0], [15, -4], [18, 0], [22, 0], [24, 4], [27, -26], [30, 14], [32.5, 0], [38, 0], [42, -7], [46, 0]] as Pt[]).map(q => `${n(x + q[0] * u)} ${n(y + q[1] * u * 0.62)}`))
        add('M' + p.join('L'), k ? 0.8 : 1.3)
      } break
    }
    case 'molecule': {
      const s = 13 * u, H = s * Math.sqrt(3); let d = '', e = ''
      for (let i = -1; i * s * 1.5 < w + s; i++) for (let j = -1; j * H < h + H; j++) { if (r() > 0.52) continue; const x = i * s * 1.5, y = j * H + (i & 1 ? H / 2 : 0); d += poly(S({ length: 6 }, (_, k): Pt => [x + s * Math.cos(k * Math.PI / 3), y + s * Math.sin(k * Math.PI / 3)]), true); if (r() > 0.5) d += poly(S({ length: 6 }, (_, k): Pt => [x + s * 0.78 * Math.cos(k * Math.PI / 3), y + s * 0.78 * Math.sin(k * Math.PI / 3)]).slice(0, 3)); const k = Math.floor(r() * 6); e += ell(x + s * Math.cos(k * Math.PI / 3), y + s * Math.sin(k * Math.PI / 3), 2 * u) }
      add(d, 0.6); add(e, 1.2); break
    }
    case 'gears': {
      const G: [number, number, number, number][] = [[0.2, 0.3, 27, 20], [0.2 + 47.5 * u / w, 0.3 + 10 * u / h, 21, 16], [0.84, 0.72, 36, 26], [0.1, 0.9, 20, 15]]
      G.forEach(([x, y, R, t], i) => { const X = x * w, Y = y * h, q = R * u; add(gear(X, Y, q, t, i * 0.09), 0.8); add(ell(X, Y, q * 0.62) + ell(X, Y, q * 0.2), 0.5); let d = ''; for (let k = 0; k < 6; k++) d += ell(X + q * 0.41 * Math.cos(k * 1.047), Y + q * 0.41 * Math.sin(k * 1.047), q * 0.11); add(d, 0.4); add(line(X - q * 1.15, Y, X + q * 1.15, Y) + line(X, Y - q * 1.15, X, Y + q * 1.15), 0.18) })
      add(line(0.52 * w, 0.93 * h, 0.66 * w, 0.93 * h) + line(0.52 * w, 0.9 * h, 0.52 * w, 0.96 * h) + line(0.66 * w, 0.9 * h, 0.66 * w, 0.96 * h), 0.3); break
    }
    case 'facets': {
      for (const [cx, cy, R] of [[0.2, 0.32, 62], [0.82, 0.68, 74], [0.62, 0.1, 34]]) { const X = cx * w, Y = cy * h, k = 11, A = S({ length: k }, (_, i) => (i + r() * 0.6) / k * 6.283), a = A.map((t): Pt => { const q = R * u * (0.3 + r() * 0.14); return [X + q * Math.cos(t), Y + q * Math.sin(t)] }), b = A.map((t): Pt => { const q = R * u * (0.75 + r() * 0.3); return [X + q * Math.cos(t + 0.15), Y + q * Math.sin(t + 0.15)] }); let d = poly(a, true) + poly(b, true); a.forEach((p, i) => { d += line(X, Y, ...p) + line(...p, ...b[i]) + line(...a[(i + 1) % k], ...b[i]) }); add(d, 0.45) } break
    }
    case 'grain': {
      const N = Math.round(h / (4.6 * u)), kn: Pt[] = [[w * 0.27, h * 0.36], [w * 0.76, h * 0.7]]
      for (let i = 0; i <= N; i++) { const y = h * i / N, p: Pt[] = []; for (let x = -w * 0.02; x <= w * 1.03; x += w / 34) { let Y = y + 1.8 * u * Math.sin(x / w * 7 + i * 0.35); for (const [kx, ky] of kn) { const dx = (x - kx) / (24 * u), dy = y - ky; Y += (dy >= 0 ? 1 : -1) * 13 * u * Math.exp(-dx * dx - (dy / (26 * u)) ** 2) } p.push([x, Y]) } add(smooth(p), i % 4 ? 0.35 : 0.7) }
      kn.forEach(([x, y]) => { let d = ''; for (let k = 1; k < 5; k++) d += ell(x, y, 3.6 * k * u, 2.1 * k * u); add(d, 0.5) }); break
    }
    case 'weld': {
      for (const [cx, cy, R] of [[0.24, 0.62, 58], [0.8, 0.26, 40]]) { const X = cx * w, Y = cy * h; for (let i = 0; i < 46; i++) { const a = r() * 6.283, q = R * u * (0.25 + r() * 0.75), s = q * (0.55 + r() * 0.25); add(smooth([[X + s * Math.cos(a), Y + s * Math.sin(a)], [X + (s + q) / 2 * Math.cos(a), Y + (s + q) / 2 * Math.sin(a) + 1.2 * u], [X + q * Math.cos(a), Y + q * Math.sin(a) + 4 * u]]), 0.3 + r() * 0.7) } add(ell(X, Y, 5 * u) + ell(X, Y, 9 * u), 0.7) }
      let d = ''; for (let x = 0; x < w; x += 5 * u) d += arc(x, h * 0.9, 4.5 * u, -1.35, 1.35, 6); add(d, 0.7); break
    }
    case 'guilloche': {
      const ros = (X: number, Y: number, R: number, k: number, b: number) => smooth(S({ length: 181 }, (_, i): Pt => { const t = i / 180 * 6.2832, q = R * (0.72 + 0.28 * Math.sin(k * t + b)); return [X + q * Math.cos(t), Y + q * Math.sin(t)] }))
      for (const [x, y, R, k] of [[0.18, 0.34, 34, 9], [0.84, 0.66, 44, 12]]) for (let b = 0; b < 8; b++) add(ros(x * w, y * h, R * u * (1 - b * 0.035), k, b * 0.78), 0.28)
      for (let b = 0; b < 9; b++) add(wave(h * 0.93 + Math.sin(b) * u, (3 + b * 0.5) * u, 26 * u, b * 0.35), 0.24); break
    }
    case 'skyline': {
      let x = -2 * u, d = '', win = ''; const base = h * 0.95
      while (x < w) { const W = (12 + r() * 12) * u, H = (22 + r() * 34) * u, tall = Math.abs(x + W / 2 - w / 2) < 16 * u; if (tall) { x = w / 2 + 25 * u; continue } const roof = r(); d += roof > 0.55 ? poly([[x, base], [x, base - H], [x + W / 2, base - H - 8 * u], [x + W, base - H], [x + W, base]]) : roof > 0.25 ? poly([[x, base], [x, base - H], [x + W * 0.25, base - H], [x + W * 0.25, base - H - 5 * u], [x + W * 0.75, base - H - 5 * u], [x + W * 0.75, base - H], [x + W, base - H], [x + W, base]]) : poly([[x, base], [x, base - H], [x + W, base - H], [x + W, base]]); for (let a = x + 3 * u; a < x + W - 4 * u; a += 5 * u) for (let b = base - H + 4 * u; b < base - 7 * u; b += 7 * u) win += box(a, b, 2.4 * u, 3.6 * u); x += W + 0.6 * u }
      const c = w / 2; add(d, 0.55); add(win, 0.28); add(line(0, base, w, base), 0.8)
      add(poly([[c - 23 * u, base], [c - 23 * u, base - 34 * u], [c + 23 * u, base - 34 * u], [c + 23 * u, base]]) + poly([[c - 8 * u, base - 34 * u], [c - 8 * u, base - 66 * u], [c - 5 * u, base - 72 * u], [c, base - 90 * u], [c + 5 * u, base - 72 * u], [c + 8 * u, base - 66 * u], [c + 8 * u, base - 34 * u]]) + ell(c, base - 57 * u, 4.4 * u) + poly([[c, base - 60 * u], [c, base - 57 * u], [c + 2.4 * u, base - 56 * u]]) + line(c, base - 90 * u, c, base - 98 * u) + poly([[c, base - 98 * u], [c + 7 * u, base - 96 * u], [c, base - 94 * u]]), 0.75)
      let q = ''; for (let i = -2; i <= 2; i++) if (i) q += poly([[c + i * 8 * u - 2 * u, base - 14 * u], [c + i * 8 * u - 2 * u, base - 24 * u], [c + i * 8 * u, base - 27 * u], [c + i * 8 * u + 2 * u, base - 24 * u], [c + i * 8 * u + 2 * u, base - 14 * u]], true); q += poly([[c - 3.5 * u, base], [c - 3.5 * u, base - 14 * u], [c, base - 18 * u], [c + 3.5 * u, base - 14 * u], [c + 3.5 * u, base]]); add(q, 0.4); break
    }
    case 'columns': {
      const c = w / 2, base = h * 0.94, W = Math.min(w * 0.47, 78 * u), H = Math.min(h * 0.52, 56 * u), t = base - H
      add(poly([[c - W, t], [c, t - 24 * u], [c + W, t]], true) + poly([[c - W * 0.8, t - 2.6 * u], [c, t - 20 * u], [c + W * 0.8, t - 2.6 * u]], true) + box(c - W, t, 2 * W, 6 * u), 0.7); let d = '', e = ''
      for (let i = 0; i < 6; i++) { const x = c - W * 0.88 + i * W * 1.76 / 5, a = 4.6 * u; d += box(x - a * 1.35, t + 6 * u, a * 2.7, 2.4 * u) + box(x - a * 1.35, base - 7 * u, a * 2.7, 2.4 * u) + line(x - a, t + 8.4 * u, x - a, base - 7 * u) + line(x + a, t + 8.4 * u, x + a, base - 7 * u); for (const k of [-0.5, 0, 0.5]) e += line(x + a * k, t + 9 * u, x + a * k, base - 7.5 * u) }
      add(d, 0.6); add(e, 0.25); add(box(c - W * 1.02, base - 4.600 * u, W * 2.04, 2.3 * u) + box(c - W * 1.07, base - 2.3 * u, W * 2.14, 2.3 * u), 0.6)
      add(arc(c, t - 8.5 * u, 5 * u, 0, 6.283), 0.4); break
    }
    case 'bars': {
      grid(12 * u, 0.12); const N = 9, bw = w / N; let d = ''; const p: Pt[] = []
      for (let i = 0; i < N; i++) { const H = h * (0.18 + 0.5 * i / N + r() * 0.16); d += box(i * bw + bw * 0.2, h - H, bw * 0.6, H); p.push([i * bw + bw / 2, h - H - 9 * u - r() * 6 * u]) }
      add(d, 0.6); add(poly(p), 1); add(p.map(q => ell(...q, 1.9 * u)).join(''), 0.9); const X = w * 0.17, Y = h * 0.24, R = 17 * u; add(ell(X, Y, R) + line(X, Y, X, Y - R) + line(X, Y, X + R * 0.95, Y + R * 0.31) + line(X, Y, X - R * 0.81, Y + R * 0.59), 0.7); break
    }
    case 'pitch': {
      const m = 5 * u, W = w - 2 * m, H = h - 2 * m, cx = w / 2, cy = h / 2, R = Math.min(W, H) * 0.17
      add(box(m, m, W, H) + (W > H ? line(cx, m, cx, h - m) : line(m, cy, w - m, cy)) + ell(cx, cy, R), 0.9); add(ell(cx, cy, 0.9 * u), 1.4)
      if (W > H) for (const s of [0, 1]) { const x = s ? w - m : m, k = s ? -1 : 1, a = W * 0.15, b = H * 0.56, a2 = W * 0.055, b2 = H * 0.27; add(poly([[x, cy - b / 2], [x + k * a, cy - b / 2], [x + k * a, cy + b / 2], [x, cy + b / 2]]) + poly([[x, cy - b2 / 2], [x + k * a2, cy - b2 / 2], [x + k * a2, cy + b2 / 2], [x, cy + b2 / 2]]) + arc(x + k * W * 0.105, cy, R, s ? Math.PI - 1.05 : -1.05, s ? Math.PI + 1.05 : 1.05).replace(/^/, ''), 0.9) }
      else for (const s of [0, 1]) { const y = s ? h - m : m, k = s ? -1 : 1, a = H * 0.15, b = W * 0.56, a2 = H * 0.055, b2 = W * 0.27; add(poly([[cx - b / 2, y], [cx - b / 2, y + k * a], [cx + b / 2, y + k * a], [cx + b / 2, y]]) + poly([[cx - b2 / 2, y], [cx - b2 / 2, y + k * a2], [cx + b2 / 2, y + k * a2], [cx + b2 / 2, y]]), 0.9) }
      let c = ''; for (const [x, y, a] of [[m, m, 0], [w - m, m, 1], [w - m, h - m, 2], [m, h - m, 3]]) c += arc(x, y, 4 * u, a * Math.PI / 2, (a + 1) * Math.PI / 2, 6); add(c, 0.8)
      let q = ''; for (let i = 1; i < 10; i++) q += line(m + W * i / 10, m, m + W * i / 10, h - m); add(q, 0.12); break
    }
    case 'court': {
      const m = 5 * u, cy = h / 2, W = w - 2 * m; let f = ''; for (let y = m; y < h - m; y += 4.500 * u) f += line(m, y, w - m, y); add(f, 0.1)
      add(box(m, m, W, h - 2 * m) + line(w / 2, m, w / 2, h - m) + ell(w / 2, cy, 13 * u) + ell(w / 2, cy, 4.500 * u), 0.9)
      for (const s of [0, 1]) { const x = s ? w - m : m, k = s ? -1 : 1, X = (d: number) => x + k * d; add(poly([[x, cy - 12 * u], [X(W * 0.2), cy - 12 * u], [X(W * 0.2), cy + 12 * u], [x, cy + 12 * u]]) + ell(X(W * 0.2), cy, 12 * u), 0.8); add(arc(X(8 * u), cy, Math.min(h * 0.4, W * 0.3), s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2), 0.9); add(ell(X(8 * u), cy, 3 * u) + line(X(4.500 * u), cy - 5 * u, X(4.500 * u), cy + 5 * u), 0.9) } break
    }
    case 'net': {
      const t = h * 0.3, b = h * 0.62; let d = ''; for (let x = -2 * u; x < w + 6 * u; x += 5.500 * u) d += line(x, t, x, b); for (let y = t; y <= b + 0.1; y += (b - t) / 7) d += line(0, y, w, y); add(d, 0.3); add(box(-u, t - 2.500 * u, w + 2 * u, 4 * u) + line(0, b, w, b), 0.8)
      for (const [x0, x1, H] of [[0.06, 0.62, 0.05], [0.95, 0.4, 0.1]]) { const p = S({ length: 13 }, (_, i): Pt => { const s = i / 12; return [w * (x0 + (x1 - x0) * s), h * 0.9 - (h * 0.9 - h * H) * 4 * s * (1 - s) * 0.98] }); add(S({ length: 6 }, (_, i) => poly([p[i * 2], p[i * 2 + 1]])).join(''), 0.7) }
      add(line(0, h * 0.94, w, h * 0.94), 0.9); break
    }
    case 'tennis': {
      const m = 6 * u, W = w - 2 * m, H = h - 2 * m, i = H * 0.13; add(box(m, m, W, H) + line(m, m + i, w - m, m + i) + line(m, h - m - i, w - m, h - m - i) + box(m + W * 0.23, m + i, W * 0.54, H - 2 * i) + line(m + W * 0.23, h / 2, w - m - W * 0.23, h / 2) + line(m, h / 2, m + 3 * u, h / 2) + line(w - m, h / 2, w - m - 3 * u, h / 2), 0.9); add(line(w / 2, m - 4 * u, w / 2, h - m + 4 * u), 1.6); break
    }
    case 'lanes': for (let i = 0; i < 9; i++) { const k = i * 7 * u, R = h * 0.36 - 0 + k, a = w * 0.26; const pts: Pt[] = []; for (let t = 0; t <= 24; t++) { const g = Math.PI / 2 + Math.PI * t / 24; pts.push([a + R * Math.cos(g), h * 0.55 + R * Math.sin(g)]) } add(line(w * 1.02, h * 0.55 + R, a, h * 0.55 + R) + smooth(pts) + line(a, h * 0.55 - R, w * 1.02, h * 0.55 - R), i % 8 ? 0.55 : 1.1) } break
    case 'water': { const N = Math.round(h / (7 * u)); for (let i = 0; i < N; i++) { const t = i / N; add(wave(h * (t + 0.5 / N), (1.4 + t * 2.6) * u, (22 + t * 22) * u, i * 1.3), 0.35 + t * 0.5) } break }
    case 'road': {
      const hz = h * 0.2, L: Pt[] = [], R: Pt[] = [], M: Pt[] = []; for (let i = 0; i <= 20; i++) { const t = i / 20, y = hz + (h - hz) * t * t, c = w * (0.58 + 0.2 * Math.sin(t * 4.2) * (1 - t) - 0.1 * t), q = w * (0.008 + 0.3 * t * t); L.push([c - q, y]); R.push([c + q, y]); M.push([c, y]) }
      add(smooth(L) + smooth(R), 1); for (let i = 3; i < 20; i += 2) add(poly([M[i], M[i + 1]]), 0.4 + i * 0.09)
      const hill = (y: number, a: number, f: number, p: number) => smooth(S({ length: 26 }, (_, i): Pt => [w * (i - 1) / 23, y - a * (0.5 + 0.5 * Math.sin(i * f + p))])); add(hill(hz + u, 13 * u, 0.6, 1), 0.6); add(hill(hz - 3 * u, 17 * u, 0.42, 3), 0.4); add(line(0, hz + u, w, hz + u), 0.4); break
    }
    case 'plates': for (const [x, y, R] of [[0.2, 0.35, 32], [0.82, 0.68, 42], [0.55, 0.08, 20]]) { const X = x * w, Y = y * h, q = R * u; add(ell(X, Y, q) + ell(X, Y, q * 0.16), 1); add(ell(X, Y, q * 0.86) + ell(X, Y, q * 0.4), 0.45); for (let k = 0; k < 3; k++) add(arc(X, Y, q * 0.63, k * 2.094 + 0.35, k * 2.094 + 1.6, 10), 2.600) } add(line(0, h * 0.35, w * 0.14, h * 0.35) + line(w * 0.9, h * 0.68, w, h * 0.68), 2.2); break
    case 'chalk': {
      const X = w * 0.17, Y = h * 0.36; add(poly([[X - 16 * u, Y + 14 * u], [X + 20 * u, Y + 14 * u], [X - 16 * u, Y - 14 * u]], true) + poly([[X - 16 * u, Y + 10 * u], [X - 12 * u, Y + 10 * u], [X - 12 * u, Y + 14 * u]]), 0.8); add(ell(w * 0.83, h * 0.3, 16 * u) + line(w * 0.83, h * 0.3, w * 0.83 + 16 * u, h * 0.3) + ell(w * 0.83, h * 0.3, 0.8 * u), 0.8)
      const a: Pt = [w * 0.74, h * 0.85]; add(line(a[0] - 26 * u, a[1], a[0] + 26 * u, a[1]) + line(a[0], a[1] - 25 * u, a[0], a[1] + 10 * u), 0.6); add(smooth(S({ length: 15 }, (_, i): Pt => { const x = (i - 7) / 7; return [a[0] + x * 21 * u, a[1] - 22 * u * x * x + 5 * u] })), 0.9)
      const c: Pt = [w * 0.2, h * 0.82], s = 13 * u, k = 5 * u; add(box(c[0] - s, c[1] - s * 0.6, s * 1.6, s * 1.6) + box(c[0] - s + k, c[1] - s * 0.6 - k, s * 1.6, s * 1.6) + [[0, 0], [1, 0], [0, 1], [1, 1]].map(q => line(c[0] - s + q[0] * s * 1.6, c[1] - s * 0.6 + q[1] * s * 1.6, c[0] - s + k + q[0] * s * 1.6, c[1] - s * 0.6 - k + q[1] * s * 1.6)).join(''), 0.7)
      add(wave(h * 0.58, 4 * u, 30 * u, 0), 0.4); break
    }
    case 'blocks': { for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = (4 + r() * 6) * u, t = i % 4, a = r() * 6; add(t === 0 ? ell(x, y, s) : t === 1 ? poly([0, 1, 2, 3].map((k): Pt => [x + s * 1.2 * Math.cos(a + k * 1.571), y + s * 1.2 * Math.sin(a + k * 1.571)]), true) : t === 2 ? poly([0, 1, 2].map((k): Pt => [x + s * 1.3 * Math.cos(a + k * 2.094), y + s * 1.3 * Math.sin(a + k * 2.094)]), true) : poly(S({ length: 10 }, (_, k): Pt => { const q = k % 2 ? s * 0.55 : s * 1.3; return [x + q * Math.cos(a + k * 0.628), y + q * Math.sin(a + k * 0.628)] }), true), 1) } break }
    case 'flames': { const F = (x: number, s: number, sw: number) => { const b = h * 1.02, X = (v: number) => n(x + v * s), Y = (v: number) => n(b - v * s); add(`M${X(-10)} ${Y(0)}C${X(-22)} ${Y(14)} ${X(-15)} ${Y(26)} ${X(-7)} ${Y(33)}C${X(-7)} ${Y(27)} ${X(-5)} ${Y(24)} ${X(-3)} ${Y(23)}C${X(-5)} ${Y(38)} ${X(3)} ${Y(48)} ${X(9)} ${Y(56)}C${X(8)} ${Y(44)} ${X(14)} ${Y(38)} ${X(17)} ${Y(28)}C${X(21)} ${Y(16)} ${X(17)} ${Y(6)} ${X(10)} ${Y(0)}`, sw); add(`M${X(-4)} ${Y(0)}C${X(-10)} ${Y(9)} ${X(-3)} ${Y(17)} ${X(2)} ${Y(27)}C${X(4)} ${Y(18)} ${X(11)} ${Y(13)} ${X(6)} ${Y(0)}`, sw * 0.7) }; for (let i = 0; i < 9; i++) F(w * (i + 0.2 + r() * 0.5) / 9, u * (0.7 + ((i * 5) % 4) * 0.28), 0.8); let d = ''; for (let i = 0; i < 40; i++) d += ell(r() * w, r() * h * 0.6, (0.4 + r()) * u); add(d, 0.4); break }
    case 'chevrons': { const s = 15 * u; let d = ''; for (const Y of [h * 0.1, h * 0.86]) { d += line(0, Y, w, Y) + line(0, Y + 8 * u, w, Y + 8 * u); for (let x = -s; x < w + s; x += s * 0.8) d += line(x, Y + 8 * u, x + 8 * u, Y) } add(d, 0.7); for (const [x, y, k] of [[0.16, 0.5, 1], [0.86, 0.48, 1.25]]) { const X = x * w, Y = y * h, q = 20 * u * k; for (const m of [1, 0.84]) add(`M${n(X)} ${n(Y - q * m)}C${n(X + q * 0.4 * m)} ${n(Y - q * 0.75 * m)} ${n(X + q * 0.7 * m)} ${n(Y - q * 0.72 * m)} ${n(X + q * 0.85 * m)} ${n(Y - q * 0.72 * m)}C${n(X + q * 0.9 * m)} ${n(Y + q * 0.35 * m)} ${n(X + q * 0.45 * m)} ${n(Y + q * 0.8 * m)} ${n(X)} ${n(Y + q * 1.1 * m)}C${n(X - q * 0.45 * m)} ${n(Y + q * 0.8 * m)} ${n(X - q * 0.9 * m)} ${n(Y + q * 0.35 * m)} ${n(X - q * 0.85 * m)} ${n(Y - q * 0.72 * m)}C${n(X - q * 0.7 * m)} ${n(Y - q * 0.72 * m)} ${n(X - q * 0.4 * m)} ${n(Y - q * 0.75 * m)} ${n(X)} ${n(Y - q * m)}Z`, m === 1 ? 1 : 0.4); add(poly(S({ length: 16 }, (_, i): Pt => { const g = (i % 2 ? 0.2 : 0.46) * q; return [X + g * Math.sin(i * 0.3927), Y - g * Math.cos(i * 0.3927)] }), true), 0.7) } break }
    case 'contour': for (const [cx, cy, R] of [[0.24, 0.34, 60], [0.82, 0.74, 70]]) for (let k = 1; k <= 9; k++) add(smooth(S({ length: 33 }, (_, i): Pt => { const a = i / 32 * 6.2832, q = R * u * k / 9 * (1 + 0.16 * Math.sin(3 * a + cx * 9) + 0.09 * Math.sin(5 * a + k * 0.25)); return [cx * w + q * 1.25 * Math.cos(a), cy * h + q * Math.sin(a)] })), k % 3 ? 0.35 : 0.8); break
    case 'circuit': { let e = ''; const g = 7 * u; for (let i = 0; i < 34; i++) { let x = Math.round(r() * w / g) * g, y = Math.round(r() * h / g) * g; const p: Pt[] = [[x, y]]; let dir = Math.floor(r() * 4) * 2; for (let k = 0; k < 3; k++) { const L = (1 + Math.floor(r() * 4)) * g; const a = dir * Math.PI / 4; x += Math.round(Math.cos(a)) * L; y += Math.round(Math.sin(a)) * L; p.push([x, y]); dir += r() > 0.5 ? 1 : -1 } add(poly(p), 0.6); e += ell(...p[0], 1.5 * u) + ell(x, y, 1.5 * u) } add(e, 0.7); const X = w * 0.82, Y = h * 0.3, q = 13 * u; let d = box(X - q, Y - q, 2 * q, 2 * q) + box(X - q * 0.6, Y - q * 0.6, q * 1.2, q * 1.2); for (let i = -3; i <= 3; i++) d += line(X + i * q * 0.27, Y - q, X + i * q * 0.27, Y - q * 1.35) + line(X + i * q * 0.27, Y + q, X + i * q * 0.27, Y + q * 1.35) + line(X - q, Y + i * q * 0.27, X - q * 1.35, Y + i * q * 0.27) + line(X + q, Y + i * q * 0.27, X + q * 1.35, Y + i * q * 0.27); add(d, 0.7); break }
    case 'staff': { const f = (x: number, k: number) => h * (0.3 + k * 0.42) + 11 * u * Math.sin(x / w * 5.4 + k * 1.7); for (let k = 0; k < 2; k++) { for (let l = 0; l < 5; l++) add(smooth(S({ length: 22 }, (_, i): Pt => { const x = w * (i - 1) / 19; return [x, f(x, k) + l * 4 * u] })), 0.35); for (let i = 0; i < 9; i++) { const x = w * (0.08 + i * 0.105), y = f(x, k) + (r() * 14 + 1) * u, up = y > f(x, k) + 8 * u ? -1 : 1, s = 2.3 * u; add(ell(x, y, s * 1.25, s * 0.9) + ell(x, y, s * 0.6, s * 0.4), 1.1); add(line(x - up * s * 1.2, y, x - up * s * 1.2, y + up * 14 * u) + (i % 3 ? '' : `M${n(x - up * s * 1.2)} ${n(y + up * 14 * u)}C${n(x - up * s * 1.2 + 4 * u)} ${n(y + up * 11 * u)} ${n(x - up * s * 1.2 + 6 * u)} ${n(y + up * 8 * u)} ${n(x - up * s * 1.2 + 4 * u)} ${n(y + up * 5 * u)}`), 0.7) } } break }
    case 'bricks': { const b = 21 * u, c = 9 * u; let d = ''; for (let j = 0; j * c < h; j++) for (let i = -1; i * b < w; i++) if (r() > 0.32) d += box(i * b + (j % 2 ? b / 2 : 0) + 0.7 * u, j * c + 0.7 * u, b - 1.4 * u, c - 1.4 * u); add(d, 0.45); break }
    case 'lens': for (const [x, y, R] of [[0.2, 0.36, 36], [0.83, 0.7, 48]]) { const X = x * w, Y = y * h, q = R * u; add(ell(X, Y, q) + ell(X, Y, q * 0.9), 0.9); add(ell(X, Y, q * 0.72), 0.5); let d = ''; for (let k = 0; k < 7; k++) { const a = k * 0.8976, b = a + 1.9; d += line(X + q * 0.72 * Math.cos(a), Y + q * 0.72 * Math.sin(a), X + q * 0.3 * Math.cos(b), Y + q * 0.3 * Math.sin(b)) } add(d + poly(S({ length: 7 }, (_, k): Pt => [X + q * 0.3 * Math.cos(k * 0.8976 + 1.9), Y + q * 0.3 * Math.sin(k * 0.8976 + 1.9)]), true), 0.6); let t = ''; for (let k = 0; k < 48; k++) { const a = k * 0.1309; t += line(X + q * 0.93 * Math.cos(a), Y + q * 0.93 * Math.sin(a), X + q * 0.98 * Math.cos(a), Y + q * 0.98 * Math.sin(a)) } add(t, 0.35) } add(poly([[w * 0.45, h * 0.1], [w * 0.42, h * 0.1], [w * 0.42, h * 0.1 + w * 0.03]]) + poly([[w * 0.55, h * 0.9], [w * 0.58, h * 0.9], [w * 0.58, h * 0.9 - w * 0.03]]), 0.9); break
    case 'steam': { const s = 13 * u; let d = ''; for (let x = 0; x < w + s; x += s) for (const y of [h - s, h - 2 * s]) if ((Math.round(x / s) + Math.round((h - y) / s)) % 2) d += box(x, y, s, s) + line(x, y + s, x + s, y) + line(x, y + s / 2, x + s / 2, y) + line(x + s / 2, y + s, x + s, y + s / 2); add(d, 0.4); for (let i = 0; i < 9; i++) { const x = w * (i + 0.5) / 9 + (r() - 0.5) * 8 * u, H = (26 + r() * 26) * u, b = h - 2 * s - 6 * u; add(smooth(S({ length: 9 }, (_, k): Pt => [x + (3 + k * 0.7) * u * Math.sin(k * 1.35 + i), b - H * k / 8])), 0.8) } break }
    case 'strands': for (let i = 0; i < 22; i++) add(smooth(S({ length: 9 }, (_, k): Pt => { const t = k / 8; return [w * (-0.05 + 1.1 * t), h * (0.16 + 0.6 * t) + i * 2.3 * u + Math.sin(t * 6.2 + i * 0.07) * (13 + i * 0.5) * u] })), i % 5 ? 0.35 : 0.9); break
    case 'leaves': for (const [x0, y0, a0, L] of [[0.02, 0.98, -1.05, 92], [0.98, 0.98, -2.1, 92], [0.5, 1.04, -1.57, 60]]) { const st: Pt[] = []; let x = x0 * w, y = y0 * h, a = a0; const N = 11; for (let i = 0; i <= N; i++) { st.push([x, y]); x += Math.cos(a) * L * u / N; y += Math.sin(a) * L * u / N; a += (a0 < -1.57 ? 1 : -1) * 0.045 } add(smooth(st), 0.9); for (let i = 2; i <= N; i++) for (const s of [-1, 1]) { const [px, py] = st[i], b = a0 + s * 0.85, l = (17 - i * 0.8) * u, ex = px + Math.cos(b) * l, ey = py + Math.sin(b) * l, nx = -Math.sin(b) * l * 0.3, ny = Math.cos(b) * l * 0.3, mx = (px + ex) / 2, my = (py + ey) / 2; add(`M${n(px)} ${n(py)}C${n(mx + nx)} ${n(my + ny)} ${n(mx + nx)} ${n(my + ny)} ${n(ex)} ${n(ey)}C${n(mx - nx)} ${n(my - ny)} ${n(mx - nx)} ${n(my - ny)} ${n(px)} ${n(py)}Z` + line(px, py, px + (ex - px) * 0.75, py + (ey - py) * 0.75), 0.55) } } break
  }
  return out
}
