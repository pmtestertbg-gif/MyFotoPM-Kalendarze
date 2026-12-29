/** Własny koder JPEG (baseline, 4:4:4) dla 1, 3 lub 4 kanałów. Przeglądarki nie zapisują JPEG w CMYK, a drukarnia go potrzebuje.
 *  Obraz podaje się pasami, więc strona A3 300 DPI nie wymaga jednego ogromnego bufora. */
const ZZ = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]
const QL = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99]
const QC = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, ...Array(32).fill(99)]
const DCB = [0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], DCV = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const ACB = [0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 0x7d]
const ACV = [1, 2, 3, 0, 4, 17, 5, 18, 33, 49, 65, 6, 19, 81, 97, 7, 34, 113, 20, 50, 129, 145, 161, 8, 35, 66, 177, 193, 21, 82, 209, 240, 36, 51, 98, 114, 130, 9, 10, 22, 23, 24, 25, 26, 37, 38, 39, 40, 41, 42, 52, 53, 54, 55, 56, 57, 58, 67, 68, 69, 70, 71, 72, 73, 74, 83, 84, 85, 86, 87, 88, 89, 90, 99, 100, 101, 102, 103, 104, 105, 106, 115, 116, 117, 118, 119, 120, 121, 122, 131, 132, 133, 134, 135, 136, 137, 138, 146, 147, 148, 149, 150, 151, 152, 153, 154, 162, 163, 164, 165, 166, 167, 168, 169, 170, 178, 179, 180, 181, 182, 183, 184, 185, 186, 194, 195, 196, 197, 198, 199, 200, 201, 202, 210, 211, 212, 213, 214, 215, 216, 217, 218, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250]
function huff(bits: number[], vals: number[]) { const c = new Uint16Array(256), l = new Uint8Array(256); let code = 0, k = 0; for (let i = 0; i < 16; i++) { for (let j = 0; j < bits[i]; j++) { c[vals[k]] = code++; l[vals[k++]] = i + 1 } code <<= 1 } return { c, l } }
const DC = huff(DCB, DCV), AC = huff(ACB, ACV)
const AAN = [1, 1.387039845, 1.306562965, 1.175875602, 1, 0.785694958, 0.5411961, 0.275899379]
export class JpegEncoder {
  private out: Uint8Array[] = []; private buf = new Uint8Array(1 << 20); private n = 0; private bits = 0; private cnt = 0
  private pred: number[]; private fq: Float32Array[]; private pend: Uint8Array[]; private have = 0
  constructor(private w: number, private h: number, private comps: 1 | 3 | 4, quality = 92, dpi = 300) {
    const s = quality < 50 ? 5000 / quality : 200 - quality * 2, mk = (q: number[]) => q.map(v => Math.max(1, Math.min(255, Math.floor((v * s + 50) / 100))))
    const q = [mk(QL), mk(QC)]
    this.fq = q.map(t => Float32Array.from(t, (v, i) => 1 / (v * AAN[i >> 3] * AAN[i & 7] * 8)))
    this.pred = Array(comps).fill(0); this.pend = Array.from({ length: comps }, () => new Uint8Array(w * 8))
    const W = (...b: number[]) => b.forEach(v => this.byte(v)), W2 = (v: number) => W(v >> 8, v & 255)
    W(0xff, 0xd8)
    if (comps !== 4) { W(0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1); W2(dpi); W2(dpi); W(0, 0) }
    q.slice(0, comps === 3 ? 2 : 1).forEach((t, i) => { W(0xff, 0xdb, 0, 67, i); ZZ.forEach(z => W(t[z])) })
    W(0xff, 0xc0); W2(8 + 3 * comps); W(8); W2(h); W2(w); W(comps); for (let i = 0; i < comps; i++) W(i + 1, 0x11, comps === 3 && i ? 1 : 0)
    W(0xff, 0xc4); W2(19 + 12); W(0, ...DCB, ...DCV); W(0xff, 0xc4); W2(19 + 162); W(0x10, ...ACB, ...ACV)
    W(0xff, 0xda); W2(6 + 2 * comps); W(comps); for (let i = 0; i < comps; i++) W(i + 1, 0); W(0, 63, 0)
  }
  private byte(v: number) { if (this.n === this.buf.length) { this.out.push(this.buf); this.buf = new Uint8Array(1 << 20); this.n = 0 } this.buf[this.n++] = v }
  private put(code: number, len: number) {
    this.bits = (this.bits << len) | code; this.cnt += len
    while (this.cnt >= 8) { const b = (this.bits >> (this.cnt - 8)) & 255; this.byte(b); if (b === 255) this.byte(0); this.cnt -= 8 }
    this.bits &= (1 << this.cnt) - 1
  }
  /** Wiersze pikseli, kanały przeplatane. RGB (3) jest zamieniane na YCbCr; CMYK (4) zapisywany wprost: 255 = pełna farba. */
  push(px: Uint8Array | Uint8ClampedArray, rows: number) {
    const { w, comps, pend } = this
    for (let r = 0; r < rows; r++) {
      const o = this.have * w; let i = r * w * comps
      if (comps === 3) for (let x = 0; x < w; x++, i += 3) { const R = px[i], G = px[i + 1], B = px[i + 2]; pend[0][o + x] = 0.299 * R + 0.587 * G + 0.114 * B + 0.5; pend[1][o + x] = Math.min(255, -0.168736 * R - 0.331264 * G + 0.5 * B + 128.5); pend[2][o + x] = Math.min(255, 0.5 * R - 0.418688 * G - 0.081312 * B + 128.5) }
      else for (let x = 0; x < w; x++) for (let c = 0; c < comps; c++) pend[c][o + x] = px[i++]
      if (++this.have === 8) this.flush()
    }
  }
  private flush() {
    const { w, comps, pend, have } = this, b = BLK
    if (!have) return
    for (let r = have; r < 8; r++) for (const p of pend) p.copyWithin(r * w, (have - 1) * w, have * w)
    for (let x = 0; x < w; x += 8) for (let c = 0; c < comps; c++) {
      const p = pend[c]
      if (x + 8 <= w) for (let r = 0, k = 0; r < 8; r++) { const o = r * w + x; for (let i = 0; i < 8; i++) b[k++] = p[o + i] - 128 }
      else for (let r = 0, k = 0; r < 8; r++) for (let i = 0; i < 8; i++) b[k++] = p[r * w + Math.min(w - 1, x + i)] - 128
      this.block(b, c)
    }
    this.have = 0
  }
  private block(b: Float32Array, c: number) {
    fdct(b); const q = this.fq[this.comps === 3 && c ? 1 : 0], z = COEF
    for (let i = 0; i < 64; i++) { const v = b[ZZ[i]] * q[ZZ[i]]; z[i] = v > 0 ? (v + 0.5) | 0 : (v - 0.5) | 0 }
    const d = z[0] - this.pred[c]; this.pred[c] = z[0]
    let a = d < 0 ? -d : d, s = a ? 32 - Math.clz32(a) : 0
    this.put(DC.c[s], DC.l[s]); if (s) this.put(d < 0 ? d + (1 << s) - 1 : d, s)
    let end = 63; while (end > 0 && !z[end]) end--
    let run = 0
    for (let i = 1; i <= end; i++) {
      const v = z[i]; if (!v) { run++; continue }
      while (run > 15) { this.put(AC.c[0xf0], AC.l[0xf0]); run -= 16 }
      a = v < 0 ? -v : v; s = 32 - Math.clz32(a); const k = (run << 4) | s
      this.put(AC.c[k], AC.l[k]); this.put(v < 0 ? v + (1 << s) - 1 : v, s); run = 0
    }
    if (end < 63) this.put(AC.c[0], AC.l[0])
  }
  finish(): Uint8Array {
    this.flush(); if (this.cnt) this.put((1 << (8 - this.cnt)) - 1, 8 - this.cnt)
    this.byte(0xff); this.byte(0xd9)
    const parts = [...this.out, this.buf.subarray(0, this.n)], r = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0
    for (const p of parts) { r.set(p, o); o += p.length } return r
  }
}
const BLK = new Float32Array(64), COEF = new Int32Array(64)
function fdct(d: Float32Array) { // Arai–Agui–Nakajima
  for (let pass = 0; pass < 2; pass++) {
    const s = pass ? 8 : 1, st = pass ? 1 : 8
    for (let k = 0, o = 0; k < 8; k++, o += st) {
      const a0 = d[o], a1 = d[o + s], a2 = d[o + 2 * s], a3 = d[o + 3 * s], a4 = d[o + 4 * s], a5 = d[o + 5 * s], a6 = d[o + 6 * s], a7 = d[o + 7 * s]
      const t0 = a0 + a7, t7 = a0 - a7, t1 = a1 + a6, t6 = a1 - a6, t2 = a2 + a5, t5 = a2 - a5, t3 = a3 + a4, t4 = a3 - a4
      const u0 = t0 + t3, u3 = t0 - t3, u1 = t1 + t2, u2 = t1 - t2, z1 = (u2 + u3) * 0.707106781
      d[o] = u0 + u1; d[o + 4 * s] = u0 - u1; d[o + 2 * s] = u3 + z1; d[o + 6 * s] = u3 - z1
      const v0 = t4 + t5, v1 = t5 + t6, v2 = t6 + t7, z5 = (v0 - v2) * 0.382683433, z2 = 0.5411961 * v0 + z5, z4 = 1.306562965 * v2 + z5, z3 = v1 * 0.707106781, z11 = t7 + z3, z13 = t7 - z3
      d[o + 5 * s] = z13 + z2; d[o + 3 * s] = z13 - z2; d[o + s] = z11 + z4; d[o + 7 * s] = z11 - z4
    }
  }
}
