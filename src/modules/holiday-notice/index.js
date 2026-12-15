import { setHolidayDispatch } from '../cart-presentation/checkout.js';
import syncDialog from './dialog.js';
import { TEXTS } from '../../core/texts.js';

// Europe/Bratislava is CET (+01:00) at both winter boundaries.
const stockEnd = Date.UTC(2026, 11, 18, 11);
const end = Date.UTC(2027, 0, 7, 23);
let timer;
let activeEnd;

function syncShoptetNotice(lines) {
  for (const box of document.querySelectorAll('.site-msg.information')) {
    const content = box.querySelector('.text > div');
    if (!content?.firstElementChild?.textContent.includes('VIANOČNÉ DORUČENIE')) continue;
    if (!lines) {
      box.remove();
      continue;
    }
    const [, central, stock, footer] = content.children;
    if (!central || !stock) continue;
    central.innerHTML = lines.dispatch + '.';
    stock.innerHTML = lines.stock;
    footer?.remove();
  }
}

function render() {
  const now = Date.now();
  const next = now < stockEnd ? stockEnd : now < end ? end : 0;
  const t = TEXTS.holidayNotice;
  const stock = `<span class="ts-checkout-stock-accent">${TEXTS.checkout.stockAccent}</span>`;
  const central = `<span class="ts-checkout-dispatch-accent">${TEXTS.checkout.dispatchAccent}</span>`;
  const lines = next && {
    stock: now < stockEnd
      ? `${t.stock} ${stock} <span>${t.deadline}</span> <strong class="ts-xdate">${t.stockDate}</strong> <strong>${t.time}</strong>`
      : t.paused.replace(TEXTS.checkout.stockAccent, stock),
    dispatch: `${t.central} ${central} <span>${t.after}</span> <strong class="ts-xdate">${t.centralDate}</strong>`,
  };
  clearTimeout(timer);
  if (next) timer = setTimeout(render, Math.min(next - now, 2e9));
  syncDialog(lines);
  if (activeEnd === next) return;
  syncShoptetNotice(lines);
  setHolidayDispatch(lines);
  activeEnd = next;
  document.querySelector('.ts-holiday-notice')?.remove();
  if (!lines) return;
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<div class="ts-holiday-notice"><b>${lines.stock}</b><span>${lines.dispatch}.</span></div>`,
  );
}

export default {
  name: 'holiday-notice',
  pages: ['*'],
  init() {
    render();
    document.addEventListener('visibilitychange', render);
    window.addEventListener('pageshow', render);
  },
};
