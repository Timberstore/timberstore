import { TEXTS } from '../../core/texts.js';
import { SEL } from '../../core/selectors.js';
import { splitShippingName } from '../../core/shipping.js';

export function syncShippingNames() {
  for (const label of document.querySelectorAll(SEL.checkoutShippingName)) {
    // Shoptet owns radios, tooltip/pickup links and data names. Wrap only this
    // verified text-only label; never replace functional children or the form.
    if (label.children.length) continue;
    const parts = splitShippingName(label.textContent);
    if (!parts) continue;
    const name = document.createElement('strong');
    name.textContent = parts.name;
    const delivery = document.createElement('span');
    delivery.className = 'ts-shipping__delivery';
    delivery.textContent = parts.delivery;
    label.replaceChildren(name, document.createTextNode(' '), delivery);
    label.classList.add('ts-shipping');
    label.dataset.tsInit = 'shipping-name';
  }
}

// Native method prices are numeric; recap spans omit those attributes. Borrow
// the selected method value when available, never compute or overwrite prices.
export function syncCheckoutPriceAccents() {
  const summary = document.querySelector(SEL.checkoutSummary);
  if (!summary) return;
  const prices = [...summary.querySelectorAll(SEL.checkoutRecapPrice)];
  const methods = [...document.querySelectorAll(SEL.checkoutSelectedMethod)]
    .map((input) => input.closest(SEL.checkoutMethodRow)?.querySelector(SEL.checkoutMethodPrice))
    .filter(Boolean);
  const recaps = [...summary.querySelectorAll(SEL.checkoutMethodRecaps)];
  recaps.forEach((row, index) => {
    // Native recap order is shipping, then payment. Do not replace their prices.
    if (recaps.length !== 2) return;
    if (!row.classList.contains('ts-checkout-method-recap'))
      row.classList.add('ts-checkout-method-recap');
    row.classList.toggle('ts-checkout-shipping-recap', index === 0);
    let label = row.querySelector('.ts-checkout-method-label');
    if (!label) {
      label = document.createElement('span');
      label.className = 'ts-checkout-method-label';
      row.prepend(label);
    }
    const text = index === 0 ? TEXTS.checkout.shippingLabel : TEXTS.checkout.billingLabel;
    if (label.textContent !== text) label.textContent = text;
  });
  prices.forEach((price, index) => {
    const method = prices.length === 2 && methods.length === 2 ? methods[index] : null;
    const raw =
      method?.getAttribute('data-shipping-price-wv') ??
      method?.getAttribute('data-billing-price-wv');
    const known = raw != null && raw.trim() !== '' && Number.isFinite(Number(raw));
    // The final step has server-formatted recap amounts but no method radios.
    const free = known
      ? Number(raw) === 0 && !method.classList.contains('shipping-price-not-specified')
      : /^(?:ZADARMO|0(?:[,.]0+)?\s*€)$/i.test(price.textContent.trim());
    if (price.classList.contains('ts-checkout-free-price') !== free)
      price.classList.toggle('ts-checkout-free-price', free);
  });
}

let holidayLines;
// Keep the normalized Apollo nodes, including any listeners, until the season ends.
const originalsByLine = new WeakMap();

export function setHolidayDispatch(lines) {
  holidayLines = lines;
  syncCheckoutDispatchNote();
}

export function syncCheckoutDispatchNote() {
  const t = TEXTS.checkout;
  for (const line of document.querySelectorAll(SEL.checkoutDispatchLines)) {
    const saved = originalsByLine.get(line);
    if (saved) {
      if (!holidayLines) {
        line.replaceChildren(...saved.nodes);
        originalsByLine.delete(line);
      } else if (saved.phase !== holidayLines && saved.type) {
        line.innerHTML = holidayLines[saved.type] + (saved.type === 'dispatch' ? '.' : '');
        saved.phase = holidayLines;
      }
      continue;
    }
    const text = line.textContent.replace(/\s+/g, ' ').trim();
    if (holidayLines && text === TEXTS.holidayNotice.contact) {
      originalsByLine.set(line, { nodes: [...line.childNodes] });
      line.append('.');
      continue;
    }
    for (const type of ['stock', 'dispatch']) {
      const prefix = t[type + 'Prefix'];
      const label = t[type + 'Accent'];
      const suffix = t[type + 'Suffix'];
      const originals = type === 'stock'
        ? [t.stockNotice]
        : [t.originalDispatchNote, t.previousDispatchNote];
      if (!originals.includes(text) && text !== prefix + label + suffix) continue;
      const className = 'ts-checkout-' + type + '-accent';
      if (!line.querySelector('.' + className) || text !== prefix + label + suffix) {
        const accent = document.createElement('span');
        accent.className = className;
        accent.textContent = label;
        line.replaceChildren(prefix, accent, suffix);
        if (type === 'dispatch') line.classList.remove('ts-checkout-dispatch-note');
      }
      if (holidayLines) {
        originalsByLine.set(line, { nodes: [...line.childNodes], type, phase: holidayLines });
        line.innerHTML = holidayLines[type] + (type === 'dispatch' ? '.' : '');
      }
      break;
    }
  }
}

// Establish our two visual groups before Apollo's window.load wrapper pass.
// Native nodes stay under #summary-box; radios, forms and buttons are untouched.
// Later Apollo wrappers live inside these groups and have no layout of their own.
export function syncCheckoutSummaryStructure() {
  const summary = document.querySelector(SEL.checkoutSummary);
  if (!summary) return;
  for (const [className, nativePanel, items] of [
    ['ts-checkout-summary-products', SEL.checkoutNativeProductPanel, SEL.checkoutProductParts],
    ['ts-checkout-summary-prices', SEL.checkoutNativePricePanel, SEL.checkoutPriceParts],
  ]) {
    let group = summary.querySelector(`:scope > .${className}`);
    const native = summary.querySelector(nativePanel);
    const nodes = [...summary.querySelectorAll(items)];
    if (native) nodes.unshift(native);
    if (!nodes.length) continue;
    if (!group) {
      group = document.createElement('div');
      group.className = className;
      summary.append(group);
    }
    if (native && !group.contains(native)) group.append(native);
    const target = native || group;
    for (const node of nodes) {
      if (node !== native && !target.contains(node)) target.append(node);
    }
  }
}
