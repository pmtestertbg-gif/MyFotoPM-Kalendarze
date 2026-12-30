import { useEffect, useMemo, useRef, useState } from 'react'
import type { CalEvent, El, Gallery, NameSource, Palette, Project, StyleId } from '../types'
import { TOPICS } from '../data/topics'
import { MONTHS, MONTHS_GEN, WEEKDAYS_FULL, daysInMonth, weekday } from '../core/calendar'
import { THEMES, artId, contrast, paletteFor } from '../core/color'
import { eventLabel } from '../core/events'
import { HOLIDAY_SOURCE, KIND_LABEL, holidaysFor, type HolidayKind } from '../core/holidays'
import { NAME_SOURCES, namesToCsv, parseNames } from '../core/namedays'
import { COVER_LAYOUTS, MONTH_LAYOUTS, STYLES } from '../render/layouts'
import { ART, KIND_COLOR, buildScene, scaleOf } from '../render/scene'
import { ARRANGE, FRAMES, MAX_PHOTOS, arrangement, clearCells, editSlot, fillSlots, getSlot, setCount, setSlot, slotOf, slots, target } from '../render/gallery'
import { placeMatrix } from '../render/image'
import { PDF_KINDS, buildPdf, type PdfKind } from '../export/pdf'
import { contactSheet, env, pageImage, pageName, pageSvg } from '../export/browser'
import { preflight } from '../export/preflight'
import { delProject } from '../store/db'
import { distribute, importPhotos } from '../store/photos'
import { backupAll, exportProject, importFile, saveFile, zipFiles } from '../store/files'
import { loadSamples, samplesSeen } from '../store/samples'
import { applyStyle, clearSamples, isSample, newId, newProject, placement } from '../store/project'
import { edit, get, openProject, pageOf, patchEl, saveNow, set, toast, useApp } from '../store/store'
import { Check, ColorPick, FileBtn, FontPick, IconPick, Ico, Num, Range, Row, Sec, Seg, Sure } from './bits'
import { PageView } from './Page'
import { addDate } from './dates'
const IMG = 'image/jpeg,image/png,image/webp,image/*', err = (e: unknown) => toast((e as Error).message || String(e), true)
const pname = (i: number) => i < 0 ? 'Okładka' : MONTHS[i]

