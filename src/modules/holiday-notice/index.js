import { TEXTS } from '../../core/texts.js';

// Christmas 2026 notice bar at the very top of every page. Purely informative:
// ordering stays fully open. Dates are local (shop and customers are in SK).
// Until 15. 12. 2026 it also says orders arrive before Christmas; from 16. 12.
// only the holiday line stays; from 8. 1. 2027 nothing is shown.
const CHRISTMAS_UNTIL = new Date(2026, 11, 16);
const NOTICE_UNTIL = new Date(2027, 0, 8);
let shown = false; // init re-runs after AJAX updates; the bar is added once

export default {
  name: 'holiday-notice',
  pages: ['*'],
  init() {
    const now = new Date();
    if (shown || now >= NOTICE_UNTIL) return;
    shown = true;
    const { delivery, holiday } = TEXTS.holidayNotice;
    // Static texts from texts.js only, no user input.
    document.body.insertAdjacentHTML(
      'afterbegin',
      `<div class="ts-holiday-notice">${now < CHRISTMAS_UNTIL ? `<b>${delivery}</b>` : ''}<span>${holiday}</span></div>`,
    );
  },
};
