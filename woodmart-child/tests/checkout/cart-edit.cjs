/* Run only with cart-edit-seed.php and cart-edit-fixture.php in disposable local WP. */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.CHECKOUT_TEST_URL || 'http://127.0.0.1:8787';
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname));
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1080}});
 const state=()=>page.locator('#mitkin-edit-test-state').evaluate(e=>JSON.parse(e.textContent));
 async function update(action){ const pending=page.waitForResponse(r=>r.url().includes('wc-ajax=update_order_review')&&r.request().method()==='POST'); await action(); const r=await pending; const j=await r.json(); if(j.fragments['#perf-count'])assert.match(j.fragments['#perf-count'],/data-count="1"/,'Duplicate totals calculation'); await page.waitForFunction(()=>!document.querySelector('.woocommerce-checkout .blockUI')); await page.waitForTimeout(80); return {j,body:r.request().postData()}; }
 async function load(mode='normal'){await page.goto(base+'/?mitkin_edit_cart='+mode);await page.locator('.mitkin-item-qty').first().waitFor();await update(()=>page.evaluate(()=>jQuery(document.body).trigger('update_checkout')));}
 async function forge(edit,nonce){return update(()=>page.evaluate(({edit,nonce})=>{const f=jQuery('form.checkout');f.find('.mitkin-edit-request').remove();jQuery('<input>',{type:'hidden',name:'mitkin_cart_edit',value:JSON.stringify(edit),class:'mitkin-edit-request'}).appendTo(f);jQuery('<input>',{type:'hidden',name:'mitkin_edit_nonce',value:nonce===undefined?mitkinCheckout.editNonce:nonce,class:'mitkin-edit-request'}).appendTo(f);jQuery(document.body).trigger('update_checkout');},{edit,nonce}));}
 const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 await load(); let s=await state();let key=Object.keys(s).find(k=>s[k].addon&&s[k].variation.attribute_size==='54');
 let requests=0; const count=r=>{if(r.url().includes('wc-ajax=update_order_review')&&r.method()==='POST')requests++;};page.on('request',count);
 const plus=page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).locator('..').locator('[data-step="1"]');
 await plus.click();await plus.click();await plus.click();assert.equal(await page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).inputValue(),'4');
 await page.waitForTimeout(300);assert.equal(requests,0,'Updates must wait for the last tap');
 await page.waitForFunction(()=>!document.querySelector('.mitkin-edit-request'));assert.equal(requests,1,'Rapid taps must use one request');assert.equal((await state())[key].qty,4);
 const minus=page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).locator('..').locator('[data-step="-1"]');await minus.click();await plus.click();await page.waitForTimeout(800);assert.equal(requests,1,'Returning to original quantity must cancel the update');page.off('request',count);
 await load();s=await state();key=Object.keys(s).find(k=>s[k].addon&&s[k].variation.attribute_size==='54');
 await update(()=>page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).fill('2').then(()=>page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).dispatchEvent('change')));
 assert.equal((await state())[key].qty,2);
 const changed=await update(()=>page.locator(`.mitkin-item-size[data-cart-key="${key}"]`).selectOption('56'));
 s=await state();assert(!s[key]);key=Object.keys(s).find(k=>s[k].addon);assert.equal(s[key].qty,3);assert.equal(s[key].variation.attribute_color,'black');assert.equal(Number(s[key].price),120);
 await page.evaluate(async body=>{await fetch('/?wc-ajax=update_order_review',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});},changed.body);
 await update(()=>page.evaluate(()=>jQuery(document.body).trigger('update_checkout')));assert.equal((await state())[key].qty,3);
 for(const edit of [{action:'quantity',quantity:4},{action:'size',value:'58'},{action:'size',value:'forged'}]){await forge({id:id(),key,...edit});assert.equal((await state())[key].qty,3);assert.equal((await state())[key].variation.attribute_size,'56');}
 await forge({id:id(),key,action:'quantity',quantity:1},'invalid');assert.equal((await state())[key].qty,3);
 await load();s=await state();key=Object.keys(s).find(k=>s[k].group&&s[k].variation_id);await update(()=>page.locator(`.mitkin-item-size[data-cart-key="${key}"]`).selectOption('56'));s=await state();key=Object.keys(s).find(k=>s[k].group&&s[k].variation_id);assert.equal(s[key].qty,1);assert.equal(Number(s[key].base),120);assert.equal(Number(s[key].price),111.6);
 await update(()=>page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).fill('2').then(()=>page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).dispatchEvent('change')));assert.equal(Number((await state())[key].price),120);
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/tmp/checkout-cart-edit-mobile.png',fullPage:true});
 assert(await page.locator('.mitkin-checkout-summary').evaluate(e=>Array.from(e.querySelectorAll('.mitkin-review-quantity,.mitkin-item-size')).every(c=>c.getBoundingClientRect().right<=e.getBoundingClientRect().right)), 'Mobile controls overflow summary');
 const oldQty=(await state())[key].qty;
 await page.route('**/*wc-ajax=update_order_review*',route=>route.abort('failed'));
 await page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).fill('1');await page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).dispatchEvent('change');
 await page.waitForFunction(()=>!document.querySelector('.mitkin-edit-request'));assert.equal(await page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).inputValue(),String(oldQty));assert.equal(await page.locator(`.mitkin-item-qty[data-cart-key="${key}"]`).isEnabled(),true);
 await page.unroute('**/*wc-ajax=update_order_review*');
 await load('shared');s=await state();key=Object.keys(s)[0];await update(()=>page.locator(`.mitkin-item-size[data-cart-key="${key}"]`).selectOption('56'));s=await state();assert.equal(Object.values(s)[0].qty,3);assert.equal(Object.values(s)[0].variation.attribute_size,'56');
 console.log('PASS: quantity, native variation merge, retry idempotence, stock/nonce validation, preserved colour/custom metadata, real look discount recalculation, shared parent stock and mobile rendering.');await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
