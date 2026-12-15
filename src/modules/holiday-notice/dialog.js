import { TEXTS } from '../../core/texts.js';

const key = 'timberstore_christmas_2026_acknowledged';
let acknowledged = false;

function closeDialog(dialog) {
  if (!dialog) return;
  try {
    dialog.close();
  } finally {
    dialog.remove();
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === key && event.newValue === '1') {
    acknowledged = true;
    closeDialog(document.querySelector('dialog.ts-xmas'));
  }
});

export default function syncDialog(active, holiday) {
  let dialog = document.querySelector('dialog.ts-xmas');
  try {
    try {
      acknowledged = acknowledged || localStorage.getItem(key) === '1';
    } catch {
      // Keep the in-memory acknowledgement when storage is disabled.
    }
    if (!active || acknowledged) return closeDialog(dialog);
    const t = TEXTS.holidayNotice;
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'ts-xmas';
      dialog.setAttribute('aria-labelledby', 'ts-xmas-title');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('closedby', 'none');
      dialog.innerHTML = `
        <div class="ts-xmas-copy" tabindex="0" autofocus>
          <div aria-hidden="true">✦　❄　✦</div>
          <h2 id="ts-xmas-title">${t.title}</h2>
          <p>${t.intro}</p>
          <section aria-live="polite"></section>
          <p>${t.wishes}<br><strong>${t.team}</strong></p>
        </div>
        <button type="button">${t.confirm}</button>`;
      dialog.addEventListener('cancel', (event) => event.preventDefault());
      const button = dialog.querySelector('button');
      dialog.addEventListener('keydown', (event) => {
        event.stopPropagation();
        if (event.key === 'Tab') {
          event.preventDefault();
          (document.activeElement === button ? dialog.firstElementChild : button).focus();
        }
      });
      button.addEventListener('click', () => {
        acknowledged = true;
        try {
          localStorage.setItem(key, '1');
        } catch {
          // A failed write must never block checkout.
        }
        closeDialog(dialog);
      });
    }
    const section = dialog.querySelector('section');
    if (section.dataset.holiday !== String(holiday)) {
      section.dataset.holiday = String(holiday);
      section.innerHTML = holiday
        ? `<article>${t.holiday}</article><p>${t.thanks}</p>`
        : `<article><b><span aria-hidden="true">📦</span> ${t.ownLabel}</b>${t.ownDate}</article>
           <article><b><span aria-hidden="true">🚚</span> ${t.centralLabel}</b>${t.centralDate}</article>
           <p>${t.orders} ${t.thanks}</p>`;
    }
    if (!dialog.open) {
      document.body.append(dialog);
      dialog.showModal();
    }
  } catch {
    dialog?.remove();
  }
}
