import { TOPICS } from '../data/topics'
/** Obiekty 3D (obrazy WebP z przezroczystością) leżą obok programu w folderze „obiekty” i wczytują się dopiero dla wybranego motywu. */
export interface Obj { im: ImageBitmap; blob: Blob; url: string; w: number; h: number }
const done = new Map<string, Obj>(), wait = new Map<string, Promise<Obj | null>>()
const script = (k: string) => new Promise<boolean>(ok => {
  const s = document.createElement('script'); s.src = `${import.meta.env.DEV ? '/docs/' : ''}obiekty/${k}.js`
  s.onload = () => { s.remove(); ok(true) }; s.onerror = () => { s.remove(); ok(false) }; document.head.append(s)
})
async function one(k: string): Promise<Obj | null> {
  if (!await script(k)) { wait.delete(k); return null }
  const box = (self as any).MFPM_OBIEKTY, b = atob(box[k]); delete box[k]
  const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i)
  const blob = new Blob([a], { type: 'image/webp' }), im = await createImageBitmap(blob), o = { im, blob, url: URL.createObjectURL(blob), w: im.width, h: im.height }
  done.set(k, o); return o
}
export const object = (k: string) => done.get(k)
export const loadObject = (k: string) => { let p = wait.get(k); if (!p) wait.set(k, p = one(k)); return p }
/** Prawda, gdy wczytały się wszystkie obiekty motywu. Bez nich plakaty i emblemat używają ikon. */
export const loadObjects = async (topic: string) => (await Promise.all((TOPICS[topic]?.objs ?? []).map(loadObject))).every(Boolean)
