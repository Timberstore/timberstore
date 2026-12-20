# Změny v adminu Shoptetu

Git tyto změny nevrátí — proto se vždy zapisuje i **původní stav**.

| Datum | Karta | Kde (cesta v adminu) | Co se změnilo | Původní stav | Proč |
|---|---|---|---|---|---|
| 2026-09-26 | M1 | Vzhled a obsah → Editor HTML kódu → Záhlaví | Na konec přidán loader z `shoptet/loader.html` s `PROD = ''` (zákazníci nenačtou nic, funguje jen `?ts_preview=`). Stávající obsah beze změny. | [`shoptet/backup/2026-09-26-zahlavi.html`](shoptet/backup/2026-09-26-zahlavi.html) | Zapnout nasazování z repa; nejdřív jen preview ke schválení klientem. Vrácení: smazat blok loaderu z konce záhlaví. |
| 2026-09-29 | M1, C3, drobnosti | Vzhled a obsah → Editor HTML kódu → Záhlaví (loader) | `var PROD = '';` → `var PROD = 'v0.3.0';` – první nasazení pro zákazníky | `var PROD = '';` | Klient schválil v0.3.0-rc.1. Vrácení (rollback): zpět `PROD = ''` (vypne vše) nebo na předchozí tag. |
| 2026-09-30 | oprava | Vzhled a obsah → Editor HTML kódu → Záhlaví (loader) | `var PROD = 'v0.3.0';` → `var PROD = 'v0.3.1';` | `var PROD = 'v0.3.0';` | Oprava rozhozeného okna po vložení do košíku (PR #5) + přepnutí mřížka/tabulka bez animace (PR #4). Vrácení: zpět `'v0.3.0'`. |
| 2026-10-01 | drobnosti | Instagram (nastavení počtu příspěvků / řádků widgetu) | Víc příspěvků: na webu dřív 4, teď 9 (víc šablona Apollo nezobrazí). Přesnou cestu a hodnotu doplní Kryštof. | 4 příspěvky (1 řádek, `columns-4`) | Úzký pás Instagramu v jedné řadě (v0.4.0). Vrácení: zpět na 4 – CSS funguje s libovolným počtem. |
| 2026-10-01 | oprava | Soubory → `/user/documents/upload/CSS/timber-custom.css` (cizí CSS, ne z repa) | Sekce „PRODUKTOVÉ KARTY – ZJEDNOTENIE VÝŠKY“ a „PRODUKTOVÉ KARTY – MOBIL“: ke každému selektoru přidáno `:not(#colorbox *)`, nic jiného se neměnilo. | [`shoptet/backup/2026-10-01-timber-custom-v173.css`](shoptet/backup/2026-10-01-timber-custom-v173.css) | Pravidla s `!important` (`flex-direction: column`, `height: 100%`, `margin-top: auto`) platila i pro dlaždice v popupu po vložení do košíku („Ostatní zákazníci tiež nakúpili“) a přebíjela vodorovný layout Apolla → rozhozený popup. Mimo popup ověřeno 0 změn (homepage, kategorie, detail, vyhledávání; desktop + mobil). Vrácení: nahrát zálohu. |
| 2026-10-01 | oprava | Vzhled a obsah → Editor HTML kódu → Záhlaví | `timber-custom.css?v=173` → `?v=174` | `timber-custom.css?v=173` | Soubor má cache 1 rok (`max-age=31536000`); bez změny verze by vracející se zákazníci viděli starou verzi. Vrácení: zpět `?v=173` jen spolu s nahráním zálohy. |


## 2026-10-05 · loader snapshot
- Live Shoptet HEAD supplied by client shows `PROD = 'v0.4.2'`.
- Repository `shoptet/loader.html` was synchronized to that current production value in the migration branch.
- No change was made in Shoptet admin by this commit; this only aligns the repository snapshot with the live state.

## 2026-10-14 · v0.6.9 — nasadené klientom, živá produkcia overená
- Klient potvrdil prepnutie v **Vzhľad a obsah → Editor HTML kódu → Záhlavie**. Živý loader načítava `PROD = 'v0.6.9'`; pôvodný stav bol `PROD = 'v0.6.5'` s lokálnym CSS/JS hotfixom mobilnej galérie z 12. 10.
- Pôvodný hotfix je zachovaný vo verziovaných zdrojoch v0.6.9. Shoptet admin upravil klient, nie agent; presný čas uloženia nie je známy.
- Nezávislé overenie 14. 10. 2026: čerstvé desktopové/mobilné relácie bez preview cookie, `TimberLoader.version` aj `Timber.version` = v0.6.9, `preview = false`, CSS/JS z CDN tagu. Prešli homepage, kategória, mobilná galéria, natívne pridanie a zmena množstva cez AJAX, doprava/platba a postup do Osobných údajov. Objednávka nebola odoslaná; natívny finálny formulár zostáva `order-form`.
- Drobný nález mimo nášho buildu: Apollo CDN vracia 404 pre `/assets/img/colorbox/loading.gif`. Galéria aj nákupný priechod prešli; cudzí súbor sa nemenil. Pôvodný syntetický klik v mobilnom teste nezvolil dopravu, opakovanie skutočným tapom prešlo bez JS chýb.
- Rollback: v existujúcom loaderi vrátiť `PROD = 'v0.6.5'`, uložiť a vypnúť preview cookie. Postup: [docs/releases/v0.6.9.md](docs/releases/v0.6.9.md).

## 2026-10-16 · v0.6.11 — loader pripravený, aktivácia v adminu nevykonaná

- Klient schválil preview `653d6f5` a nové stabilné vydanie do main. Verziovaný `shoptet/loader.html` má pripravený cieľ `PROD = 'v0.6.11'`.
- Toto je príprava nasadenia, nie záznam vykonanej zmeny v Shoptete. Agent nemá prístup k administrácii; posledný potvrdený živý stav je `PROD = 'v0.6.9'`.
- Cieľ: **Vzhľad a obsah → Editor HTML kódu → Záhlavie**, synchronizovať iba hodnotu PROD existujúceho Timber loadera podľa verziovaného súboru. Zachovať všetok ostatný obsah a lokálne podmienky pre staré verzie.
- Pôvodný stav a rollback: `PROD = 'v0.6.9'`, vypnúť preview cez `?ts_preview=off`. Staré tagy ani buildy sa neprepisujú.
- Po skutočnom uložení overiť `TimberLoader.version = 'v0.6.11'`, `preview = false`, CSS/JS z tagu a nákupný priechod bez odoslania objednávky; až potom doplniť potvrdenie aktivácie. Postup: [docs/releases/v0.6.11.md](docs/releases/v0.6.11.md).

## 2026-10-18 · v0.6.12 — vydanie pripravené, aktivácia v adminu nevykonaná

- Klient schválil večerné úpravy a publikovanie do mainu bez nového produktového detailu. Nový release vychádza zo stabilnej v0.6.11.
- Živý loader overený pred vydaním: `PROD = 'v0.6.11'`. Repo loader má pripravené `PROD = 'v0.6.12'`.
- Agent nemá prístup do Shoptet administrácie; nejde o záznam vykonanej aktivácie. Po dostupnosti CDN klient v existujúcom loaderi zmení iba hodnotu PROD; [postup a rollback](docs/releases/v0.6.12.md).

## 2026-10-18 · potvrdenie aktívnej v0.6.12

Klient potvrdil aktiváciu buildu v0.6.12. Čistá mobilná relácia následne overila `Timber.version = v0.6.12` bez produktového preview. Následné opravy košíka/galérie/kontaktov sa pripravujú nad touto verziou bez prepisu tagu a bez nového release podľa zadania; nejde o ďalšiu aktiváciu v Shoptete.

## 2026-10-19 · v0.6.13 — loader pripravený, aktivácia v adminu nevykonaná

- Klient schválil nové vydanie po zladení pozadia Instagramu s výrobným blokom. Zahŕňa všetky priebežne schválené opravy nad v0.6.12, bez rozpracovaného detailu produktu.
- Repo loader pripravený na `PROD = 'v0.6.13'`. Agent nemá prístup do Shoptet administrácie; nejde o záznam vykonanej aktivácie.
- Po overení CDN synchronizovať iba hodnotu PROD existujúceho Timber loadera; [postup a rollback](docs/releases/v0.6.13.md).

## 2026-10-27 — v0.7.2, príprava schválenej aktivácie

- Majiteľ výslovne schválil merge do main, vydanie a live nasadenie po preview rc.6.
- Pred vydaním verejný web používa `PROD = 'v0.7.1'`; uložený je presný [loader pred zmenou](shoptet/backup/2026-10-27/live-loader-before-v0.7.2.html).
- Repo [loader](shoptet/loader.html) cieli na `v0.7.2`. Toto je príprava, nie tvrdenie o vykonanej aktivácii: dostupná administrácia presmeruje na `/admin/login/`.
- Po overení CDN nahradiť iba existujúci Timber loader jeho verziovaným cieľom; ostatné integrácie ponechať. Overiť čistú reláciu s `Timber.version = TimberLoader.version = v0.7.2`, `preview = false`. Rollback je uložený v0.7.1 loader.

- Doplnenie po publikácii v0.7.2: PR #45 zlúčený do main, stabilný tag/release vydané, priame CDN súbory zhodné s manifestom a smoke 375/1440px prešiel až po osobné údaje bez odoslania. Čistá produkčná relácia stále v0.7.1, preview vypnuté; aktivácia sa neuskutočnila. [Dôkaz](docs/releases/v0.7.2/PUBLISHED.json).

## 2026-12-13 · Vianočný pruh – produkcia v0.7.7-vianoce.1

Vzhľad a obsah → Editor → HTML kódy → Záhlavie (loader): `var PROD = 'v0.7.7';` → `var PROD = 'v0.7.7-vianoce.1';`. Nič iné v záhlaví sa nemenilo (zmena +10 znakov, jediný výskyt). Schválil Samuel 13. 12. („sprav to ty, nahoď to“); úloha od Daniela cez Samuela.

| Čo | Pôvodný stav | Vrátenie |
|---|---|---|
| Loader PROD | `var PROD = 'v0.7.7';` (záloha titulky pred zmenou v súkromnom pracovnom repe `novy/shoptet-zalohy/2026-12-13-titulka-pred-vianocnym-pruhom.html`) | vrátiť `'v0.7.7'` a Uložiť |

Verzia `v0.7.7-vianoce.1` = živá v0.7.7 + modul `holiday-notice` (vetva `hotfix/vianocny-pruh`, nie v0.7.8). Pruh hore na každej stránke: do 15. 12. „Objednávky do 15. 12. doručíme do Vianoc.“, potom len „Počas sviatkov máme zatvorené – objednávať môžete aj naďalej, odošleme ich od 8. 1. 2027.“; od 8. 1. 2027 sa nezobrazí. Objednávanie neobmedzuje. Overené po uložení bez preview: titulka, košík, kategória → `PROD = 'v0.7.7-vianoce.1'`, `Timber.version` sedí, pruh 1×, tlačidlá Do košíka bez zmeny.

Po 8. 1. 2027: ďalšie vydanie (napr. v0.7.8) pruh nemá, stačí prepnúť PROD.

## v0.7.7-vianoce.2 – pripravené na ručné prepnutie

Základ v0.7.7-vianoce.1. Zmena textov a časovania iba v holiday-notice, bez zmeny CSS a objednávania.
Časy Europe/Bratislava (všetky tri termíny sú CET, UTC+1). Do 15. 12. 2026 11:00 platí garancia pre centrálny sklad, neskoršie objednávky expedujeme od 8. 1. Od 11:00 ostáva expedícia skladového tovaru do 18. 12. vrátane. Od 19. 12. 00:00 platí sviatočný oznam. Od 8. 1. 2027 00:00 sa pás skryje. Časovač dopĺňa kontrola pri návrate na stránku.

1. Overiť cez jsDelivr oba súbory v dist (timber.min.js a timber.min.css) proti tagu.
2. Shoptet → Vzhľad a obsah → Editor → HTML kódy → Záhlavie. V existujúcom loaderi zmeniť iba `var PROD = 'v0.7.7-vianoce.1';` na `var PROD = 'v0.7.7-vianoce.2';` a uložiť. Nepridávať druhý loader.
3. V súkromnom okne overiť titulku, produkt a košík. TimberLoader.preview musí byť false, TimberLoader.version aj Timber.version musia byť v0.7.7-vianoce.2. Overiť jediný pás podľa fázy, od 8. 1. žiadny.
4. Rollback – vrátiť pôvodný riadok s v0.7.7-vianoce.1, uložiť a zopakovať kontrolu. Pozor na pôvodnú garanciu až do konca 15. 12.

Lokálny test zostavených súborov v Chromiu na izolovanej stránke pri 320, 390 a 1440 px (New York, Tokio, Bratislava). Všetky tri hranice overené 1 ms pred a presne pri prechode bez obnovenia, vrátane skrytia a kontroly duplicít.

### Potvrdené nasadenie v0.7.7-vianoce.2 – 15. 12. 2026 o 10:39 CET

Po aktivácii v Shoptete overená živá titulka www.timberstore.sk v Chromiu (desktop 1440 px, emulovaný mobil 390 px). TimberLoader.version aj Timber.version zhodne v0.7.7-vianoce.2, preview vypnuté. JS a CSS z jsDelivr HTTP 200. V oboch zobrazeniach jeden tmavozelený pás bez vodorovného pretečenia, správna fáza 1 pred 11:00 Europe/Bratislava vrátane expedície neskorších objednávok z centrálneho skladu od 8. 1.

## 2026-12-20 · final Christmas notice candidate

Owner updated the native information strip in Vzhľad a obsah → Editor → Ďalšie nastavenia (previous heading: VIANOČNÉ DORUČENIE; new heading: ŠŤASTNÉ A VESELÉ VIANOCE!). This candidate preserves its HTML and native close button. HEAD activation has not been performed. See [candidate QA and rollback](docs/releases/v0.7.7-vianoce.7.md).

### Potvrdené nasadenie v0.7.7-vianoce.7 – 20. 12. 2026

Daniel schválil preview a nasadenie. Tag a GitHub Release publikované na `2ff4f4e9a90f1275eb4b8ed9cdd955e17a47deb7`; oba distribučné súbory na jsDelivr sú byte-identické so schváleným buildom. V Shoptet → Editor → HTML kód → Záhlavie zmenený jediný výskyt `var PROD = 'v0.7.7-vianoce.6'` na `var PROD = 'v0.7.7-vianoce.7'`. Úplný obsah záhlavia po úprave porovnaný s očakávaným (2932 znakov); Shoptet potvrdil uloženie. Ostatné polia vrátane natívneho spodného oznamu ponechané.

Živá titulka načítala oba CDN súbory v0.7.7-vianoce.7. Overené: nový horný pás, nový blokujúci dialóg, tlačidlo ROZUMIEM dialóg zavrie a po reloade sa v tej istej relácii neopakuje; dolný natívny oznam a jeho krížik prítomné, sviatočný text v kontaktnom páse. Samostatný mobilný produkčný test nevykonaný. Natívne produktové termíny doručenia nezmenené. Rollback: iba PROD v záhlaví vrátiť na v0.7.7-vianoce.6 a uložiť. Tag ostáva nemenný.
