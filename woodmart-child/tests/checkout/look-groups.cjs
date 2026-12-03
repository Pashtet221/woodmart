/* Native cart integration, restricted to the disposable localhost fixture. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.CHECKOUT_TEST_URL || 'http://127.0.0.1:8787';
assert(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
(async () => {
    const browser = await chromium.launch({executablePath:'/usr/bin/chromium', args:['--no-sandbox']});
    const page = await browser.newPage();
    await page.goto(base + '/?mitkin_bundle_fixture=1', {waitUntil:'networkidle'});
    async function check() {
        assert.equal(await page.locator('.mitkin-look-heading').count(), 2);
        assert.equal(await page.locator('.cart_item').count(), 4);
        assert.equal(await page.locator('.mitkin-look-item').count(), 3);
        assert.equal(await page.locator('.mitkin-look-subtotal').count(), 2);
        assert.equal(await page.locator('.mitkin-review-description').filter({hasText:'Готовый образ'}).count(), 0);
        assert.equal(await page.locator('.mitkin-look-discount').count(), 1);
        assert.equal(await page.locator('.mitkin-review-remove').count(), 4);
        assert((await page.locator('.mitkin-review-description').first().innerText()).includes('54'));
        assert((await page.locator('.mitkin-look-heading').first().innerText()).includes('7%'));
    }
    await check();
    const total = await page.locator('.order-total').innerText();
    const response = page.waitForResponse(r => r.url().includes('wc-ajax=update_order_review'));
    await page.evaluate(() => jQuery(document.body).trigger('update_checkout'));
    await response;
    await page.waitForTimeout(300);
    await check();
    assert.equal(await page.locator('.order-total').innerText(), total);
    for (const width of [1440,390]) {
        await page.setViewportSize({width,height:1000});
        await page.locator('.mitkin-checkout-summary').screenshot({path:'/tmp/look-summary-'+width+'.png'});
    }
    const remove = await page.locator('.mitkin-look-item .mitkin-review-remove').first().getAttribute('href');
    await page.goto(remove, {waitUntil:'networkidle'});
    assert.equal(await page.locator('.cart_item').count(), 3);
    assert.equal(await page.locator('.mitkin-look-heading').count(), 2);
    assert.equal(await page.locator('.mitkin-look-heading').first().locator('.mitkin-look-benefit').count(), 0);
    assert.equal(await page.locator('.mitkin-look-heading').nth(1).locator('.mitkin-look-benefit').count(), 1);
    console.log('PASS normal items, two look groups, genuine discount, retained metadata, native removal, partial bundle and AJAX totals');
    await browser.close();
})().catch(e => {console.error(e);process.exit(1)});
