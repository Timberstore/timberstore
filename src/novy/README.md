# Redesign layer ("novy") — preview only

A visual layer on top of the current Shoptet template + this repo's bundle. It changes how pages look
and adds a new filter UI in categories. Products, prices, stock, sorting, filter values and the cart
stay Shoptet's: the layer only restyles and re-arranges what Shoptet renders.

Demo of the same layer on a read-only copy of the shop: https://timberstore-novy.vercel.app
(filter comparison: https://timberstore-novy.vercel.app/_novy/porovnanie.html).

## How it is switched on

- Everything in `novy.css` is scoped under `html.novy`.
- `index.js` adds that class only when
  - the bundle was loaded through the loader's preview (`?ts_preview=<commit or rc tag>`), or
  - the visitor has the cookie `ts_novy=1` (set by `?novy=1`, cleared by `?novy=0`).
- A normal production load (tag in `PROD`) without that cookie does nothing.
- Inside a preview, `?novy=0` shows today's look with the same bundle, `?novy=1` turns the layer back on.
- The preview shows no markers: the loader's PREVIEW badge is hidden and the bar at the bottom
  ("Dnešný vzhľad", leaves the preview via `?ts_preview=off`) is hidden by default. Three quick taps
  on empty space show or hide the bar until the tab is closed. `?ts_preview=off` always works.

## Colour themes

- Default: "Dielňa" (white, graphite, signal orange), picked by the owner on 9. 12. 2026.
- `?tema=bezova`: the first look (cream page, brown, earthy orange).
- `?tema=tepla`: "Biela zemitá", made from the owner's notes of 9. 12. evening: the white page and
  layout of Dielňa with the earthy colours of the first look and no black bars (warm brown instead
  of graphite, light category menu, sand hero column, burnt-orange actions).
- The choice lasts for the tab (`sessionStorage`); `?tema=dielna` switches back.

## Files

- `index.js` — homepage banners as HTML, category hero, filter UI (`filtreUX`), product detail extras.
  Generated from the demo source; edit there first, then port.
- `novy.css` — the look. `preview.css` — spacing for the preview bar and badge.
- `a/*.webp` — images used by the layer, served from the same commit through jsDelivr.

## The filter

- Reads Shoptet's own filter form (`#filters`): options, counts and each option's `data-url`.
- Every choice is Shoptet's own URL (GET), so counts, stock and sorting are exactly Shoptet's.
- Quick rows for "Rozteč" and "Farba" look for those words in the parameter name.
- The panel ("Všetky filtre") recounts by fetching the same Shoptet page before the visitor confirms.

## Two warehouses on the product page

- Today Shoptet shows one number: own warehouse (Dolný Hričov) + the supplier's central warehouse,
  under "Skladom" with the fast delivery date. It also refuses more pieces than that number without
  saying why.
- The layer reads the own-warehouse count from the hidden product parameter `#sklad-hricov`
  (a whole number; to be added by one Mergado rule — not there yet) and the total from Shoptet's
  `dataLayer`. When both are known and the product is "Skladom", it shows two rows (at ours / central
  warehouse), changes the number next to "Skladom" to the own-warehouse count and, when the visitor
  asks for more pieces than we hold, says that the whole order ships later.
- Asking for more than the total shows "Na sklade je spolu N ks…" on every product, with or without
  the parameter.
- Demo without touching Mergado: add `?hricov=N` to a product URL inside the preview.
- Not covered yet: product cards in listings (still the total) and the cart.

## Set composition and parameters on the product page

- A set ("komplet") lists its parts in the description: a heading "Zloženie kompletu" followed by
  the supplier's list (`Name (code) - N ks`). The layer reads that list on the page and draws the
  parts as photo cards above the tabs. Nothing is changed in the feed, so the page always shows the
  composition the supplier sends. The three pilot products that already carry a table
  (`table.ts-zlozenie`) are read the same way.
- If a single line of the list cannot be read (name, code in brackets, count), nothing is drawn and
  the supplier's list stays as it is.
- Link and photo of a part come from the "kamaráti" API the shop already uses
  (friends.shopcode.cz, one request for all codes). A part that has no visible page stays a card
  without a link.
- Prices are read live from each part's own page when the visitor gets near the section; only the
  head of the page is downloaded (price from Shoptet's `dataLayer`, current photo from `og:image`).
- "Diely kúpené zvlášť … v komplete ušetríte …" appears only when every part has a live price and
  the set really is cheaper (by at least 0,10 €). Otherwise there is no bar and no claim.
- Parameters: those whose name ends with a unit and whose value is a number ("Dĺžka mm: 500")
  become up to four tiles; the full table opens with "Zobraziť všetky parametre". Whole numbers sent
  as "137.0" are shown as "137" (display only).
- Checked on the live shop with the local build by `novy/tools/komplet.cjs` (outside this repo).

## Product photos at a common size

- Supplier photos leave very different margins around the product, so cards looked uneven.
- Each card photo is measured once in the browser (a 64 px canvas: the box of everything that
  differs from the plain light background in the corners) and enlarged or reduced with a CSS
  transform so the product takes a similar share of its frame: the longer side at most 84 %, the
  box at most 60 % of the frame by side length, never more than 2.2×.
- Photos without a plain light background (scenes) are left alone. The files and the feed are not
  touched; results are remembered for the tab in `sessionStorage`.
- Works because the Shoptet CDN sends `Access-Control-Allow-Origin: *`. Applies to product cards
  in listings and to the part cards of a set, not to the main gallery (zoom).

## Not done yet (before this could go to `main`)

- Does not follow the module contract (`export default { name, pages, init }`), selectors and Slovak
  texts are inline, CSS uses the `nv-` prefix and literal colours instead of `--ts-*` tokens.
- Over the size budget when added on top of the existing bundle: it has to replace existing
  overrides, not sit next to them.
- No Trello card code, no CHANGELOG entry, no Safari/iPhone check.
- Loads Archivo and Inter from Google Fonts.
