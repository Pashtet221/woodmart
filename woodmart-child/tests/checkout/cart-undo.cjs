/* Requires the guarded disposable cart-edit fixture. Never targets a public shop. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.CHECKOUT_TEST_URL||'http://127.0.0.1:8787';
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname));
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844}});
 async function update(action){const pending=page.waitForResponse(r=>r.url().includes('wc-ajax=update_order_review')&&r.request().method()==='POST');await action();const json=await(await pending).json();if(json.fragments['#perf-count'])assert.match(json.fragments['#perf-count'],/data-count="1"/);await page.waitForFunction(()=>!document.querySelector('.woocommerce-checkout .blockUI'));return json;}
 const state=()=>page.locator('#mitkin-edit-test-state').evaluate(e=>JSON.parse(e.textContent));
 await page.goto(base+'/?mitkin_edit_cart=normal');await update(()=>page.evaluate(()=>jQuery(document.body).trigger('update_checkout')));
 const original=await state();const key=Object.keys(original).find(k=>original[k].group&&original[k].variation_id);const origin=await page.evaluate(()=>performance.timeOrigin);
 await page.route('**/*wc-ajax=update_order_review*',async route=>{await new Promise(r=>setTimeout(r,350));await route.continue();});
 const pending=update(()=>page.locator(`.mitkin-review-remove[data-cart-key="${key}"]`).click());
 await page.locator('.mitkin-cart-feedback').waitFor();assert.equal(await page.locator(`.mitkin-review-remove[data-cart-key="${key}"]`).isVisible(),false,'Row did not disappear immediately');await pending;
 assert(!(await state())[key]);assert.equal(await page.evaluate(()=>performance.timeOrigin),origin);
 const undone=await update(()=>page.locator('.mitkin-cart-undo').click());assert.deepEqual((await state())[key],original[key],'Undo lost variation, quantity, look metadata or discount');assert.equal(await page.evaluate(()=>performance.timeOrigin),origin);
 assert.equal(undone.fragments['.mitkin-checkout-cart-state'].includes('data-success="1"'),true);
 await page.unroute('**/*wc-ajax=update_order_review*');
 await page.route('**/*wc-ajax=update_order_review*',r=>r.abort('failed'));
 await page.locator(`.mitkin-review-remove[data-cart-key="${key}"]`).click();await page.waitForFunction(()=>!document.querySelector('.mitkin-remove-request'));assert.equal(await page.locator(`.mitkin-review-remove[data-cart-key="${key}"]`).isVisible(),true,'Failed removal did not roll back');
 console.log('PASS: immediate removal, same-page undo, single totals calculation, real look metadata/discount restoration and failed-request rollback.');await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
