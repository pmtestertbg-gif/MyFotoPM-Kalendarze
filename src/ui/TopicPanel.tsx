import { useMemo, useState } from 'react'
import type { Project } from '../types'
import { MONTHS_GEN } from '../core/calendar'
import { CATEGORIES, TOPICS } from '../data/topics'
import { THUMBS } from '../data/thumbs'
import { DECORS } from '../render/decor'
import { applyTopic, isSample, newId } from '../store/project'
import { edit, set, toast, useApp } from '../store/store'
import { vividSet } from '../core/vivid'
import { Check, Ico, Range, Sec, Seg } from './bits'
import { PageView } from './Page'
export function TopicPanel() {
  const p = useApp(s => s.project), page = useApp(s => s.page), metas = useApp(s => s.metas), t = p.topic, T = t.id ? TOPICS[t.id] : null
  const [cat, setCat] = useState(() => Math.max(0, CATEGORIES.findIndex(c => t.id && t.id in c.items))), [q, setQ] = useState('')
  const list = q.trim() ? Object.entries(TOPICS).filter(([, v]) => v.label.toLowerCase().includes(q.trim().toLowerCase())) : Object.entries(CATEGORIES[cat].items)
  const pick = (id: string | null) => { const had = p.photos.some(isSample); edit(d => applyTopic(d, id)); set({ sel: null }); if (had && id && t.art) toast('Ilustracje motywu zastąpiły przykładowe zdjęcia. Możesz cofnąć.') }
  const up = (o: Partial<Project['topic']>, k = '') => edit(d => { Object.assign(d.topic, o) }, k)
  const samples = useMemo(() => (Object.keys(DECORS) as Project['topic']['decor'][]).map(k => [k, { ...p, topic: { ...p.topic, decor: k } } as Project] as const), [p])
  return <>
    <Sec t="Tematyka" right={t.id && <button onClick={() => pick(null)}>Bez motywu</button>}>
      <input type="search" value={q} aria-label="Szukaj motywu" placeholder="Szukaj, np. siatkówka" onChange={e => setQ(e.target.value)} />
      {!q.trim() && <div className="cats" role="tablist" aria-label="Kategorie">{CATEGORIES.map((c, i) => <button key={c.label} role="tab" aria-selected={i === cat} onClick={() => setCat(i)}><Ico n={c.icon} />{c.label}</button>)}</div>}
      <div className="topics">{list.map(([k, v]) => <button key={k} aria-pressed={t.id === k} onClick={() => pick(k)}><span style={{ background: t.tone === 'zywe' ? `linear-gradient(120deg, ${vividSet(k).slice(0, 4).join(', ')})` : `linear-gradient(135deg, ${v.pal[0]} 62%, ${v.pal[2]} 62%)` }}>{THUMBS[v.objs[0]] ? <img src={'data:image/webp;base64,' + THUMBS[v.objs[0]]} alt="" /> : <Ico n={v.icons[0]} s={26} />}</span>{v.label}</button>)}</div>
      {!list.length && <p className="hint">Nie ma takiego motywu. Napisz krócej albo wybierz kategorię.</p>}
      {!T && <p className="hint">Motyw zmienia kolory, tło pod kalendarium, podpis na okładce i ilustracje na stronach bez zdjęć. Twoje zdjęcia i wydarzenia zostają.</p>}
    </Sec>
    {T && <>
      <Sec t="Kolorystyka"><Seg label="Kolorystyka motywu" v={t.tone} o={{ zywe: 'Żywa, wielobarwna', spokojne: 'Spokojna' }} on={v => edit(d => { d.topic.tone = v; d.color.mode = 'theme'; d.color.theme = 'temat' })} /></Sec>
      <Sec t="Oprawa graficzna"><div className="lays">{samples.map(([k, d]) => <button key={k} aria-pressed={t.decor === k} onClick={() => up({ decor: k })}><PageView p={d} page={page} metas={metas} /><small>{DECORS[k]}</small></button>)}</div>
        {t.decor !== 'brak' && <Range l="Wyrazistość" v={t.strength} min={0.03} max={0.25} step={0.01} f={v => Math.round(v * 400) + '%'} on={v => up({ strength: v }, 'ts')} />}
        <Check l="Okrągły emblemat na zdjęciu" hint="Widać go na stronach z Twoimi zdjęciami; możesz go przeciągnąć" v={t.badge} on={v => up({ badge: v })} />
        <Check l="Ilustracje motywu na stronach bez zdjęć" v={t.art} on={v => up({ art: v })} /></Sec>
      {T.days && <Sec t="Święto branżowe">{T.days.map(([m, d, name]) => { const has = p.events.some(e => e.name === name && e.month === m - 1 && e.day === d); return <button key={name} disabled={has} onClick={() => { edit(x => { x.events.push({ id: newId(), name, desc: '', day: d, month: m - 1, year: x.year, yearly: true, color: T.pal[0], icon: T.icons[0], since: null }) }); toast(`Dodano: ${name}, ${d} ${MONTHS_GEN[m - 1]}.`) }}><Ico n={T.icons[0]} />{has ? 'Jest w kalendarzu: ' : 'Dodaj: '}{d} {MONTHS_GEN[m - 1]}, {name}</button> })}</Sec>}
    </>}
  </>
}
