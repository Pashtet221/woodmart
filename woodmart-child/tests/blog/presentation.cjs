// Read-only regression: native journal templates, responsive layout and Russian article content.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const base = process.env.WORDPRESS_URL || 'https://wpdevstudio.store';
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ ignoreHTTPSErrors: true });
    if (new URL(base).hostname === 'wpdevstudio.store') {
      await page.context().addCookies([{ name: 'beget', value: 'begetok', domain: 'wpdevstudio.store', path: '/' }]);
    }
    for (const [width, columns] of [[1440, 3], [820, 2], [390, 1]]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.equal((await page.goto(base + '/blog/', { waitUntil: 'domcontentloaded' })).status(), 200);
      await page.waitForSelector('.mitkin-journal-title');
      assert.equal(await page.locator('.mitkin-journal-title').innerText(), 'Журнал');
      assert.equal(await page.locator('.wd-content-area [data-elementor-type]').count(), 0);
      assert.equal(await page.locator('.wd-blog-holder').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length), columns);
      const href = await page.locator('.wd-blog-holder article .wd-post-title a').first().getAttribute('href');
      assert(href);
      assert.equal((await page.goto(href, { waitUntil: 'domcontentloaded' })).status(), 200);
      const article = page.locator('article.post-single-page');
      await article.waitFor();
      assert.equal(await article.locator('[data-elementor-type]').count(), 0);
      assert.equal(await article.locator('.wp-block-gallery').count(), 2);
      assert.equal(await article.locator('.wp-block-gallery img').count(), 5);
      assert(!/[a-z]{3,}/i.test(await article.innerText()), 'Article contains untranslated demo text');
      const geometry = await article.evaluate(e => ({ box: e.getBoundingClientRect().toJSON(), viewport: document.documentElement.clientWidth, overflow: document.documentElement.scrollWidth }));
      assert(geometry.overflow <= geometry.viewport + 1, 'Horizontal overflow');
      assert(Math.abs(geometry.box.x - (geometry.viewport - geometry.box.width) / 2) <= 20, 'Article is not centred');
    }
    console.log('PASS native journal and articles: desktop/tablet/mobile, Russian content, preserved galleries, no Elementor post template or horizontal overflow.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
