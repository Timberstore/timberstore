"""Run from repository root with system Chromium and Python Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright

head = Path('shoptet/HEAD.html').read_text()
assert len(head.replace('\n', '\r\n')) <= 8192
assert head.endswith(Path('shoptet/loader.html').read_text())
fixture = '<!doctype html><head>' + head + '''</head>
<body class="ordering-process" style="height:3000px">
<div class="top-navigation-bar"><div class="container"><div class="top-navigation-contacts"></div></div></div>
<div class="site-msg information"><div class="text"><div><div>🎄 ŠŤASTNÉ A VESELÉ VIANOCE!</div><div>Počas sviatkov máme zatvorené.<br>Expedíciu obnovíme od <strong>08/01/2027.</strong><br>Objednávať môžete aj naďalej.</div></div></div><button class="js-close-information-msg">X</button></div>
<ul class="site-msg-custom">
<li>Tovar skladom expedujeme zvyčajne do 1–2 pracovných dní.</li>
<li>Tovar z externých skladov expedujeme zvyčajne do 5 pracovných dní.</li>
<li>V prípade otázok nás kontaktujte na info@timberstore.sk</li><li>Other</li></ul><input type="radio" checked>'''

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    context = browser.new_context(timezone_id='America/New_York', viewport=dict(width=320, height=480))
    def route(r):
        if r.request.resource_type == 'document':
            r.fulfill(body=fixture, content_type='text/html; charset=utf-8')
        elif '/dist/timber.min.' in r.request.url:
            r.fulfill(path='dist/' + r.request.url.split('/')[-1])
        else:
            r.abort()
    context.route('**/*', route)
    page = context.new_page()
    page.add_init_script("Date.now=()=>Date.parse('2026-12-20T12:00Z'); localStorage.setItem('timberstore_christmas_2026_acknowledged','1')")
    def visit(query=''):
        page.goto('https://shop.test/?' + query)
        page.wait_for_selector('.ts-holiday-notice')
    def at(date):
        page.evaluate("""date=>{Date.now=()=>Date.parse(date);
        document.dispatchEvent(new Event('visibilitychange'))}""", date)
    context.add_cookies([dict(name='ts_preview',value='v0.7.7-vianoce.4',url='https://shop.test/')])
    visit('ts_preview=v0.7.7-vianoce.4')
    assert page.evaluate("Timber.version==='v0.7.7-vianoce.7' && !document.cookie.includes('ts_preview=') && !TimberLoader.preview")
    d = page.locator('dialog.ts-xmas')
    lines = page.locator('.site-msg-custom li')
    native = page.locator('.site-msg.information')
    assert d.is_visible() and '08/01/2027' in d.inner_text()
    assert d.locator('article').count()==1
    assert 'Šťastné a veselé Vianoce!' in page.locator('.ts-holiday-notice').inner_text()
    assert '08/01/2027' in lines.nth(1).inner_text()
    assert 'zatvorené' in lines.first.inner_text()
    assert native.locator('button').count()==1 and 'Objednávať môžete aj naďalej.' in native.inner_text()
    assert 'Vianočná prestávka' in page.locator('.ts-service-bar__hours').first.inner_text()
    for width in [320,375,390,768,1440]:
        page.set_viewport_size(dict(width=width,height=480))
        assert d.locator('button').bounding_box()['y'] < 480
        assert page.locator('.ts-xdate').evaluate_all("""dates=>dates.every(e=>getComputedStyle(e).whiteSpace==='nowrap')""")
    page.keyboard.press('Escape')
    page.mouse.click(1,1)
    assert d.is_visible() and page.evaluate('scrollY===0')
    page.locator('dialog button').click()
    assert page.evaluate("localStorage.timberstore_christmas_2026_closure_acknowledged==='1'")
    visit('ts_preview=old&ts_interne=1')
    assert not d.count()
    assert page.evaluate("!TimberLoader.preview && tsInterne")
    at('2027-01-07T22:59:59.999Z')
    assert native.count()==1
    at('2027-01-07T23:00Z')
    assert not native.count() and not d.count() and not page.locator('.ts-holiday-notice').count()
    assert '1–2' in lines.first.inner_text() and '5 pracovných' in lines.nth(1).inner_text()
    assert page.locator('input').is_checked() and lines.last.inner_text()=='Other'
    assert 'PO – PIA' in page.locator('.ts-service-bar__hours').first.inner_text()
    print('OK')
