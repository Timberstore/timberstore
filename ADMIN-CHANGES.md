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

## 2026-12-11 · SEO rýchle opravy (SHOPTET-UKONY A1, A2, A4, A5, B, C, E1)

Zapísal agent v administrácii, schválil Samuel („choď ďalej na SEO“ po oznámenom pláne). Každý bod overený na živom webe (`seo/tools/kontrola_web.py`, curl).

| Kde (cesta v adminu) | Čo sa zmenilo | Pôvodný stav | Vrátenie |
|---|---|---|---|
| Vzhľad a obsah → Bannery → „Znacky“ (banner6, pätička) | Odstránená položka GTV (logo + odkaz na `/znacka/gtv/`, ktorá vracia 404). Ostatných 11 log bez zmeny. | [`shoptet/backup/2026-12-11/banner6-znacky-pred.html`](shoptet/backup/2026-12-11/banner6-znacky-pred.html) (5434 znakov, overené proti adminu) | vložiť zálohu |
| Vzhľad a obsah → Bannery → „Paticka Banner Najvyhladávanejšie“ (banner7) | `/blum`, `/zasuvkove-vysuvy`, `/uchytky`, `/drezy` → s lomkou na konci (predtým 301 z každej stránky) | [`shoptet/backup/2026-12-11/banner7-najvyhladavanejsie-pred.html`](shoptet/backup/2026-12-11/banner7-najvyhladavanejsie-pred.html) | vložiť zálohu |
| Produkty → Titulná strana → Pokročilé → meta description | „Nábytkové kovanie Blum, Hettich, Strong a Kesseböhmer: pánty, výsuvy, úchytky, hrany a LED osvetlenie pre výrobcov nábytku aj domácich majstrov.“ | „Nábytkové kovanie Blum, Hettich, GTV a ďalších značiek. Pánty, výsuvy, úchytky a LED osvetlenie pre výrobcov nábytku aj domácich majstrov. Odborné poradenstvo.“ | vrátiť text |
| Produkty → Titulná strana → Uvítací text → Popis | Nadpis „Overené reálnou výrobou“ z `<h2>` na `<h1>` (úvod nemal žiadne H1). H1 má inline štýl `margin: 0.83em 0; color: #0f0f0f; font-size: 20px; line-height: 1.1`, v `<style>` pridaný selektor `.timber-real-text h1 span` k mobilnému pravidlu pre h2 – vzhľad overený rovnaký (výška 41,1 px). Nový vzhľad (`src/novy`) pridáva vlastné H1 len keď žiadne nie je, takže duplicita nevzniká. | [`shoptet/backup/2026-12-11/titulna-uvitaci-text-pred.html`](shoptet/backup/2026-12-11/titulna-uvitaci-text-pred.html) (2718 znakov, zhodné s adminom) | vložiť zálohu |
| Vzhľad a obsah → Bannery → Carousel: bannerCarousel02, banner20 | alt „Elektrické zásuvky do stola“ | „Elektrické Zásuvky PRE PC FULL“, „Elektrické Zásuvky pre Mobil“ | vrátiť text |
| Vzhľad a obsah → Bannery → Carousel: banner4, banner21 | alt „Zásuvkové výsuvy“ | „VYSUVY BLACKTEXT“ (oba) | vrátiť text |
| Marketing → Základné SEO → Presmerovanie adries (URL), 301 | `/sige-373i-rohova-vysuvna-polica--reverzibilna-lava-prava--biela--2-ks/` → `/sige-373i-rohova-vysuvna-polica-reverzibilna-lava-prava-biela-2-ks/` | 404 | zmazať pravidlo |
| to isté | `/sige-soft-close-tlmenie-pre-rohove-vysuvne-police--biela--2-ks/` → `/sige-soft-close-tlmenie-pre-rohove-vysuvne-police-2-ks/` | 404 | zmazať pravidlo |
| to isté | `/k-hettich-architech--celny--strieborny--350-94--40kg--sisy--komplet-/318279/` → `/k-hettich-architech--celny--strieborny--350-94--40kg--sisy--komplet-/` (pokazený odkaz v popise ostáva, presmerovanie ho zachytí) | 404 | zmazať pravidlo |
| Produkty → Kategórie → Skrutky špeciálne (id 8405) → Viditeľnosť | vypnutá (0 produktov, text „Produkty ešte len pripravujeme“) | zapnutá | zapnúť **a zmazať** presmerovanie nižšie |
| Marketing → Základné SEO → Presmerovanie adries (URL), 301 | `/skrutky-specialne/` → `/konfirmaty--skrutky--hmozdinky/` (nadradená kategória) | 200 (prázdna) | zmazať pravidlo |

Nezmenené zámerne: nadpisy bannerov „… BLACKTEXT“ (pole „Titulek“) – slovo je značka pre štýl a skript ho zákazníkom odstráni; v HTML ostáva. A3 (testovací blog) čaká na rozhodnutie.

## 2026-12-11 · SEO dávka Z – pokus na 3 značkách (Blum, Hettich, Strong)

