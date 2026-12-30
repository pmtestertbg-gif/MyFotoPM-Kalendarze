# Generator kalendarzy MyFotoPM

Edytor kalendarzy ściennych ze zdjęciami: okładka i 12 miesięcy, A4 i A3, imieniny, polskie święta, własne daty (urodziny, rocznice), eksport do druku.

## Uruchomienie

**Najprościej:** pobierz folder `docs` i kliknij dwukrotnie `index.html`. Program działa w przeglądarce (Chrome, Edge, Firefox, Safari), bez instalacji, konta i internetu.

**Z kodu źródłowego** (Node.js 22 lub nowszy):

```
npm install
npm run dev      # praca nad kodem
npm test         # testy
npm run build    # tworzy docs/index.html
```

**Jako strona:** Settings → Pages → Deploy from a branch → `main`, folder `/docs`.

## Dane i kopie

Projekty i zdjęcia są zapisywane w przeglądarce (IndexedDB) na tym komputerze i nigdzie nie są wysyłane. Każda przeglądarka i każdy adres strony mają osobny magazyn. Do przenoszenia i kopii służą przyciski w zakładce Projekt: „Pobierz projekt” (plik ZIP ze zdjęciami w oryginalnej jakości), „Kopia wszystkich” i „Wczytaj z pliku”.

## Motywy tematyczne

Zakładka Motyw: 39 motywów w 7 kategoriach (szpital i zdrowie, produkcja, urząd i prawo, sport, szkoła, służby i natura, usługi i hobby). Kolorystyka może być żywa (sześć barw, inny kolor każdego miesiąca) albo spokojna. Motyw zmienia kolory, podpis okładki, tło pod kalendarium (tapeta z ikon, rysunek, znak wodny, ramka) i ilustracje na stronach bez zdjęć. Nowy motyw to jeden wpis w `src/data/topics.ts`; rysunki są w `src/render/drawings.ts`.

Ilustracje motywów tworzy 98 obiektów 3D (szkło, stal, drewno, skóra) wyrenderowanych w Blenderze Cycles w rozdzielczości 1200 px z przezroczystym tłem. Leżą w folderze `docs/obiekty` i program wczytuje tylko te, których potrzebuje wybrany motyw. **Folder `obiekty` musi leżeć obok pliku `index.html`**; bez niego program użyje prostych ikon. Modele są opisane kodem w `scripts/obiekty3d`:

```
pip install bpy pillow scipy
cd scripts/obiekty3d
python3 run.py 1200 36 rendery football trophy   # nazwy funkcji z obj1.py, obj2.py, obj3.py
python3 pakuj.py rendery                         # zapis do docs/obiekty i miniatury
```

## Kilka zdjęć w miesiącu

Na stronie miesiąca wybierz „Ile zdjęć w miesiącu” (1–6), rozkład i obwódkę (gładka, podwójna, passe-partout, polaroid). Można też zaznaczyć kilka plików naraz – ramki utworzą się same. Każde zdjęcie ma własny kadr.

## Przykładowe zdjęcia

Kalendarz bez własnych zdjęć i bez motywu sam wypełnia się (raz na danym urządzeniu) przykładowymi fotografiami MyFotoPM. Własne zdjęcia i ilustracje motywów zajmują ich miejsce, a przycisk „Usuń przykładowe zdjęcia” zdejmuje je wszystkie. Później można je przywrócić przyciskiem „Załaduj przykładowe zdjęcia”, który wypełnia tylko puste miesiące. Leżą w `docs/przyklady` i muszą być obok pliku HTML; reszta programu działa bez nich. Zdjęcia nie są objęte licencją kodu – prawa należą do autora, MyFotoPM.

## Eksport

| Rodzaj | Co zawiera |
|---|---|
| PDF RGB | zdjęcia 300 DPI, wektorowy tekst, osadzone fonty |
| PDF CMYK | jak wyżej, wszystkie kolory DeviceCMYK |
| PDF/X-4 | PDF 1.6, CMYK, profil wyjściowy FOGRA39 w pliku, metadane XMP, TrimBox i BleedBox |
| PDF/X-1a:2003 | PDF 1.4, CMYK, przezroczystość spłaszczona |
| PNG, JPG | 100, 200 lub 300 DPI (JPG zapisuje własny koder) |
| SVG | napisy i kalendarium jako krzywe, zdjęcie osadzone |

Zamiana RGB na CMYK korzysta z tablicy policzonej w LittleCMS z profilu FOGRA39L Coated (relatywna kolorymetria, kompensacja czerni). Ciemne teksty idą samą czarną farbą. Pliki PDF/X mają wymagane elementy standardu, ale nie były sprawdzone w komercyjnym programie do preflightu (Acrobat Pro, PitStop) – przed większym nakładem poproś drukarnię o kontrolę.

## Dane kalendarza

- **Imieniny:** w Polsce nie ma urzędowej listy. Domyślna baza: [name-day-calendar](https://github.com/peterknezek/name-day-calendar) (MIT), tradycyjny wykaz z kalendarzy ściennych. Do wyboru także [imieniny](https://www.npmjs.com/package/imieniny) i [nameday-api](https://github.com/xnekv03/nameday-api) (MIT). Własną listę wczytasz z CSV.
- **Dni wolne:** ustawa z 18 stycznia 1951 r. o dniach wolnych od pracy ze zmianami, z Wigilią od 2025 r. Dla lat przed 1990 wykaz jest przybliżony.

## Budowa kodu

```
src/core      daty, Wielkanoc, święta, imieniny, wydarzenia, kolory
src/render    układy stron, siatka dni, tekst, SVG, canvas, ilustracje
src/export    PDF, CMYK, koder JPEG, PNG/SVG, kontrola przed drukiem
src/store     stan, cofanie, autozapis, zdjęcia, kopie zapasowe
src/ui        interfejs React
src/data      baza imienin, fonty, ikony, tablica CMYK i profil
scripts       skrypty Pythona, którymi zbudowano src/data
tests         testy dat, świąt, imienin, układu i PDF
```

`render/scene.ts` zamienia stronę na listę prostych kształtów. Z tej samej listy powstają podgląd, PNG, SVG i PDF, dlatego wydruk zgadza się z ekranem.

## Licencje składników

Imieniny: MIT. Ikony Lucide: ISC. Fonty Google Fonts (Kaushan Script, Pacifico, Caveat, Playfair Display, Cormorant Garamond, Montserrat, Lato, Oswald, Barlow Semi Condensed, Nunito): SIL OFL 1.1, przycięte do znaków łacińskich. Profil FOGRA39L Coated: bez ograniczeń praw autorskich. Teksty licencji są w folderze `licencje`.
