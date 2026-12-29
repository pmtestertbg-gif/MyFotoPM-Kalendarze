/** Motywy tematyczne: zawody, instytucje, sport i hobby. draw = rysunek w tle (src/render/drawings.ts), pal = [główny, uzupełniający, akcent, tło]. */
export interface Topic { label: string; icons: string[]; draw: DrawKind; pal: [string, string, string, string]; sub: string; days?: [number, number, string][] }
export type DrawKind = 'ecg' | 'sleep' | 'molecule' | 'gears' | 'facets' | 'grain' | 'weld' | 'guilloche' | 'skyline' | 'columns' | 'bars' | 'pitch' | 'court' | 'net' | 'tennis' | 'lanes' | 'water' | 'road' | 'plates' | 'chalk' | 'blocks' | 'flames' | 'chevrons' | 'contour' | 'circuit' | 'staff' | 'bricks' | 'lens' | 'steam' | 'strands' | 'leaves'
export const CATEGORIES: { label: string; icon: string; items: Record<string, Topic> }[] = [
  { label: 'Szpital i zdrowie', icon: 'heart-pulse', items: {
    pielegniarka: { label: 'Pielęgniarka', icons: ['hand-heart', 'syringe', 'heart-pulse', 'thermometer', 'bandage', 'pill'], draw: 'ecg', pal: ['#0f7c86', '#f2a7b5', '#e5486b', '#eef8f8'], sub: 'Troska • Ciepło • Zdrowie', days: [[5, 12, 'Dzień Pielęgniarek']] },
    lekarz: { label: 'Lekarz', icons: ['stethoscope', 'heart-pulse', 'pill', 'brain', 'bone', 'clipboard-plus'], draw: 'ecg', pal: ['#1c4f8c', '#8fb8de', '#d8343f', '#eef4fa'], sub: 'Wiedza • Zdrowie • Zaufanie', days: [[4, 7, 'Światowy Dzień Zdrowia']] },
    anestezjolog: { label: 'Anestezjolog', icons: ['activity', 'wind', 'gauge', 'syringe', 'moon', 'monitor'], draw: 'sleep', pal: ['#35408f', '#8fa3e0', '#18b3a4', '#f0f2fb'], sub: 'Oddech • Spokój • Czujność', days: [[10, 16, 'Dzień Anestezjologii']] },
    ratownik: { label: 'Ratownik medyczny', icons: ['ambulance', 'siren', 'heart-pulse', 'cross', 'bandage', 'helicopter'], draw: 'ecg', pal: ['#c02418', '#f3b43a', '#1f5fa8', '#fdf1ee'], sub: 'Szybko • Pewnie • Razem', days: [[10, 13, 'Dzień Ratownictwa Med.']] },
    stomatolog: { label: 'Stomatolog', icons: ['tooth', 'smile', 'sparkles', 'shield-check', 'syringe', 'droplets'], draw: 'molecule', pal: ['#0a7ea4', '#9ddcec', '#f2894e', '#eef9fc'], sub: 'Uśmiech przez cały rok' },
    farmaceuta: { label: 'Farmaceuta', icons: ['pill', 'flask-conical', 'leaf', 'cross', 'test-tube', 'microscope'], draw: 'molecule', pal: ['#1f7a4d', '#a4d3b0', '#d8662c', '#eef8f1'], sub: 'Zdrowie • Rada • Zaufanie', days: [[9, 26, 'Dzień Aptekarza']] } } },
  { label: 'Produkcja i warsztat', icon: 'factory', items: {
    metal: { label: 'Obróbka metalu, CNC', icons: ['cog', 'bolt', 'drill', 'circle-gauge', 'cylinder', 'wrench'], draw: 'gears', pal: ['#2f4858', '#9fb2bf', '#f26a1b', '#eff3f5'], sub: 'Precyzja • Siła • Technika' },
    szklo: { label: 'Obróbka szkła', icons: ['gem', 'glass-water', 'diamond', 'wine', 'flame', 'sparkles'], draw: 'facets', pal: ['#0e7490', '#9be3ea', '#7c5ce0', '#edf9fb'], sub: 'Światło • Kształt • Blask' },
    drewno: { label: 'Obróbka drewna', icons: ['saw-blade', 'axe', 'tree-pine', 'hammer', 'ruler', 'trees'], draw: 'grain', pal: ['#7a4a21', '#d3a76c', '#4e7a3a', '#fbf4ea'], sub: 'Natura • Rzemiosło • Pasja' },
    spawacz: { label: 'Spawacz', icons: ['flame', 'zap', 'shield', 'anvil', 'wrench', 'glasses'], draw: 'weld', pal: ['#29323c', '#7fa6c9', '#ff7a1a', '#f1f3f5'], sub: 'Ogień • Stal • Pewna ręka' },
    budowa: { label: 'Budownictwo', icons: ['hard-hat', 'brick-wall', 'construction', 'shovel', 'ruler', 'house'], draw: 'bricks', pal: ['#a8481d', '#e4b48d', '#e9a800', '#fcf3ec'], sub: 'Fundament • Mur • Dach' },
    elektryk: { label: 'Elektryk, elektronik', icons: ['zap', 'plug', 'lightbulb', 'cpu', 'cable', 'gauge'], draw: 'circuit', pal: ['#22407a', '#8fb0e6', '#f0b400', '#eff3fb'], sub: 'Energia • Światło • Moc' } } },
  { label: 'Urząd i prawo', icon: 'landmark', items: {
    miasto: { label: 'Urząd miasta', icons: ['landmark', 'building-2', 'stamp', 'file-text', 'map', 'handshake'], draw: 'skyline', pal: ['#8c2332', '#d9a9a0', '#c79a2e', '#fbf1ef'], sub: 'Miasto • Ludzie • Wspólnota', days: [[5, 27, 'Dzień Samorządu']] },
    skarbowy: { label: 'Urząd skarbowy', icons: ['coins', 'calculator', 'receipt', 'percent', 'stamp', 'file-text'], draw: 'guilloche', pal: ['#1d5b45', '#a3c9b3', '#b8892b', '#eff6f2'], sub: 'Liczby • Porządek • Terminy', days: [[9, 21, 'Dzień KAS']] },
    statystyka: { label: 'Urząd statystyczny', icons: ['chart-column', 'chart-pie', 'chart-line', 'percent', 'calculator', 'database'], draw: 'bars', pal: ['#23508f', '#86b6e2', '#ef7d32', '#eef4fb'], sub: 'Dane • Analiza • Wnioski', days: [[3, 9, 'Dzień Statystyki']] },
    adwokat: { label: 'Adwokat, prawnik', icons: ['scale', 'gavel', 'scroll-text', 'landmark', 'briefcase-business', 'signature'], draw: 'columns', pal: ['#1f4a3a', '#b8a37a', '#a8762a', '#f5f2ea'], sub: 'Prawo • Rozwaga • Honor' } } },
  { label: 'Sport', icon: 'trophy', items: {
    pilka: { label: 'Piłka nożna', icons: ['football', 'goal', 'shirt', 'trophy', 'whistle', 'timer'], draw: 'pitch', pal: ['#1f7a34', '#9ed08a', '#e8b400', '#eff8ee'], sub: 'Drużyna • Gol • Emocje', days: [[5, 25, 'Światowy Dzień Piłki Nożnej']] },
    koszykowka: { label: 'Koszykówka', icons: ['basketball', 'shirt', 'trophy', 'timer', 'medal', 'star'], draw: 'court', pal: ['#b1430f', '#f1b27a', '#5b2a86', '#fdf2ea'], sub: 'Rzut • Skok • Zespół', days: [[12, 21, 'Światowy Dzień Koszykówki']] },
    siatkowka: { label: 'Siatkówka', icons: ['volleyball', 'shirt', 'trophy', 'medal', 'whistle', 'star'], draw: 'net', pal: ['#1555a5', '#f4d04a', '#e0433a', '#eef4fc'], sub: 'Serw • Blok • Zwycięstwo', days: [[7, 7, 'Światowy Dzień Siatkówki']] },
    tenis: { label: 'Tenis', icons: ['tennis', 'trophy', 'medal', 'timer', 'sun', 'star'], draw: 'tennis', pal: ['#a5482a', '#e8b79a', '#8aa80f', '#fbf1ec'], sub: 'Gem • Set • Mecz' },
    bieganie: { label: 'Bieganie', icons: ['footprints', 'timer', 'medal', 'route', 'heart-pulse', 'flag'], draw: 'lanes', pal: ['#b3281e', '#f0a58f', '#1f8a8a', '#fdf0ed'], sub: 'Start • Rytm • Meta' },
    plywanie: { label: 'Pływanie', icons: ['waves', 'droplets', 'medal', 'timer', 'glasses', 'trophy'], draw: 'water', pal: ['#0b6fa8', '#86d3ea', '#f28c28', '#ebf7fc'], sub: 'Woda • Oddech • Rekord' },
    rower: { label: 'Kolarstwo', icons: ['bike', 'mountain', 'route', 'timer', 'medal', 'cog'], draw: 'road', pal: ['#2c6b4f', '#a9cfae', '#ef5b2b', '#eff7f1'], sub: 'Droga • Wiatr • Wolność', days: [[6, 3, 'Światowy Dzień Roweru']] },
    silownia: { label: 'Siłownia', icons: ['dumbbell', 'timer', 'heart-pulse', 'trophy', 'flame', 'medal'], draw: 'plates', pal: ['#2b2d33', '#9aa0a8', '#d62f2f', '#f2f3f4'], sub: 'Siła • Forma • Charakter' } } },
  { label: 'Szkoła i nauka', icon: 'graduation-cap', items: {
    nauczyciel: { label: 'Nauczyciel, szkoła', icons: ['graduation-cap', 'book-open', 'pencil', 'apple', 'bell', 'backpack'], draw: 'chalk', pal: ['#24584a', '#a7cbb9', '#e3a11b', '#f0f7f3'], sub: 'Wiedza • Ciekawość • Pasja' },
    przedszkole: { label: 'Przedszkole', icons: ['blocks', 'puzzle', 'palette', 'smile', 'rabbit', 'sun'], draw: 'blocks', pal: ['#7c3fa0', '#7ecbe0', '#f5a21d', '#faf2fc'], sub: 'Zabawa • Kolory • Przyjaźń', days: [[9, 20, 'Dzień Przedszkolaka']] },
    nauka: { label: 'Laboratorium, nauka', icons: ['flask-conical', 'atom', 'microscope', 'test-tube', 'lightbulb', 'brain'], draw: 'molecule', pal: ['#45389b', '#a79fe6', '#12a88f', '#f2f1fb'], sub: 'Pytanie • Próba • Odkrycie' } } },
  { label: 'Służby i natura', icon: 'shield', items: {
    strazak: { label: 'Straż pożarna', icons: ['flame', 'fire-extinguisher', 'siren', 'hard-hat', 'axe', 'bell'], draw: 'flames', pal: ['#b3190f', '#f4a63a', '#26384a', '#fdf0ec'], sub: 'Odwaga • Pomoc • Gotowość', days: [[5, 4, 'Dzień Strażaka']] },
    policja: { label: 'Policja', icons: ['shield', 'siren', 'badge', 'radio', 'car', 'star'], draw: 'chevrons', pal: ['#173a78', '#9db6dd', '#3f8fe0', '#eef3fb'], sub: 'Pomagamy i chronimy', days: [[7, 24, 'Święto Policji']] },
    lesnik: { label: 'Leśnik, myśliwy', icons: ['trees', 'binoculars', 'compass', 'bird', 'leaf', 'tree-pine'], draw: 'contour', pal: ['#35562a', '#b3bf83', '#b5651d', '#f4f6ea'], sub: 'Las • Cisza • Ścieżki' },
    rolnik: { label: 'Rolnik, ogrodnik', icons: ['tractor', 'sprout', 'shovel', 'sun', 'flower-2', 'droplets'], draw: 'leaves', pal: ['#4d7a1f', '#d8cf72', '#c9691a', '#f6f8e9'], sub: 'Ziemia • Praca • Plon' } } },
  { label: 'Usługi i hobby', icon: 'scissors', items: {
    fryzjer: { label: 'Fryzjer, kosmetyczka', icons: ['scissors', 'spray-can', 'sparkles', 'heart', 'star', 'fan'], draw: 'strands', pal: ['#8d2f63', '#edb7cf', '#c69a3b', '#fcf1f6'], sub: 'Styl • Blask • Relaks' },
    kucharz: { label: 'Kucharz, cukiernik', icons: ['chef-hat', 'cooking-pot', 'utensils', 'croissant', 'soup', 'pizza'], draw: 'steam', pal: ['#9c3d1c', '#f0c08b', '#4f7d32', '#fdf4ec'], sub: 'Smak • Zapach • Radość', days: [[10, 20, 'Dzień Szefa Kuchni']] },
    mechanik: { label: 'Mechanik', icons: ['wrench', 'car', 'cog', 'gauge', 'fuel', 'key-round'], draw: 'gears', pal: ['#26323d', '#94a7b7', '#e3342b', '#f0f2f4'], sub: 'Silnik • Narzędzia • Moc' },
    kierowca: { label: 'Kierowca, transport', icons: ['truck', 'route', 'fuel', 'map', 'key-round', 'coffee'], draw: 'road', pal: ['#1f4e79', '#a5c3de', '#f39a1e', '#eff4f9'], sub: 'Trasa • Kilometry • Powrót' },
    informatyk: { label: 'Informatyk', icons: ['code', 'terminal', 'laptop', 'cpu', 'database', 'coffee'], draw: 'circuit', pal: ['#0d6b5e', '#8ed8c8', '#7a4fd0', '#edf8f6'], sub: 'Kod • Kawa • Commit' },
    fotograf: { label: 'Fotograf, dron', icons: ['camera', 'aperture', 'drone', 'image', 'sun', 'mountain'], draw: 'lens', pal: ['#37303f', '#b8a9c9', '#e8783a', '#f4f2f6'], sub: 'Światło • Kadr • Chwila', days: [[8, 19, 'Światowy Dzień Fotografii']] },
    muzyk: { label: 'Muzyk', icons: ['music', 'guitar', 'piano', 'mic', 'headphones', 'drum'], draw: 'staff', pal: ['#5a2a6e', '#cfa8dc', '#d9992a', '#f8f2fa'], sub: 'Rytm • Melodia • Scena', days: [[10, 1, 'Międzynarodowy Dzień Muzyki']] },
    wedkarz: { label: 'Wędkarz', icons: ['fish', 'anchor', 'ship', 'waves', 'sun', 'tent'], draw: 'water', pal: ['#1e5a63', '#a3cdc6', '#d9772b', '#eef6f5'], sub: 'Woda • Cisza • Branie' } } },
]
export const TOPICS: Record<string, Topic> = Object.assign({}, ...CATEGORIES.map(c => c.items))
