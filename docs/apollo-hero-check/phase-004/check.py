"""Measure Apollo startup and two browser-only candidates."""
import argparse
import asyncio
import json
import re
from pathlib import Path

from playwright.async_api import async_playwright

SHOP = "https://www.timberstore.sk/"
APOLLO_APP = re.compile(r'<script src="[^"]+/assets/app\.min\.js\?[^"]+"></script>')
HERE = Path(__file__).parent
REGIONS = {
    "header": "#header",
    "serviceBar": ".top-navigation-bar",
    "search": "#formSearchForm",
    "navigation": "#navigation",
    "hero": ".before-carousel",
    "banner": "#carousel .item.active img",
    "caption": "#carousel .item.active .extended-banner-title",
    "sideBanners": ".next-to-carousel-banners",
    "benefits": ".benefitBanner.position--benefitHomepage",
    "products1": "#products-1",
    "products2": "#products-2",
    "products3": "#products-3",
    "welcome": ".welcome-wrapper",
}
PROBE = """
window.apolloCheck = {lcp: [], shifts: [], events: [], longtasks: [], deferred: null};
const series = {
  'largest-contentful-paint': 'lcp', 'layout-shift': 'shifts',
  'event': 'events', 'longtask': 'longtasks'
};
for (const [type, field] of Object.entries(series)) {
  new PerformanceObserver((batch) => {
    for (const entry of batch.getEntries()) {
      apolloCheck[field].push({
        t: Math.round(entry.startTime), duration: entry.duration, url: entry.url,
        value: entry.value, recentInput: entry.hadRecentInput, id: entry.interactionId,
        name: entry.name, sources: entry.sources?.map(({node, previousRect, currentRect}) => ({
          node: node?.parentElement?.closest('[id]')?.id || String(node?.className),
          before: [previousRect.x, previousRect.y, previousRect.width, previousRect.height],
          after: [currentRect.x, currentRect.y, currentRect.width, currentRect.height]
        }))
      });
    }
  }).observe({type, buffered: true, durationThreshold: 16});
}
"""
SNAPSHOT = """selectors => {
  const regions = {};
  for (const [name, selector] of Object.entries(selectors)) {
    const node = document.querySelector(selector);
    if (!node) continue;
    const rect = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    regions[name] = {
      rect: [rect.x + scrollX, rect.y + scrollY, rect.width, rect.height].map(Math.round),
      opacity: style.opacity, position: style.position, classes: String(node.className),
      parent: node.parentElement.className,
    };
  }
  const caption = document.querySelector('#carousel .item.active .extended-banner-title');
  return {
    regions, title: caption?.textContent.trim(),
    color: caption && getComputedStyle(caption).color,
    markerAlts: document.querySelectorAll('#carousel img[alt*="BLACKTEXT"]').length,
    initialized: [...document.querySelectorAll('.js-slider-products.swiper-container-initialized')]
      .map(node => node.closest('.products-block')?.id),
    quantity: document.querySelectorAll('.ts-qty').length,
  };
}"""


def html_for(source, mode):
    if mode == "markup":
        # Model vendor-rendered semantic HTML, without changing production content.
        start = source.index('id="carousel"')
        end = source.index('class="carousel-control left"', start)
        hero = source[start:end]
        hero, count = re.subn(
            r'class="extended-banner-texts"><span class="extended-banner-title">([^<]+?)\s+BLACKTEXT</span>',
            r'class="extended-banner-texts is-black"><span class="extended-banner-title">\1</span>',
            hero,
        )
        assert count >= 1
        hero = re.sub(r'(alt="[^"]*?)\s+BLACKTEXT(")', r'\1\2', hero)
        source = source[:start] + hero + source[end:]
    if mode == "defer":
        script = HERE.joinpath("defer-probe.js").read_text()
        source, count = APOLLO_APP.subn(lambda match: f"<script>{script}</script>{match[0]}", source)
        assert count == 1
    return source


