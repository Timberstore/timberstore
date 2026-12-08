"""Manual Playwright check for Luigi's Box removal. Uses anonymous test carts."""
import argparse
import asyncio
import json
import re
from urllib.parse import parse_qs, urlsplit

from playwright.async_api import TimeoutError as PlaywrightTimeoutError, async_playwright

SHOP = "https://www.timberstore.sk"
VENDOR = re.compile(r"(?:^|\.)luigisbox\.(?:com|tech)$")
CART_ACTIONS = {
    "/action/ProductSearch/prepareString/",
    "/action/Cart/addCartItem/",
    "/action/orderingProcess/Step1Validate/",
}


async def choose(page, name, value):
    radio = page.locator(f'input[name="{name}"][value="{value}"]')
    if not await radio.is_checked():
        radio_id = await radio.get_attribute("id")
        await page.locator(f'label[for="{radio_id}"]').first.click()
    assert await radio.is_checked(), (name, value)
    return radio


async def pickup(page, method, point):
    radio = await choose(page, "shippingId", method)
    row = page.locator(".radio-wrapper").filter(has=radio)
    dialog = page.locator("dialog[open]:has(iframe)")
    try:
        # Choosing shipping may open its picker automatically after the
        # asynchronous recap update. Click the link only if it stays closed.
        await dialog.wait_for(timeout=1500)
    except PlaywrightTimeoutError:
        await row.locator(".payment-info a").first.click()
    iframe = dialog.locator("iframe")
    await iframe.wait_for()
    src = await iframe.get_attribute("src")
    assert parse_qs(urlsplit(src).query).get("shippingMethodId") == [method], src
    widget = iframe.content_frame
    search = widget.get_by_placeholder("Hľadať")
    await search.fill("Žilina")
    await widget.get_by_role("button", name=point).first.click()
    await widget.get_by_role("button", name=re.compile("vybrať výdajné miesto", re.I)).click()
    await dialog.wait_for(state="hidden")
    assert "ZMENIŤ" in (await row.inner_text()).upper()


async def run(browser, width, simulate):
    context = await browser.new_context(
        viewport={"width": width, "height": 920},
        has_touch=width < 500,
        is_mobile=width < 500,
        ignore_https_errors=True,
    )
    page = await context.new_page()
    page.set_default_timeout(12000)
    vendor = set()
    vendor_responses = set()
    errors = []

    async def route(intercepted):
        request = intercepted.request
        url = urlsplit(request.url)
        if VENDOR.search(url.hostname or ""):
            vendor.add((url.hostname, url.path))
            if simulate:
                await intercepted.abort()
                return
        if url.hostname == "www.timberstore.sk" and request.method == "POST":
            if url.path not in CART_ACTIONS and "Cookie" not in url.path:
                await intercepted.abort()
                return
        await intercepted.continue_()

    def response(received):
        url = urlsplit(received.url)
        if VENDOR.search(url.hostname or ""):
            vendor_responses.add((url.hostname, url.path))

    await context.route("**/*", route)
    page.on("response", response)
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        # Seed the legacy marker before the first results page only in the
        # post-uninstall check. Simulating blocked hosts leaves the inline PLP
        # gate installed, so those two environments intentionally differ.
        if not simulate:
            await page.goto(SHOP + "/", wait_until="domcontentloaded")
            await page.evaluate("sessionStorage.setItem('lbPlpEnabled', 'true')")
            await page.goto(SHOP + "/vyhladavanie/?string=turia+nikel")
            assert await page.locator("#products .product").first.is_visible()
            assert not await page.locator("#lb-plp-style").count()
            await page.evaluate("sessionStorage.removeItem('lbPlpEnabled')")
        for query, keyboard in (("turia nikel", True), ("turia nikiel", False)):
            await page.goto(SHOP + "/", wait_until="domcontentloaded")
            reject = page.get_by_test_id("buttonCookiesReject")
            if await reject.is_visible():
                await reject.click()
            search = page.locator('#formSearchForm input[name="string"]')
            if not await search.is_visible():
                await page.locator('[data-target="search"]').first.click()
            await search.press_sequentially(query, delay=65)
            await page.locator(".search-whisperer.active a").first.wait_for()
            if keyboard:
                await search.press("Enter")
            else:
                await page.locator('#formSearchForm [data-testid="searchBtn"]').click()
            await page.wait_for_url("**/vyhladavanie/?string=*")
            assert parse_qs(urlsplit(page.url).query)["string"] == [query]
            products = page.locator("#products .product")
            await products.first.wait_for()
            assert "turia" in (await products.first.inner_text()).lower()
            assert await page.evaluate(
                "() => (window.dataLayer || []).some(e => e[0] === 'event' && e[1] === 'search')"
            )
            if not simulate:
                assert not await page.locator(
                    'meta[name="luigisbox-tracker-id"], script[src*="luigisbox."], #lb-plp-style'
                ).count()
        await page.goto(SHOP + "/vyhladavanie/?string=15021", wait_until="domcontentloaded")
        product = page.locator("#products .product").filter(has=page.locator(".p-code", has_text="15021")).first
        form = product.locator("form.pr-action")
        field = form.locator(".ts-qty__value")
        assert await field.input_value() == "10"
        await form.locator(".ts-qty__btn--plus").click()
        assert await form.locator('[name="amount"]').input_value() == "20"
        await field.fill("60")
        await field.dispatch_event("change")
        assert await form.locator('[name="amount"]').input_value() == "60"
        async with page.expect_response(lambda r: "/action/Cart/addCartItem/" in r.url) as received:
            await form.get_by_test_id("buttonAddToCart").click()
        assert (await received.value).ok
        await page.goto(SHOP + "/kosik/", wait_until="domcontentloaded")
        assert await page.get_by_test_id("cartAmount").first.input_value() == "60"
        await page.locator('a[href*="krok-1"]:visible, #continue-order-button:visible, [data-testid="buttonNextStep"]:visible').first.click()
        await page.wait_for_url("**/objednavka/krok-1/")
        await page.locator("#order-shipping-methods").wait_for()
        form = page.locator("form.order-delivery-payment-form")
        assert await form.get_attribute("action") == "/action/orderingProcess/Step1Validate/"
        assert await page.locator('input[name="shippingId"][value="98"]').is_checked()
        await page.locator(
            '#continue-order-button:visible, [data-testid="buttonNextStep"]:visible, .next-step button:visible'
        ).first.click()
        await page.locator(".msg-error:visible, .messages .error:visible").filter(
            has_text=re.compile("výdajné miesto.*nebolo vybrané", re.I | re.S)
        ).first.wait_for()
        await pickup(page, "98", re.compile("BalíkoBOX Drevona", re.I))
        await pickup(page, "89", re.compile("Z-BOX|Packeta.*Žilina", re.I))
        await choose(page, "shippingId", "95")
        reject = page.get_by_test_id("buttonCookiesReject")
        if await reject.is_visible():
            await reject.click()
        await choose(page, "billingId", "5")
        assert "/objednavka/krok-1/" in page.url
        assert not vendor_responses, sorted(vendor_responses)
        if not simulate:
            assert not vendor, sorted(vendor)
        assert not errors, errors
        print(json.dumps({"width": width, "simulated": simulate, "blocked_vendor_paths": sorted(vendor), "result": "pass"}))
    finally:
        await context.close()


async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--simulate", action="store_true", help="Block Luigi in the browser while it remains installed")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    args = parser.parse_args()
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=args.chromium)
        for width in (390, 1440):
            await run(browser, width, args.simulate)


if __name__ == "__main__":
    asyncio.run(main())
