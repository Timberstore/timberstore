// Verified public Timber Store profiles (native footer, 2026-10-12).
// Checkout removes that footer from the DOM; share the same destinations there.
export const SOCIALS = {
  facebook: 'https://www.facebook.com/timberstore',
  instagram: 'https://www.instagram.com/timberstore.sk/',
};

// Verified native formContact at /kontakty (2026-10-13).
export const CONTACT_FORM = '/kontakty';

// Exact checkout help destination; preserve the desktop service-bar behaviour.
export const CHECKOUT_CONTACT_FORM = 'https://www.timberstore.sk/kontakty/';

// Public checkout support destination requested by the client.
export const CHECKOUT_SUPPORT_EMAIL = 'info@timberstore.sk';

// Automated snapshots and the checked-in fallback use a path separate from v0.7.7.
export const INSTAGRAM_FEEDS = [
  'https://raw.githubusercontent.com/Timberstore/timberstore/instagram-gallery-data/data/instagram-v2/instagram.json',
  'https://cdn.jsdelivr.net/gh/Timberstore/timberstore@main/data/instagram-v2/instagram.json',
  'https://raw.githubusercontent.com/Timberstore/timberstore/main/data/instagram-v2/instagram.json',
];

export const CONTACT_HELP_LINKS = [
  '/moja-objednavka/',
  '/doprava-a-platba/',
  '/reklamacny-poriadok/',
  '/podmienky-ochrany-osobnych-udajov/',
];

// Public tax data confirmed directly by the owner on 2026-11-01 (FinStat reference).
export const COMPANY_TAX_ID = '2122201609';

// Match profile links only; Instagram post thumbnails are not social controls.
export function getSocialNetwork(href) {
  try {
    const url = new URL(href, location.origin);
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.replace(/\/+$/, '').toLowerCase();
    if (host === 'facebook.com' && path === '/timberstore') return 'facebook';
    if (host === 'instagram.com' && path === '/timberstore.sk') return 'instagram';
  } catch {
    /* Keep malformed or unrelated links untouched. */
  }
  return null;
}
