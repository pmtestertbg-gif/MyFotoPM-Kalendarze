export interface Palette { primary: string; secondary: string; accent: string; text: string; paper: string; soft: string }
export type FontId = 'Kaushan' | 'Pacifico' | 'Caveat' | 'Playfair' | 'Cormorant' | 'Montserrat' | 'Lato' | 'Oswald' | 'Barlow' | 'Nunito'
export type MonthLayout = 'fala' | 'premium' | 'rodzinny' | 'minimal' | 'nowoczesny' | 'pelne'
export type CoverLayout = 'gorski' | 'premium' | 'rodzinny' | 'minimal' | 'nowoczesny' | 'kolaz'
export type StyleId = 'przyrodniczy' | 'premium' | 'rodzinny' | 'minimal' | 'nowoczesny' | 'sezonowy'
/** Kadr zdjęcia: zoom ≥ 1, przesunięcie px/py w zakresie -1…1 (zawsze bez pustych rogów), obrót w stopniach. */
export interface Placement { id: string | null; zoom: number; px: number; py: number; rot: number }
export interface Override { x?: number; y?: number; w?: number; h?: number; rot?: number; size?: number; text?: string; font?: FontId; bold?: boolean; color?: string; hidden?: boolean; align?: 'left' | 'center' | 'right' }
export interface Extra { id: string; kind: 'text' | 'icon' | 'photo'; x: number; y: number; w: number; h: number; rot: number; text: string; size: number; font: FontId; bold: boolean; color: string; icon: string; photo: Placement; round: boolean }
export type ColorMode = 'auto' | 'theme' | 'custom'
export interface ColorChoice { mode: ColorMode; theme: string; custom: Palette }
/** Zestaw zdjęć na stronie: liczba, rozkład i obwódka wokół każdego (mm w skali A4). color = null: dobierany do strony. */
export interface Gallery { n: number; arr: number; gap: number; width: number; style: 'linia' | 'podwojna' | 'passe' | 'polaroid' | 'brak'; color: string | null; radius: number }
export interface PageState { layout: string; photo: Placement; more: Placement[]; gallery: Gallery; ov: Record<string, Override>; extra: Extra[]; notes: string; color: ColorChoice | null }
export interface CalEvent { id: string; name: string; desc: string; day: number; month: number; year: number; yearly: boolean; color: string; icon: string; since: number | null }
export type NameSource = 'scienny' | 'rozszerzony' | 'api' | 'wlasne'
export interface Settings {
  names: boolean; nameCount: number; nameSource: NameSource; customNames: string[][] | null; customNamesLabel: string
  state: boolean; religious: boolean; custom: boolean; weekNumbers: boolean; notes: boolean; descriptions: boolean; safe: number; bleed: number
}
/** Motyw tematyczny: ilustracje, oprawa i emblemat. id = null oznacza zwykły kalendarz. */
export interface TopicChoice { id: string | null; decor: 'tapeta' | 'rysunek' | 'znak' | 'ramka' | 'brak'; strength: number; badge: boolean; art: boolean; tone: 'zywe' | 'spokojne' }
export interface Project {
  v: 1; id: string; name: string; year: number; format: 'A4' | 'A3'; style: StyleId
  title: string; subtitle: string
  cover: PageState; months: PageState[]; events: CalEvent[]; settings: Settings
  topic: TopicChoice
  color: ColorChoice & { scope: 'month' | 'global' }
  fonts: { title: FontId; body: FontId; grid: FontId }
  logo: { kind: 'myfoto' | 'image' | 'none'; photo: string | null }
  photos: string[]; created: number; updated: number
}
export interface PhotoMeta { id: string; name: string; w: number; h: number; alpha: boolean; colors: string[]; url: string; bytes: number }
export type Metas = Record<string, PhotoMeta>
export type Mat = [number, number, number, number, number, number]
export type Overlay =
  | { k: 'grad'; x1: number; y1: number; x2: number; y2: number; stops: [number, string, number][] }
  | { k: 'fill'; d: string; color: string; op: number }
  | { k: 'line'; d: string; color: string; op: number; sw: number; m?: Mat }
/** Jedna lista prymitywów zasila podgląd, PNG/JPG, SVG i PDF – stąd zgodność podglądu z wydrukiem. */
export type Prim =
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number; m?: Mat; txt?: boolean; clip?: string }
  | { t: 'text'; s: string; font: string; size: number; x: number; y: number; fill: string; ls?: number; m?: Mat }
  | { t: 'img'; src: string; clip: string; x: number; y: number; w: number; h: number; im: Mat; iw: number; ih: number; over: Overlay[]; alpha: boolean; m?: Mat }
export interface El {
  id: string; label: string; type: 'photo' | 'text' | 'grid' | 'logo' | 'icon' | 'notes' | 'shape' | 'badge'
  x: number; y: number; w: number; h: number; rot?: number
  text?: string; font?: FontId; bold?: boolean; size?: number; color?: string; align?: 'left' | 'center' | 'right'; ls?: number; edit?: boolean
  photo?: Placement; art?: number; clip?: 'rect' | 'wave' | 'diag' | 'round' | 'arch'; ribbon?: string; over?: ('top' | 'bottom' | 'all')[]; panels?: string[]
  slot?: number; frame?: Pick<Gallery, 'style' | 'width' | 'radius'> & { color: string; bg: string }
  icon?: string; obj?: string; d?: string; grid?: GridLook; extra?: boolean; hidden?: boolean
}
export interface GridLook { lines: 'none' | 'rows' | 'cells'; align: 'center' | 'left'; head: 'plain' | 'bar' | 'line'; numK?: number; onPanel?: boolean }