Produkty → Značky → značka → SEO: nový titulok a meta popis (názov/H1 značky bez zmeny). Rady v popisoch overené proti názvom produktov na stránkach značiek (Blum 3 261, Hettich 1 586, Strong 3 684 produktov). Zvyšných 34 značiek čaká na Danielovo preklikanie pokusu.

| Značka (id) | Titulok pred → po | Meta popis pred |
|---|---|---|
| Blum (43) | „BLUM – pánty, výsuvy a AVENTOS \| Timber Store“ → „Blum – výsuvy, pánty a výklopy AVENTOS \| Timber Store“ | „BLUM na Timber Store: nábytkové pánty, výsuvy, zásuvky a výklopy AVENTOS. Porovnajte rozmery, varianty a technické údaje a vyberte si vhodný produkt.“ |
| Hettich (56) | „HETTICH – pánty a zásuvkové výsuvy \| Timber Store“ → „Hettich – zásuvky, výsuvy a pánty \| Timber Store“ | „HETTICH na Timber Store: nábytkové pánty, výsuvy a zásuvky AvanTech YOU. Porovnajte rozmery, varianty a technické údaje a vyberte si vhodný produkt.“ |
| Strong (62) | „STRONG – nábytkové kovanie a výsuvy \| Timber Store“ → „Strong – výsuvy, drezy, LED profily a nohy \| Timber Store“ | „STRONG na Timber Store: zásuvkové výsuvy, nábytkové nohy, LED profily a drezy. Porovnajte rozmery, varianty a technické údaje a vyberte si vhodný produkt.“ |

Nové meta popisy: `seo/davka-Z-znacky.md` riadky 1–3 (súkromné pracovné repo). Vrátenie: vložiť pôvodné texty.

## 2026-12-11 · SEO: testovací blog (A3) a H1 parametrických kategórií úchytiek (E2)

Zapísal agent v administrácii, schválil Samuel („mozes“ na návrh A3, A6, E2, D1). Overené na živom webe (fetch, `cache: no-store`).

| Kde (cesta v adminu) | Čo sa zmenilo | Pôvodný stav | Vrátenie |
|---|---|---|---|
| Vzhľad a obsah → Články → Rubriky → Blog (id 8982) → Viditeľnosť | vypnutá; `/blog/` teraz 404. Na `/blog/` neviedol žiadny odkaz z webu ani zo sitemapy. | zapnutá (text „Testujem blog“, `index,follow`) | zapnúť |
| Marketing → Pokročilé SEO → Parametrické kategórie → Úchytky: Rozteč úchytiek mm (id 9) → stĺpec Názov | 64, 96, 128, 160, 192, 224, 256, 320, 448, 480 → „Nábytkové úchytky s roztečou N mm“. Mení H1 a poslednú položku omrviniek; titulok (vlastný) ostal, filter na `/uchytky/` bez zmeny. URL bez zmeny. | Názov = číslo („64“ …) | vrátiť číslo |
| Marketing → Pokročilé SEO → Parametrické kategórie → Úchytky: Farba (id 6) → stĺpec Názov | biela-2, cierna-2, hneda, strieborny, zlata → „Biele / Čierne / Hnedé / Strieborné / Zlaté nábytkové úchytky“. H1 aj titulok („… \| Timber Store“) – titulok sa skladá z názvu. URL bez zmeny. | „Biela“, „Čierna“, „Hnedá“, „Strieborný“, „Zlatá“ | vrátiť názov |

Nezmenené:
- **A6** (meta popis `/znacka/`): v administrácii na zoznam značiek pole nie je (Základné SEO → Výrobcovia produktov je šablóna pre jednotlivé značky, Stránky ho neobsahujú). Riešenie len kódom v novom vzhľade alebo cez podporu Shoptetu.
- **D1** (49 prázdnych značiek): Shoptet značku skryť nevie. Vypnuté „V zozname značiek“ (napr. ACRYLUX) nechá `/znacka/acrylux/` na 200 s `index,follow`. Jediná cesta je zmazanie – čaká na rozhodnutie (Daniel), PERMO pozor kvôli D2.

## 2026-12-11 · Hlavné fotky produktov – kolo 3 (268 produktov)

Produkty → detail produktu → Obrázky: nahraná nová hlavná fotka (malý produkt zväčšený v rámiku, resp. odstránený sivý box) a posunutá na 1. miesto. Schválil Samuel po ručnej kontrole 284 návrhov (16 vyradených).

| Čo | Pôvodný stav | Vrátenie |
|---|---|---|
| 268 produktov, nová fotka na 1. mieste, pôvodná hlavná fotka zmazaná (ostatné fotky galérie bez zmeny) | pôvodná hlavná fotka; zoznam `novy/fotky-vymena/upload-268.json` (pole `og`), súbory v plnom rozlíšení v `novy/fotky-vymena/zaloha-povodne/` (súkromné pracovné repo) | nahrať pôvodný súbor zo zálohy a dať ho na 1. miesto, novú zmazať |

