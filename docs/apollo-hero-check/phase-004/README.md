# CODEX-CLARITY-004 — od HTML po inicializáciu Apollo

Tieto experimenty nepatria do storefront bundle. Používajú verejnú HTML snímku po odinštalovaní Luigi’s Boxu, produkčný loader v0.7.7 a nezmenené Apollo súbory. Merajú fázy pred štartom Apollo, po ňom a po priblížení tretieho karuselu k viewportu.

## Rozsah a reprodukcia

```bash
curl -fsSL https://www.timberstore.sk/ -o /tmp/timber-home.html
python docs/apollo-hero-check/phase-004/check.py /tmp/timber-home.html > /tmp/apollo-phase-004.jsonl
```

Dve opakovania pri 390/768/1440 px, 18 izolovaných navigácií. V každej šírke išiel v rámci opakovania základ, normalizované HTML textu a odložený tretí Swiper. Tri šírky bežali súbežne na Cloud Chromium. Na rovnakej fáze každého behu sa Apollo pozastavilo, kým bol obrázok rozpoznaný a loader uvoľnený, potom ešte 1 000 ms pred snímkou. Časy sú vhodné na porovnanie mechanizmu v tejto matici, zahŕňajú umelé pozastavenie a variabilitu siete a CPU. Event Timing sleduje vyhľadávacie a neskoršie nákupné/karuselové interakcie. Na skutočný INP treba dáta od návštevníkov.

## Kde sa mení geometria

Prvé opakovanie základného variantu. Pozície a rozmery v [kompletnom inventári](geometry.csv) sú v CSS px. Zápis `y / výška` opisuje vertikálny posun aj zmenu rozmeru.

| Prvok | 390 | 768 | 1440 |
|---|---:|---:|---:|
| Hero wrapper — výška | 537 → 371 | 513 → 236 | 949 → 446 |
| Obrázok — y / výška | 110 / 122 → 110 / 320 | 226 / 221 → 186 / 235 | 226 / 431 → 186 / 445 |
| Vedľajšie bannery — y | 282 → 1280 | 447 → 1106 | 657 → 996 |
| Benefity — y | 677 → 1745 | 729 → 927 | 1165 → 907 |
| Vyhľadávanie — šírka | 350 → 350 | 0 → 204 | 444 → 500 |
| Produkty 1 — y / výška | 1088 / 541 → 3441 / 593 | 997 / 3076 → 1972 / 547 | 1344 / 1673 → 1997 / 594 |
| Produkty 2 — y / výška | 2101 / 520 → 4508 / 593 | 4357 / 3057 → 2873 / 547 | 3470 / 1673 → 3115 / 594 |
| Produkty 3 — y / výška | 2739 / 541 → 5218 / 548 | 7534 / 2051 → 3540 / 547 | 5262 / 1115 → 3829 / 594 |
| Úvod — y / výška | 3604 / 686 → 5816 / 723 | 9723 / 788 → 4147 / 758 | 6437 / 732 → 4483 / 672 |

V kontrolovaných snímkach vonkajšia výška hlavičky, servisnej lišty a navigácie ostala rovnaká. Vnútri hlavičky sa menili rozmery a pozície vyhľadávania, kontaktov a ovládacích prvkov. Vedľajšie bannery sa premiestnili z kolóny karuselu do samostatného kontajnera. Benefity zmenili polohu a pri 768/1440 px aj rodiča. Sekcie produktov prešli zo zoznamu na Swiper. Tieto zmeny nastali aj bez skorého odhalenia hero.

## Kandidáti

**Normalizácia textu v HTML.** Experiment preložil tri existujúce titulky do čistého textu s triedou `is-black` a odstránil značku z jedného alternatívneho textu. Pred Apollo sa správna výsledná farba `rgb(41, 41, 41)` zhodovala s farbou po Apollo pri každej šírke. V základnom variante Apollo značku odstránilo z titulku až počas štartu a jeden alt ju stále obsahoval. Toto je overený tvar výstupu, ktorý môže emitovať autor šablóny. Samotné očistenie textu nemení poradie blokov ani stav `apollo-hero-ready`.

**Odložená jedna inštancia.** Izolovaný [testovací skript](defer-probe.js) odovzdal výlučne tretej inštancii `init: false` a zavolal jej `init()` pri priblížení na 240 px k viewportu. Prvé dva karusely sa inicializovali v pôvodnom čase. Tretí sa spustil približne 4,7–6,1 s po vytvorení inštancie. Na každej šírke a vo všetkých variantoch prešiel prechod na ďalší slide klávesnicou a zmena množstva 1 → 2. Počet množstevných ovládačov ostal 32 a nevznikli výnimky JS.

Odklad konštrukcie ponechal dočasnú výšku tretieho bloku **503 → 548 px**, **767 → 547 px** a **1 335 → 594 px** po inicializácii pri 390, 768 a 1440 px. Neskorá zmena geometrie je teda doložená aj tam, kde ju interakčný CLS záznam nezachytí. V týchto podmienkach je variant vhodný ako dôkaz pre vendor hook, až finálny shell umožní bezpečné odloženie. Globálny Proxy v experimente slúži iba na cielenú izoláciu.

| Šírka | LCP základ / HTML / odklad | CLS základ / HTML / odklad |
|---|---|---|
| 390 | 5,75–5,86 / 5,19–5,90 / 5,88–6,42 s | 0,629–0,881 / 0,629 / 0,629 |
| 768 | 5,74–6,93 / 5,01–5,18 / 4,43–5,99 s | 0,0175 / 0,0175 / 0,0175 |
| 1440 | 5,10–7,00 / 4,83–5,15 / 5,24–5,46 s | 0,0101 / 0,0101 / 0,0101 |

[Merania vrátane interakcií a dlhých úloh](measurements.csv). Vplyv na LCP a interakcie kolísal a neposkytuje spoľahlivý dôvod na globálne odloženie Swiperu. Priestor treba riešiť pred Apollo pre viac súvisiacich blokov. Nasadzovací kandidát sa zatiaľ nepripravuje.

## Ďalšie možnosti a návrat

- Použiť už prvé výškovo stabilné natívne obrázkové sloty a CSS pomer strán tam, kde ho pozná server. Pri obrázku hero overiť podporovaný mobilný `srcset` so zachovaným orezom a kvalitou. Pri dostupnom obrázku hlavné oneskorenie stále vzniká až po doručení, preto ďalší preload nemá prednosť pred geometriou.
- Pri vložených komponentoch merať prínos neskorších inicializácií jednotlivo a zachovať dostupnosť ovládania pri skoku k bloku, prechode klávesnicou a pomalej sieti.
- Vendorovi poskytnúť [presný technický podklad a rollback](VENDOR.md). Pred produkciou porovnať finálny tvar serverového HTML aj JS fallback a použiť samostatný návrat pre serverovú geometriu a pre odloženie jednej inštancie.
