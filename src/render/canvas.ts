import type { Prim } from '../types'
import { shape, upem } from './text'
export type Bitmap = CanvasImageSource
type C2D = CanvasRenderingContext2D
const px = (h: string, a: number) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`
/** Zdjęcie z nakładkami (przyciemnienie pod napisem, panel) – bez przycięcia do kształtu. */
export function drawImagePrim(ctx: C2D, p: Prim & { t: 'img' }, bmp: Bitmap | undefined) {
  if (bmp) { ctx.save(); ctx.transform(...p.im); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bmp, 0, 0, p.iw, p.ih); ctx.restore() }
  for (const o of p.over) {
    if (o.k === 'fill') { ctx.fillStyle = px(o.color, o.op); ctx.fill(new Path2D(o.d)) }
    else if (o.k === 'line') { ctx.save(); if (o.m) ctx.transform(...o.m); ctx.strokeStyle = px(o.color, o.op); ctx.lineWidth = o.sw; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(new Path2D(o.d)); ctx.restore() }
    else { const g = ctx.createLinearGradient(o.x1, o.y1, o.x2, o.y2); for (const s of o.stops) g.addColorStop(s[0], px(s[1], s[2])); ctx.fillStyle = g; ctx.fillRect(p.x, p.y, p.w, p.h) }
  }
}
export function drawPrims(ctx: C2D, prims: Prim[], bmp: (id: string) => Bitmap | undefined) {
  for (const p of prims) {
    ctx.save(); if (p.t === 'path' && p.clip) ctx.clip(new Path2D(p.clip)); if (p.m) ctx.transform(...p.m)
    if (p.t === 'path') {
      const d = new Path2D(p.d)
      if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(d) }
      if (p.stroke) { ctx.strokeStyle = p.stroke; ctx.lineWidth = p.sw ?? 0.2; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(d) }
    } else if (p.t === 'text') {
      ctx.fillStyle = p.fill; const k = p.size / upem(p.font)
      const g = (s: string, x: number) => { ctx.save(); ctx.translate(x, p.y); ctx.scale(k, k); ctx.fill(new Path2D(shape(p.font, s).d)); ctx.restore() }
      if (p.ls) { let x = p.x; for (const ch of p.s) { g(ch, x); x += shape(p.font, ch).w * p.size + p.ls } } else g(p.s, p.x)
    } else { ctx.clip(new Path2D(p.clip)); drawImagePrim(ctx, p, bmp(p.src)) }
    ctx.restore()
  }
}