// ————————————————————————————— Projekt
export function ProjectPanel() {
  const p = useApp(s => s.project), projects = useApp(s => s.projects), metas = useApp(s => s.metas), S = p.settings, own = p.photos.some(i => !isSample(i))
  const samples = useMemo(() => (Object.keys(STYLES) as StyleId[]).map(id => { const q: Project = structuredClone(p); applyStyle(q, id); q.logo = { kind: 'none', photo: null }; return [id, q] as const }), [p.photos, p.year, p.title, p.cover.photo, p.months[4]])
  const names = async (f: File) => { try { const n = parseNames(await f.text()); edit(q => { q.settings.customNames = n; q.settings.customNamesLabel = f.name.slice(0, 80); q.settings.nameSource = 'wlasne' }); toast('Wczytano własną bazę imienin.') } catch (e) { err(e) } }
  const src = S.nameSource !== 'wlasne' ? NAME_SOURCES[S.nameSource] : null
  return <>
    {(!own || !p.events.length) && <Sec t="Na początek">
      {!p.events.length && <button className="start" onClick={() => addDate()}><Ico n="cake" s={26} /><span><b>Dodaj własne daty</b><small>Urodziny, rocznice, wyjazdy. Pojawią się w kalendarzu.</small></span></button>}
      {!own && <><FileBtn accept={IMG} multiple on={f => void importPhotos(f, distribute)}><Ico n="image" />Dodaj swoje zdjęcia</FileBtn><p className="hint">{p.photos.length ? 'W kalendarzu są teraz przykładowe zdjęcia MyFotoPM. Twoje zajmą ich miejsce.' : 'Możesz też zobaczyć program na gotowych zdjęciach MyFotoPM.'}</p><SampleBtn /></>}</Sec>}
    <Sec t="Styl kalendarza"><div className="styles">{samples.map(([id, q]) => <button key={id} aria-pressed={p.style === id} onClick={() => { edit(d => applyStyle(d, id)); toast(`Styl „${STYLES[id].label}”. Możesz go cofnąć.`) }}><span className="duo"><PageView p={q} page={-1} metas={metas} /><PageView p={q} page={4} metas={metas} /></span><b>{STYLES[id].label}</b><small>{STYLES[id].desc}</small></button>)}</div></Sec>
    <Sec t="Tytuł i podpis"><Row l="Tytuł"><input value={p.title} maxLength={80} onChange={e => edit(q => { q.title = e.target.value }, 'title')} /></Row><Row l="Podpis"><input value={p.subtitle} maxLength={160} onChange={e => edit(q => { q.subtitle = e.target.value }, 'sub')} /></Row></Sec>
    <Sec t="Logo"><Seg label="Logo" v={p.logo.kind} o={{ myfoto: 'MyFotoPM', image: 'Własny plik', none: 'Bez logo' }} on={k => edit(q => { q.logo.kind = k })} />{p.logo.kind === 'image' && <><FileBtn accept={IMG} on={f => void importPhotos(f.slice(0, 1), ids => edit(q => { q.logo.photo = ids[0]; q.photos = q.photos.filter(i => i !== ids[0]) }))}><Ico n="image" />{p.logo.photo ? 'Zmień logo' : 'Wybierz logo'}</FileBtn><p className="hint">Najlepiej PNG z przezroczystym tłem.</p></>}</Sec>
    <Sec t="Imieniny"><Check l="Pokazuj imieniny pod datą" v={S.names} on={v => edit(q => { q.settings.names = v })} />
      {S.names && <><Range l="Imion na dzień" v={S.nameCount} min={1} max={8} step={1} on={v => edit(q => { q.settings.nameCount = v }, 'nc')} />
        <Row l="Źródło"><select value={S.nameSource} onChange={e => edit(q => { q.settings.nameSource = e.target.value as NameSource })}>{Object.entries(NAME_SOURCES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}{S.customNames && <option value="wlasne">Własny plik: {S.customNamesLabel}</option>}</select></Row>
        {src && <p className="hint">{src.info} Licencja MIT. <a href={src.url} target="_blank" rel="noreferrer">Zobacz źródło</a></p>}
        <div className="btns"><button onClick={() => void saveFile(namesToCsv(S), 'imieniny.csv', 'text/csv').catch(err)}><Ico n="down" />Pobierz listę CSV</button><FileBtn accept=".csv,.json,.txt" on={f => void names(f[0])}>Wczytaj poprawioną</FileBtn></div></>}
    </Sec>
    <Sec t="Święta i siatka"><p className="hint">Dni ustawowo wolne są zawsze widoczne na czerwono.</p>
      {([['state', 'panstwowe'], ['religious', 'religijne'], ['custom', 'zwyczajowe']] as const).map(([k, t]) => <Check key={k} l={KIND_LABEL[t]} v={S[k]} on={v => edit(q => { q.settings[k] = v })} />)}
      <Check l="Numery tygodni" v={S.weekNumbers} on={v => edit(q => { q.settings.weekNumbers = v })} /><Check l="Miejsce na notatki" v={S.notes} on={v => edit(q => { q.settings.notes = v })} />
      <details><summary>Święta w {p.year} roku</summary><ul className="hols">{holidaysFor(p.year).map((h, i) => <li key={i} style={{ '--c': KIND_COLOR[h.kind] } as any}><b>{h.d}.{String(h.m + 1).padStart(2, '0')}</b><span>{h.name}<small>{KIND_LABEL[h.kind as HolidayKind]}, {WEEKDAYS_FULL[weekday(p.year, h.m, h.d)].toLowerCase()}</small></span></li>)}</ul><p className="hint">{HOLIDAY_SOURCE}</p></details></Sec>
    <Sec t="Druk"><Num l="Spad" unit="mm" v={S.bleed} min={0} max={10} step={0.5} on={v => edit(q => { q.settings.bleed = v }, 'bl')} /><Num l="Margines bezpieczeństwa" unit="mm" v={S.safe} min={0} max={20} step={0.5} on={v => edit(q => { q.settings.safe = v }, 'sf')} /></Sec>
    <Sec t="Moje kalendarze" right={<button onClick={() => { void saveNow().then(() => openProject(newProject(p.year))).then(saveNow) }}><Ico n="plus" />Nowy</button>}>
      <ul className="projs">{projects.map(q => <li key={q.id} aria-current={q.id === p.id}><button onClick={() => { if (q.id !== p.id) void saveNow().then(() => openProject(q)) }}><b>{q.name}</b><small>{q.year}, {q.format}, zmiana {new Date(q.updated).toLocaleDateString('pl-PL')}</small></button><button title="Kopiuj" aria-label={`Kopiuj ${q.name}`} onClick={() => { const c = structuredClone(q.id === p.id ? p : q); c.id = newId(); c.name = c.name.slice(0, 70) + ' – kopia'; void saveNow().then(() => openProject(c)).then(saveNow) }}><Ico n="copy" /></button><Sure l={<Ico n="trash" />} ask="Usuń" on={() => { void delProject(q.id).then(async () => { const rest = get().projects.filter(x => x.id !== q.id); set({ projects: rest }); if (q.id === p.id) { await openProject(rest[0] ?? newProject(p.year)); if (!rest.length) await saveNow() } toast('Usunięto kalendarz.') }).catch(err) }} /></li>)}</ul>
      <div className="btns"><button onClick={() => void exportProject(p).then(() => toast('Zapisano projekt ze zdjęciami.')).catch(err)}><Ico n="down" />Pobierz projekt</button><button onClick={() => void saveNow().then(backupAll).then(() => toast('Zapisano kopię wszystkich kalendarzy.')).catch(err)}>Kopia wszystkich</button><FileBtn accept=".zip" on={f => void saveNow().then(() => importFile(f[0])).then(async l => { set({ projects: [...l, ...get().projects] }); await openProject(l[0]); toast(`Wczytano kalendarze: ${l.length}.`) }).catch(err)}>Wczytaj z pliku</FileBtn></div>
      <p className="hint">Zdjęcia i projekty zostają w tej przeglądarce i nigdzie nie są wysyłane. Pobierz kopię, zanim wyczyścisz dane przeglądarki.</p></Sec>
  </>
}

// ————————————————————————————— Strona i zaznaczony element
export function PagePanel() {
  const p = useApp(s => s.project), page = useApp(s => s.page), metas = useApp(s => s.metas), sel = useApp(s => s.sel), sc = useMemo(() => buildScene(p, page, metas), [p, page, metas]), st = pageOf(p, page), e = sc.els.find(x => x.id === sel)
  const layouts = page < 0 ? COVER_LAYOUTS : MONTH_LAYOUTS
  const thumbs = useMemo(() => Object.keys(layouts).map(k => { const q = structuredClone(p), s = pageOf(q, page); s.layout = k; s.ov = {}; s.extra = []; return [k, q] as const }), [page, p.year, p.color, p.fonts, p.settings, st.photo.id, st.more, st.gallery, st.color, p.title])
  const add = (kind: 'text' | 'icon' | 'photo', id: string | null = null) => { const n = newId(); edit(q => { pageOf(q, page).extra.push({ id: n, kind, x: 60, y: 60, w: kind === 'text' ? 90 : kind === 'icon' ? 20 : 60, h: kind === 'text' ? 12.5 : kind === 'icon' ? 20 : 45, rot: 0, text: 'Twój tekst', size: 10, font: q.fonts.title, bold: false, color: kind === 'text' ? sc.pal.primary : sc.pal.accent, icon: 'heart', photo: placement(id), round: true }) }); set({ sel: n }) }
  const hidden = sc.els.filter(x => x.hidden)
  return <>
    {e ? <Inspector key={page + e.id} e={e} /> : <p className="hint top">Kliknij element na stronie, żeby go przesunąć, powiększyć albo zmienić. Kliknięty dzień otwiera dodawanie własnej daty.</p>}
    {page >= 0 && !e && <Sec t={`Własne daty: ${MONTHS[page].toLowerCase()}`}><DateList list={p.events.filter(x => x.month === page && (x.yearly || x.year === p.year))} /><button onClick={() => addDate()}><Ico n="plus" />Dodaj datę</button></Sec>}
    {slotOf(e?.id) < 0 && <Sec t={st.gallery.n > 1 ? 'Zdjęcia strony' : 'Zdjęcie strony'}>{st.gallery.n > 1 ? <SlotStrip /> : <PhotoTools slot={0} />}</Sec>}
    {page >= 0 && <GallerySec />}
    <Sec t="Układ strony"><div className="lays">{thumbs.map(([k, q]) => <button key={k} aria-pressed={st.layout === k} onClick={() => edit(d => { const s = pageOf(d, page); s.layout = k; s.ov = {} })}><PageView p={q} page={page} metas={metas} /><small>{layouts[k]}</small></button>)}</div>
      {page >= 0 && <button onClick={() => { edit(d => { d.months.forEach(m => { if (m !== d.months[page]) { m.layout = d.months[page].layout; m.ov = structuredClone(JSON.parse(JSON.stringify(d.months[page].ov))); delete m.ov.month?.text } }) }); toast('Układ i położenie elementów przeniesiono na wszystkie miesiące.') }}>Użyj tego układu we wszystkich miesiącach</button>}</Sec>
    <Sec t="Dodaj element"><div className="btns"><button onClick={() => add('text')}><Ico n="font" />Tekst</button><button onClick={() => add('icon')}><Ico n="heart" />Ikona</button><FileBtn accept={IMG} on={f => void importPhotos(f.slice(0, 1), ids => add('photo', ids[0]))}><Ico n="image" />Zdjęcie</FileBtn></div></Sec>
    {page >= 0 && p.settings.notes && <Sec t="Notatka na stronie"><textarea rows={3} value={st.notes} maxLength={2000} placeholder="Zostaw puste, żeby wydrukować same linie" onChange={v => edit(q => { pageOf(q, page).notes = v.target.value }, 'nt' + page)} /></Sec>}
    {(hidden.length > 0 || Object.keys(st.ov).length > 0) && <Sec t="Ukryte i zmienione">{hidden.map(h => <button key={h.id} onClick={() => patchEl(page, h, { hidden: undefined }, '')}><Ico n="eye" />Pokaż: {h.label}</button>)}<button onClick={() => edit(q => { pageOf(q, page).ov = {} })}><Ico n="undo" />Przywróć układ strony</button></Sec>}
  </>
}
/** Ramki strony: kliknięcie wybiera tę, do której trafi zdjęcie. */
function SlotStrip() {
  const p = useApp(s => s.project), page = useApp(s => s.page), sel = useApp(s => s.sel), metas = useApp(s => s.metas), st = pageOf(p, page), l = slots(st), left = l.filter(f => !f.id).length
  return <>
    <div className="slots">{l.map((f, i) => { const m = f.id ? metas[f.id] : null; return <button key={i} aria-pressed={slotOf(sel) === i} aria-label={`Ramka ${i + 1}${m ? '' : ', pusta'}`} onClick={() => set({ sel: 'g' + i })}>{m ? <img src={m.url} alt="" /> : <Ico n="plus" />}<b>{i + 1}</b></button> })}</div>
    {slotOf(sel) < 0 && <><FileBtn className="pri" accept={IMG} multiple on={f => void importPhotos(f, ids => edit(q => { const s = pageOf(q, page); fillSlots(s, ids, target(s, null)) }))}><Ico n="image" />{left ? `Dodaj zdjęcia (wolne ramki: ${left})` : 'Dodaj zdjęcia'}</FileBtn><p className="hint">Możesz wybrać kilka plików naraz. Kliknij ramkę, żeby zmienić w niej zdjęcie lub kadr.</p></>}
  </>
}
function GallerySec() {
  const p = useApp(s => s.project), page = useApp(s => s.page), st = p.months[page], g = st.gallery, up = (o: Partial<Gallery>, k = '') => edit(q => { Object.assign(q.months[page].gallery, o) }, k && k + page), opts = ARRANGE[g.n]
  const count = (n: number) => { edit(q => setCount(q.months[page], n)); const s = slotOf(get().sel); if (s >= 0) set({ sel: null }) }
  return <Sec t="Ile zdjęć w miesiącu"><Seg label="Liczba zdjęć" v={String(g.n)} o={Array.from({ length: MAX_PHOTOS }, (_, i): [string, string] => [String(i + 1), String(i + 1)])} on={v => count(+v)} />
    {opts && <><div className="arrs" role="radiogroup" aria-label="Rozkład zdjęć">{opts.map((a, i) => <button key={a.label} role="radio" aria-checked={arrangement(g) === a} title={a.label} aria-label={a.label} onClick={() => edit(q => { const s = q.months[page]; s.gallery.arr = i; clearCells(s) })}><svg viewBox="0 0 60 40" aria-hidden>{a.c.map((c, j) => <rect key={j} x={c[0] * 60 + 1.5} y={c[1] * 40 + 1.5} width={c[2] * 60 - 3} height={c[3] * 40 - 3} rx="1.5" fill="currentColor" />)}</svg></button>)}</div>
      <span className="lab">Obwódka wokół zdjęć</span><Seg label="Rodzaj obwódki" v={g.style} o={FRAMES} on={v => up({ style: v })} />
      {g.style !== 'brak' && <><Range l="Grubość obwódki" v={g.width} min={0.2} max={6} step={0.1} f={v => (v * scaleOf(p)).toFixed(1).replace('.', ',') + ' mm'} on={v => up({ width: v }, 'gw')} /><Check l="Kolor dobrany do strony" v={!g.color} on={v => up({ color: v ? null : '#ffffff' })} />{g.color && <div className="wcol"><button aria-label="Biały" aria-pressed={g.color === '#ffffff'} style={{ background: '#ffffff' }} onClick={() => up({ color: '#ffffff' })} /><button aria-label="Czarny" aria-pressed={g.color === '#111111'} style={{ background: '#111111' }} onClick={() => up({ color: '#111111' })} /><button aria-label="Złoty" aria-pressed={g.color === '#c9a24b'} style={{ background: '#c9a24b' }} onClick={() => up({ color: '#c9a24b' })} /><ColorPick v={g.color} on={c => up({ color: c }, 'gc')} /></div>}</>}
      <Range l="Odstęp między zdjęciami" v={g.gap} min={0} max={15} step={0.5} f={v => (v * scaleOf(p)).toFixed(1).replace('.', ',') + ' mm'} on={v => up({ gap: v }, 'gg')} /><Range l="Zaokrąglenie rogów" v={g.radius} min={0} max={20} step={0.5} f={v => (v * scaleOf(p)).toFixed(1).replace('.', ',') + ' mm'} on={v => up({ radius: v }, 'gr')} /></>}
    <button onClick={() => { edit(q => { const a = JSON.parse(JSON.stringify(q.months[page].gallery)) as Gallery; q.months.forEach((m, i) => { if (i !== page) { m.gallery = { ...a }; clearCells(m) } }) }); toast('Ten sam zestaw ramek jest teraz we wszystkich miesiącach. Zdjęcia dodaj w każdym z nich.') }}>Tak samo we wszystkich miesiącach</button></Sec>
}
function PhotoTools({ slot }: { slot: number }) {
  const p = useApp(s => s.project), page = useApp(s => s.page), metas = useApp(s => s.metas), st = pageOf(p, page), f = getSlot(st, slot), m = f.id ? metas[f.id] : null, up = (o: Partial<typeof f>, k: string) => edit(q => { Object.assign(editSlot(pageOf(q, page), slot), o) }, k && k + page + slot)
  const el = useMemo(() => buildScene(p, page, metas).els.find(e => slotOf(e.id) === slot), [p, page, metas, slot]), dpi = el && m ? Math.round(25.4 / (placeMatrix(m.w, m.h, el.x, el.y, el.w, el.h, f).s * scaleOf(p))) : 0
  if (page < 0 && p.cover.layout === 'kolaz') return <p className="hint">Kolaż składa się ze zdjęć dwunastu miesięcy. Zmień je na stronach miesięcy.</p>
  return <>
    <FileBtn className="pri" accept={IMG} multiple={page >= 0} on={l => void importPhotos(l, ids => edit(q => { if (page < 0) q.cover.photo = placement(ids[0]); else fillSlots(q.months[page], ids, slot) }))}><Ico n="image" />{m ? 'Zmień zdjęcie' : 'Dodaj swoje zdjęcie'}</FileBtn>
    {page >= 0 && st.gallery.n === 1 && <p className="hint">Wybierz kilka plików naraz, a program sam ułoży je w ramkach (do {MAX_PHOTOS}).</p>}
    {m && <p className={'dpi ' + (dpi < 150 ? 'bad' : dpi < 240 ? 'mid' : 'good')}>{dpi} DPI w druku {p.format}: {dpi < 150 ? 'za mało, będzie nieostre' : dpi < 240 ? 'wystarczy, ale nie idealnie' : 'dobra jakość'}</p>}
    {p.photos.length > 0 && <div className="strip">{p.photos.map(i => metas[i] && <button key={i} aria-pressed={i === f.id} aria-label={`Użyj: ${metas[i].name}`} onClick={() => edit(q => setSlot(pageOf(q, page), slot, placement(i)))}><img src={metas[i].url} alt="" /></button>)}</div>}
    <Range l="Powiększenie" v={f.zoom} min={1} max={5} step={0.01} f={v => Math.round(v * 100) + '%'} on={v => up({ zoom: v }, 'zm')} />
    <Range l="Obrót" v={f.rot} min={-180} max={180} step={0.5} f={v => v + '°'} on={v => up({ rot: v }, 'rt')} />
    <div className="btns"><button onClick={() => up({ rot: ((f.rot + 90 + 180) % 360) - 180 }, '')}><Ico n="rot" />Obróć o 90°</button><button onClick={() => up({ zoom: 1, px: 0, py: 0, rot: 0 }, '')}>Wyzeruj kadr</button>{m && <button onClick={() => edit(q => setSlot(pageOf(q, page), slot, placement()))}><Ico n="trash" />Usuń</button>}</div>
  </>
}
function Inspector({ e }: { e: El }) {
  const p = useApp(s => s.project), page = useApp(s => s.page), frame = useApp(s => s.frameMode), metas = useApp(s => s.metas), up = (o: any, k = '') => patchEl(page, e, o, k && k + e.id + page), ex = e.extra ? pageOf(p, page).extra.find(x => x.id === e.id) : null
  const txt = (v: string) => { if (page < 0 && e.id === 'month') edit(q => { q.title = v }, 'title'); else if (page < 0 && e.id === 'sub') edit(q => { q.subtitle = v }, 'sub'); else up({ text: v }, 'tx') }
  const auto = !!(e.id === 'year' || e.id === 'num')
  return <Sec t={e.label} right={<button className="ic" aria-label="Zamknij" onClick={() => set({ sel: null })}><Ico n="x" /></button>}>
    {slotOf(e.id) >= 0 && <>{e.id !== 'photo' && <SlotStrip />}<Seg label="Co przesuwać" v={frame ? 'r' : 'k'} o={{ k: 'Kadruj zdjęcie', r: 'Zmień ramkę' }} on={v => set({ frameMode: v === 'r' })} /><p className="hint">{frame ? 'Przeciągnij ramkę lub jej rogi.' : 'Przeciągnij zdjęcie na stronie. Kółko myszy albo dwa palce zmieniają powiększenie.'}</p><PhotoTools slot={slotOf(e.id)} /></>}
    {e.type === 'text' && <>{auto ? <p className="hint">{e.id === 'year' ? 'Rok zmienisz na górnym pasku.' : 'Numer wynika z miesiąca.'}</p> : <textarea id="el-text" rows={2} maxLength={400} aria-label="Treść" value={page < 0 && e.id === 'month' ? p.title : e.text} onChange={v => txt(v.target.value)} />}
      <Range l="Wielkość" v={e.size!} min={2} max={90} step={0.5} f={v => (v * scaleOf(p)).toFixed(1).replace('.', ',') + ' mm'} on={v => up({ size: v, h: v * 1.25 }, 'sz')} />
      <Seg label="Wyrównanie" v={e.align ?? 'left'} o={{ left: 'Do lewej', center: 'Środek', right: 'Do prawej' }} on={v => up({ align: v })} /><Check l="Pogrubienie" v={!!e.bold} on={v => up({ bold: v })} />
      <details><summary>Czcionka</summary><FontPick label="Czcionka elementu" v={e.font ?? p.fonts.body} sample={(e.text || 'Abc').split('\n')[0].slice(0, 12) || 'Abc'} on={f => up({ font: f })} /></details></>}
    {e.type === 'icon' && <IconPick v={e.icon!} on={i => edit(q => { const x = pageOf(q, page).extra.find(z => z.id === e.id); if (x) x.icon = i })} />}
    {ex?.kind === 'photo' && <><Range l="Powiększenie" v={ex.photo.zoom} min={1} max={5} step={0.01} f={v => Math.round(v * 100) + '%'} on={v => edit(q => { pageOf(q, page).extra.find(z => z.id === e.id)!.photo.zoom = v }, 'xz' + e.id)} />
      <Range l="Kadr w poziomie" v={ex.photo.px} min={-1} max={1} step={0.02} f={v => Math.round(v * 100) + '%'} on={v => edit(q => { pageOf(q, page).extra.find(z => z.id === e.id)!.photo.px = v }, 'xx' + e.id)} /><Range l="Kadr w pionie" v={ex.photo.py} min={-1} max={1} step={0.02} f={v => Math.round(v * 100) + '%'} on={v => edit(q => { pageOf(q, page).extra.find(z => z.id === e.id)!.photo.py = v }, 'xy' + e.id)} />
      <Check l="Zaokrąglone rogi" v={ex.round} on={v => edit(q => { pageOf(q, page).extra.find(z => z.id === e.id)!.round = v })} />{!ex.photo.id || !metas[ex.photo.id] ? <p className="hint">Brak pliku zdjęcia.</p> : null}</>}
    {(e.type === 'text' || e.type === 'icon' || e.type === 'logo' || e.type === 'notes' || e.type === 'badge') && !(e.type === 'logo' && p.logo.kind === 'image') && <ColorPick v={e.color ?? '#7b3f98'} on={c => up({ color: c }, 'cl')} />}
    {e.type === 'grid' && <p className="hint">Kliknij dzień, żeby dodać własną datę, a wiersz z nazwami dni, żeby zaznaczyć siatkę. Przeciągnij siatkę lub jej rogi, żeby zmienić położenie i rozmiar.</p>}
    {e.type !== 'grid' && e.id !== 'photo' && (slotOf(e.id) < 0 || frame) && <Range l="Obrót elementu" v={e.rot ?? 0} min={-180} max={180} step={1} f={v => v + '°'} on={v => up({ rot: v }, 'ro')} />}
    <div className="btns">{ex ? <button onClick={() => { edit(q => { const s = pageOf(q, page); s.extra = s.extra.filter(x => x.id !== e.id) }); set({ sel: null }) }}><Ico n="trash" />Usuń</button> : <><button onClick={() => { up({ hidden: true }); set({ sel: null }) }}>Ukryj</button>{pageOf(p, page).ov[e.id] && <button onClick={() => edit(q => { delete pageOf(q, page).ov[e.id] })}><Ico n="undo" />Przywróć</button>}
      {page >= 0 && pageOf(p, page).ov[e.id] && <button onClick={() => { edit(q => { const o = JSON.parse(JSON.stringify(q.months[page].ov[e.id])); if (e.id === 'month') delete o.text; q.months.forEach(m => { if (m.layout === q.months[page].layout) m.ov[e.id] = { ...m.ov[e.id], ...o } }) }); toast('Zmiana przeniesiona na miesiące z tym samym układem.') }}>We wszystkich miesiącach</button>}</>}</div>
  </Sec>
}

// ————————————————————————————— Zdjęcia
function SampleBtn() {
  const n = useApp(s => s.samples), p = useApp(s => s.project)
  if (n === null && p.photos.some(isSample)) return <button onClick={() => { edit(clearSamples); samplesSeen(); toast('Usunięto przykładowe zdjęcia. Możesz cofnąć.') }}><Ico n="trash" />Usuń przykładowe zdjęcia</button>
  return <button disabled={n !== null} onClick={() => void loadSamples().catch(err)}><Ico n="camera" />{n === null ? 'Załaduj przykładowe zdjęcia' : `Wczytuję zdjęcie ${n + 1} z 12…`}</button>
}
export function PhotosPanel() {
  const p = useApp(s => s.project), metas = useApp(s => s.metas), page = useApp(s => s.page), sel = useApp(s => s.sel), pages = [-1, ...MONTHS.keys()], free = p.photos.filter(i => i !== p.logo.photo && !isSample(i) && !pages.some(k => slots(pageOf(p, k)).some(f => f.id === i))).length, empty = pages.reduce((a, i) => a + slots(pageOf(p, i)).filter(f => !f.id || isSample(f.id)).length, 0)
  return <>
    <Sec t="Biblioteka zdjęć"><FileBtn className="pri" accept={IMG} multiple on={f => void importPhotos(f, () => { if (get().project.photos.some(isSample)) distribute() })}><Ico n="image" />Dodaj zdjęcia</FileBtn><SampleBtn />
      {p.photos.length ? <p className="hint">Kliknij zdjęcie, aby ustawić je na stronie „{pname(page)}”, albo przeciągnij je na wybraną ramkę.</p> : <p className="hint">Wybierz naraz kilkanaście zdjęć, a program rozłoży je na okładkę i miesiące. JPG, PNG lub WebP; do druku A3 najlepiej od 12 megapikseli.</p>}
      {free > 0 && empty > 0 && <button onClick={() => { distribute(); toast('Zdjęcia rozłożone. Zamiana: wybierz stronę i kliknij inne zdjęcie.') }}>Rozłóż na puste miejsca ({Math.min(free, empty)})</button>}
      <div className="lib">{p.photos.map(i => { const m = metas[i], on = pages.filter(q => slots(pageOf(p, q)).some(f => f.id === i)); return m && <figure key={i}><button aria-pressed={on.includes(page)} draggable onDragStart={e => e.dataTransfer.setData('text/photo', i)} onClick={() => edit(q => { const s = pageOf(q, page); setSlot(s, target(s, sel), placement(i)) })}><img src={m.url} alt={m.name} /></button><figcaption>{on.length ? on.map(pname).join(', ') : 'nieużyte'}<small>{m.w} × {m.h}</small></figcaption><button className="ic" aria-label={`Usuń ${m.name}`} onClick={() => { edit(q => { q.photos = q.photos.filter(x => x !== i); for (const s of [q.cover, ...q.months]) { [s.photo, ...s.more].forEach((f, k) => { if (f.id === i) setSlot(s, k, placement()) }); s.extra = s.extra.filter(x => x.photo.id !== i) } }); toast('Usunięto zdjęcie z kalendarza. Możesz cofnąć.') }}><Ico n="trash" s={15} /></button></figure> })}</div></Sec>
  </>
}

// ————————————————————————————— Własne daty
function DateList({ list }: { list: CalEvent[] }) {
  const y = useApp(s => s.project.year); if (!list.length) return null
  return <ul className="evs">{[...list].sort((a, b) => a.month - b.month || a.day - b.day).map(e => <li key={e.id} style={{ '--c': e.color } as any}><Ico n={e.icon} /><button type="button" title="Zmień" onClick={() => set({ nav: 'wydarzenia', editEvent: e.id, day: null, page: e.month, view: 'page', panel: true })}><b>{eventLabel(e, y)}</b><small>{e.day} {MONTHS_GEN[e.month]}{e.yearly ? ', co roku' : ` ${e.year}`}{!e.yearly && e.year !== y ? ' (inny rok niż kalendarz)' : ''}</small></button><button type="button" className="ic" aria-label={`Usuń ${e.name}`} onClick={() => { edit(x => { x.events = x.events.filter(z => z.id !== e.id) }); if (get().editEvent === e.id) set({ editEvent: null }); toast('Usunięto datę. Możesz cofnąć.') }}><Ico n="trash" s={16} /></button></li>)}</ul>
}
const PRE: [string, string, string][] = [['Urodziny żony', 'cake', '#ad1457'], ['Urodziny dziecka', 'baby', '#1565c0'], ['Rocznica ślubu', 'gem', '#7b3f98'], ['Wyjazd na wakacje', 'plane', '#00796b'], ['Dzień lenia', 'sofa', '#5d4037'], ['Dzień pizzy', 'pizza', '#d8611a'], ['Dzień kota', 'cat', '#4b3fb5'], ['Lot dronem', 'drone', '#37474f']]
export function EventsPanel() {
  const p = useApp(s => s.project), page = useApp(s => s.page), day = useApp(s => s.day), editing = useApp(s => s.editEvent)
  const blank = (): CalEvent => ({ id: '', name: '', desc: '', day: day?.[1] ?? 1, month: day?.[0] ?? Math.max(0, page), year: p.year, yearly: true, color: '#7b3f98', icon: 'cake', since: null })
  const [d, setD] = useState<CalEvent>(blank), [q, setQ] = useState(''), name = useRef<HTMLInputElement>(null)
  useEffect(() => { const e = p.events.find(x => x.id === editing); setD(e ? { ...e } : day ? { ...blank(), name: d.id ? '' : d.name } : blank()); if (day || e) name.current?.focus() }, [day, editing])
  const max = daysInMonth(d.yearly ? 2024 : d.year, d.month), up = (o: Partial<CalEvent>) => setD(x => { const n = { ...x, ...o }; n.day = Math.min(n.day, daysInMonth(n.yearly ? 2024 : n.year, n.month)); return n })
  const save = (ev: React.FormEvent) => {
    ev.preventDefault(); if (!d.name.trim()) { toast('Wpisz, co to za dzień, np. Urodziny Ani.', true); name.current?.focus(); return }
    const e = { ...d, name: d.name.trim(), id: d.id || newId() }
    edit(x => { const i = x.events.findIndex(z => z.id === e.id); if (i >= 0) x.events[i] = e; else x.events.push(e) })
    toast(d.id ? 'Zapisano zmiany.' : `Dodano: ${e.name}, ${e.day} ${MONTHS_GEN[e.month]}.`); set({ page: e.month, view: 'page', sel: null, editEvent: null, day: null }); setD({ ...blank(), month: e.month, day: e.day, color: e.color, icon: e.icon })
  }
  const list = p.events.filter(e => (e.name + ' ' + e.desc).toLowerCase().includes(q.toLowerCase())), same = day && !d.id ? p.events.filter(e => e.month === day[0] && e.day === day[1] && (e.yearly || e.year === p.year)) : []
  return <>
    <Sec t={d.id ? 'Zmień datę' : 'Dodaj datę'}>
      {same.length > 0 && <><p className="hint">Tego dnia masz już:</p><DateList list={same} /></>}
      <form onSubmit={save}>
        <label className="fld"><span>Co to za dzień?</span><input id="nazwa-daty" ref={name} value={d.name} maxLength={80} autoComplete="off" placeholder="np. Urodziny Ani" onChange={e => up({ name: e.target.value })} /></label>
        {!d.id && <div className="chips" role="group" aria-label="Podpowiedzi">{PRE.map(([n, i, c]) => <button type="button" key={n} onClick={() => { up({ name: n, icon: i, color: c, yearly: i !== 'plane' }); name.current?.focus() }}><Ico n={i} s={15} />{n}</button>)}</div>}
        <div className="two"><Row l="Dzień"><select value={d.day} onChange={e => up({ day: +e.target.value })}>{Array.from({ length: max }, (_, i) => <option key={i}>{i + 1}</option>)}</select></Row><Row l="Miesiąc"><select value={d.month} onChange={e => up({ month: +e.target.value })}>{MONTHS_GEN.map((m, i) => <option key={m} value={i}>{m}</option>)}</select></Row></div>
        <Check l="Powtarzaj co roku" v={d.yearly} on={v => up({ yearly: v })} />
        {!d.yearly && <Row l="Rok"><input type="number" min="1900" max="2200" value={d.year} onChange={e => up({ year: +e.target.value })} /></Row>}
        <div className="btns"><button className="pri big" type="submit">{d.id ? 'Zapisz zmiany' : 'Dodaj do kalendarza'}</button>{d.id && <button type="button" onClick={() => { set({ editEvent: null, day: null }); setD(blank()) }}>Anuluj</button>}</div>
        <details className="more"><summary><i style={{ background: d.color }}><Ico n={d.icon} s={16} /></i>Ikona, kolor, wiek i opis</summary>
          {d.yearly && <label className="fld"><span>Rok urodzenia lub ślubu</span><input type="number" min="1000" max="2200" value={d.since ?? ''} placeholder="np. 1990, program dopisze wiek" onChange={e => up({ since: e.target.value ? +e.target.value : null })} /></label>}
          <label className="fld"><span>Opis pod nazwą</span><input value={d.desc} maxLength={200} placeholder="nieobowiązkowy" onChange={e => up({ desc: e.target.value })} /></label>
          <span className="lab">Ikona</span><IconPickForm v={d.icon} on={i => up({ icon: i })} /><span className="lab">Kolor</span><ColorPick v={d.color} on={c => up({ color: c })} /></details>
      </form></Sec>
    <Sec t={`Twoje daty (${p.events.length})`}>{p.events.length > 5 && <input value={q} aria-label="Szukaj daty" placeholder="Szukaj" onChange={e => setQ(e.target.value)} />}
      {!p.events.length && <p className="hint">Jeszcze nic tu nie ma. Datę dodasz też, klikając dzień na stronie miesiąca.</p>}
      <DateList list={list} /></Sec>
  </>
}
const IconPickForm = IconPick

// ————————————————————————————— Kolory
const PL: [keyof Palette, string][] = [['primary', 'Główny'], ['secondary', 'Uzupełniający'], ['accent', 'Akcent'], ['text', 'Tekst'], ['paper', 'Papier'], ['soft', 'Tło']]
export function ColorsPanel() {
  const p = useApp(s => s.project), page = useApp(s => s.page), metas = useApp(s => s.metas), st = pageOf(p, page), own = !!st.color, c = st.color ?? p.color, pal = paletteFor(p, page, metas), up = (f: (c: typeof p.color) => void, k = '') => edit(q => { f((pageOf(q, page).color ?? q.color) as any) }, k)
  const src = metas[st.photo.id ?? ''] ?? metas[artId(page, p)]
  return <>
    <Sec t="Skąd wziąć kolory"><Seg label="Tryb kolorów" v={c.mode} o={{ auto: 'Ze zdjęcia', theme: 'Motyw', custom: 'Własne' }} on={m => up(x => { if (m === 'custom') x.custom = { ...pal }; x.mode = m })} />
      {c.mode === 'auto' && <><p className="hint">Program odczytuje dominujące kolory zdjęcia i dobiera do nich paletę.</p><div className="dom">{src?.colors.map((k, i) => <i key={i} style={{ background: k }} />)}</div></>}
      {c.mode === 'auto' && !own && <Seg label="Zakres" v={p.color.scope} o={{ month: 'Każdy miesiąc osobno', global: 'Wszystko jak okładka' }} on={v => edit(q => { q.color.scope = v })} />}
      <Check l={`Osobne kolory tylko dla strony „${pname(page)}”`} v={own} on={v => edit(q => { pageOf(q, page).color = v ? { mode: q.color.mode, theme: q.color.theme, custom: { ...pal } } : null })} /></Sec>
    {c.mode === 'theme' && <Sec t="Gotowe motywy"><div className="themes">{p.topic.id && <button aria-pressed={c.theme === 'temat'} onClick={() => up(x => { x.theme = 'temat' })}><span>{TOPICS[p.topic.id].pal.map((q, i) => <i key={i} style={{ background: q }} />)}</span>{TOPICS[p.topic.id].label}</button>}<button aria-pressed={c.theme === 'sezony'} onClick={() => up(x => { x.theme = 'sezony' })}><span>{['zima', 'las', 'jezioro', 'jesien'].map(t => <i key={t} style={{ background: THEMES[t].p.primary }} />)}</span>Pory roku</button>{Object.entries(THEMES).map(([k, t]) => <button key={k} aria-pressed={c.theme === k} onClick={() => up(x => { x.theme = k })}><span>{[t.p.primary, t.p.secondary, t.p.accent, t.p.paper].map((q, i) => <i key={i} style={{ background: q }} />)}</span>{t.label}</button>)}</div></Sec>}
    <Sec t={`Paleta strony „${pname(page)}”`}><ul className="pal">{PL.map(([k, l]) => { const r = k === 'paper' || k === 'soft' ? null : contrast(pal[k], pal.paper); return <li key={k}><input type="color" aria-label={l} disabled={c.mode !== 'custom'} value={c.mode === 'custom' ? c.custom[k] : pal[k]} onChange={e => up(x => { x.custom[k] = e.target.value }, 'cc' + k)} /><span>{l}<small>{pal[k]}</small></span>{r && <em className={r >= 4.5 ? 'good' : r >= 3 ? 'mid' : 'bad'}>kontrast {r.toFixed(1).replace('.', ',')}</em>}</li> })}</ul><p className="hint">Tekst i kolor główny są w razie potrzeby przyciemniane lub rozjaśniane, żeby dały się przeczytać na papierze.{c.mode !== 'custom' && ' Aby zmieniać kolory ręcznie, wybierz „Własne”.'}</p></Sec>
  </>
}
export function FontsPanel() {
  const p = useApp(s => s.project), page = useApp(s => s.page)
  return <>{([['title', 'Tytuły i nazwy miesięcy', page < 0 ? 'Kalendarz' : MONTHS[page]], ['grid', 'Cyfry w kalendarium', '14 maja'], ['body', 'Imieniny, wydarzenia, podpisy', 'Małgorzata']] as const).map(([k, l, s]) => <Sec key={k} t={l}><FontPick label={l} v={p.fonts[k]} sample={s} on={f => edit(q => { q.fonts[k] = f })} /></Sec>)}<p className="hint">Wszystkie czcionki mają polskie znaki, są na otwartej licencji OFL i trafiają do pliku PDF.</p></>
}

// ————————————————————————————— Eksport
export function ExportPanel() {
  const p = useApp(s => s.project), page = useApp(s => s.page), metas = useApp(s => s.metas), [kind, setKind] = useState<PdfKind>('rgb'), [range, setRange] = useState<'all' | 'cover' | 'page' | 'months'>('all'), [bleed, setBleed] = useState(false), [marks, setMarks] = useState(false), [busy, setBusy] = useState<{ f: number; t: string } | null>(null), [img, setImg] = useState<'png' | 'jpg' | 'svg'>('jpg'), [dpi, setDpi] = useState('300'), stop = useRef(false)
  const warn = useMemo(() => preflight(p, metas), [p, metas]), pages = range === 'all' ? [-1, ...MONTHS.keys()] : range === 'months' ? [...MONTHS.keys()] : range === 'cover' ? [-1] : [page], pro = kind !== 'rgb'
  const run = async (f: () => Promise<void>) => { if (busy) return; stop.current = false; setBusy({ f: 0, t: 'Przygotowanie' }); await new Promise(r => setTimeout(r, 30)); try { await f() } catch (e) { err(e) } finally { setBusy(null) } }
  const base = `${p.name} ${p.format}${range === 'cover' ? ' okładka' : range === 'page' ? ' ' + pname(page).toLowerCase() : range === 'months' ? ' miesiące' : ''}`
  const pdf = () => run(async () => { const b = await buildPdf(p, metas, { kind, bleed, marks, dpi: 300, quality: 92, pages }, env((f, t) => setBusy({ f, t }), () => stop.current)); await saveFile(new Blob([b as BlobPart], { type: 'application/pdf' }), `${base} ${{ rgb: 'RGB', cmyk: 'CMYK', x4: 'PDF-X-4', x1a: 'PDF-X-1a' }[kind]}.pdf`); toast(`Gotowe: PDF, ${(b.length / 1048576).toFixed(1).replace('.', ',')} MB.`) })
  const images = () => run(async () => {
    const out: Record<string, Uint8Array> = {}
    for (const [i, q] of pages.entries()) { if (stop.current) throw new Error('Przerwano eksport.'); setBusy({ f: i / pages.length, t: `Strona ${i + 1} z ${pages.length}` }); out[`${pageName(p, q)}.${img}`] = img === 'svg' ? new TextEncoder().encode(await pageSvg(p, metas, q, bleed)) : await pageImage(p, metas, q, img, +dpi, bleed) }
    const k = Object.keys(out); if (k.length === 1) await saveFile(new Blob([out[k[0]] as BlobPart], { type: img === 'svg' ? 'image/svg+xml' : img === 'png' ? 'image/png' : 'image/jpeg' }), k[0]); else await saveFile(zipFiles(out), `${base} ${img.toUpperCase()}.zip`, 'application/zip')
    toast('Gotowe.')
  })
  return <>
    <Sec t="Co wyeksportować"><Seg label="Zakres" v={range} o={{ all: 'Cały kalendarz', cover: 'Okładka', page: page < 0 ? 'Ta strona' : MONTHS[page], months: '12 miesięcy' }} on={setRange} /><Seg label="Format" v={p.format} o={{ A4: 'A4, 210 × 297', A3: 'A3, 297 × 420' }} on={f => edit(q => { q.format = f })} /></Sec>
    <Sec t="PDF do druku"><div className="kinds" role="radiogroup" aria-label="Rodzaj PDF">{(Object.keys(PDF_KINDS) as PdfKind[]).map(k => <button key={k} role="radio" aria-checked={k === kind} onClick={() => { setKind(k); if (k !== 'rgb' && !pro) { setBleed(true); setMarks(true) } }}><b>{PDF_KINDS[k].label}</b><small>{PDF_KINDS[k].desc}</small></button>)}</div>
      <Check l={`Spad ${p.settings.bleed} mm`} hint="Dla drukarni, która przycina arkusze" v={bleed} on={setBleed} /><Check l="Znaczniki cięcia i pasery" v={marks} on={setMarks} />
      <button className="pri big" disabled={!!busy} onClick={() => void pdf()}><Ico n="down" />Pobierz PDF</button>
      <p className="hint">Zdjęcia 300 DPI, czcionki osadzone, napisy wektorowe. {pro ? 'Przed dużym nakładem poproś drukarnię o wydruk próbny lub kontrolę pliku.' : 'Do domowej drukarki zostaw spad i znaczniki wyłączone.'}</p></Sec>
    <Sec t="Obrazy"><Seg label="Rodzaj obrazu" v={img} o={{ jpg: 'JPG', png: 'PNG', svg: 'SVG' }} on={setImg} />{img !== 'svg' ? <Seg label="Rozdzielczość" v={dpi} o={[['100', '100 DPI, na ekran'], ['200', '200 DPI'], ['300', '300 DPI, druk']]} on={setDpi} /> : <p className="hint">Kalendarium i napisy jako krzywe, zdjęcie jako obraz w środku pliku.</p>}
      <div className="btns"><button disabled={!!busy} onClick={() => void images()}><Ico n="down" />Pobierz {img.toUpperCase()}{pages.length > 1 ? ' (ZIP)' : ''}</button><button disabled={!!busy} onClick={() => void run(async () => { await saveFile(await contactSheet(p, metas), `${p.name} podgląd wszystkich stron.jpg`); toast('Gotowe.') })}>Podgląd 13 stron w JPG</button></div></Sec>
    <Sec t={warn.length ? `Kontrola przed drukiem: ${warn.length}` : 'Kontrola przed drukiem'}>{warn.length ? <ul className="warn">{warn.slice(0, 40).map((w, i) => <li key={i} className={w.level}><button onClick={() => set({ page: w.page, view: 'page', sel: w.el ?? null, nav: 'strona' })}><b>{pname(w.page)}</b>{w.msg}</button></li>)}</ul> : <p className="hint">Wszystko w porządku: zdjęcia mają dość pikseli, a teksty mieszczą się na stronach.</p>}</Sec>
    {busy && <div className="job" role="status"><p>{busy.t}</p><progress value={busy.f} max={1} /><button onClick={() => { stop.current = true }}>Przerwij</button></div>}
  </>
}
