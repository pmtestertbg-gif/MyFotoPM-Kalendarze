import { createElement, useEffect } from 'react'
import { MAX_YEAR, MIN_YEAR, MONTHS } from '../core/calendar'
import { ensureTopicArt, canRedo, canUndo, edit, pageOf, patchEl, redo, saveNow, set, toast, undo, useApp, get, type Nav } from '../store/store'
import { slots } from '../render/gallery'
import { buildScene } from '../render/scene'
import { Ico, Seg } from './bits'
import { PageView } from './Page'
import { addDate } from './dates'
import { ColorsPanel, EventsPanel, ExportPanel, FontsPanel, PagePanel, PhotosPanel, ProjectPanel } from './panels'
import { TopicPanel } from './TopicPanel'
import { Stage } from './Stage'
const TOOLS: [Nav, string, string][] = [['motyw', 'Motyw', 'palette'], ['zdjecia', 'Zdjęcia', 'image'], ['kolory', 'Kolory', 'drop'], ['czcionki', 'Czcionki', 'font'], ['eksport', 'Eksport', 'down']]
const TITLES: Record<Nav, string> = { projekt: 'Projekt', motyw: 'Motyw', strona: 'Strona', zdjecia: 'Zdjęcia', wydarzenia: 'Własne daty', kolory: 'Kolory', czcionki: 'Czcionki', eksport: 'Eksport' }
export function App() {
  const p = useApp(s => s.project), page = useApp(s => s.page), nav = useApp(s => s.nav), view = useApp(s => s.view), save = useApp(s => s.save), t = useApp(s => s.toast), zoom = useApp(s => s.zoom), guides = useApp(s => s.guides), spiral = useApp(s => s.spiral), metas = useApp(s => s.metas), panel = useApp(s => s.panel), ready = useApp(s => s.ready)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest?.('input:not([type=range]):not([type=checkbox]),textarea,select'), mod = e.ctrlKey || e.metaKey, c = e.key.toLowerCase()
      if (mod && c === 's') { e.preventDefault(); void saveNow().then(() => toast('Zapisano.')); return }
      if (typing) return
      if (mod && c === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return } if (mod && c === 'y') { e.preventDefault(); redo(); return }
      const S = get(), el = S.sel && buildScene(S.project, S.page, S.metas).els.find(x => x.id === S.sel), btn = (e.target as HTMLElement).closest?.('button,input')
      if (e.key === 'Escape') set({ sel: null })
      if (!el || btn || S.view !== 'page') { if (!btn && (c === 'pagedown' || c === 'pageup')) set({ page: Math.max(-1, Math.min(11, S.page + (c === 'pagedown' ? 1 : -1))), sel: null }); return }
      const st = e.shiftKey ? 5 : 0.5, d = ({ arrowleft: [-st, 0], arrowright: [st, 0], arrowup: [0, -st], arrowdown: [0, st] } as Record<string, number[]>)[c]
      if (d) { e.preventDefault(); patchEl(S.page, el, { x: el.x + d[0], y: el.y + d[1] }, 'arr' + el.id) }
      if (c === 'delete' || c === 'backspace') { e.preventDefault(); if (el.extra) edit(q => { const s = pageOf(q, S.page); s.extra = s.extra.filter(x => x.id !== el.id) }); else patchEl(S.page, el, { hidden: true }, ''); set({ sel: null }) }
    }
    const h = () => { if (document.visibilityState === 'hidden' && get().save === 'busy') void saveNow() }
    addEventListener('keydown', k); document.addEventListener('visibilitychange', h); return () => { removeEventListener('keydown', k); document.removeEventListener('visibilitychange', h) }
  }, [])
  useEffect(() => { if (ready && p.topic.art) void ensureTopicArt(p.topic.id && p.topic.id + (p.topic.tone === 'zywe' ? '!' : '')) }, [ready, p.topic.id, p.topic.art, p.topic.tone])
  const go = (i: number) => set({ page: i, sel: null, nav: nav === 'projekt' || nav === 'wydarzenia' || nav === 'eksport' ? 'strona' : nav, view: 'page' }), tool = (n: Nav) => set({ nav: n, panel: nav === n && innerWidth <= 820 ? !panel : true, ...(n === 'wydarzenia' ? { day: null, editEvent: null } : {}) })
  const year = (y: number) => { if (y >= MIN_YEAR && y <= MAX_YEAR) edit(q => { if (q.name === `Kalendarz ${q.year}`) q.name = `Kalendarz ${y}`; q.year = y }, 'year') }
  const has = (i: number) => slots(pageOf(p, i)).some(f => f.id) || pageOf(p, i).extra.length > 0
  const saved = save === 'ok' ? 'Zapisano' : save === 'busy' ? 'Zapisuję…' : save === 'memory' ? 'Tylko w pamięci' : 'Błąd zapisu'
  return <div className={'app' + (panel ? '' : ' nopanel')}>
    <header className="top">
      <h1>MyFotoPM</h1>
      <input className="pn" aria-label="Nazwa projektu" value={p.name} maxLength={80} onChange={e => edit(q => { q.name = e.target.value }, 'name')} />
      <div className="yr"><button aria-label="Poprzedni rok" onClick={() => year(p.year - 1)}><Ico n="left" /></button><YearInput v={p.year} on={year} /><button aria-label="Następny rok" onClick={() => year(p.year + 1)}><Ico n="right" /></button></div>
      <Seg label="Format strony" v={p.format} o={{ A4: 'A4', A3: 'A3' }} on={f => edit(q => { q.format = f })} />
      <span className="grp"><button aria-label="Cofnij" title="Cofnij (Ctrl+Z)" disabled={!canUndo()} onClick={undo}><Ico n="undo" /></button><button aria-label="Ponów" title="Ponów (Ctrl+Y)" disabled={!canRedo()} onClick={redo}><Ico n="redo" /></button></span>
      <button className={'sv ' + save} title={save === 'memory' ? 'Przeglądarka nie pozwala zapisywać danych. Pobierz projekt w zakładce Projekt.' : 'Zapisz teraz (Ctrl+S)'} onClick={() => void saveNow()}><Ico n="save" />{saved}</button>
      <button className="adddate" title="Dodaj urodziny, rocznicę albo inną własną datę" onClick={() => addDate()}><Ico n="plus" /><span>Dodaj datę</span></button>
      <button className="pri" onClick={() => set({ nav: 'eksport', panel: true })}><Ico n="down" />Eksport PDF</button>
      {createElement('claude-share')}
    </header>
    <nav className="side" aria-label="Części kalendarza">
      <button aria-current={nav === 'projekt'} onClick={() => tool('projekt')}><Ico n="file" />Projekt</button>
      <button className="dates" aria-current={nav === 'wydarzenia'} onClick={() => tool('wydarzenia')}><Ico n="cal" /><Short l="Własne daty" s="Daty" />{p.events.length > 0 && <b aria-label={`Dodane daty: ${p.events.length}`}>{p.events.length}</b>}</button>
      <div className="pgs"><button aria-current={page === -1} onClick={() => go(-1)}><span className={'dot' + (has(-1) ? ' f' : '')} /><Short l="Okładka" s="Okł" /></button>{MONTHS.map((m, i) => <button key={m} aria-current={page === i} onClick={() => go(i)}><span className={'dot' + (has(i) ? ' f' : '')} /><Short l={m} s={m === 'Październik' ? 'Paź' : m.slice(0, 3)} />{p.events.some(e => e.month === i && (e.yearly || e.year === p.year)) && <i title="Ma własne daty" />}</button>)}</div>
      {TOOLS.map(([k, l, i]) => <button key={k} aria-current={nav === k} onClick={() => tool(k)}><Ico n={i} />{l}</button>)}
    </nav>
    <aside className="panel" aria-label={TITLES[nav]}><div className="ph"><h2>{nav === 'strona' ? page < 0 ? 'Okładka' : MONTHS[page] : TITLES[nav]}</h2><button className="ic" aria-label="Schowaj panel" onClick={() => set({ panel: false })}><Ico n="x" /></button></div>
      <div className="pb" key={nav}>{nav === 'projekt' ? <ProjectPanel /> : nav === 'motyw' ? <TopicPanel /> : nav === 'strona' ? <PagePanel /> : nav === 'zdjecia' ? <PhotosPanel /> : nav === 'wydarzenia' ? <EventsPanel /> : nav === 'kolory' ? <ColorsPanel /> : nav === 'czcionki' ? <FontsPanel /> : <ExportPanel />}</div></aside>
    <main>
      {!ready ? <p className="load">Maluję krajobrazy…</p> : view === 'page' ? <>{page >= 0 && !p.events.length && <p className="tip"><Ico n="plus" s={16} />Kliknij dzień, żeby dodać własną datę</p>}<Stage /></> : <div className="all">{[-1, ...MONTHS.keys()].map(i => <button key={i} onClick={() => go(i)} aria-current={i === page}><PageView p={p} page={i} metas={metas} /><span>{i < 0 ? 'Okładka' : MONTHS[i]}</span></button>)}</div>}
      <div className="bar">
        <button aria-label="Poprzednia strona" disabled={page < 0} onClick={() => set({ page: page - 1, sel: null, view: 'page' })}><Ico n="left" /></button>
        <button aria-pressed={view === 'all'} onClick={() => set({ view: view === 'all' ? 'page' : 'all', sel: null })}><Ico n={view === 'all' ? 'one' : 'grid'} /><span>{view === 'all' ? 'Jedna strona' : 'Cały kalendarz'}</span></button>
        {view === 'page' && <><button aria-pressed={guides} onClick={() => set({ guides: !guides })}><Ico n="crop" /><span>Spady i marginesy</span></button><button aria-pressed={spiral} onClick={() => set({ spiral: !spiral })}><Ico n="cal" /><span>Spirala</span></button>
          <label className="zm"><span className="vh">Powiększenie widoku</span><input type="range" min="0.5" max="4" step="0.05" value={zoom} onChange={e => set({ zoom: +e.target.value })} /></label><button onClick={() => set({ zoom: 1 })}>{Math.round(zoom * 100)}%</button></>}
        <button aria-label="Następna strona" disabled={page > 10} onClick={() => set({ page: page + 1, sel: null, view: 'page' })}><Ico n="right" /></button>
      </div>
    </main>
    <div className="toast" role="status" data-on={!!t} data-bad={!!t?.bad}>{t?.msg}</div>
  </div>
}
import { useState } from 'react'
/** Pełna nazwa na komputerze, skrót na telefonie (przełącza CSS); czytnik ekranu zawsze czyta pełną. */
const Short = ({ l, s }: { l: string; s: string }) => <><span className="lg">{l}</span><span className="sh" aria-hidden>{s}</span></>
function YearInput({ v, on }: { v: number; on: (y: number) => void }) { const [t, s] = useState<string | null>(null); return <input aria-label="Rok" inputMode="numeric" value={t ?? v} onChange={e => { const x = e.target.value.replace(/\D/g, '').slice(0, 4); s(x); if (x.length === 4) on(+x) }} onBlur={() => s(null)} /> }
