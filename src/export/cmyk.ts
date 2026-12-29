import data from '../data/cmyk.json'
import { hsl, lum, rgb } from '../core/color'
/** sRGB → CMYK przez profil FOGRA39L Coated (tablica 33³ policzona w LittleCMS: relatywna kolorymetria + kompensacja czerni). */
const dec = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a }
let lut: Uint8Array | null = null
const L = () => lut ??= dec(data.lut), N = data.n
export const iccProfile = () => dec(data.icc)
/** Interpolacja czworościenna; wynik 0-255, 255 = 100% farby. */
export function toCmyk(src: Uint8Array | Uint8ClampedArray, stride: 3 | 4, out: Uint8Array, count: number) {
  const T = L(), S = (N - 1) / 255, NN = N * N * 4, N4 = N * 4
  for (let p = 0, i = 0, o = 0; p < count; p++, i += stride, o += 4) {
    const r = src[i] * S, g = src[i + 1] * S, b = src[i + 2] * S
    let ri = r | 0, gi = g | 0, bi = b | 0; if (ri === N - 1) ri--; if (gi === N - 1) gi--; if (bi === N - 1) bi--
    const fr = r - ri, fg = g - gi, fb = b - bi, c0 = ri * NN + gi * N4 + bi * 4, c7 = c0 + NN + N4 + 4
    let a: number, z: number, f1: number, f2: number, f3: number
    if (fr >= fg) { if (fg >= fb) { a = c0 + NN; z = a + N4; f1 = fr; f2 = fg; f3 = fb } else if (fr >= fb) { a = c0 + NN; z = a + 4; f1 = fr; f2 = fb; f3 = fg } else { a = c0 + 4; z = a + NN; f1 = fb; f2 = fr; f3 = fg } }
    else if (fb >= fg) { a = c0 + 4; z = a + N4; f1 = fb; f2 = fg; f3 = fr } else if (fb >= fr) { a = c0 + N4; z = a + 4; f1 = fg; f2 = fb; f3 = fr } else { a = c0 + N4; z = a + NN; f1 = fg; f2 = fr; f3 = fb }
    const w0 = 1 - f1, w1 = f1 - f2, w2 = f2 - f3
    for (let k = 0; k < 4; k++) out[o + k] = T[c0 + k] * w0 + T[a + k] * w1 + T[z + k] * w2 + T[c7 + k] * f3 + 0.5
  }
}
/** Kolor grafiki wektorowej (0-1). Szarości i ciemne teksty idą samą czarną farbą, żeby drobny druk nie rozjeżdżał się na pasowaniu. */
export function hexCmyk(h: string, fine = false): [number, number, number, number] {
  const c = rgb(h), sp = Math.max(...c) - Math.min(...c)
  if (fine && lum(h) < 0.035 && hsl(h)[1] < 0.45) return [0, 0, 0, 1]
  if (sp <= 6) return [0, 0, 0, Math.round((1 - lum(h) ** (1 / 2.2)) * 1000) / 1000]
  const o = new Uint8Array(4); toCmyk(Uint8Array.from(c), 3, o, 1)
  return [...o].map(v => Math.round(v / 2.55) / 100) as [number, number, number, number]
}
