# Apollo hero · CODEX-CLARITY-003

Laboratórne porovnanie verejnej domovskej stránky na Timber v0.7.7. `prototype.css` je izolovaný experiment. CSS sa načítava iba v meracom prehliadači.

## Príčina a výsledok

Produkčný Apollo `app.min.js?v=1679` nastaví `is-carousel-full-width`, v `initHeroCarousel()` premiestni vedľajšie bannery, nastaví triedy a indikátory a pridá `apollo-hero-ready`. Tá odomkne zobrazenie hero v produkčnom head. Ešte v tom istom štarte Apollo presúva benefity, buduje produktové karusely a upravuje titulky. `partsChangeBannersColors()` odstráni z textu technickú značku `BLACKTEXT` a pridá triedu `is-black`. Preto okamžité odhalenie existujúceho HTML môže ukázať interný text zákazníkovi.

Prototyp upravuje iba dočasný rám pred `apollo-hero-ready`. Na troch meraných šírkach vyrovnal geometriu **obrázka** pred Apollo s finálnou geometriou.

| Šírka | Natívny rám obrázka pred Apollo (x, y, w, h) | Rám prototypu pred Apollo a produkcie po Apollo |
|---|---|---|
| 390 | 0, 110, 390, 122 | 0, 110, 390, 320 |
| 768 | 23, 226, 707, 221 | 0, 186, 753, 235 |
| 1440 | 24, 226, 1378, 431 | 0, 186, 1425, 445 |

Aj po vyrovnaní rámu sa neskôr presunuli produktové zoznamy, benefity a časti navigácie. Dočasné odhalenie na niektorých studených behoch zlepšilo LCP pod 2,5 s, na tablete a desktope však zhoršilo CLS a sprístupnilo nespracovaný text. Prototyp je zamietnutý na nasadenie. Do produkčného zdroja, zostavenia ani loadera sa táto úprava neprenáša.

## Swiper

Apollo načítava `swiper.min.js?v=99` pred svojím `app.min.js`. Na vzorkách z predchádzajúcich profilov mal Swiper najväčší čas medzi identifikovanými URL skriptov. `createSliderFromProducts()` najprv synchronne prestavia `.products-block` cez `buildApolloProductSlider`, až potom `initProductsSlider()` vytvorí Swiper pre každú obálku `.js-slider-products`. Ďalšie vetvy používajú Swiper aj mimo domovských produktov. Odloženie celého súboru by zasiahlo závislosti a odloženie iba konštruktora by ponechalo úvodnú zmenu DOM.

Najmenší udržateľný kandidát je podporované Apollo nastavenie alebo hook pre jeden domovský blok pod prvou obrazovkou. Ten má pripraviť finálny rám a funkčné natívne nákupné karty pred prvým vykreslením a inicializovať Swiper pri priblížení k viewportu. Ak sa hook nedá použiť, vlastnosť musí pripraviť dodávateľ Apollo. Globálne prepisovanie Swiperu alebo externého Apollo skriptu by tiež zasiahlo galérie, iné karusely a nákupné ovládanie.

## Zopakovať meranie

```bash
python docs/apollo-hero-check/measure.py > /tmp/timber-apollo.jsonl
```

Vyžaduje Python Playwright, Chromium a prístup k verejnému obchodu. Dva bloky opakovaní pri šírkach 390, 768 a 1440 px, vždy nový kontext a následná navigácia v rovnakej relácii. Pomalá varianta oneskoruje iba Apollo `app.min.js` o 2,5 s v prehliadači. Variant bez Luigi blokuje vendor domény cez CDP. Prenos vychádza z `encodedDataLength`, zahŕňa celý pozorovaný interval od navigácie po použitie našepkávača. Event Timing pokrýva túto interakciu. Produkčný INP vyžaduje meranie u návštevníkov. Prázdny zoznam LCP je chýbajúca vzorka, nesmie sa započítať ako nula.

Snímky v tomto priečinku vznikli pri samostatnom pozastavení Apollo pred jeho spustením a po jeho uvoľnení. Viditeľný text, geometria aj CLS sa posudzujú nezávisle od rýchlosti stiahnutia obrázka.

Ďalší kandidát je vhodný do draftu funkčnej opravy až po overení rozmerov hero aj okolitých blokov, textu bez interných značiek, navigácie, autoplay a manuálnej zmeny slidu, množstiev, klikov na karty, pomalého načítania a fallbacku pri nedostupnom Apollo. Vrátenie kandidáta znamená odstránenie vloženého CSS alebo obnovu predošlého schváleného Apollo nastavenia.