async def run(browser, options, source, width, mode, repeat):
    context = await browser.new_context(
        ignore_https_errors=True,
        viewport={"width": width, "height": 900},
        is_mobile=width == 390,
        has_touch=width != 1440,
    )
    await context.add_init_script(PROBE)
    page = await context.new_page()
    gate = asyncio.Event()
    fetched = asyncio.Event()

    async def route(intercepted):
        request = intercepted.request
        if request.url == SHOP and request.resource_type == "document":
            await intercepted.fulfill(content_type="text/html; charset=utf-8", body=html_for(source, mode))
        elif re.search(r"/assets/app\.min\.js\?", request.url):
            fetched.set()
            await gate.wait()
            await intercepted.continue_()
        else:
            await intercepted.continue_()

    await context.route("**/*", route)
    outcome = {"width": width, "mode": mode, "repeat": repeat, "errors": []}
    page.on("pageerror", lambda error: outcome["errors"].append(str(error)))
    try:
        await page.goto(SHOP, wait_until="commit", timeout=25000)
        await asyncio.wait_for(fetched.wait(), timeout=20)
        await page.wait_for_function(
            """() => document.querySelector('#carousel .item.active img')?.naturalWidth &&
               !document.documentElement.classList.contains('timber-page-loading')""",
            timeout=18000,
        )
        # Hold the same ready-to-display state for all variants.
        await page.wait_for_timeout(options.hold_ms)
        outcome["before"] = await page.evaluate(SNAPSHOT, REGIONS)
        gate.set()
        await page.wait_for_function("document.body.classList.contains('apollo-hero-ready')", timeout=22000)
        await page.wait_for_function("apolloCheck.lcp.some(e => e.url?.includes('/banners/'))", timeout=14000)
        outcome["after"] = await page.evaluate(SNAPSHOT, REGIONS)
        if mode == "markup":
            assert "BLACKTEXT" not in outcome["before"]["title"]
            assert outcome["before"]["markerAlts"] == 0
            assert outcome["before"]["color"] == outcome["after"]["color"]
        if mode == "defer":
            assert "products-3" not in outcome["after"]["initialized"]
            assert {"products-1", "products-2"} <= set(outcome["after"]["initialized"])
        search = page.locator('#formSearchForm input[name="string"]')
        if not await search.is_visible():
            await page.locator('[data-target="search"]').first.click(timeout=5500)
        await search.click(timeout=5500)
        await search.press_sequentially("turia nikel", delay=60)
        await page.locator(".search-whisperer.active a").first.wait_for(timeout=9000)
        outcome["search"] = await page.evaluate("structuredClone(apolloCheck)")
        await search.press("Escape")
        await search.blur()
        reject = page.get_by_test_id("buttonCookiesReject")
        if await reject.is_visible():
            await reject.click()
        target = page.locator("#products-3 .js-slider-products")
        await target.scroll_into_view_if_needed()
        await page.wait_for_function(
            "() => document.querySelector('#products-3 .js-slider-products')?.swiper?.initialized",
            timeout=9000,
        )
        outcome["nearViewport"] = await page.evaluate(SNAPSHOT, REGIONS)
        group = page.locator("#products-3")
        arrow = group.locator(".js-swiper-arrow-next").first
        if await arrow.is_visible():
            old = await target.evaluate("e => e.swiper.activeIndex")
            await arrow.press("Enter", timeout=4500)
            await page.wait_for_function(
                "old => document.querySelector('#products-3 .js-slider-products').swiper.activeIndex !== old",
                arg=old,
                timeout=5000,
            )
            outcome["next"] = "passed"
        else:
            outcome["next"] = "arrow hidden"
        active = group.locator(".swiper-slide-active form.pr-action").first
        if await active.count():
            field = active.locator('[name="amount"]')
            old = await field.input_value()
            await active.locator(".ts-qty__btn--plus").press("Enter", timeout=5000)
            outcome["amount"] = [old, await field.input_value()]
        outcome["end"] = await page.evaluate("structuredClone(apolloCheck)")
        assert outcome.get("amount") == ["1", "2"]
        if mode == "defer":
            deferred = outcome["end"]["deferred"]
            assert deferred["activated"] > deferred["created"]
    except Exception as error:
        outcome["checkError"] = str(error)
        if not page.is_closed():
            outcome["end"] = await page.evaluate("window.apolloCheck")
    finally:
        gate.set()
        await context.close()
    return outcome


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="Local snapshot of the public homepage")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    parser.add_argument("--repeats", type=int, default=2)
    parser.add_argument("--hold-ms", type=int, default=1000)
    args = parser.parse_args()
    source = args.snapshot.read_text()
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=args.chromium)
        async def run_width(width):
            passed = True
            for repeat in range(1, args.repeats + 1):
                for mode in ("base", "markup", "defer"):
                    result = await run(browser, args, source, width, mode, repeat)
                    print(json.dumps(result, ensure_ascii=False), flush=True)
                    passed &= not (result.get("checkError") or result["errors"])
            return passed

        passes = await asyncio.gather(*(run_width(width) for width in (390, 768, 1440)))
        if not all(passes):
            raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())
