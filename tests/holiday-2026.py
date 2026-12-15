"""Run from repository root with system Chromium and Python Playwright."""
from pathlib import Path
from playwright.sync_api import sync_playwright

head = Path('shoptet/HEAD.html').read_text()
assert len(head.replace('\n', '\r\n')) <= 8192
assert head.endswith(Path('shoptet/loader.html').read_text())
fixture = '<!doctype html><head>' + head + '''</head>
<body class="ordering-process" style="height:3000px">
<div class="site-msg information"><div class="text"><div><div>🎄 VIANOČNÉ DORUČENIE</div><div>Old</div><div>Old</div><div>Old</div></div></div></div>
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
    page.add_init_script("Date.now=()=>Date.parse('2026-12-15T09:59Z')")
    def visit(query):
        page.goto('https://shop.test/?' + query)
        page.wait_for_selector('.ts-holiday-notice')
    def at(date):
        page.evaluate("""date=>{Date.now=()=>Date.parse(date);
        document.dispatchEvent(new Event('visibilitychange'))}""", date)
    context.add_cookies([dict(name='ts_preview',value='v0.7.7-vianoce.4',url='https://shop.test/')])
    visit('')
    assert page.evaluate("Timber.version==='v0.7.7-vianoce.6' && !document.cookie.includes('ts_preview=')")
    for tag in ['v0.7.7-vianoce.2', 'v0.7.7-vianoce.3', 'v0.7.7-vianoce.4', 'v0.7.7-vianoce.5', 'v1.2.3-vianoce.12','v1.0.2-rc.4','123456a']:
        visit('ts_preview=' + tag + '&ts_interne=1')
        assert page.evaluate('TimberLoader.version') == 'v0.7.7-vianoce.6'
        assert page.evaluate("!TimberLoader.preview && !document.cookie.includes('ts_preview=')")
        assert page.evaluate("tsInterne && dataLayer[0][1].traffic_type==='internal' && dataLayer[1].ts_interne==='1' && !!fbq && !!UET")
    visit('ts_preview=off&ts_interne=0')
    visit('ts_preview=v1.2.3-vianoce.3/invalid')
    assert page.evaluate('!TimberLoader.preview && !window.tsInterne')
    d = page.locator('dialog.ts-xmas')
    lines = page.locator('.site-msg-custom li')
    assert 'Produkty z CENTRÁLNYCH SKLADOV budeme expedovať po 08/01/2027.' in lines.nth(1).inner_text()
    assert lines.nth(2).inner_text().endswith('.sk.')
    for width in [320,375,390,768,1440]:
        page.set_viewport_size(dict(width=width,height=480))
        assert page.locator('.ts-xdate').evaluate_all("""dates=>dates.length>=6 && dates.every(e=>{
          const r=document.createRange(); r.selectNodeContents(e);
          return r.getClientRects().length===1 && getComputedStyle(e).whiteSpace==='nowrap'
        })""")
    page.set_viewport_size(dict(width=320,height=480))
    assert d.locator('button').evaluate("e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]")==['rgb(255, 255, 255)','rgb(170, 85, 22)']
    at('2026-12-15T10:00Z')
    assert '11:00' not in lines.nth(1).inner_text()
    assert d.count()==1 and d.locator('button').bounding_box()['y'] < 440
    page.keyboard.press('Escape')
    page.mouse.click(1,1)
    page.mouse.wheel(0,600)
    assert d.is_visible() and page.evaluate('scrollY===0')
    at('2026-12-18T10:59:59.999Z')
    assert '18/12/2026' in d.inner_text()
    at('2026-12-18T11:00Z')
    assert '08/01/2027' in d.inner_text() and 'pozastavená' in lines.first.inner_text()
    at('2027-01-07T22:59:59.999Z')
    assert d.is_visible() and 'po 08/01/2027.' in page.locator('.site-msg.information').inner_text()
    at('2027-01-07T23:00Z')
    assert not page.locator('.site-msg.information').count()
    assert not d.count() and not page.locator('.ts-holiday-notice').count()
    assert '1–2' in lines.first.inner_text() and '5 pracovných' in lines.nth(1).inner_text()
    box = page.locator('.site-msg-custom')
    standard = box.evaluate('e=>e.outerHTML')
    assert lines.nth(2).inner_text().endswith('.sk')
    page.evaluate("window.originalNodes=[...document.querySelectorAll('.site-msg-custom span')]")
    at('2026-12-18T10:59:59Z')
    assert '12:00' in lines.first.inner_text()
    at('2027-01-07T23:00Z')
    assert box.evaluate('e=>e.outerHTML')==standard
    assert page.evaluate('originalNodes.length===2 && originalNodes.every(e=>e.isConnected)')
    assert page.locator('input').is_checked() and lines.last.inner_text()=='Other'
    visit('')
    page.keyboard.press('Shift+Tab')
    page.keyboard.press('Enter')
    assert page.evaluate("localStorage.timberstore_christmas_2026_acknowledged==='1'")
    visit('')
    at('2026-12-19T00:00Z')
    assert not d.count()
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error()}})")
    visit('')
    d.locator('button').click()
    assert not d.count()
    print('OK')
