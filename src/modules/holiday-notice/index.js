import { TEXTS } from '../../core/texts.js';

// Europe/Bratislava is CET (+01:00) at all three winter deadlines.
let timer;
let activeEnd;
function render() {
  const now = Date.now();
  const { delivery, stock, central, greeting, holiday } = TEXTS.holidayNotice;
  const phase = [
    [Date.UTC(2026, 11, 15, 10), delivery, stock],
    [Date.UTC(2026, 11, 18, 23), stock, central],
    [Date.UTC(2027, 0, 7, 23), greeting, holiday],
  ].find(([end]) => now < end);
  clearTimeout(timer);
  if (phase) timer = setTimeout(render, Math.min(phase[0] - now, 2e9));
  if (activeEnd === phase?.[0]) return;
  activeEnd = phase?.[0];
  document.querySelector('.ts-holiday-notice')?.remove();
  if (!phase) return;
  const [, title, detail] = phase;
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<div class="ts-holiday-notice"><b>${title}</b><span>${detail}</span></div>`,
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
