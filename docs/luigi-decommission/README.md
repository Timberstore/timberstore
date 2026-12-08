# Ukončenie integrácie Luigi’s Box

Kontrola pre Timberstore.sk, 8. decembra 2026. Produkcia používa Timber v0.7.7. Vlastník potvrdil, že po skúšobnej dobe nepokračoval v predplatnom. Shoptet obsluhuje natívny našepkávač, výsledky a nákupný proces.

## Čo sa odinštaluje

| Vrstva | Dôkaz a kontrola po zmene |
| --- | --- |
| Oficiálny doplnok Shoptetu | Verejný head vkladá `https://scripts.luigisbox.tech/LBX-1266949.js`, meta tag `luigisbox-tracker-id` a podmienený štýl `#lb-plp-style` riadený `sessionStorage.lbPlpEnabled`. Po odinštalovaní musia zmiznúť aj z výsledkovej stránky otvorenej so starou session hodnotou. |
| Analytický klient a API | Bootstrap načíta `https://cdn.luigisbox.tech/timberstore.js`. Na domovskej stránke, kategórii, detaile, vyhľadávaní a košíku bol pozorovaný `POST https://api.luigisbox.com/`. Obsah zahŕňal typy `pv`, `event` a `item`. Na testovaných trasách sa pri písaní a odoslaní dopytu používali Shoptet endpointy `ajaxSearch` a `prepareString`. |
| Údaje v GTM vrstve | Pozorované `luigisbox` s `OriginalSearch / display` alebo `OriginalRecommendation / display`. Po izolovanom blokovaní Luigi tieto udalosti zmizli a natívny `gtag('event', 'search', …)` ostal. Tento test potvrdzuje vznik udalosti v prehliadači. Doručenie do GA4 vyžaduje GTM Preview a DebugView. |
| Vlastný kód | Aktívny loader a zdroje zostavenia na kontrolovanom `main` nemajú vlastný Luigi modul. Vlastné úpravy sú v drafte #68, najmä `src/modules/luigi-preview`, `src/styles/overrides/luigi-*.css`, `shared/luigi/search.js`, `scripts/luigi-parity-preflight.mjs` a `tests/luigi-search.test.mjs`. Staršie QA záznamy, screenshoty a preview artefakty ostávajú ako história. |

Verejné meranie nevypovedá o skrytých nastaveniach účtu. Publikovaný GTM skript `GTM-T6HDTXT7` nebol z Cloud prostredia dostupný a administrátorský export nebol dostupný. Natívne GA4 a GTM sa v Shoptete počas kontroly nemenili.

## Vykonanie vlastníkom v Shoptete

1. V administrácii zvoliť predajňu Timberstore.sk. Otvoriť **Prepojenie → Správca doplnkov**, nájsť **Luigi’s Box** medzi nainštalovanými doplnkami a otvoriť jeho detail. Názvy akcií na aktuálnej administrátorskej obrazovke neboli overené. Ak Správca doplnkov zobrazuje správu predplatného, identitu doplnku potvrdiť podľa názvu pred akoukoľvek zmenou.
2. Uložiť snímku aktuálneho stavu doplnku, dostupný export jeho konfigurácie a zoznam prípadných manuálnych Shoptet head/footer vložiek súvisiacich s Luigi. Ak sa na integračnej stránke zobrazuje dodávateľský účet, overiť, že patrí Timberstore. Snímky uchovať v internom úložisku bez prihlasovacích údajov.
3. Pred zmenou si odložiť referenčný priebeh vyhľadávania a košíka. V GTM použiť existujúci read-only prístup alebo export a vyhľadať `luigisbox`, `OriginalSearch`, `OriginalRecommendation` a domény Luigi v tagoch, spúšťačoch a premenných. Spísať závislé tagy a reporty. Publikovanú konfiguráciu počas odinštalovania ponechať v schválenej verzii.
4. V detaile doplnku použiť akciu na jeho odinštalovanie alebo zrušenie. Pred potvrdením skontrolovať, že dialóg identifikuje iba Luigi’s Box pre Timberstore.sk, a zaznamenať, či Shoptet uvádza okamžité ukončenie alebo konkrétny dátum účinnosti. Obchodné zrušenie môže mať iný okamih účinnosti než odstránenie kódu. Ak rozhranie takú akciu neponúka, vyžiadať presný postup od Shoptetu pre tento nainštalovaný doplnok.
5. Po účinnosti zmeny otvoriť nový prehliadač aj existujúcu reláciu. Overiť neprítomnosť oboch skriptov, meta tagu, PLP štýlu a vendor požiadaviek. Ak niečo zostane, podľa **Initiator** určiť, či zdrojom je stále Shoptet doplnok, manuálny head/footer alebo externý kontajner. Odstránenie prípadnej manuálnej vrstvy má svojho vlastníka a vlastnú revíziu.
6. Spustiť kontrolu nižšie. V GTM Preview a GA4 DebugView samostatne skontrolovať povolený aj odmietnutý súhlas, natívnu udalosť `search` a nezmenené natívne udalosti zobrazenia produktu a pridania do košíka. Porovnať priame načítanie vyhľadávania, Enter, Hľadať, klik na návrh, presné SKU a nulový výsledok. Skontrolovať aj cenu bez DPH/s DPH, sklad, varianty, balenia a množstevný krok v rovnakých produktoch.

## Automatická kontrola

Vyžaduje Python Playwright a Chromium. Vytvára iba anonymné testovacie košíky. Pri nevybranej pobočke spustí natívnu validáciu prvého kroku. Po výbere dopravy a platby ostáva na prvom kroku a ďalšie odoslanie objednávky je mimo testu.

```bash
python docs/luigi-decommission/check.py --simulate
python docs/luigi-decommission/check.py
```

Prvý príkaz blokuje Luigi iba v prehliadači. Druhý je akceptačný test po skutočnom odinštalovaní a navyše vyžaduje, aby neexistovala žiadna požiadavka do Luigi ani PLP štýl pri starej session hodnote. Skript overuje 390/1440 px, oba zápisy Turia, množstvo SKU 15021, pridanie do košíka, chýbajúcu pobočku, BalíkoBOX, Packetu a zmenu dopravy a platby. Pri zmene katalógu alebo dopravy treba potvrdzovanú vzorku aktualizovať podľa aktuálne dostupných produktov a služieb.

## Návrat a PR #68

Ak sa naruší natívna nákupná cesta alebo dôležité meranie, odložiť ďalšie kroky. Obnoviť iba presne identifikovanú manuálnu konfiguráciu či uloženú verziu kontajnera, ak bola zmenená v samostatnej revízii. Ak je potrebný samotný doplnok, pred jeho opätovnou inštaláciou potvrdiť so Shoptetom a dodávateľom dostupnosť rovnakého nastavenia a podmienky predplatného. Návrat k predchádzajúcim skriptom neobnovuje skončenú licenciu.

PR #68 ponechať ako otvorený draft cez odinštalovanie a akceptáciu. Po úspešnej akceptácii možno draft uzavrieť bez merge s odkazom na výsledky a ponechať vetvu, audit i dátový kontrakt pre budúce samostatné rozhodnutie o Typesense.

- [Draft #68](https://github.com/Timberstore/timberstore/pull/68)
- [Timber v0.7.7](https://github.com/Timberstore/timberstore/releases/tag/v0.7.7)
