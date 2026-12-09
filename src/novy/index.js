/* eslint-disable */
/* Timber Store – redesign layer ("novy"), preview only.
   Source of truth for the look: the demo at timberstore-novy.vercel.app (same CSS/JS).
   Everything is scoped under html.novy. The class is added only when this bundle is loaded
   through the loader's preview (?ts_preview=<commit>), or with ?novy=1 (cookie ts_novy).
   A production (tagged) load without that cookie does nothing.
   Not yet in the repo's module contract (selectors/texts inline) – see src/novy/README.md. */
var html = document.documentElement;
var me = document.currentScript && document.currentScript.src;
var loader = window.TimberLoader || {};
// Images are served from the same commit as the bundle (jsDelivr), so a preview is self-contained.
var ROOT = me && /\/dist\/timber\.min\.js/.test(me)
  ? me.replace(/\/dist\/timber\.min\.js.*$/, '/src/novy')
  : 'https://cdn.jsdelivr.net/gh/Timberstore/timberstore@' + (loader.version || 'main') + '/src/novy';
var cookie = function (n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? m[1] : ''; };
var zapnute = (function () {
  var q = location.search.match(/[?&]novy=([01])/);
  if (q) document.cookie = 'ts_novy=' + q[1] + '; max-age=604800; path=/';
  var c = cookie('ts_novy');
  if (c === '0') return false; // ?novy=0 = today's look inside the preview
  return !!loader.preview || c === '1';
})();
if (zapnute) html.classList.add('novy');
// Colour theme (owner picked "Dielňa", 9. 12. 2026): white, graphite, signal orange. Default.
// ?tema=bezova shows the earlier cream/brown look (kept for comparison); the choice lasts for the tab.
// ?tema=tepla = "Biela zemitá": Dielňa's white page and layout with the earthy colours, no black bars
// (from the owner's notes of 9. 12. evening; a modifier on top of Dielňa).
var tema = (location.search.match(/[?&]tema=(dielna|bezova|tepla)/) || [])[1];
try { if (tema) sessionStorage.setItem('nv_tema', tema); else tema = sessionStorage.getItem('nv_tema'); } catch (e) {}
if (zapnute && tema !== 'bezova') html.classList.add('nv-dielna');
if (zapnute && tema === 'tepla') html.classList.add('nv-tepla');

