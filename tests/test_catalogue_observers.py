"""Regression coverage for catalogue work shared across DOM updates."""
import os
import unittest
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BUNDLE = Path(__file__).resolve().parents[1] / 'dist/timber.min.js'
CARD = """
<div class="product"><div class="p">
  <a class="brand" href="/znacka/n-a/">n/a</a>
  <div class="p-code">Kód: <span data-micro="sku">15021</span></div>
  <form class="pr-action">
    <input type="hidden" name="amount" value="10" min="10" step="10">
    <button data-testid="buttonAddToCart">Do košíka</button>
  </form>
</div></div>
"""


class CatalogueObserverTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.addClassCleanup(cls.playwright.stop)
        cls.browser = cls.playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        cls.addClassCleanup(cls.browser.close)

    def test_existing_cards_and_ajax_clones_keep_brand_and_quantity(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.route('https://shop.example/', lambda route: route.fulfill(
            content_type='text/html', body=f'''<!doctype html><body class="type-search">
              <main class="content-wrapper"><div class="products-block" id="products">{CARD}</div></main>
            </body>''',
        ))
        page.goto('https://shop.example/')
        page.add_script_tag(path=BUNDLE)
        products = page.locator('#products')
        original = products.locator('.product').first
        expect(original.locator('span.brand')).to_have_text('Timber Store')
        expect(original.locator('a.brand')).to_have_count(0)
        expect(original.locator('.ts-qty__value')).to_have_value('10')
        products.evaluate("""root => {
          const clone = root.firstElementChild.cloneNode(true);
          clone.querySelector('.brand').outerHTML = '<a class="brand" href="/znacka/n-a/">n/a</a>';
          root.append(clone);
          document.dispatchEvent(new Event('ShoptetDOMPageMoreProductsLoaded'));
        }""")
        clone = products.locator('.product').last
        expect(clone.locator('span.brand')).to_have_text('Timber Store')
        expect(clone.locator('.ts-qty')).to_have_count(1)
        clone.locator('.ts-qty__btn--plus').click()
        expect(clone.locator('[name=amount]')).to_have_value('20')
        expect(original.locator('[name=amount]')).to_have_value('10')
        expect(clone.locator('.ts-qty__value')).to_have_value('20')
        self.assertEqual(errors, [])

    def test_shared_load_listener_resyncs_native_pack(self):
        page = self.browser.new_page()
        self.addCleanup(page.close)
        pending = []
        card = CARD.replace('type="hidden"', 'type="number"')
        page.route('https://shop.example/hold', lambda route: pending.append(route))
        page.route('https://shop.example/', lambda route: route.fulfill(
            content_type='text/html', body=f'''<!doctype html><body class="type-search">
              <main class="content-wrapper"><div class="products-block" id="products">{card * 2}</div></main>
              <img src="/hold" alt="">
            </body>''',
        ))
        page.goto('https://shop.example/', wait_until='domcontentloaded')
        page.add_script_tag(path=BUNDLE)
        fields = page.locator('.ts-qty__value')
        expect(fields).to_have_count(2)
        page.locator('[name=amount]').evaluate_all("(nodes) => nodes.forEach(node => node.value = '15')")
        expect(fields.first).to_have_value('10')
        self.assertEqual(len(pending), 1)
        pending[0].fulfill(status=204)
        expect(fields.first).to_have_value('15')
        expect(fields.last).to_have_value('15')
        page.locator('.ts-qty__btn--plus').first.click()
        expect(page.locator('[name=amount]').first).to_have_value('30')