| Šírka | Produkcia pred a po Apollo | Prototyp pred a po Apollo |
|---|---|---|
| 390 px | [pred](screenshots/390-base-loading.jpg) · [po](screenshots/390-base-ready.jpg) | [pred](screenshots/390-hero-loading.jpg) · [po](screenshots/390-hero-ready.jpg) |
| 768 px | [pred](screenshots/768-base-loading.jpg) · [po](screenshots/768-base-ready.jpg) | [pred](screenshots/768-hero-loading.jpg) · [po](screenshots/768-hero-ready.jpg) |
| 1440 px | [pred](screenshots/1440-base-loading.jpg) · [po](screenshots/1440-base-ready.jpg) | [pred](screenshots/1440-hero-loading.jpg) · [po](screenshots/1440-hero-ready.jpg) |

Automatický [test interakcií](check_interactions.py) prešiel pri oboch variantoch na každej šírke. Po pripravenosti Apollo mal karusel tri slidy a nastavený interval 9 s. Klik na indikátor zmenil cieľ na /elektricke-zasuvky/, tlačidlo plus zvýšilo natívne množstvo z 1 na 2, počet odkazov navigácie bol v porovnávaných pároch rovnaký a výnimka JavaScriptu sa nezaznamenala. Interval bol overený v nastavení karuselu.

## Výsledky 60 navigácií

[Údaje pre každý beh](measurements.csv). V tomto súbore boli vo všetkých behoch 32 množstevných ovládačov, 11 odkazov zachytených v natívnom našepkávači a nula zachytených výnimiek. Hodnoty nižšie sú dve opakovania so studenou cache a s Apollo oneskoreným o 2,5 s.

| Šírka | LCP pôvodný → prototyp | CLS pôvodný → prototyp |
|---|---|---|
| 390 | 4,45–7,21 s → 2,43–2,94 s | 0,615 → 0,608 |
| 768 | 4,38–5,09 s → 2,44–2,54 s | 0,017 → 0,279 |
| 1440 | 4,67–5,05 s → 2,42–2,82 s | 0,010 → 0,116–0,526 |

V neoneskorenej sérii bolo s Luigi pri studených behoch 6 odpovedí Luigi približne za 57,2 kB prenesených dát. Pri teplých behoch bolo 5 odpovedí, približne 0,22 kB nad cache. Po blokovaní boli oba počty nulové. Celkový počet odpovedí a celkové bajty sa menili aj podľa načítaných obrázkov a cache. Samotnému Luigi sa preto priraďuje meraný prenesený objem jeho domén. Rozptyl latencií vyhľadávania v oboch smeroch zatiaľ neposkytuje spoľahlivý záver o vplyve Luigi na INP.

### Doplňujúca kontrola Luigi s čakaním na LCP obrázka

Doplňujúci pár pri každej šírke odložil interakciu vyhľadávania, kým prehliadač zaznamenal LCP hlavného obrázka. Hodnoty sú pôvodný stav → blokovanie domén Luigi.

| Šírka | LCP studený | LCP teplý | Najdlhšia pozorovaná interakcia vyhľadávania, studený / teplý |
|---|---|---|---|
| 390 | 3,92 → 3,61 s | 1,60 → 2,68 s | 32 → 56 ms / 88 → 96 ms |
| 768 | 2,81 → 2,23 s | 1,57 → 1,42 s | 40 → 24 ms / 80 → 24 ms |
| 1440 | 2,50 → 2,62 s | 1,96 → 1,55 s | 400 → 440 ms / 40 → 40 ms |

Ide o jednotlivé páry, preto časové rozdiely neurčujú čistý účinok odstránenia. Jednoznačne merateľné zostáva odstránenie vendor požiadaviek a bajtov. Chyby JavaScriptu v týchto behoch boli 0 → 0.

## Nadväzujúca fáza CODEX-CLARITY-004

[Porovnanie geometrie, normalizovaného HTML a odloženia jednej inštancie](phase-004/README.md) dopĺňa dôkazy o internom texte, susedných blokoch a neskorej zmene rozmerov pri odložení. [Podklad pre autora Apollo](phase-004/VENDOR.md) opisuje potrebnú zmenu šablóny a akceptáciu.