Overené na živom webe obsahom: 268/268 zhoda.

## 2026-12-12 · Automatický import #4 (Mergado-Demos) už neprepisuje obrázky

Produkty → Automatické importy → #4 → Položky úplného importu → **Obrázky**: odškrtnuté. Schválil Daniel (WhatsApp 12. 12. 21:08, „Môžeš, jasne“, cez Samuela). Overené po znovunačítaní stránky: Obrázky nezaškrtnuté, ostatné položky (Názov, Cena, Sklad, Popis …) bez zmeny.

Dôvod: úplný import 12. 12. o 00:10 stiahol pri 837 z 1 023 vymenených produktov fotky z feedu znova a naše nové hlavné fotky prepísal (Mergado v noci prepočítalo projekt a zmenili sa adresy obrázkov vo feede). Kontrola: `novy/fotky-vymena/kontrola-vymenenych-12-12.json` (súkromné pracovné repo).

| Kde | Pôvodný stav | Teraz | Dopad | Vrátenie |
|---|---|---|---|---|
| Import #4, Položky úplného importu → Obrázky | zaškrtnuté | odškrtnuté | nové produkty dostanú fotky z feedu ako doteraz; existujúcim sa fotky z feedu už neprepisujú. Zmena hlavnej fotky v Mergade sa na existujúci produkt už neprenesie. | zaškrtnúť a Uložiť |

Import #9 (idealnonstop) bez zmeny.

## 2026-12-12/13 · Hlavné fotky produktov – kolo 5 (1 212 produktov)

Produkty → detail produktu → Obrázky: nahraná nová hlavná fotka (produkt zväčšený na 92 % plátna 1600×1200) a posunutá na 1. miesto, predošlá hlavná fotka zmazaná, ostatné fotky galérie bez zmeny. Rozsah: 833 produktov, ktorým import #4 12. 12. vrátil pôvodnú fotku, 186 schválených z kola 4 a 193 už vymenených (len zväčšenie). Schválil Samuel („pome na to“, 12. 12.) po Danielovom súhlase s úpravou importu.

| Čo | Pôvodný stav | Vrátenie |
|---|---|---|
| 1 212 produktov, nová fotka na 1. mieste, predošlá hlavná fotka zmazaná | predošlá hlavná fotka; zoznam `novy/fotky-vymena/upload-5.json` (pole `og`), pôvodné fotky z feedu v `novy/fotky-vymena/zaloha-povodne/` (súkromné pracovné repo) | nahrať súbor zo zálohy a dať ho na 1. miesto, novú zmazať |

1 212/1 212 uložení SAVED, overené na živom webe obsahom: 1 212/1 212 zhoda. 9 produktov s 404 v detaile vynechaných.

## 2026-12-20 · Produkt 392580 (ABSB 4528W/189) uložený bez zmeny

Produkty → detail 392580 → Uložit bez zmeny polí, pokus, či sa hrana po uložení vypadne z filtra „Skladom“ na /abs-hrany/. Nevypadla: filter číta príznaky, ktoré prichádzajú z Mergada (riešené v Mergado projekte 362420, pozri `mergado/POISTKY.md` v pracovnom repe).

| Kde | Pôvodný stav | Teraz | Dopad | Vrátenie |
|---|---|---|---|---|
| Produkt 392580 | dostupnosť pri zásobe: Centrálny sklad; mimo zásoby: prázdne; sklady TIMBER SKLAD 0, Centrálny 257, Dolný Hričov 0; príznaky doubledot[2] a doubledot[507] zaškrtnuté | rovnaké | žiadny | netreba |

## 2026-12-20 · SEO dávka 7: titulky, popisy pre Google a úvodné texty kategórií a značiek

Produkty → Kategórie → detail kategórie (polia `metaTitle`, `metaDescription`, `description`) a Produkty → Značky → detail značky (`metaTitle`, `metaDescription`), uložené cez formulár, ostatné polia bez zmeny. Schválil Daniel, Samuel: „uz len rob a rob“.

| Čo | Pôvodný stav | Vrátenie |
|---|---|---|
| 123 kategórií – popis pre Google (`metaDescription`) | pôvodné texty v `seo/davka-7/pred-kategorie.csv` (pracovné repo), stĺpec `pred` | vložiť `pred` do poľa a uložiť |
| 13 kategórií – titulok (`metaTitle`) | to isté | to isté |
| 8 kategórií – úvodný text (`description`, /legrabox/, /led-profily/, /vysuvy-a-bocnice-3/, /strong-2/, /hettich/, /antaro/, /priborniky/, /vyklopne-mechanizmy/) | to isté | to isté |
| 34 značiek – titulok a popis pre Google | `seo/davka-7/pred-znacky.csv` | to isté |

Overené na živom webe: 136 kategórií + 34 značiek, 0 odchýlok; nadpisy, úvodné texty (okrem 8 zámerných) a počty produktov na stránkach bez zmeny (porovnanie `seo/davka-7/web-pred.json` × `web-po.json`).
