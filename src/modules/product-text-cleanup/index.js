import { SEL } from '../../core/selectors.js';
import { TEXTS } from '../../core/texts.js';
import { prepareRecommendations } from './recommendations.js';

let observer;

function cleanValue(text) {
  return text
    .replace(/\s+,/g, ',')
    .replace(/,([^\s\d])/g, ', $1')
    .replace(/[ \t]{2,}/g, ' ');
}

function cleanTextNodes(element) {
  if (element.matches(SEL.classicProductCard) || element.classList.contains('ts-recommendation')) {
    element.classList.add('ts-card');
    const net = element.querySelector(SEL.productNetPrice);
    if (net) net.classList.toggle('ts-card-net', !/^\s*\(/.test(net.textContent));
  }
  const walker = document.createTreeWalker(element, 4 /* NodeFilter.SHOW_TEXT */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest('script, style, textarea, input, select, option')) continue;
    const clean = cleanValue(node.nodeValue);
    if (node.nodeValue !== clean) node.nodeValue = clean;
    // Preserve every native price/space/currency node; only style the amount and euro symbol.
    const parent = node.parentElement;
    if (!parent.matches(SEL.productPriceNumber) || parent.querySelector('.ts-price-number'))
      continue;
    const match = node.nodeValue.match(/\d[\d\s.,€]*/);
    if (!match) continue;
    const amount = node.splitText(match.index);
    amount.splitText(match[0].length);
    const span = document.createElement('span');
    span.className = 'ts-price-number';
    amount.before(span);
    span.append(amount);
  }
}

// Presentation only: reuse native SKU/brand value spans and their attributes.
// Re-query on AJAX; never nest wrappers or replace links/product data.
function metadata(root, selector, text) {
  for (const element of root.querySelectorAll(selector)) {
    const value = element.querySelector(SEL.productMetadataValue);
    if (!value || value.querySelector('img')) continue;
    let label = element.querySelector(SEL.productMetadataLabel);
    if (!label) {
      const node = [...element.childNodes].find(
        (n) => n.nodeType === 3 /* Node.TEXT_NODE */ && n.textContent.trim(),
      );
      if (!node) continue;
      label = document.createElement('span');
      node.replaceWith(label);
    }
    if (label.textContent !== text) label.textContent = text;
    element.classList.add('ts-product-meta');
    label.classList.add('ts-product-meta__label');
    value.classList.add('ts-product-meta__value');
  }
}

// Keep the last warehouse word and its native amount on the same line. Inline
// CSS can wrap CENTRÁLNY / SKLAD, but a regular inter-node space would still let
// the amount wrap alone. Preserve both original spans and their attributes.
function stockSpacing(root) {
  for (const stock of root.querySelectorAll(SEL.productStock)) {
    const label = stock.querySelector(SEL.productStockLabel);
    const amount = stock.querySelector(SEL.productStockAmount);
    if (!label || !amount || label === amount) continue;
    // Tile labels reserve two warehouse lines; keep native detail text intact.
    if (
      stock.closest(`${SEL.classicProductCard}, ${SEL.recommendationCard}`) &&
      label.childNodes.length === 1 &&
      label.firstChild.nodeType === 3 &&
      TEXTS.productStock.central.test(label.textContent.trim())
    ) {
      label.classList.add('ts-stock-central');
      const text = label.textContent.trim().replace(/\s+/, '\n');
      if (label.firstChild.nodeValue !== text) label.firstChild.nodeValue = text;
    }
    const tail = label.lastChild;
    if (tail?.nodeType === 3 && tail.nodeValue !== tail.nodeValue.trimEnd())
      tail.nodeValue = tail.nodeValue.trimEnd();
    const space = amount.previousSibling;
    if (space?.nodeType === 3 && !space.nodeValue.trim()) {
      if (space.nodeValue !== '\u00a0') space.nodeValue = '\u00a0';
    } else if (space === label) {
      amount.before(document.createTextNode('\u00a0'));
    }
  }
}

function cleanUnknownBrands(root) {
  const { unknownBrand, brandFallback } = TEXTS.auditPreview;
  for (const element of root.querySelectorAll(SEL.unknownBrand)) {
    const meta = element.querySelector('meta[itemprop="name"]');
    if (meta) {
      if (unknownBrand.test(meta.content.trim())) meta.content = brandFallback;
      continue;
    }
    const value = element.querySelector('.ts-product-meta__value') || element;
    if (!unknownBrand.test(value.textContent.trim())) continue;
    value.textContent = brandFallback;
    // The old /znacka/n-a/ destination is not Timber Store. Keep a plain label,
    // avoiding an invented manufacturer URL or changes to source/import data.
    if (element.tagName === 'A') {
      const span = document.createElement('span');
      for (const { name, value } of [...element.attributes]) {
        if (!['href', 'target', 'rel'].includes(name)) span.setAttribute(name, value);
      }
      span.append(...element.childNodes);
      element.replaceWith(span);
    }
  }
}

function cleanProductTexts(root) {
  prepareRecommendations(root);
  stockSpacing(root);
  for (const heading of root.querySelectorAll(SEL.productVariantsHeading)) {
    if (heading.textContent !== TEXTS.productMetadata.variants) {
      heading.textContent = TEXTS.productMetadata.variants;
    }
  }
  metadata(root, SEL.productMetadataCode, TEXTS.productMetadata.code);
  metadata(root, SEL.productMetadataBrand, TEXTS.productMetadata.brand);
  root
    .querySelectorAll(SEL.productTextDetailAreas + ', ' + SEL.productTextCards)
    .forEach(cleanTextNodes);
}

export default {
  name: 'product-text-cleanup',
  pages: ['*'],
  init(root) {
    cleanProductTexts(root);
    cleanUnknownBrands(root);
    if (observer || !document.body) return;
    observer = new MutationObserver((records) => {
      cleanProductTexts(document);
      // The old brand observer only listened for structural mutations.
      if (records.some(({ type }) => type === 'childList')) cleanUnknownBrands(document);
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  },
};
