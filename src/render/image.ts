import type { Mat, Placement } from '../types'
/** Macierz piksele→mm. Zdjęcie zawsze wypełnia ramkę: przesunięcie jest ułamkiem dostępnego zapasu, więc puste rogi są niemożliwe. */
export function placeMatrix(iw: number, ih: number, X: number, Y: number, W: number, H: number, p: Placement): { m: Mat; s: number; mx: number; my: number } {
  const t = p.rot * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), bw = W * Math.abs(c) + H * Math.abs(n), bh = W * Math.abs(n) + H * Math.abs(c)
  const s = Math.max(bw / iw, bh / ih) * Math.max(1, p.zoom), mx = (iw * s - bw) / 2, my = (ih * s - bh) / 2
  const ox = p.px * mx - iw * s / 2, oy = p.py * my - ih * s / 2, cx = X + W / 2, cy = Y + H / 2
  return { m: [c * s, n * s, -n * s, c * s, cx + c * ox - n * oy, cy + n * ox + c * oy], s, mx, my }
}
export const mul = (a: Mat, b: Mat): Mat => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]
export const rotAt = (deg: number, cx: number, cy: number): Mat => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy] }