function spusti() {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  var esc = function (s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cesta = function (u) { return String(u || '').replace(/^https?:\/\/www\.timberstore\.sk/, ''); };
  var eur = function (n) { return (Math.round(n * 100) / 100).toFixed(2).replace('.', ',') + ' €'; };
  var body = document.body;
  var ma = function (c) { return body.classList.contains(c); };

  /* ---------- filtre zo Shoptetu: hodnoty + URL ---------- */
  function filtre(nazov) {
    var sec = $$('.filter-section-parametric').filter(function (s) { var h = $('h4', s); return h && h.textContent.indexOf(nazov) > -1; })[0];
    if (!sec) return [];
    return $$('input[data-url]', sec).map(function (i) {
      var c = i.nextElementSibling && $('.filter-count', i.nextElementSibling);
      return { v: i.value, url: cesta(i.getAttribute('data-url')), n: c ? +c.textContent : 0, on: i.checked };
    });
  }
  var FARBY = { 'Čierna': '#1f1b18', 'Biela': '#f4f1ea', 'Strieborný': '#c9ccd0', 'Zlatá': '#d2b16a', 'Starozlatá': '#a98a4a', 'Staromeď': '#8a5537',
    'Medená': '#b5714a', 'Bronzová': '#8c6a3f', 'Hnedá': '#6b4a33', 'Dub': '#c8a878', 'Orech': '#7a5233', 'Chróm': '#e3e6e9', 'Sivá': '#8d8f91',
    'Nikel tmavý': '#55565a', 'Béžová champagne': '#d9c3a0', 'Béžová': '#dccbb0', 'Nerez': '#bfc3c6', 'Imitácia nehrdzavejúcej ocele': '#b8bcbf',
    'Starobronz': '#6f5636', 'Starocín': '#77787a', 'Ružová': '#e7b7b4', 'Zelená': '#6f8a6a', 'Modrá': '#4e6a8c', 'Jaseň': '#d8c29c' };

  function chipsRoztec(items, max) {
    return items.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, max || 8).sort(function (a, b) { return a.v - b.v; })
      .map(function (x) { return '<a class="nv-chip' + (x.on ? ' is-on' : '') + '" href="' + x.url + '">' + esc(x.v) + ' mm <small>' + x.n + '</small></a>'; }).join('');
  }
  function swatches(items, max) {
    return items.filter(function (x) { return FARBY[x.v]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, max || 10)
      .map(function (x) { return '<a class="nv-sw' + (x.on ? ' is-on' : '') + '" title="' + esc(x.v) + ' (' + x.n + ')" href="' + x.url + '" style="background:' + FARBY[x.v] + '"></a>'; }).join('');
  }

  /* timber.js (v0.7.7) skladá karty, panel na detaile a kategórie až po načítaní – počkáme naň (max 5 s). */
  function cakaj(fn) {
    var t0 = Date.now();
    (function skus() {
      var hotovo = $('.ts-product-detail-panel') || $('.timber-categories-banner') || $('.product.ts-card');
      if (hotovo || Date.now() - t0 > 5000) setTimeout(fn, 50); else setTimeout(skus, 80);
    })();
  }

  // Fotky do bannera kategórie (kde fotka nie je, banner je len textový).
  // b_* sú výrezy z banerov, ktoré už e-shop má (len časť s produktom, bez vpáleného textu).
  var FOTO = { 'uchytky': 'f_kuchyna_cub', 'knopky': 'f_kuchyna_cub', 'zapustne-uchytky': 'f_kuchyna_cub', 'uchytky-a-vesiaky': 'f_kuchyna_cub',
    'nabytkove-zavesy-panty': 'b_zavesy', 'nabytkove-kovania': 'b_zavesy', 'baterie': 'b_baterie', 'drezy-a-baterie': 'b_baterie',
    'zasuvkove-vysuvy': 'b_vysuvy', 'vyklopne-mechanizmy': 'b_vyklopne', 'vyklopy-a-sklopy': 'b_vyklopne', 'kineticke-vypinace': 'b_kineticke',
    'led-pasiky': 'b_led', 'svetla': 'b_led', 'spax': 'b_spax', 'spojovaci-material': 'b_spax', 'cistice': 'b_cistice', 'chemia': 'b_cistice' };

  /* ---------- úvod: banery v novom štýle ----------
     Banery ostávajú v administrácii Shoptetu (odkazy a fotky sa berú z nich). Mení sa len zobrazenie:
     text je živý (písmo webu), nie vpálený v obrázku, a na mobile ide fotka nad text, takže sa nič neoreže.
     Pri baneroch s vpáleným textom sa použije výrez s produktom; nové banery stačí nahrávať ako čisté fotky. */
  var BAN = {
    'uchytky_banner': { t: 'Nábytkové úchytky', p: 'Vyberte si úchytky, ktoré dokonale ladia s vaším nábytkom.', b: 'Pozrieť úchytky', pos: '72% 50%' },
    'vyklopne_zasuvky': { t: 'Výklopné zásuvky', p: 'Elegantné a praktické zásuvky do pracovnej dosky aj nábytku.', b: 'Pozrieť zásuvky', pos: '70% 50%' },
    'vysuvy_blum': { t: 'Zásuvkové výsuvy Blum', p: 'Spoľahlivé zásuvkové výsuvy pre presný chod a dlhú životnosť nábytku.', b: 'Pozrieť výsuvy', pos: '72% 50%' },
    // the same three banners as served to a mobile user agent (different file names)
    'uchytky_mobile': { t: 'Nábytkové úchytky', p: 'Vyberte si úchytky, ktoré dokonale ladia s vaším nábytkom.', b: 'Pozrieť úchytky', pos: '70% 50%' },
    'elektricke_zasuvky': { t: 'Výklopné zásuvky', p: 'Elegantné a praktické zásuvky do pracovnej dosky aj nábytku.', b: 'Pozrieť zásuvky', pos: '60% 50%' },
    'moderne_vysuvy': { t: 'Zásuvkové výsuvy Blum', p: 'Spoľahlivé zásuvkové výsuvy pre presný chod a dlhú životnosť nábytku.', b: 'Pozrieť výsuvy', pos: '60% 50%' },
    'nabytkove_zavesy': { t: 'Nábytkové závesy', img: 'b_zavesy' },
    'kuchynske_baterie': { t: 'Kuchynské batérie', img: 'b_baterie' },
    'zasuvkove_vysuvy': { t: 'Zásuvkové výsuvy', img: 'b_vysuvy' },
    'vyklopne_mechanizmy': { t: 'Výklopné mechanizmy', img: 'b_vyklopne' },
    'kineticke_vypinace': { t: 'Kinetické vypínače', img: 'b_kineticke', l: ['Bez potreby elektrickej energie', 'Jednoduché a spoľahlivé', 'Moderný dizajn'], bg: 'clay' },
    'led_pasy': { t: 'LED pásiky', img: 'b_led', l: ['Teplé, studené aj RGB svetlo', 'COB technológia pre rovnomerné osvetlenie', 'Ľahká inštalácia'], bg: 'sand' },
    'skrutky_spax': { t: 'Skrutky SPAX', img: 'b_spax', l: ['Spoľahlivé spojenie bez kompromisov', 'Pohon T-STAR plus', 'Frézovacie rebro'], bg: 'sage' },
    'cistice': { t: 'Čističe na nábytok', img: 'b_cistice', l: ['Dokonalá čistota', 'Ochrana každého povrchu'], bg: 'butter' }
  };
  /* Banners designed as a layout (photo without any text + live text on top). Coordinates and font
     sizes are the designer's values on a 1920x600 canvas; CSS scales them with the slider width, so the
     text sits exactly where the mock-up has it and stays real text (searchable, translatable, sharp).
     [kind, x, y, font size, html, width?]  kind: h = handwritten line, t = headline, s = sentence, b = button.
     "do" = last day the slide is shown. */
  var VIZ = [
    { img: 'v_darceky', href: '/kineticke-vypinace/', pos: '82% 50%', 'do': '2026-12-24', els: [
      ['h', 150, 110, 50, 'Vianoce v Timber Store'],
      ['t', 150, 180, 84, 'Darčeky pre<br><b>domácich majstrov</b>'],
      ['s', 150, 385, 34, 'olej na drevo, vypínač bez kábla, dubové úchytky', 900],
      ['b', 150, 460, 30, 'Pozrieť tipy']] },
    { img: 'v_objednajte', href: '/nabytkove-kovania/', pos: '100% 50%', 'do': '2026-12-18', els: [
      ['h', 150, 120, 50, 'aby sme to stihli ešte pod stromček'],
      ['t', 150, 190, 92, 'Objednajte<br><b>do 18. 12.</b>'],
      ['s', 150, 410, 34, 'a balík príde ešte pred Vianocami'],
      ['b', 150, 480, 30, 'Do obchodu']] },
    { img: 'v_stolari', href: '/kontakty/', pos: '85% 60%', els: [
      ['t', 150, 140, 92, 'Nie sme len <span style="white-space:nowrap">e-shop.</span><br><b>Sme stolári.</b>'],
      ['s', 150, 360, 34, 'Kovanie, ktoré predávame, používame aj vo vlastnej výrobe. Radi poradíme, čo sa osvedčilo.', 760],
      ['b', 150, 490, 30, 'Napíšte nám']] }
  ];
  function vizSlide(v, prvy) {
    var tag = { h: 'span', t: 'h2', s: 'p', b: 'span' };
    var els = v.els.map(function (e) {
      return '<' + tag[e[0]] + ' class="nv-viz__' + e[0] + '" style="--x:' + e[1] + ';--y:' + e[2] + ';--f:' + e[3] + (e[5] ? ';--w:' + e[5] : '') + '">' + e[4] + '</' + tag[e[0]] + '>';
    }).join('');
    return '<a class="nv-slide nv-slide--viz' + (prvy ? ' is-on' : '') + '" href="' + v.href + '"><img src="' + ROOT + '/a/' + v.img + '.webp" alt="" width="1920" height="600" style="object-position:' + v.pos + '"' + (prvy ? '' : ' loading="lazy"') + '>' +
      '<div class="nv-viz">' + els + '</div></a>';
  }
  /* Small layout banners under the slider (750x380 canvas, same idea as VIZ). p = outlined price pill.
     The price is plain text: it was 22,44 EUR on the shop on 8 Dec 2026 and has to be kept in sync by hand. */
  var MINI = [
    { img: 'v_hodiny', href: '/kontakty/', 'do': '2026-12-26', els: [
      ['h', 50, 60, 40, 'cez sviatky'],
      ['t', 50, 110, 56, 'Otváracie<br><b>hodiny</b>'],
      ['s', 50, 250, 26, '<b>24.–26. 12.</b> zatvorené<br>inak Po–Pia 8–16 h']] },
    { img: 'v_vypinac', href: '/stronglumio-bezdrotovy-vypinac-samonapajacii-gulaty-biely/', 'do': '2026-12-24', els: [
      ['h', 50, 60, 40, 'tip na darček'],
      ['t', 50, 110, 50, 'Vypínač<br><b>bez kábla</b>'],
      ['p', 50, 260, 28, '22,44 €']] }
  ];
  function miniKarta(v) {
    var tag = { h: 'span', t: 'h3', s: 'p', p: 'span' };
    var els = v.els.map(function (e) {
      return '<' + tag[e[0]] + ' class="nv-viz__' + e[0] + '" style="--x:' + e[1] + ';--y:' + e[2] + ';--f:' + e[3] + '">' + e[4] + '</' + tag[e[0]] + '>';
    }).join('');
    return '<a class="nv-mini__card" href="' + v.href + '"><img src="' + ROOT + '/a/' + v.img + '.webp" alt="" width="750" height="380" loading="lazy"><div class="nv-viz">' + els + '</div></a>';
  }
  function src(img) { return img ? (img.getAttribute('data-src') || img.currentSrc || img.src || '') : ''; }
  function ban(img) { var s = src(img); for (var k in BAN) if (s.indexOf(k) > -1) return BAN[k]; return null; }
  function z(a) { // z pôvodného banera: odkaz, obrázok, nastavenie
    var im = a && a.querySelector('img'); var b = ban(im) || {};
    return { href: a ? a.getAttribute('href') : '#', src: src(im), alt: im ? im.alt : '', c: b };
  }
  function domov() {
    var car = $$('#carousel .item, .carousel .item');
    var tiles = $$('.footer-banners .footer-banner a');
    var promo = $$('.next-to-carousel-banners .banner-wrapper a');
    var promo2 = $$('.middle-banners-wrapper .body-banners a');
    if (!car.length && !tiles.length) return;
    var obr = function (d) { return d.c.img ? ROOT + '/a/' + d.c.img + '.webp' : d.src; };
    var nazov = function (d) { return esc(d.c.t || d.alt.replace(/BLACKTEXT/i, '').trim()); };

    var dnes = new Date().toISOString().slice(0, 10);
    var viz = VIZ.filter(function (v) { return !v['do'] || dnes <= v['do']; });
    var mini = MINI.filter(function (v) { return !v['do'] || dnes <= v['do']; });
    var slides = viz.map(function (v, i) { return vizSlide(v, i === 0); }).join('') + car.map(function (it, i) {
      var d = z(it.querySelector('a') || it);
      return '<a class="nv-slide' + (i || viz.length ? '' : ' is-on') + '" href="' + esc(d.href) + '"><img src="' + esc(d.src) + '" alt="" style="object-position:' + (d.c.pos || '70% 50%') + '"' + (i || viz.length ? ' loading="lazy"' : '') + '>' +
        '<div class="nv-slide__txt"><h2>' + nazov(d) + '</h2>' + (d.c.p ? '<p>' + esc(d.c.p) + '</p>' : '') + '<span class="nv-btn">' + esc(d.c.b || 'Pozrieť ponuku') + ' →</span></div></a>';
    }).join('');
    var pocet = viz.length + car.length;
    var dots = pocet > 1 ? '<div class="nv-dots">' + Array.apply(null, Array(pocet)).map(function (x, i) { return '<button type="button" aria-label="Snímka ' + (i + 1) + '"' + (i ? '' : ' class="is-on"') + '></button>'; }).join('') + '</div>' : '';
    var tl = tiles.map(function (a) { var d = z(a); return '<a class="nv-tile" href="' + esc(d.href) + '"><span class="nv-tile__img"><img src="' + esc(obr(d)) + '" alt="" loading="lazy"></span><span class="nv-tile__t">' + nazov(d) + ' <i>→</i></span></a>'; }).join('');
    var pr = function (list) {
      return list.map(function (a) { var d = z(a);
        return '<a class="nv-promo nv-bg-' + (d.c.bg || 'sand') + '" href="' + esc(d.href) + '"><span class="nv-promo__img"><img src="' + esc(obr(d)) + '" alt="" loading="lazy"></span>' +
          '<span class="nv-promo__txt"><b>' + nazov(d) + '</b>' + (d.c.l ? '<ul>' + d.c.l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + '<span class="nv-btn nv-btn--sm">Pozrieť →</span></span></a>'; }).join('');
    };
    // Desktop HTML wraps the carousel in .homepage-box.before-carousel. A mobile user agent gets the bare
    // .banners-row instead, and .banners-benefits-block is only built later by a script.
    var box = $('.homepage-box.before-carousel') || $('.row.banners-row') || $('.banners-benefits-block');
    if (!box) return;
    // The homepage had no H1 (audit 9. 12.). Same words as the page title.
    if (!document.querySelector('h1')) box.insertAdjacentElement('beforebegin', el('<div class="container nv-uvod"><h1>Nábytkové kovanie, výsuvy a úchytky</h1></div>'));
    box.insertAdjacentElement('beforebegin', el('<div class="container nv-home">' +
      (slides ? '<div class="nv-slider">' + slides + dots + '</div>' : '') +
      (mini.length ? '<div class="nv-mini">' + mini.map(miniKarta).join('') + '</div>' : '') +
      (tl ? '<div class="nv-tiles">' + tl + '</div>' : '') +
      (promo.length ? '<div class="nv-promos">' + pr(promo) + '</div>' : '') + '</div>'));

    var mid = $('.middle-banners-wrapper .container');
    if (promo2.length && mid) mid.insertAdjacentElement('afterbegin', el('<div class="nv-promos">' + pr(promo2) + '</div>'));
    body.classList.add('nv-home-ok');

    // slider: prelínanie každých 6 s, bodky, potiahnutie prstom
    var S = $$('.nv-slide'), D = $$('.nv-dots button'), k = 0, tm;
    var ukaz = function (n) { k = (n + S.length) % S.length; S.forEach(function (s, i) { s.classList.toggle('is-on', i === k); }); D.forEach(function (b, i) { b.classList.toggle('is-on', i === k); }); };
    var auto = function () { clearInterval(tm); if (S.length > 1) tm = setInterval(function () { ukaz(k + 1); }, 6000); };
    D.forEach(function (b, i) { b.addEventListener('click', function () { ukaz(i); auto(); }); });
    var sl = $('.nv-slider'), x0 = null;
    if (sl) {
      sl.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      sl.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { ukaz(k + (dx < 0 ? 1 : -1)); auto(); } x0 = null; });
    }
    auto();
  }
  if (ma('in-index')) domov();

  /* ---------- WEBP: own copies of the heavy images uploaded to Shoptet documents ----------
     Shoptet's CDN already sends banners, category and product images as WebP. Files uploaded to
     "documents" come as the original PNG/JPG (up to 1.6 MB each). Same pictures, resized, from this repo.
     Every one of these images is loading="lazy", so the swap happens before the original is fetched.
     A file not in the list (Daniel uploads a new one) simply stays as it is. */
  var WEBP = {
    'Najoblubenejsie Kategorie/Knopky.jpg': 'k_knopky', 'Najoblubenejsie Kategorie/Uchytky.jpg': 'k_uchytky',
    'Najoblubenejsie Kategorie/Smetne kose.jpg': 'k_smetne_kose', 'Najoblubenejsie Kategorie/Organizer.jpg': 'k_organizer',
    'Najoblubenejsie Kategorie/Stolove Nohy.jpg': 'k_stolove_nohy', 'Najoblubenejsie Kategorie/Drezy.jpg': 'k_drezy',
    'Najoblubenejsie Kategorie/Baterie.jpg': 'k_baterie', 'Najoblubenejsie Kategorie/PANTY.jpg': 'k_panty',
    'Najoblubenejsie Kategorie/Vysuvy.jpg': 'k_vysuvy', 'Najoblubenejsie Kategorie/Priechodky.jpg': 'k_priechodky',
    'Najoblubenejsie Kategorie/Elektricke Zasuvky.jpg': 'k_elektricke_zasuvky', 'Najoblubenejsie Kategorie/Stolarske pomocky.jpg': 'k_stolarske_pomocky',
    'Nase sluzby Banner/Spax.png': 's_spax', 'Nase sluzby Banner/LED TEST.png': 's_led_test', 'Nase sluzby Banner/Kineticke.png': 's_kineticke',
    'Overene realnou vyrobou.png': 'overene_realnou_vyrobou',
    'Online Platby Loga/visa-logo-png-extra-large-size.png': 'pay_visa-logo-png-extra-large-size',
    'Online Platby Loga/new-Mastercard-logo-png-medium-size.png': 'pay_new-mastercard-logo-png-medium-size',
    'Online Platby Loga/Google_Pay_Logo.svg.png': 'pay_google_pay_logo', 'Online Platby Loga/Apple_Pay-Logo.wine_1.png': 'pay_apple_pay-logo'
  };
  var webp = function (im) {
    var s = im.getAttribute('src') || '', i = s.indexOf('/documents/upload/'), k;
    if (i < 0) return;
    try { k = decodeURIComponent(s.slice(i + 18).split('?')[0]); } catch (e) { return; }
    if (WEBP[k]) im.setAttribute('src', ROOT + '/a/w/' + WEBP[k] + '.webp');
  };
  $$('img').forEach(webp);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      for (var j = 0; j < m.addedNodes.length; j++) {
        var n = m.addedNodes[j];
        if (n.nodeType !== 1) continue;
        if (n.tagName === 'IMG') webp(n); else $$('img', n).forEach(webp);
      }
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  /* ---------- FILTRE v kategórii ----------
     Dáta aj logika ostávajú Shoptetu: každá voľba je jeho vlastná adresa (data-url), počty sú jeho.
     Mení sa len to, čo zákazník vidí: rozteč a farba hore, aktívne voľby s krížikom,
     zvyšok v paneli (na mobile zdola) s počtom „Zobraziť N produktov“, ktorý sa prepočíta pred potvrdením.
     Prečo: v GA4 (1. 9.–3. 12. 2026) mali stránky rozteče /128/, /96/ 0 zobrazení, kým zoznam Úchytiek
     ľudia listovali po stranách (749 zobrazení 1. strany, ~600 ďalších strán, až po 48. stranu). */
  var nf = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  function citaj(d) {
    var data = { total: null, sek: [], min: null, max: null, reset: '' };
    var cl = d.querySelector('#clear-filters a'); if (cl) data.reset = cesta(cl.getAttribute('href'));
    var t = d.querySelector('.filter-total-count strong, .listItemsTotal strong');
    if (t) data.total = +t.textContent.replace(/\D/g, '');
    var cmin = d.querySelector('#categoryMinValue'), cmax = d.querySelector('#categoryMaxValue');
    if (cmin && cmax) { data.min = +cmin.textContent; data.max = +cmax.textContent; }
    $$('.filter-section', d).forEach(function (s) {
      var inp = $$('input[data-url]', s);
      if (!inp.length) return;
      var h = $('h4', s), meno = h ? h.textContent.trim() : 'Dostupnosť';
      var opt = inp.map(function (i) {
        var lab = i.nextElementSibling, c = lab && $('.filter-count', lab);
        var kl = lab && lab.cloneNode(true); if (kl) $$('.filter-count', kl).forEach(function (x) { x.remove(); });
        var v = kl ? kl.textContent.replace(/\s+/g, ' ').trim() : i.value;
        return { id: i.id, v: v, n: c ? +c.textContent.replace(/\D/g, '') : 0, on: i.checked, url: cesta(i.getAttribute('data-url')) };
      });
      var typ = /Rozteč/i.test(meno) ? 'roz' : /^Farba/i.test(meno) ? 'far' : (s.classList.contains('filter-section-boolean') || !h) ? 'dost' :
        (s.classList.contains('filter-section-manufacturer') || s.classList.contains('filter-section-button') || /Značk|Výrobc/i.test(meno)) ? 'zn' : 'ine';
      if (typ === 'dost') opt = opt.filter(function (o) { return o.on || (o.n > 0 && o.n !== data.total); });
      if (typ === 'roz') opt.sort(function (a, b) { return parseFloat(a.v) - parseFloat(b.v); });
      else if (typ !== 'dost') opt.sort(function (a, b) { return b.on - a.on || b.n - a.n; });
      if (opt.length > 1 || opt.some(function (o) { return o.on; }) || (typ === 'dost' && opt.length)) data.sek.push({ meno: meno, typ: typ, opt: opt });
    });
    var poradie = { roz: 0, far: 1, dost: 2, ine: 3, zn: 4 };
    data.sek.sort(function (a, b) { return poradie[a.typ] - poradie[b.typ]; });
    return data;
  }
  // cena ide cez GET parametre priceMin/priceMax (Shoptet ich drží aj v ostatných adresách filtra)
  function sCenou(url, od, po) {
    var u = new URL(url, location.origin);
    u.searchParams.delete('priceMin'); u.searchParams.delete('priceMax');
    if (od != null) { u.searchParams.set('priceMin', od); u.searchParams.set('priceMax', po); }
    return u.pathname + u.search;
  }
  function pasma(min, max) {
    var hr = [0, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 100000], out = [];
    for (var i = 0; i < hr.length - 1; i++) {
      var a = Math.max(hr[i], Math.floor(min || 0)), b = Math.min(hr[i + 1], Math.ceil(max || 0));
      if (b > a && hr[i + 1] > min && hr[i] < max) out.push([a, b]);
    }
    return out.slice(0, 6);
  }
  var cenaTxt = function (p) { return p[0] <= 0 ? 'do ' + p[1] + ' €' : p[0] + '–' + p[1] + ' €'; };

  function chip(o, typ, extra) {
    var dis = !o.on && !o.n;
    var sw = typ === 'far' ? '<i class="nv-dot" style="background:' + (FARBY[o.v] || '#d8cfc2') + '"></i>' : '';
    var v = typ === 'roz' ? esc(o.v) + '<span class="nv-u"> mm</span>' : esc(o.v);
    return '<a class="nv-c' + (o.on ? ' is-on' : '') + (dis ? ' is-off' : '') + (extra || '') + '" href="' + esc(o.url) + '" data-url="' + esc(o.url) + '"' + (dis ? ' aria-disabled="true" tabindex="-1"' : '') + '>' +
      sw + '<span>' + v + '</span>' + (o.on ? '<b class="nv-x" aria-hidden="true">×</b>' : '<small>' + nf(o.n) + '</small>') + '</a>';
  }
  function aktivne(data, url) {
    var a = [];
    data.sek.forEach(function (s) { s.opt.forEach(function (o) { if (o.on) a.push({ t: (s.typ === 'roz' ? o.v + ' mm' : o.v), url: o.url }); }); });
    var u = new URL(url, location.origin), pm = u.searchParams.get('priceMin');
    if (pm != null) a.push({ t: cenaTxt([+pm, +u.searchParams.get('priceMax')]), url: sCenou(url) });
    return a;
  }

  var escFn = null;
  function filtreUX() {
    if ($('.nv-fx') || !$('#filters')) return;
    var data = citaj(document);
    if (!data.sek.length) return;
    var tu = location.pathname + location.search;
    var bezFiltra = !aktivne(data, tu).length;
    if (bezFiltra && !/^\/\d+\/$/.test(location.pathname)) sessionStorage.setItem('nv_kat', location.pathname);
    var zaklad = data.reset || sessionStorage.getItem('nv_kat') || location.pathname;
    var mob = function () { return innerWidth < 768; };

    var roz = data.sek.filter(function (s) { return s.typ === 'roz'; })[0];
    var far = data.sek.filter(function (s) { return s.typ === 'far'; })[0];
    var dost = data.sek.filter(function (s) { return s.typ === 'dost'; })[0];
    var skladom = dost && dost.opt.filter(function (o) { return /^Skladom/i.test(o.v); })[0];
    var akt = aktivne(data, tu);

    // rýchla rozteč: najčastejšie hodnoty (podľa počtu), zoradené podľa veľkosti
    var top = function (s, k) {
      var on = s.opt.filter(function (o) { return o.on; });
      var rest = s.opt.filter(function (o) { return !o.on; }).slice().sort(function (a, b) { return b.n - a.n; }).slice(0, Math.max(0, k - on.length));
      var vyber = on.concat(rest);
      if (s.typ === 'roz') vyber.sort(function (a, b) { return parseFloat(a.v) - parseFloat(b.v); });
      return vyber;
    };
    var riadok = function (s, k, lbl, help) {
      var v = top(s, k), viac = s.opt.length - v.length;
      return '<div class="nv-fx__row nv-fx__row--' + s.typ + '"><span class="nv-fx__lbl">' + lbl + '</span><div class="nv-fx__opts">' +
        v.map(function (o) { return chip(o, s.typ); }).join('') +
        (viac > 0 ? '<button type="button" class="nv-c nv-c--more" data-open="' + s.typ + '">+ ' + viac + ' ďalších</button>' : '') + '</div>' +
        (help ? '<button type="button" class="nv-fx__help" aria-expanded="false">Ako zmerať rozteč?</button>' : '') + '</div>';
    };
    var ostatne = data.sek.filter(function (s) { return s.typ !== 'roz' && s.typ !== 'far' && s.typ !== 'dost'; });
    var pill = function (s) {
      var n = s.opt.filter(function (o) { return o.on; }).length;
      return '<button type="button" class="nv-pill' + (n ? ' is-on' : '') + '" data-open="' + esc(s.meno) + '">' + esc(s.meno.replace(/ úchytiek$/, '')) + (n ? ' · ' + n : '') + ' <i>▾</i></button>';
    };
    var cenaOn = new URL(tu, location.origin).searchParams.get('priceMin') != null;
    var spolu = akt.length;

    var markup = '<section class="nv-fx" aria-label="Filtre">' +
      (roz ? riadok(roz, 8, 'Rozteč', true) : '') +
      (roz ? '<div class="nv-fx__meter" hidden><img src="' + ROOT + '/a/s_meter.webp" alt=""><p><b>Rozteč = vzdialenosť medzi stredmi dvoch skrutiek.</b> Pri výmene zmerajte starú úchytku (najčastejšie 96, 128 alebo 160 mm) a vyberte rovnakú rozteč – nové diery netreba vŕtať.</p></div>' : '') +
      (far ? riadok(far, mob() ? 6 : 7, 'Farba') : '') +
      '<div class="nv-fx__bar">' +
        (skladom ? '<a class="nv-pill nv-pill--tgl' + (skladom.on ? ' is-on' : '') + '" href="' + esc(skladom.url) + '" data-url="' + esc(skladom.url) + '"><i class="nv-tgl"></i>Len skladom <small>' + nf(skladom.n) + '</small></a>' : '') +
        ostatne.map(pill).join('') +
        (data.min != null ? '<button type="button" class="nv-pill' + (cenaOn ? ' is-on' : '') + '" data-open="cena">Cena <i>▾</i></button>' : '') +
        '<button type="button" class="nv-pill nv-pill--all" data-open="">Všetky filtre' + (spolu ? ' · ' + spolu : '') + '</button>' +
        '<span class="nv-fx__cnt"><b>' + nf(data.total || 0) + '</b> produktov</span>' +
      '</div>' +
      (akt.length ? '<div class="nv-fx__akt">' + akt.map(function (a) { return '<a class="nv-c is-on" href="' + esc(a.url) + '" data-url="' + esc(a.url) + '"><span>' + esc(a.t) + '</span><b class="nv-x">×</b></a>'; }).join('') +
        '<a class="nv-fx__reset" href="' + esc(zaklad) + '" data-url="' + esc(zaklad) + '">Zrušiť všetko</a></div>' : '') +
      '</section>';
    var kam = $('#category-header') || $('.filters-wrapper');
    if (!kam) return;
    $$('.nv-fab, .nv-sheet').forEach(function (x) { x.parentNode.removeChild(x); });
    var box = el(markup);
    kam.parentNode.insertBefore(box, kam);
    body.classList.add('nv-fx-ok');
    $$('.ts-mobile-category__button').forEach(function (b) { if (/filtr/i.test(b.textContent)) b.style.display = 'none'; });

    // plávajúce tlačidlo na mobile, keď filtre zmiznú z obrazovky
    var fab = el('<button type="button" class="nv-fab" data-open="">Filtre' + (spolu ? ' · ' + spolu : '') + ' <small>' + nf(data.total || 0) + '</small></button>');
    body.appendChild(fab);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { fab.classList.toggle('is-on', !e[0].isIntersecting && e[0].boundingClientRect.top < 0); }).observe(box);

    // klik na voľbu = Shoptet adresa; kým sa načíta, zoznam stlmíme
    var chod = function (url) { body.classList.add('nv-loading'); location.href = url; };
    box.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-url]');
      if (a) { e.preventDefault(); if (a.getAttribute('aria-disabled') !== 'true') chod(a.getAttribute('data-url')); return; }
      var h = e.target.closest('.nv-fx__help');
      if (h) { var m = $('.nv-fx__meter', box); m.hidden = !m.hidden; h.setAttribute('aria-expanded', String(!m.hidden)); return; }
      var o = e.target.closest('[data-open]');
      if (o) otvor(o.getAttribute('data-open'));
    });
    fab.addEventListener('click', function () { otvor(''); });

    /* panel: na počítači sprava, na mobile zdola. Voľby sa tu len pripravujú – počty sa prepočítajú
       (stiahne sa tá istá Shoptet stránka) a až „Zobraziť N produktov“ ich použije. */
    var sh = el('<div class="nv-sheet" hidden><div class="nv-sheet__bg"></div><div class="nv-sheet__p" role="dialog" aria-modal="true" aria-label="Filtre">' +
      '<header><b>Filtre</b><button type="button" class="nv-sheet__x" aria-label="Zavrieť">×</button></header><div class="nv-sheet__b"></div>' +
      '<footer><a class="nv-sheet__reset" href="#">Zrušiť všetko</a><a class="nv-btn nv-sheet__go" href="#">Zobraziť</a></footer></div></div>');
    body.appendChild(sh);
    var stav = { url: tu, data: data }, req = 0;
    var kresli = function () {
      var d = stav.data, u = new URL(stav.url, location.origin);
      var sek = d.sek.map(function (s) {
        var opts = s.opt.map(function (o) { return chip(o, s.typ); }).join('');
        var n = s.opt.filter(function (o) { return o.on; }).length;
        var dlhy = s.opt.length > 14 && s.typ !== 'roz' && s.typ !== 'far';
        return '<section class="nv-sec nv-sec--' + s.typ + (dlhy ? ' is-long' : '') + '" data-sec="' + esc(s.typ === 'ine' || s.typ === 'zn' ? s.meno : s.typ) + '"><h3>' + esc(s.typ === 'dost' ? 'Dostupnosť a akcie' : s.meno) + (n ? ' <em>' + n + '</em>' : '') + '</h3><div class="nv-sec__o">' + opts + '</div>' +
          (dlhy ? '<button type="button" class="nv-sec__all">Zobraziť všetky (' + s.opt.length + ')</button>' : '') + '</section>';
      });
      if (d.min != null) {
        var pm = u.searchParams.get('priceMin'), pM = u.searchParams.get('priceMax');
        var cp = pasma(d.min, d.max).map(function (p) {
          var on = pm != null && +pm === p[0] && +pM === p[1];
          var url = on ? sCenou(stav.url) : sCenou(stav.url, p[0], p[1]);
          return '<a class="nv-c' + (on ? ' is-on' : '') + '" href="' + esc(url) + '" data-url="' + esc(url) + '"><span>' + cenaTxt(p) + '</span>' + (on ? '<b class="nv-x">×</b>' : '') + '</a>';
        }).join('');
        var cs = '<section class="nv-sec nv-sec--cena" data-sec="cena"><h3>Cena <small>' + d.min + '–' + d.max + ' € v tomto výbere</small></h3><div class="nv-sec__o">' + cp + '</div></section>';
        sek.splice(Math.min(3, sek.length), 0, cs);
      }
      $('.nv-sheet__b', sh).innerHTML = sek.join('');
      var go = $('.nv-sheet__go', sh);
      go.textContent = d.total === 0 ? 'Žiadny produkt – uvoľnite výber' : 'Zobraziť ' + nf(d.total) + ' ' + (d.total === 1 ? 'produkt' : d.total < 5 ? 'produkty' : 'produktov');
      go.classList.toggle('is-off', d.total === 0);
      go.setAttribute('href', stav.url);
      $('.nv-sheet__reset', sh).setAttribute('href', zaklad);
    };
    var prepocitaj = function (url) {
      var my = ++req;
      sh.classList.add('is-busy');
      fetch(url, { credentials: 'same-origin' }).then(function (r) {
        var fin = new URL(r.url || url, location.origin);
        return r.text().then(function (t) { return { t: t, url: fin.pathname + fin.search }; });
      }).then(function (x) {
        if (my !== req) return;
        var d = new DOMParser().parseFromString(x.t, 'text/html');
        var nd = citaj(d);
        if (nd.total == null) { var lt = d.querySelector('.listItemsTotal strong'); nd.total = lt ? +lt.textContent.replace(/\D/g, '') : 0; }
        stav = { url: x.url, data: nd };
        sh.classList.remove('is-busy');
        kresli();
      }).catch(function () { if (my === req) { sh.classList.remove('is-busy'); chod(url); } });
    };
    function otvor(sekcia) {
      stav = { url: tu, data: data };
      kresli();
      sh.hidden = false;
      requestAnimationFrame(function () { sh.classList.add('is-open'); });
      html.classList.add('nv-noscroll');
      if (sekcia) {
        var t = $('[data-sec="' + sekcia + '"]', sh);
        if (t) { t.classList.add('is-focus'); setTimeout(function () { t.scrollIntoView({ block: 'start' }); }, 30); }
      }
    }
    var zavri = function () { sh.classList.remove('is-open'); html.classList.remove('nv-noscroll'); setTimeout(function () { sh.hidden = true; }, 250); };
    sh.addEventListener('click', function (e) {
      if (e.target.closest('.nv-sheet__x') || e.target.classList.contains('nv-sheet__bg')) return zavri();
      var all = e.target.closest('.nv-sec__all');
      if (all) { all.parentNode.classList.remove('is-long'); all.remove(); return; }
      if (e.target.closest('.nv-sheet__go')) { e.preventDefault(); if (stav.data.total !== 0) chod(stav.url); return; }
      if (e.target.closest('.nv-sheet__reset')) { e.preventDefault(); prepocitaj(zaklad); return; }
      var a = e.target.closest('a[data-url]');
      if (a) { e.preventDefault(); if (a.getAttribute('aria-disabled') !== 'true') prepocitaj(a.getAttribute('data-url')); }
    });
    if (escFn) document.removeEventListener('keydown', escFn);
    escFn = function (e) { if (e.key === 'Escape' && !sh.hidden) zavri(); };
    document.addEventListener('keydown', escFn);
  }

  /* ---------- homepage in panels (owner picked mock-up 6 on 9. 12. 2026) ----------
     Shoptet renders ~15 blocks straight after each other. Here each topic gets its own rounded panel,
     in a fixed order, with the same gap between panels. Blocks are moved, never rebuilt: content and
     links stay Shoptet's. Idempotent: runs again when late blocks (Instagram, categories) appear. */
  var PANELY = [
    ['vyhody', 'nv-panel--sage nv-panel--tight', ''],
    ['kategorie', '', 'Nakupujte podľa kategórie'],
    ['roztec', 'nv-panel--bare', ''],
    ['produkty', '', ''],
    ['tipy', 'nv-panel--sand', 'Tipy z dielne'],
    ['onas', '', ''],
    ['faq', 'nv-panel--sage', 'Často kladené otázky'],
    ['znacky', '', 'Značky, ktorým dôverujeme'],
    ['instagram', '', 'Sledujte nás na Instagrame']
  ];
  function prazdny(z) {
    return !Array.prototype.some.call(z.querySelectorAll('*'), function (e) {
      if (/^(SCRIPT|STYLE|NOSCRIPT|LINK|META|TEMPLATE)$/.test(e.tagName)) return false;
      return /^(IMG|SVG|IFRAME|VIDEO|INPUT|BUTTON|SELECT|TEXTAREA|PICTURE)$/.test(e.tagName) || (!e.children.length && e.textContent.trim());
    });
  }
  function panely() {
    var home = $('.nv-home');
    if (!home) return;
    var wrap = $('.nv-panely');
    if (!wrap) {
      wrap = el('<div class="container nv-panely">' + PANELY.map(function (q) {
        return '<section class="nv-panel ' + q[1] + '" data-nvp="' + q[0] + '">' + (q[2] ? '<div class="nv-panel__head"><h2>' + q[2] + '</h2></div>' : '') + '</section>';
      }).join('') + '</div>');
      home.insertAdjacentElement('afterend', wrap);
      body.classList.add('nv-panely-ok');
    }
    var P = function (id) { return wrap.querySelector('[data-nvp="' + id + '"]'); };
    var stare = [];
    var daj = function (id, n) {
      if (!n || wrap.contains(n)) return;
      var z = n.parentElement && n.parentElement.closest('.content-wrapper');
      P(id).appendChild(n);
      if (z && stare.indexOf(z) < 0) stare.push(z);
    };
    daj('vyhody', $('.benefitBanner'));
    daj('kategorie', $('.nv-home .nv-tiles'));
    daj('kategorie', $('.timber-categories-banner'));
    daj('roztec', $('.nv-roztec'));
    // three product carousels -> one panel with tabs
    var pp = P('produkty');
    [1, 2, 3].forEach(function (i) {
      var blok = $('#products-' + i), nad = $('.homepage-products-heading-' + i);
      if (!blok || wrap.contains(blok)) return;
      var tabs = pp.querySelector('.nv-tabs') || pp.insertBefore(el('<div class="nv-panel__head nv-tabs" role="tablist"></div>'), pp.firstChild);
      var prvy = !tabs.children.length;
      var t = el('<button type="button" role="tab" class="nv-tab' + (prvy ? ' is-on' : '') + '" aria-selected="' + prvy + '">' + esc(nad ? nad.textContent.trim() : 'Produkty') + '</button>');
      tabs.appendChild(t);
      if (nad) { nad.classList.add('nv-skryte'); daj('produkty', nad); }
      daj('produkty', blok);
      blok.classList.add('nv-tabpanel');
      blok.classList.toggle('is-on', prvy);
      t.addEventListener('click', function () {
        $$('.nv-tab', tabs).forEach(function (b) { b.classList.toggle('is-on', b === t); b.setAttribute('aria-selected', b === t); });
        $$('.nv-tabpanel', pp).forEach(function (b) { b.classList.toggle('is-on', b === blok); });
        // Swiper measured the hidden carousel as 0 px wide
        $$('.swiper-container', blok).forEach(function (c) { if (c.swiper && c.swiper.update) c.swiper.update(); });
        window.dispatchEvent(new Event('resize'));
      });
    });
    // both promo pairs -> one row of tips; the service cards below repeat the same three products
    var tipy = P('tipy'), grid = tipy.querySelector('.nv-tipy') || tipy.appendChild(el('<div class="nv-tipy"></div>'));
    $$('.nv-promos').forEach(function (g) {
      if (wrap.contains(g)) return;
      var z = g.closest('.content-wrapper');
      $$('.nv-promo', g).forEach(function (a) { grid.appendChild(a); });
      g.remove();
      if (z && stare.indexOf(z) < 0) stare.push(z);
    });
    var sluzby = $('.service-block');
    if (sluzby && grid.children.length) sluzby.classList.add('nv-skryte');
    daj('onas', $('.homepage-box.welcome-wrapper'));
    daj('faq', $('.faq-block'));
    daj('znacky', $('.partners-block'));
    var ig = $('.instagram-block');
    if (ig && !wrap.contains(ig)) {
      var prof = ig.querySelector('a.instagram-follow-btn, .ts-instagram__heading a');
      var hd = P('instagram').querySelector('.nv-panel__head');
      if (prof && hd && !hd.querySelector('a')) hd.appendChild(el('<a href="' + esc(prof.getAttribute('href')) + '" target="_blank" rel="noopener">Instagram →</a>'));
      daj('instagram', ig);
    }
    stare.forEach(function (z) { if (prazdny(z)) z.classList.add('nv-skryte'); });
  }

  function vylepsi() {
    /* ---------- úvod: blok „Úchytky podľa rozteče“ ---------- */
    if (ma('in-index')) {
      // Rozteče z filtra kategórie Úchytky (počty k 3. 12. 2026). Odkazy vedú na stránky /128/ ap., ktoré Shoptet už má.
      var R = [[96, 85704, 142], [128, 82683, 173], [160, 85758, 167], [192, 82704, 82], [224, 85797, 59], [256, 85827, 51], [320, 85836, 100]];
      var kat = $('.timber-categories-banner') || $('.homepage-products-heading-1');
      if (kat && !$('.nv-roztec')) {
        var chips = R.map(function (r) { return '<a class="nv-chip" href="/uchytky/?pv123=' + r[1] + '">' + r[0] + ' mm <small>' + r[2] + '</small></a>'; }).join('');
        kat.insertAdjacentElement(kat.classList.contains('timber-categories-banner') ? 'afterend' : 'beforebegin', el(
          '<section class="nv-roztec"><div class="nv-roztec__foto" style="background-image:url(' + ROOT + '/a/f_kuchyna_cub.webp)"></div>' +
          '<div class="nv-roztec__in"><h2>Úchytky podľa rozteče</h2><p>Meniate staré úchytky? Zmerajte vzdialenosť medzi skrutkami a vyberte rovnakú rozteč. Číslo pri každej je počet úchytiek v ponuke.</p>' +
          '<div class="nv-chips">' + chips + '<a class="nv-chip" href="/uchytky/">Všetky úchytky →</a></div></div></section>'));
      }
    }

    if (ma('in-index')) { panely(); setTimeout(panely, 900); setTimeout(panely, 2600); }

    /* ---------- kategória (aj stránky ako /128/): banner + rýchle filtre ---------- */
    if (ma('type-category') || ma('type-manufacturer-detail')) {
      var top = $('.category-top');
      var h1 = top && $('h1', top);
      if (top && h1 && !top.classList.contains('nv-hero')) {
        var total = $('.listItemsTotal strong');
        var perex = $('.category-perex', top);
        var slug = (body.className.match(/\bin-([a-z0-9-]+)/) || [])[1];
        var foto = FOTO[slug] || (/uchytk|knopk/i.test(h1.textContent) ? 'f_kuchyna_cub' : '');
        top.classList.add('nv-hero');
        if (!foto) top.classList.add('nv-hero--txt');
        var txt = el('<div class="nv-hero__txt"></div>');
        // stránky rozteče (/128/) majú v nadpise len číslo
        if (/^\s*\d+\s*$/.test(h1.textContent)) h1.textContent = 'Úchytky s roztečou ' + h1.textContent.trim() + ' mm';
        txt.appendChild(h1);
        if (total) txt.appendChild(el('<div class="nv-hero__sub">' + esc(total.textContent.trim()) + ' produktov v ponuke</div>'));
        if (perex) txt.appendChild(perex);
        // Subcategory tiles go below the banner. Anything else Shoptet put here (e.g. the source of
        // "Najpredávanejšie v kategórii") stays in the DOM, hidden, so the shop's own modules still find it.
        var sub = $('.subcategories', top);
        var zvysok = [].slice.call(top.children).filter(function (c) { return c !== sub; });
        top.innerHTML = '';
        top.appendChild(txt);
        if (foto) top.appendChild(el('<div class="nv-hero__foto" style="background-image:url(' + ROOT + '/a/' + foto + '.webp)"></div>'));
        zvysok.forEach(function (c) { c.classList.add('nv-hero__zdroj'); top.appendChild(c); });
        if (sub) { sub.classList.add('nv-subkat'); top.insertAdjacentElement('afterend', sub); }
      }
      filtreUX();
    }

    /* ---------- detail ---------- */
    if (ma('type-detail')) {
      var h = $('.p-info-headline h1');
      var param = function (n) {
        var row = $$('table.detail-parameters tr, .description-inner tr').filter(function (tr) { var th = tr.querySelector('th'); return th && th.textContent.indexOf(n) > -1; })[0];
        return row ? row.querySelector('td').textContent.trim() : '';
      };
      // technické parametre „#kamaradi…“ zákazník nemá vidieť
      $$('table.detail-parameters tr').forEach(function (tr) { var th = tr.querySelector('th'); if (th && th.textContent.indexOf('#') > -1) tr.style.display = 'none'; });
      var roztec = param('Rozteč'), farba = param('Farba'), znacka = $('.p-detail-info a[href*="znack"], .p-detail-info [itemprop="brand"]');
      var meno = h ? h.textContent.trim() : '';
      var m = roztec && meno.match(new RegExp('^(\\S+)\\s+(?:Úchytka|Knopka|Úchytkový profil)\\s+(.+?)\\s+' + roztec + '\\b'));
      if (h && !$('.nv-series')) {
        // only the series; the brand alone would repeat Shoptet's own "Značka" row under the title
        var nad = m ? m[1] + ' · séria ' + m[2] : '';
        if (nad) h.insertAdjacentElement('beforebegin', el('<div class="nv-series">' + esc(nad) + '</div>'));
      }
      var panel = $('.ts-product-detail-panel');

      // Séria z API „kamaráti“, ktoré e-shop už používa (friends.shopcode.cz) – rovnaké dáta pri každom produkte.
      var kod = '';
      try { kod = String(window.dataLayer[0].shoptet.product.codes[0].code || ''); } catch (e) {}
      if (!kod) { var k = $('.p-detail-info'); kod = k ? ((k.textContent.match(/KÓD:\s*([\w.-]+)/) || [])[1] || '') : ''; }
      if (kod && panel && param('#kamaradi')) {
        fetch('https://friends.shopcode.cz/new/api-products.php?section=timberstore&codes=' + encodeURIComponent(kod))
          .then(function (r) { return r.json(); })
          .then(function (d) {
            var res = (d.result || []).filter(function (x) { return String(x.code) === kod; })[0];
            var alt = (res && res.alternatives || []).filter(function (a) { return a.VISIBILITY !== 'hidden'; });
            if (alt.length < 2 || $('.nv-volba')) return;
            alt.sort(function (a, b) { return String(a.KAMARADI_HODNOTY).localeCompare(String(b.KAMARADI_HODNOTY), 'sk', { numeric: true }); });
            // Live shop already renders this family as .friendsSection (same data, with photos).
            // Our chips replace it only for numeric values (sizes); colour families keep the shop's block.
            if (!alt.every(function (a) { return /^\d+([.,]\d+)?$/.test(String(a.KAMARADI_HODNOTY).trim()); })) return;
            var tu = location.pathname.replace(/\/$/, '');
            var cip = alt.map(function (a) {
              var u = cesta(a.URL), on = u.replace(/\/$/, '') === tu;
              var cena = a.ACTIONPRICE > 0 ? a.ACTIONPRICE : a.PRICE;
              return '<a class="nv-chip nv-chip--p' + (on ? ' is-on' : '') + '" href="' + esc(u) + '">' + esc(a.KAMARADI_HODNOTY) + (/^\d+$/.test(a.KAMARADI_HODNOTY) && roztec ? ' mm' : '') + (cena ? '<small>' + eur(cena) + '</small>' : '') + '</a>';
            }).join('');
            var lbl = roztec ? 'Rozteč' : 'Varianty';
            panel.insertAdjacentElement('beforebegin', el('<div class="nv-volba"><div class="nv-volba__row"><span class="nv-filtre__lbl">' + lbl + '</span><div class="nv-chips">' + cip + '</div></div>' +
              (farba ? '<div class="nv-volba__row"><span class="nv-filtre__lbl">Farba</span><span class="nv-sw is-on" style="background:' + (FARBY[farba] || '#ccc') + '"></span><span class="nv-volba__val">' + esc(farba) + '</span></div>' : '') + '</div>'));
            body.classList.add('nv-volba-ok');
          }).catch(function () {});
      }

      // Two warehouses. Shoptet shows one number = own warehouse (Dolný Hričov) + the supplier's central
      // warehouse, under "Skladom" with the fast delivery date, and refuses more pieces than that number
      // without a word. Split the number so the promise is true and say what happens with a larger order.
      // Owner's wish (9. 12.): informative, not discouraging - lead with the total Shoptet shows, the
      // rows only say how fast each part ships, no warning colours.
      // The own-warehouse count is the hidden parameter "#sklad-hricov" (to be sent by Mergado);
      // ?hricov=N fakes it on any product for a demo.
      // Shoptet gives an exact total up to 100 pieces, above that only "> 100".
      var skRaw = '';
      try { skRaw = String(window.dataLayer[0].shoptet.product.codes[0].quantity || ''); } catch (e) {}
      var skViac = /^\s*>/.test(skRaw), skSpolu = parseInt(skRaw.replace(/[^\d]/g, ''), 10) || 0;
      var skMnoz = $('#product-detail-form input[name="amount"]') || $('.p-info-wrapper input[name="amount"]');
      var skDost = $('.p-info-wrapper .availability-value');
      if (skSpolu > 0 && skMnoz && skDost && !$('.nv-sklady')) {
        var skDemo = (location.search.match(/[?&]hricov=(\d+)/) || [])[1];
        var skTu = parseInt(skDemo != null ? skDemo : param('#sklad-hricov'), 10);
        var skLab = skDost.querySelector('.availability-label');
        var skDelene = skTu > 0 && (skViac || skTu < skSpolu) && !!skLab && /skladom/i.test(skLab.textContent);
        // Owner (9. 12.): the central warehouse is next door, so the split must not sound like a delay.
        // No lead time in the rows; the shop's own notice is behind the (i) next to the second row.
        var skBlok = el('<div class="nv-sklady">' + (skDelene ?
          '<div class="nv-sklady__r is-tu"><span>Skladom u nás</span><b>' + skTu + ' ks</b></div>' +
          '<div class="nv-sklady__r"><span class="nv-centralny">Ďalšie kusy z centrálneho skladu</span><b>' + (skViac ? 'k dispozícii' : (skSpolu - skTu) + ' ks') + '</b></div>' : '') +
          '<p class="nv-sklady__msg" hidden></p></div>');
        var skKam = skMnoz.closest('.add-to-cart');
        if (skKam) skKam.insertAdjacentElement('beforebegin', skBlok); else skDost.insertAdjacentElement('afterend', skBlok);
        var skMsg = skBlok.querySelector('.nv-sklady__msg');
        var skPrepocet = function () {
          var n = parseInt(skMnoz.value, 10) || 1, viac = !skViac && n > skSpolu, cast = skDelene && n > skTu && !viac;
          var t = viac ? 'Teraz vieme dodať ' + skSpolu + ' ks. Ak potrebujete viac, napíšte nám.'
            : cast ? 'Časť kusov pripravíme z centrálneho skladu a celú objednávku pošleme spolu.' : '';
          skMsg.textContent = t;
          skMsg.hidden = !t;
          skMsg.classList.toggle('is-err', viac);
        };
        ['input', 'change', 'keyup'].forEach(function (ev) { skMnoz.addEventListener(ev, skPrepocet); });
        // Shoptet's + / − set the field from script, without a native event
        var skQ = skMnoz.closest('.quantity');
        if (skQ) skQ.addEventListener('click', function () { setTimeout(skPrepocet, 60); });
        skPrepocet();
      }
      // the central-warehouse note goes into this box (defined further down in spusti)
      if (typeof poznamkaCentralny === 'function') poznamkaCentralny();

      if (panel && !$('.nv-plus')) {
        var dost = $('.availability-value'), dor = $('.delivery-time-block .ts-product-delivery, .delivery-time');
        var datum = dor && dor.textContent.match(/\d{1,2}\.\d{1,2}\.\d{4}/);
        panel.appendChild(el('<div class="nv-plus">' +
          (dost ? '<div><b>' + esc(dost.textContent.replace(/\s+/g, ' ').trim()) + '</b>dostupnosť</div>' : '') +
          (datum ? '<div class="nv-plus__dat"><b>' + datum[0] + '</b>môžeme doručiť</div>' : '') +
          '<div><b>Od 200 €</b>doprava zadarmo</div></div>'));
        if (roztec) panel.appendChild(el('<div class="nv-meter"><img src="' + ROOT + '/a/s_meter.webp" alt=""><div><b>Ako zmerať rozteč</b><p>Rozteč je vzdialenosť medzi stredmi dvoch skrutiek. Táto úchytka má ' + esc(roztec) + ' mm. Pri výmene zmerajte starú úchytku a vyberte rovnakú rozteč.</p></div></div>'));
      }

      // Set composition as photo cards (sketch 3, picked 9. 12.). Nothing here comes from Mergado:
      // the parts are read from the supplier's own list in the description ("Zloženie kompletu" +
      // <ul>, or the pilot table .ts-zlozenie), so the page always shows what the supplier sends.
      // Photo and link of a part come from the "kamaráti" API the shop already uses, prices are read
      // live from each part's own page. If a single line cannot be read, the supplier's list stays.
      var opis = $('#description .basic-description'), zalozky = $('.shp-tabs-wrapper');
      if (opis && zalozky && !$('.nv-kp')) {
        var kpN = $$('h3, strong, b', opis).filter(function (n) { return /^\s*Zloženie kompletu:?\s*$/.test(n.textContent); })[0];
        // <strong> wrapped in its own paragraph: the list follows the paragraph
        while (kpN && kpN.parentNode !== opis && kpN.parentNode.textContent.trim() === kpN.textContent.trim()) kpN = kpN.parentNode;
        var kpZ = kpN && kpN.nextElementSibling;
        while (kpZ && kpZ.tagName === 'BR') kpZ = kpZ.nextElementSibling;
        var diely = [];
        if (kpZ && kpZ.tagName === 'UL') {
          diely = [].slice.call(kpZ.children).map(function (li) {
            var m = li.tagName === 'LI' && li.textContent.replace(/\s+/g, ' ').trim().match(/^(.*)\(\s*([A-Za-z0-9][A-Za-z0-9._\/-]{1,19})\s*\)\s*[-–]\s*(\d+)\s*ks\.?$/);
            return m && m[1].trim() ? { n: m[1].trim(), k: m[2], q: parseInt(m[3], 10) } : null;
          });
        } else if (kpZ && kpZ.tagName === 'TABLE' && kpZ.classList.contains('ts-zlozenie')) {
          diely = $$('tbody tr', kpZ).map(function (tr) {
            var td = tr.children, q = td.length === 4 ? parseInt(td[3].textContent, 10) : 0;
            return q > 0 && td[1].textContent.trim() && td[2].textContent.trim() ? { n: td[1].textContent.replace(/\s+/g, ' ').trim(), k: td[2].textContent.trim(), q: q } : null;
          });
        }
        if (diely.length && diely.every(Boolean)) {
          var kp = el('<section class="nv-kp"><h2 class="nv-kp__h">Z čoho sa komplet skladá</h2><p class="nv-kp__sub">Kliknutím na diel otvoríte jeho stránku.</p><div class="nv-kp__grid" style="--n:' + diely.length + '">' +
            diely.map(function (d) {
              return '<a class="nv-kp__d" title="' + esc(d.n) + '"><span class="nv-kp__q">' + d.q + '×</span><span class="nv-kp__f"></span><span class="nv-kp__kod">Kód ' + esc(d.k) + '</span><b class="nv-kp__n">' + esc(d.n) + '</b><span class="nv-kp__c"></span></a>';
            }).join('') + '</div><div class="nv-kp__spolu" hidden></div></section>');
          zalozky.insertAdjacentElement('beforebegin', kp);
          kpN.classList.add('nv-kp-src'); kpZ.classList.add('nv-kp-src');
          // the blank lines that separated the list from the text above it
          for (var kpB = kpN.previousSibling; kpB && (kpB.tagName === 'BR' || (kpB.nodeType === 3 && !kpB.textContent.trim())); kpB = kpB.previousSibling) if (kpB.tagName === 'BR') kpB.classList.add('nv-kp-src');
          var karty = $$('.nv-kp__d', kp);
          diely.forEach(function (d, i) { d.el = karty[i]; });

          // live data of a part: only the head of its own page is read – the price ("priceWithVat" in the
          // dataLayer) and the current photo (og:image; the API's photo address can be out of date)
          var zHlavy = function (t) {
            var c = t.match(/"priceWithVat":\s*([\d.]+)[\s,}]/), f = t.match(/property="og:image"\s+content="([^"]+)"/);
            return { c: c ? parseFloat(c[1]) : 0, f: f ? f[1].replace('/shop/big/', '/shop/detail/').replace(/\?.*$/, '') : '' };
          };
          var hlavaDielu = function (url) {
            return fetch(url, { credentials: 'same-origin' }).then(function (r) {
              if (!r.ok) return null;
              if (!r.body || !r.body.getReader || !window.TextDecoder) return r.text().then(zHlavy);
              var rd = r.body.getReader(), dec = new TextDecoder(), buf = '';
              return (function dalej() {
                return rd.read().then(function (x) {
                  if (x.value) buf += dec.decode(x.value, { stream: true });
                  var h = zHlavy(buf);
                  if ((h.c && h.f) || x.done || buf.indexOf('</head>') > -1 || buf.length > 80000) { try { rd.cancel(); } catch (e) {} return h; }
                  return dalej();
                });
              })();
            }).catch(function () { return null; });
          };
          var fotka = function (d, src) {
            var box = $('.nv-kp__f', d.el);
            if (!src || $('img', box)) return;
            var im = document.createElement('img');
            im.alt = ''; im.loading = 'lazy';
            im.onerror = function () { if (im.parentNode) im.parentNode.removeChild(im); if (d.f && d.f !== src) fotka(d, d.f); };
            im.src = src;
            box.appendChild(im);
            fotky();
          };
          var cenaSady = 0;
          try { cenaSady = parseFloat(window.dataLayer[0].shoptet.product.priceWithVat) || 0; } catch (e) {}
          var spocitaj = function () {
            // the saving is shown only when every part has a live price and the set really is cheaper
            if (!cenaSady || !diely.every(function (d) { return d.c > 0; })) return;
            var zvlast = diely.reduce(function (s, d) { return s + d.c * d.q; }, 0), usp = Math.round((zvlast - cenaSady) * 100) / 100;
            if (usp < 0.1) return;
            var kupit = $('#product-detail-form .add-to-cart-button');
            var pruh = $('.nv-kp__spolu', kp);
            pruh.innerHTML = '<div><span class="nv-kp__zvl">Diely kúpené zvlášť <s>' + eur(zvlast) + '</s></span><b class="nv-kp__cena">' + eur(cenaSady) + '</b><span class="nv-kp__usp">v komplete ušetríte ' + eur(usp) + '</span></div>' +
              (kupit ? '<button type="button" class="nv-btn nv-kp__btn">Vložiť komplet do košíka</button>' : '');
            pruh.hidden = false;
            var b = $('.nv-kp__btn', pruh);
            if (b) b.addEventListener('click', function () { kupit.click(); });
          };
          var nacitajCeny = function () {
            var rad = diely.filter(function (d) { return d.u; }), bezi = 0;
            var dalsi = function () {
              if (!rad.length) { if (!bezi) spocitaj(); return; }
              var d = rad.shift(); bezi++;
              hlavaDielu(d.u).then(function (h) {
                if (h && h.c > 0) { d.c = h.c; $('.nv-kp__c', d.el).textContent = (d.q > 1 ? d.q + ' × ' : '') + eur(h.c); }
                if (h && h.f) { d.f = h.f; fotka(d, h.f); }
                bezi--; dalsi();
              });
            };
            for (var n = 0; n < 4; n++) dalsi();
          };
          var kody = diely.map(function (d) { return encodeURIComponent(d.k); }).filter(function (k, i, a) { return a.indexOf(k) === i; });
          fetch('https://friends.shopcode.cz/new/api-products.php?section=timberstore&codes=' + kody.join(','))
            .then(function (r) { return r.json(); })
            .then(function (x) {
              (x.result || []).forEach(function (r) {
                var p = (r.alternatives || []).filter(function (a) { return String(a.CODE) === String(r.code); })[0];
                if (!p || !p.URL || p.VISIBILITY === 'hidden') return;
                diely.forEach(function (d) {
                  if (d.k !== String(r.code)) return;
                  d.u = cesta(p.URL);
                  d.el.setAttribute('href', d.u);
                  if (p.IMAGE) fotka(d, String(p.IMAGE).replace('/shop/orig/', '/shop/detail/').replace(/\?.*$/, ''));
                });
              });
              // prices only when the visitor gets near the section
              if ('IntersectionObserver' in window) {
                var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); nacitajCeny(); } }, { rootMargin: '500px' });
                io.observe(kp);
              } else nacitajCeny();
            }).catch(function () {});
        }
      }

      // A description of a sentence or two must not leave an empty column beside the parameters:
      // such a product gets the text on top and the parameters across the full width.
      if (opis && opis.parentNode && !opis.parentNode.classList.contains('nv-opis-kratky')) {
        var opisTxt = [].slice.call(opis.childNodes).filter(function (n) { return !(n.nodeType === 1 && (n.classList.contains('nv-kp-src') || /^H\d$/.test(n.tagName))); })
          .map(function (n) { return n.textContent; }).join(' ').replace(/\s+/g, ' ').trim();
        var opisMedia = [].some.call(opis.querySelectorAll('img, table, iframe, video'), function (m) { return !m.closest('.nv-kp-src'); });
        if (opisTxt.length < 240 && !opisMedia) opis.parentNode.classList.add('nv-opis-kratky');
      }

      // Parameters: the measurable ones as tiles, the full table behind one button.
      // A parameter counts as measurable when its name ends with a unit ("Dĺžka mm") and the value is a number.
      var ext = $('#description .extended-description'), ptab = ext && $('table.detail-parameters', ext);
      if (ptab && !$('.nv-par')) {
        var dl = [];
        // display only: whole numbers the supplier sends as "137.0" are shown as "137"
        $$('td', ptab).forEach(function (td) {
          var n = td.querySelector('a') || td;
          if (n.children.length === 0 && /^\s*\d+\.0+\s*$/.test(n.textContent)) n.textContent = n.textContent.trim().replace(/\.0+$/, '');
        });
        $$('tr', ptab).forEach(function (tr) {
          var th = tr.querySelector('th'), td = tr.querySelector('td');
          if (!th || !td || tr.style.display === 'none') return;
          var pm = th.textContent.replace(/\s+/g, ' ').replace(/\s*:\s*$/, '').trim(), ph = td.textContent.replace(/\s+/g, ' ').trim();
          var u = pm.match(/\s(mm|cm|m|kg|g|l|ml|W|V|A|°|%)$/);
          if (u && /^\d+([.,]\d+)?$/.test(ph)) dl.push({ l: pm.slice(0, u.index), u: u[1], v: ph.replace(/[.,]0+$/, '').replace('.', ',') });
        });
        if (dl.length >= 2) {
          ptab.insertAdjacentElement('beforebegin', el('<div class="nv-par">' + dl.slice(0, 4).map(function (d) {
            return '<div class="nv-par__t"><b>' + esc(d.v) + ' <small>' + esc(d.u) + '</small></b><span>' + esc(d.l) + '</span></div>';
          }).join('') + '</div>'));
          var viac = el('<button type="button" class="nv-par__viac" aria-expanded="false">Zobraziť všetky parametre</button>');
          ptab.insertAdjacentElement('beforebegin', viac);
          ext.classList.add('nv-par-zbalene');
          viac.addEventListener('click', function () {
            var zb = ext.classList.toggle('nv-par-zbalene');
            viac.setAttribute('aria-expanded', !zb);
            viac.textContent = zb ? 'Zobraziť všetky parametre' : 'Skryť parametre';
          });
        }
      }
    }
    fotky();
  }

  /* ---------- product photos: the product the same size in every frame ----------
     Supplier photos leave very different margins around the product, so cards look uneven.
     Each photo is measured once in the browser (the box of everything that is not background) and
     enlarged so that the product fills the same share of its frame. Photos without a plain light
     background (scenes) are left as they are. Nothing changes in the data; the files stay the same. */
  // FOTO_CIEL: the longer side of the product may take this share of the frame; FOTO_PLOCHA: and the
  // product's box this share of the frame by area (side length), so a knob does not end up far bigger
  // than a long handle
  var FOTO_CIEL = 0.84, FOTO_PLOCHA = 0.6, FOTO_MAX = 2.2, fotoPamat = {};
  try { fotoPamat = JSON.parse(sessionStorage.getItem('nv_foto') || '{}'); } catch (e) {}
  function fotoMeraj(src, hotovo) {
    var k = (String(src).match(/\/shop\/[a-z]+\/([^?]+)/) || [])[1];
    if (!k) return;
    if (fotoPamat[k]) { hotovo(fotoPamat[k]); return; }
    var im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var N = 64, c = document.createElement('canvas');
        c.width = c.height = N;
        var g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, N, N);
        g.drawImage(im, 0, 0, N, N); // stretched to a square, so the box comes out as fractions of the photo
        var d = g.getImageData(0, 0, N, N).data;
        var roh = function (x, y) { var i = (y * N + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
        var rohy = [roh(1, 1), roh(N - 2, 1), roh(1, N - 2), roh(N - 2, N - 2)];
        var bg = [0, 1, 2].map(function (j) { return (rohy[0][j] + rohy[1][j] + rohy[2][j] + rohy[3][j]) / 4; });
        var jednotne = rohy.every(function (r) { return Math.abs(r[0] - bg[0]) + Math.abs(r[1] - bg[1]) + Math.abs(r[2] - bg[2]) < 24; });
        var b = [0, 0, 1, 1];
        if (jednotne && bg[0] + bg[1] + bg[2] > 630) {
          var x0 = N, y0 = N, x1 = -1, y1 = -1;
          for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
            var i = (y * N + x) * 4;
            if (Math.abs(d[i] - bg[0]) > 16 || Math.abs(d[i + 1] - bg[1]) > 16 || Math.abs(d[i + 2] - bg[2]) > 16) {
              if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            }
          }
          if (x1 >= x0) b = [x0 / N, y0 / N, (x1 + 1) / N, (y1 + 1) / N];
        }
        fotoPamat[k] = b;
        try { sessionStorage.setItem('nv_foto', JSON.stringify(fotoPamat)); } catch (e) {}
        hotovo(b);
      } catch (e) {}
    };
    im.src = src;
  }
  function fotoPouzi(img, b) {
    var ew = img.clientWidth, eh = img.clientHeight, nw = img.naturalWidth, nh = img.naturalHeight;
    if (!ew || !eh || !nw || !nh) return;
    var cover = getComputedStyle(img).objectFit === 'cover';
    var k = cover ? Math.max(ew / nw, eh / nh) : Math.min(ew / nw, eh / nh), iw = nw * k, ih = nh * k;
    var bw = (b[2] - b[0]) * iw, bh = (b[3] - b[1]) * ih;
    // nothing found, or the photo has no margin to speak of (a scene): leave it
    if (bw < 4 || bh < 4 || (b[2] - b[0] > 0.94 && b[3] - b[1] > 0.94)) { img.style.transform = ''; return; }
    var s = Math.max(0.8, Math.min(FOTO_CIEL * ew / bw, FOTO_CIEL * eh / bh, FOTO_PLOCHA * Math.sqrt(ew * eh) / Math.sqrt(bw * bh), FOTO_MAX));
    var cx = (ew - iw) / 2 + (b[0] + b[2]) / 2 * iw, cy = (eh - ih) / 2 + (b[1] + b[3]) / 2 * ih;
    img.style.transformOrigin = '50% 50%';
    img.style.transform = 'scale(' + s.toFixed(3) + ') translate(' + ((ew / 2 - cx) / ew * 100).toFixed(2) + '%,' + ((eh / 2 - cy) / eh * 100).toFixed(2) + '%)';
    // a strongly enlarged small file would look soft: take the larger file the card already knows about
    var velky = img.getAttribute('data-micro-image');
    if (velky && ew * s > nw * 1.15 && !img._nvVelky) { img._nvVelky = 1; img.src = velky; }
  }
  function fotky() {
    $$('.products .product a.image img, .nv-kp__f img').forEach(function (img) {
      if (img.getAttribute('data-nv-foto')) return;
      img.setAttribute('data-nv-foto', '1');
      var go = function () {
        var src = img.currentSrc || img.src;
        if (!src || /^data:/.test(src) || !img.naturalWidth) return;
        var kluc = (String(src).match(/\/shop\/[a-z]+\/([^?]+)/) || [])[1];
        if (img._nvKluc === kluc) { if (fotoPamat[kluc]) fotoPouzi(img, fotoPamat[kluc]); return; }
        img._nvKluc = kluc;
        fotoMeraj(src, function (b) { fotoPouzi(img, b); });
      };
      img.addEventListener('load', go);
      if (img.complete) go();
    });
  }
  cakaj(vylepsi);

  /* ---------- preview bar: what this is + way back to today's site ---------- */
  var spat = function () {
    var u = new URL(location.href);
    u.searchParams.delete('novy');
    u.searchParams.set('ts_preview', 'off');
    return u.pathname + u.search;
  };
  var bar = el('<div class="nv-demo"><span><b>Nový vzhľad</b> · náhľad, zákazníci ho nevidia</span><a href="?tema=' + (tema === 'bezova' ? 'dielna' : 'bezova') + '">' + (tema === 'bezova' ? 'Farby Dielňa' : 'Pôvodné farby') + '</a><button type="button">Dnešný vzhľad</button></div>');
  body.appendChild(bar);
  // hidden by default so the preview looks like the real shop
  if (sessionStorage.getItem('nv_bar') !== '1') bar.classList.add('is-hidden');
  bar.querySelector('button').addEventListener('click', function () { location.href = spat(); });
  // three quick taps on empty space = show / hide the bar (until the tab is closed)
  var tapy = [], x1 = 0, y1 = 0;
  document.addEventListener('pointerup', function (e) {
    // taps on controls (e.g. the + of a quantity field) must not bring the bar up by accident
    if (e.target.closest && e.target.closest('a, button, input, select, textarea, label, [role="button"]') && !bar.contains(e.target)) { tapy = []; return; }
    var t = Date.now();
    if (tapy.length && (t - tapy[tapy.length - 1] > 450 || Math.abs(e.clientX - x1) > 40 || Math.abs(e.clientY - y1) > 40)) tapy = [];
    tapy.push(t); x1 = e.clientX; y1 = e.clientY;
    if (tapy.length >= 3) {
      tapy = [];
      var skry = !bar.classList.contains('is-hidden');
      bar.classList.toggle('is-hidden', skry);
      sessionStorage.setItem('nv_bar', skry ? '0' : '1');
    }
  }, true);

  // The shop's info bar about the central warehouse ("Produkty z centrálneho skladu expedujeme…",
  // Shoptet admin › informačná správa) is shown only where it applies: behind an (i) next to
  // "Centrálny sklad" and the central row of the stock split. Its text is read from the page,
  // so an edit in the admin shows up here too.
  // A visitor who closed the bar once no longer gets it in the HTML (Shoptet cookie), so keep the
  // last seen text and fall back to the shop's current wording.
  var infoBar = $('.site-msg.information'), infoText = infoBar && (infoBar.querySelector('.text') || infoBar).textContent.replace(/\s+/g, ' ').trim();
  try { if (infoText) localStorage.setItem('nv_info_centralny', infoText); else infoText = localStorage.getItem('nv_info_centralny'); } catch (e) {}
  if (!infoText) infoText = 'Produkty z centrálneho skladu expedujeme spravidla do 5 pracovných dní. V prípade akýchkoľvek otázok nás neváhajte kontaktovať na info@timberstore.sk';
  var oznacCentralny = function () {
    if (!infoText || !/centr/i.test(infoText)) return;
    // product cards and lists only; the product page shows the note as text (below)
    $$('.availability-label').forEach(function (n) {
      if (n.hasAttribute('data-nv-info') || n.closest('.p-info-wrapper, .nv-sklady') || !/centráln/i.test(n.textContent)) return;
      n.setAttribute('data-nv-info', infoText);
      n.setAttribute('tabindex', '0');
      n.classList.add('nv-info');
    });
  };
  // Owner (9. 12.): customers call asking why a central-warehouse order has not shipped yet, so on the
  // product page the notice stays visible – one quiet line, only where the product (or part of the
  // order) comes from the central warehouse.
  var poznamkaCentralny = function () {
    if (!infoText || !/centr/i.test(infoText) || $('.nv-pozn')) return;
    var lab = $('.p-info-wrapper .availability-label'), box = $('.nv-sklady');
    if (!box && lab) return; // product page not built yet; the stock box calls this again
    var delene = box && box.querySelector('.nv-sklady__r');
    if (!delene && !(lab && /centráln/i.test(lab.textContent))) return;
    var veta = (infoText.match(/^[^.]*\./) || [infoText])[0], mail = (infoText.match(/[\w.+-]+@[\w-]+\.[\w.-]+/) || [])[0];
    var p = el('<p class="nv-pozn"><span class="nv-pozn__i" aria-hidden="true">i</span><span>' + esc(veta) +
      (mail ? ' Otázky k objednávke: <a href="mailto:' + esc(mail) + '">' + esc(mail) + '</a>' : '') + '</span></p>');
    if (box) box.insertBefore(p, box.querySelector('.nv-sklady__msg'));
    else { var kam = $('#product-detail-form .add-to-cart'); if (kam) kam.insertAdjacentElement('beforebegin', p); }
  };
  if (infoText && /centr/i.test(infoText)) {
    html.classList.add('nv-bez-info-listy');
    poznamkaCentralny();
    oznacCentralny();
    new MutationObserver(function () { clearTimeout(oznacCentralny.t); oznacCentralny.t = setTimeout(oznacCentralny, 150); })
      .observe(body, { childList: true, subtree: true });
  }

  // Shoptet swaps the listing via AJAX (pagination, sorting): rebuild our parts on the new DOM.
  ['ShoptetDOMPageContentLoaded', 'ShoptetDOMPageMoreProductsLoaded'].forEach(function (ev) {
    document.addEventListener(ev, function () { setTimeout(vylepsi, 80); });
  });
}

if (zapnute) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', spusti, { once: true });
  else spusti();
}
