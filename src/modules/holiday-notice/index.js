import { setHolidayDispatch } from '../cart-presentation/checkout.js';
import { updateHours } from '../header-service-bar/index.js';
import syncDialog from './dialog.js';
import { TEXTS } from '../../core/texts.js';
import { SEL } from '../../core/selectors.js';
import { holidayActive, holidayEnd } from '../../core/holiday.js';

let timer;
let activeEnd;
let bound = false;
const t = TEXTS.holidayNotice;
const lines = {
  stock: t.closed,
  dispatch: `${t.dispatch} <strong class="ts-xdate">${t.centralDate}</strong>`,
};

function syncShoptetNotice(active) {
  // The merchant already edited the native notice. Preserve its markup and
  // native close control. Only remove matching seasonal messages on expiry.
  if (active) return;
  for (const box of document.querySelectorAll(SEL.holidayInformationMessage)) {
    const heading = box.querySelector(SEL.holidayInformationHeading)?.textContent;
    if (t.nativeHeadings.some((text) => heading?.includes(text))) box.remove();
  }
}

function render() {
  const active = holidayActive();
  clearTimeout(timer);
  if (active) timer = setTimeout(render, Math.min(holidayEnd - Date.now(), 2e9));
  syncDialog(active ? lines : null);
  syncShoptetNotice(active);
  document.documentElement.classList.toggle('ts-holiday-active', active);
  if (activeEnd === active) return;
  activeEnd = active;
  setHolidayDispatch(active ? lines : null);
  updateHours();
  document.querySelector('.ts-holiday-notice')?.remove();
  if (!active) return;
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<div class="ts-holiday-notice"><b>${t.title}</b><span>${lines.stock} ${lines.dispatch}.</span></div>`,
  );
}

export default {
  name: 'holiday-notice',
  pages: ['*'],
  init() {
    render();
    if (bound) return;
    bound = true;
    document.addEventListener('visibilitychange', render);
    window.addEventListener('pageshow', render);
  },
};
