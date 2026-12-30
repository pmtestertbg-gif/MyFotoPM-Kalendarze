import { createRoot } from 'react-dom/client'
import { App } from './ui/App'
import { boot } from './store/store'
import { firstRun } from './store/samples'
import { initDownloads } from './store/files'
import { fontBytes } from './render/text'
import './ui/style.css'
for (const [n, w] of [['Barlow-Regular', '500'], ['Barlow-Bold', '700']]) { const f = new FontFace('KAL UI', fontBytes(n).buffer as ArrayBuffer, { weight: w }); void f.load().then(x => document.fonts.add(x)).catch(() => {}) }
{ const f = new FontFace('KAL Logo', fontBytes('Kaushan').buffer as ArrayBuffer); void f.load().then(x => document.fonts.add(x)).catch(() => {}) }
initDownloads()
createRoot(document.getElementById('root')!).render(<App />)
void boot().then(first => { if (first) void firstRun() })
