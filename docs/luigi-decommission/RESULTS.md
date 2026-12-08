# Akceptácia po odinštalovaní Luigi’s Boxu

Vlastník potvrdil manuálne odinštalovanie zo Shoptetu. Prísny Playwright test z tohto priečinka potom prešiel na 390 px a 1440 px, bez lokálneho blokovania Luigi domén. Test používal anonymné košíky a končil na kroku dopravy a platby.

| Overenie | Výsledok |
|---|---|
| Skripty, meta tag, podmienený PLP štýl pri starej session hodnote a požiadavky Luigi | Bez nálezu na oboch šírkach |
| Natívny našepkávač, Enter, Hľadať a udalosť `search` v dataLayer | Prešlo pre oba zápisy Turia |
| SKU 15021, množstevný krok, pridanie 60 ks | Prešlo |
| Chýbajúca pobočka, BalíkoBOX, Packeta, doprava na adresu a prevod | Prešlo |
| Zachytené výnimky JavaScriptu | 0 |

WORK samostatne preveril publikovaný GTM a podľa potvrdenia vlastníka v ňom po odinštalovaní nezostali identifikované závislosti od Luigi. Toto je záznam potvrdenia, nie nový export kontajnera.

Historický draft [#68](https://github.com/Timberstore/timberstore/pull/68) bol určený na uzavretie bez merge. Jeho vetva, audit a dátový kontrakt ostávajú dostupné.
