import { useEffect, useMemo, useRef, useState } from 'react'
import type { El, Override } from '../types'
import { buildScene, gridGeo, scaleOf, trimOf } from '../render/scene'
import { placeMatrix } from '../render/image'
import { MONTHS } from '../core/calendar'
import { ART } from '../render/scene'
import { artId } from '../core/color'
import { fillSlots, editSlot, setSlot, slotOf, target } from '../render/gallery'
import { edit, pageOf, patchEl, set, useApp } from '../store/store'
import { importPhotos } from '../store/photos'
import { placement } from '../store/project'
import { PageView } from './Page'
import { addDate } from './dates'

type Drag = { mode: 'move' | 'crop' | 'nw' | 'ne' | 'sw' | 'se' | 'pinch'; el: El; x: number; y: number; key: string; moved: boolean; was: boolean; px: number; py: number; zoom: number; dist: number }
export function Stage() {
  const p = useApp(s => s.project), page = useApp(s => s.page), metas = useApp(s => s.metas), sel = useApp(s => s.sel), zoom = useApp(s => s.zoom), guides = useApp(s => s.guides), spiral = useApp(s => s.spiral), frameMode = useApp(s => s.frameMode), day = useApp(s => s.nav === 'wydarzenia' ? s.day : null)
  const sc = useMemo(() => buildScene(p, page, metas), [p, page, metas])
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), drag = useRef<Drag | null>(null), pts = useRef(new Map<number, [number, number]>())
  const [size, setSize] = useState({ w: 600, h: 700 }), [snap, setSnap] = useState<{ x?: number; y?: number }>({}), [hover, setHover] = useState<number | null>(null), [drop, setDrop] = useState(false)
  useEffect(() => { const o = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height })); o.observe(box.current!); return () => o.disconnect() }, [])
  const b = guides ? sc.bleed : 0, vw = 210 + 2 * b, vh = 297 + 2 * b
  const px = Math.max(0.3, Math.min((size.w - 32) / vw, (size.h - (spiral ? 44 : 28)) / vh)) * zoom
  const cur = sc.els.find(e => e.id === sel && !e.hidden), els = sc.els.filter(e => !e.hidden && e.type !== 'shape'), S = scaleOf(p), [tw, th] = trimOf(p), safe = p.settings.safe / S
  const at = (e: React.PointerEvent | React.MouseEvent | React.DragEvent): [number, number] => { const r = svg.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * vw - b, (e.clientY - r.top) / r.height * vh - b] }
  const dayAt = (e: El, x: number, y: number) => { if (page < 0) return null; const g = gridGeo(p, page, e), c = Math.floor((x - g.x) / g.cw), r = Math.floor((y - g.y) / g.ch); return g.rows[r]?.[c] ?? null }
  const crop = (e: El) => e.type === 'photo' && !frameMode && !(page < 0 && e.id[0] === 'k' && e.id !== 'photo') && !e.extra

  const down = (ev: React.PointerEvent, el: El, mode: Drag['mode']) => {
    ev.stopPropagation(); svg.current!.setPointerCapture(ev.pointerId); pts.current.set(ev.pointerId, [ev.clientX, ev.clientY])
    const [x, y] = at(ev), pl = el.photo ?? placement()
    if (pts.current.size === 2 && slotOf(el.id) >= 0) { const [a, c] = [...pts.current.values()]; drag.current = { ...(drag.current ?? {} as Drag), mode: 'pinch', el, dist: Math.hypot(a[0] - c[0], a[1] - c[1]), zoom: pl.zoom, moved: true, key: 'pinch' + Date.now() }; return }
    const was = sel === el.id
    // naciśnięty dzień nie przełącza panelu: puszczenie otworzy datę, a przeciągnięcie przesunie siatkę
    if (!was) set(el.type === 'grid' && dayAt(el, x, y) ? { sel: el.id } : { sel: el.id, nav: 'strona' })
    drag.current = { mode, el, x, y, key: mode + el.id + Date.now(), moved: false, was, px: pl.px, py: pl.py, zoom: pl.zoom, dist: 0 }
  }
  const move = (ev: React.PointerEvent) => {
    const d = drag.current; if (pts.current.has(ev.pointerId)) pts.current.set(ev.pointerId, [ev.clientX, ev.clientY])
    if (!d) { const [x, y] = at(ev), g = els.find(e => e.type === 'grid'); setHover(g ? dayAt(g, x, y) : null); return }
    if (d.mode === 'pinch') { const [a, c] = [...pts.current.values()]; if (a && c) edit(q => { editSlot(pageOf(q, page), slotOf(d.el.id)).zoom = Math.max(1, Math.min(8, d.zoom * Math.hypot(a[0] - c[0], a[1] - c[1]) / d.dist)) }, d.key); return }
    const [x, y] = at(ev), dx = x - d.x, dy = y - d.y, e = d.el
    if (!d.moved && Math.hypot(dx, dy) * px < 4) return
    if (!d.moved && e.type === 'grid') set({ nav: 'strona' })
    d.moved = true
    if (d.mode === 'crop') {
      const m = metas[e.photo!.id ?? artId(page)], r = placeMatrix(m?.w ?? ART, m?.h ?? ART, e.x, e.y, e.w, e.h, e.photo!), t = -(e.photo!.rot + (e.rot ?? 0)) * Math.PI / 180, lx = dx * Math.cos(t) - dy * Math.sin(t), ly = dx * Math.sin(t) + dy * Math.cos(t), c = (v: number) => Math.max(-1, Math.min(1, v))
      edit(q => { const f = editSlot(pageOf(q, page), slotOf(e.id)); if (r.mx > 0.1) f.px = c(d.px + lx / r.mx); if (r.my > 0.1) f.py = c(d.py + ly / r.my) }, d.key); return
    }
    if (d.mode === 'move') {
      let nx = e.x + dx, ny = e.y + dy; const s: typeof snap = {}, T = 7 / px
      for (const [v, g] of [[nx + e.w / 2, 105], [nx, safe * 2], [nx + e.w, 210 - safe * 2]]) if (Math.abs(v - g) < T) { nx += g - v; s.x = g; break }
      for (const [v, g] of [[ny + e.h / 2, 148.5], [ny, safe * 2], [ny + e.h, 297 - safe * 2]]) if (Math.abs(v - g) < T) { ny += g - v; s.y = g; break }
      setSnap(s); patchEl(page, e, { x: nx, y: ny }, d.key); return
    }
    const W = d.mode.includes('w'), N = d.mode.includes('n'); let w = Math.max(6, e.w + (W ? -dx : dx)), h = Math.max(4, e.h + (N ? -dy : dy)); const o: Override = {}
    if (e.type === 'text') { const k = Math.max(0.15, w / e.w); w = e.w * k; h = e.h * k; o.size = e.size! * k }
    else if (e.type === 'logo' || e.type === 'icon' || e.type === 'badge') { const k = w / e.w; h = e.h * k }
    patchEl(page, e, { ...o, w, h, x: W ? e.x + e.w - w : e.x, y: N ? e.y + e.h - h : e.y }, d.key)
  }
  const up = (ev: React.PointerEvent) => {
    pts.current.delete(ev.pointerId); const d = drag.current; if (pts.current.size === 0 || d?.mode !== 'pinch') drag.current = null; setSnap({})
    if (d && !d.moved && d.el.type === 'grid') { const [x, y] = at(ev), n = dayAt(d.el, x, y); if (n) { set({ sel: null }); addDate([page, n]) } }
  }
  useEffect(() => {
    const f = (e: WheelEvent) => { if (slotOf(sel) < 0 || !(e.target as Element)?.closest?.(`[data-id=${sel}]`)) return; e.preventDefault(); edit(q => { const s = editSlot(pageOf(q, page), slotOf(sel)); s.zoom = Math.max(1, Math.min(8, s.zoom * Math.exp(-e.deltaY * 0.0015))) }, 'wheel' + page) }
    const n = svg.current!; n.addEventListener('wheel', f, { passive: false }); return () => n.removeEventListener('wheel', f)
  }, [sel, page])
  const onDrop = (ev: React.DragEvent) => {
    ev.preventDefault(); setDrop(false); const id = ev.dataTransfer.getData('text/photo'), [X, Y] = at(ev), hit = [...els].reverse().find(e => slotOf(e.id) >= 0 && X >= e.x && X <= e.x + e.w && Y >= e.y && Y <= e.y + e.h), slot = hit ? slotOf(hit.id) : target(pageOf(p, page), sel), put = (i: string) => edit(q => setSlot(pageOf(q, page), slot, placement(i)))
    if (id && metas[id]) put(id); else if (ev.dataTransfer.files.length) void importPhotos(ev.dataTransfer.files, ids => page < 0 ? put(ids[0]) : edit(q => fillSlots(pageOf(q, page), ids, slot)))
  }
  const hs = 5.5 / px, rot = (e: El) => e.rot ? `rotate(${e.rot} ${e.x + e.w / 2} ${e.y + e.h / 2})` : undefined
  const g = els.find(e => e.type === 'grid'), cell = (n: number | null) => { if (!g || !n || page < 0) return null; const q = gridGeo(p, page, g), r = q.rows.findIndex(w => w.includes(n)); return r < 0 ? null : { x: q.x + q.cw * q.rows[r].indexOf(n), y: q.y + q.ch * r, w: q.cw, h: q.ch } }, hv = cell(hover), picked = cell(day?.[0] === page ? day[1] : null)
  return <div className="stage" ref={box} onPointerDown={() => set({ sel: null })} onDragOver={e => { e.preventDefault(); setDrop(true) }} onDragLeave={() => setDrop(false)} onDrop={onDrop}>
    <div className={'sheet' + (drop ? ' drop' : '')} style={{ width: vw * px, height: vh * px }}>
      {spiral && <Spiral />}
      <PageView p={p} page={page} metas={metas} bleed={b} label={page < 0 ? 'Okładka' : `${MONTHS[page]} ${p.year}`} />
      <svg ref={svg} className="over" viewBox={`${-b} ${-b} ${vw} ${vh}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setHover(null)}>
        {guides && <g pointerEvents="none" fill="none" strokeWidth={1.2 / px}><rect x="0" y="0" width="210" height="297" stroke="#e23" /><rect x={safe} y={safe} width={210 - 2 * safe} height={297 - 2 * safe} stroke="#0a8" strokeDasharray={`${5 / px}`} /></g>}
        {els.map(e => <rect key={e.id} data-id={e.id} className={'hit' + (e.id === sel ? ' on' : '')} x={e.x} y={e.y} width={e.w} height={e.h} transform={rot(e)} strokeWidth={1.4 / px} onPointerDown={v => down(v, e, crop(e) ? 'crop' : 'move')} style={{ cursor: e.type === 'grid' && hover ? 'pointer' : 'move' }}><title>{e.type === 'grid' ? 'Kliknij dzień, żeby dodać własną datę' : e.label}</title></rect>)}
        {picked && <rect pointerEvents="none" className="day" x={picked.x} y={picked.y} width={picked.w} height={picked.h} strokeWidth={2.4 / px} />}
        {hv && !drag.current && <g pointerEvents="none"><rect className="day" x={hv.x} y={hv.y} width={hv.w} height={hv.h} strokeWidth={1.4 / px} /><g className="plus" transform={`translate(${hv.x} ${hv.y}) scale(${1 / px})`}><circle r="10" /><path d="M-5 0H5M0-5V5" /></g></g>}
        {cur && !(crop(cur)) && <g transform={rot(cur)}>{([['nw', cur.x, cur.y], ['ne', cur.x + cur.w, cur.y], ['sw', cur.x, cur.y + cur.h], ['se', cur.x + cur.w, cur.y + cur.h]] as const).map(([k, x, y]) => <g key={k} onPointerDown={v => down(v, cur, k)} style={{ cursor: k === 'nw' || k === 'se' ? 'nwse-resize' : 'nesw-resize' }}><circle cx={x} cy={y} r={hs * 2.6} fill="transparent" /><circle className="knob" cx={x} cy={y} r={hs} strokeWidth={1.6 / px} /></g>)}</g>}
        {snap.x !== undefined && <line className="snap" x1={snap.x} x2={snap.x} y1="0" y2="297" strokeWidth={1 / px} />}{snap.y !== undefined && <line className="snap" y1={snap.y} y2={snap.y} x1="0" x2="210" strokeWidth={1 / px} />}
      </svg>
    </div>
    <p className="dim">{page < 0 ? 'Okładka' : MONTHS[page]} – {p.format}, {tw} × {th} mm{guides ? `, spad ${p.settings.bleed} mm` : ''}</p>
  </div>
}
const Spiral = () => <svg className="spiral" viewBox="0 0 210 12" aria-hidden>{Array.from({ length: 40 }, (_, i) => { const x = 7 + i * 5.03; return x > 97 && x < 113 ? null : <path key={i} d={`M${x} 10.5V3.5a1.1 1.1 0 0 1 2.2 0V10.5`} fill="none" stroke="#dcdcdc" strokeWidth=".8" /> })}<path d="M96 8h4c1-5 9-5 10 0h4" fill="none" stroke="#dcdcdc" strokeWidth="1.1" /></svg>
