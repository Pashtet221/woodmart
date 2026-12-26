// Run after first-paint.php; fixture HTML is the output of the server transformer.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
    const root = path.resolve(__dirname, '../..');
    const fixture = fs.readFileSync(process.env.MITKIN_CARD_FIXTURE || '/workspace/scratch/card-first-paint.html', 'utf8');
    const css = ['brand-refresh.css', 'card-first-paint.css'].map(file => fs.readFileSync(path.join(root, 'assets/css', file), 'utf8')).join('\n');
    const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
    try {
        for (const width of [390, 820, 1440]) {
            const page = await browser.newPage({ viewport: { width, height: 1000 } });
            // No enhancer, metadata requests or footer scripts have run at first paint.
            await page.setContent('<html><head><style>body{margin:0}.elementor-1396{width:calc(50vw - 24px);margin:15px}img{background:#e8e8e8}</style><style>' + css + '</style></head><body><main class="elementor elementor-1396"><div class="elementor-element">' + fixture + '</div></main></body></html>');
            const read = () => page.locator('[data-mitkin-server-card]').evaluate(card => {
                const media = card.querySelector('.mk-state-media').getBoundingClientRect();
                const tray = getComputedStyle(card.querySelector('.mk-card-overlay'));
                return { ratio: media.width / media.height, tray: tray.visibility, button: card.querySelector('.mk-card-open').getBoundingClientRect().toJSON(), media: media.toJSON(), height: card.getBoundingClientRect().height };
            });
            const before = await read();
            assert(Math.abs(before.ratio - (width < 768 ? 3 / 5 : 3 / 4)) < .01, 'Wrong initial photo proportions');
            assert.equal(before.tray, 'hidden', 'Native variation controls flashed outside the tray');
            assert(before.button.width > 0 && before.button.height > 0, 'Bag must be present before JS');
            assert.equal(await page.locator('.mk-gallery-dot').count(), 4);
            await page.addScriptTag({ path: path.join(root, 'assets/js/card-first-paint.js') });
            const after = await read();
            assert.equal(after.height, before.height, 'Control initialization changed card geometry');
            assert.deepEqual(after.media, before.media);
            await page.locator('.mk-card-open').click();
            assert.equal(await page.locator('.mk-card-open').getAttribute('aria-expanded'), 'true');
            assert.equal((await read()).tray, 'visible', 'First click must open the original form');
            assert.equal(await page.locator('form select').count(), 2);
            assert.equal(await page.locator('form [name=nonce]').inputValue(), 'native-token');
            await page.locator('.mk-overlay-close').click();
            assert.equal((await read()).tray, 'hidden');
            await page.close();
        }
        console.log('PASS desktop/tablet/mobile: correct first-paint image/card geometry without footer JS, stable initialization, one-click size tray and preserved form fields.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
