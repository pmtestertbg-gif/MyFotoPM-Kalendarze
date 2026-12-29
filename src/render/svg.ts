import type { Mat, Prim } from '../types'
import { shape, upem } from './text'
const N = (v: number) => String(+v.toFixed(4))
const M = (m?: Mat) => m ? ` transform="matrix(${m.map(v => +v.toFixed(6)).join(' ')})"` : ''
let uid = 0
/** Prymitywy → SVG. Tekst jest obrysem glifów, więc plik wygląda tak samo w każdym programie. Do atrybutów trafiają wyłącznie liczby, kolory #rrggbb i ścieżki. */
export function primsToSvg(prims: Prim[], href: (id: string) => string | undefined): string {
  let defs = '', out = ''
  const clips = new Map<string, string>()
  for (const p of prims) {
    if (p.t === 'path') {
      let g = ''; if (p.clip) { let id = clips.get(p.clip); if (!id) { id = 'c' + ++uid; clips.set(p.clip, id); defs += `<clipPath id="${id}"><path d="${p.clip}"/></clipPath>` } g = `<g clip-path="url(#${id})">` }
      out += g
      out += `<path d="${p.d}" fill="${p.fill ?? 'none'}"${p.stroke ? ` stroke="${p.stroke}" stroke-width="${N(p.sw ?? 0.2)}" stroke-linecap="round" stroke-linejoin="round"` : ''}${M(p.m)}/>` + (g && '</g>')
    } else if (p.t === 'text') {
      const g = (s: string, x: number) => { const k = p.size / upem(p.font); return `<path d="${shape(p.font, s).d}" fill="${p.fill}" transform="${p.m ? `matrix(${p.m.map(v => +v.toFixed(6)).join(' ')}) ` : ''}translate(${N(x)} ${N(p.y)}) scale(${+k.toFixed(7)})"/>` }
      if (p.ls) { let x = p.x; for (const ch of p.s) { if (ch.trim()) out += g(ch, x); x += shape(p.font, ch).w * p.size + p.ls } } else out += g(p.s, p.x)
    } else {
      const id = 'c' + ++uid, h = href(p.src)
      defs += `<clipPath id="${id}"><path d="${p.clip}"/></clipPath>`
      out += `<g${M(p.m)}><g clip-path="url(#${id})">`
      if (h) out += `<image href="${h}" width="${p.iw}" height="${p.ih}" preserveAspectRatio="none"${M(p.im)}/>`
      p.over.forEach((o, i) => {
        if (o.k === 'fill') out += `<path d="${o.d}" fill="${o.color}" fill-opacity="${o.op}"/>`
        else if (o.k === 'line') out += `<path d="${o.d}" fill="none" stroke="${o.color}" stroke-opacity="${+o.op.toFixed(3)}" stroke-width="${N(o.sw)}" stroke-linecap="round" stroke-linejoin="round"${M(o.m)}/>`
        else {
          defs += `<linearGradient id="${id}g${i}" gradientUnits="userSpaceOnUse" x1="${N(o.x1)}" y1="${N(o.y1)}" x2="${N(o.x2)}" y2="${N(o.y2)}">${o.stops.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2]}"/>`).join('')}</linearGradient>`
          out += `<path d="${p.clip}" fill="url(#${id}g${i})"/>`
        }
      })
      out += '</g></g>'
    }
  }
  return `<defs>${defs}</defs>${out}`
}
