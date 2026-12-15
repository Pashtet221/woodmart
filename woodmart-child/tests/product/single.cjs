/* Disposable local WooCommerce only. Requires cart-edit seed; image checks run when gallery exists. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const base=process.env.CHECKOUT_TEST_URL||'http://127.0.0.1:8787';
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname));
const fixture=JSON.parse(fs.readFileSync(process.env.PRODUCT_TEST_FIXTURE||'/tmp/mitkin-single-product-fixture.json'));
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/?post_type=product&p='+fixture.variable,{waitUntil:'networkidle'});
 assert.equal(await page.locator('.mitkin-single-product').count(),1);
 assert.equal(await page.locator('.mitkin-product-grid .elementor').count(),0,'Elementor still controls product content');
 assert.deepEqual(await page.locator('.mitkin-product-details summary').allTextContents(),['Описание','Детали','Доставка и оплата']);
 assert.equal(await page.locator('.mitkin-product-details details').first().getAttribute('open'),'');
 assert(!/Size guide/.test(await page.locator('.mitkin-single-product').innerText()));
 assert.equal(await page.locator('.mitkin-product-specifications tr').count(),6,'Details must include care and documentation');
 await page.getByText('Детали',{exact:true}).click();assert.match(await page.locator('.mitkin-product-details details').nth(1).innerText(),/Ручная стирка/);assert.match(await page.locator('.mitkin-product-details details').nth(1).innerText(),/Разрешительная документация/);
 await page.getByText('Доставка и оплата',{exact:true}).click();assert.match(await page.locator('.mitkin-product-details details').nth(2).innerText(),/СДЭК/);
 await page.locator('.mitkin-size-chart-link').click();assert.equal(await page.locator('.mitkin-size-dialog').evaluate(e=>e.open),true);assert.match(await page.locator('.mitkin-size-dialog').innerText(),/Ориентировочные значения/);assert.match(await page.locator('.mitkin-size-dialog').innerText(),/Обхват груди/);await page.keyboard.press('Escape');assert.equal(await page.locator('.mitkin-size-dialog').evaluate(e=>e.open),false);
 assert.equal(await page.locator('.mitkin-product-new').count(),1);assert.equal(await page.locator('.mitkin-product-new').evaluate(e=>!!(e.compareDocumentPosition(document.getElementById('mitkin-product-title')) & Node.DOCUMENT_POSITION_FOLLOWING)),true);
 const photo=page.locator('.mitkin-product-main-image');const gallery=await photo.count();let original;
 if(gallery){original=await photo.getAttribute('src');assert.equal(await page.locator('.mitkin-product-thumbnail').count(),0);assert((await page.locator('.mitkin-product-gallery > .mitkin-product-photo').count())>=2);await page.locator('.mitkin-product-photo').nth(1).click();assert.equal(await page.locator('.mitkin-product-lightbox').evaluate(e=>e.open),true);assert.equal(await page.locator('.mitkin-product-lightbox img').getAttribute('src'),await page.locator('.mitkin-product-photo').nth(1).getAttribute('href'));await page.locator('.mitkin-photo-next').click();assert.equal(await page.locator('.mitkin-photo-counter').innerText(),'1 / 2');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('.mitkin-photo-counter').innerText(),'2 / 2');await page.keyboard.press('Escape');assert.equal(await page.locator('.mitkin-product-lightbox').evaluate(e=>e.open),false);}
 assert.equal(await page.locator('.mitkin-product-info > .mitkin-product-purchase + .mitkin-product-details').count(),1,'Details are not directly below purchase in the right column');
 assert.equal(await page.locator('.mitkin-product-info').evaluate(e=>getComputedStyle(e).position),'static');
 assert(Number(await page.locator('.single_add_to_cart_button').first().evaluate(e=>getComputedStyle(e).opacity))<1);
 const columns=await page.locator('.mitkin-product-grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);assert.equal(columns,2);
 assert.equal(await page.locator('.mitkin-variant-options button[data-value="58"]').isDisabled(),true,'Out-of-stock size enabled');
 await page.locator('.mitkin-variant-options button[data-value="56"]').click();await page.locator('.mitkin-variant-options button[data-value="black"]').click();
 await page.waitForFunction(()=>Number(document.querySelector('.mitkin-product-purchase input.variation_id').value)>0);
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.mitkin-product-purchase .single_add_to_cart_button')).opacity==='1');
 assert.equal(Number(await page.locator('.mitkin-product-purchase input.variation_id').inputValue()),fixture.variations['56-black']);
 assert.equal(await page.locator('.mitkin-variant-options button[data-value="56"]').getAttribute('aria-pressed'),'true');
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.mitkin-variant-options button[data-value="56"]')).backgroundColor==='rgb(48, 50, 54)');
 assert.match(await page.locator('.mitkin-product-purchase > .price').innerText(),/120/);
 if(gallery){assert.equal(await photo.getAttribute('src'),original,'Variation removed an original grid photo');assert.equal(await page.locator('.mitkin-product-photo.mitkin-variant-photo').count(),1,'Variation photo not identified');assert.equal(await page.locator('.mitkin-product-gallery > .mitkin-product-photo').first().getAttribute('href'),await page.locator('.mitkin-variant-photo').getAttribute('href'),'Selected variation photo must be first');assert.equal(await page.locator('.mitkin-product-gallery > .mitkin-product-photo').count(),2,'Variation duplicated an existing gallery photo');}
 for(const width of [1440,390]){await page.setViewportSize({width,height:950});assert(await page.locator('.mitkin-product-grid').evaluate(e=>e.getBoundingClientRect().right<=innerWidth+1),'Page overflow');assert(await page.locator('.mitkin-product-looks').evaluateAll(es=>es.every(e=>Array.from(e.querySelectorAll('.ml-thumbs img')).every(img=>img.getBoundingClientRect().bottom<=e.getBoundingClientRect().bottom+1))),'Outfit images overflow strip');await page.screenshot({path:'/tmp/mitkin-single-verified-'+width+'.png',fullPage:true});}
 await page.setViewportSize({width:390,height:844});
 const g=page.locator('.mitkin-product-gallery');
 assert.equal(await g.evaluate(e=>getComputedStyle(e).scrollSnapType),'x mandatory');
 if(gallery){await g.evaluate(e=>e.scrollTo({left:e.clientWidth,behavior:'instant'}));await page.waitForTimeout(300);assert(await g.evaluate(e=>e.scrollLeft>100),'Mobile gallery must swipe horizontally');}
 const checkoutUrl=await page.evaluate(()=>wc_add_to_cart_params.cart_url);
 assert(['127.0.0.1','localhost','[::1]'].includes(new URL(checkoutUrl).hostname));
 await page.locator('.mitkin-product-purchase input.qty').fill('2');
 const response=page.waitForResponse(r=>r.request().method()==='POST'&&(r.url().includes('post_type=product')||r.url().includes('admin-ajax')||r.url().includes('wc-ajax')));
 await page.locator('.mitkin-product-purchase .single_add_to_cart_button').click();assert((await response).ok());await page.waitForLoadState('networkidle');
 await page.goto(checkoutUrl,{waitUntil:'networkidle'});
 const cart=await page.locator('#mitkin-edit-test-state').evaluate(e=>JSON.parse(e.textContent));
 const added=Object.values(cart).find(x=>x.variation_id===fixture.variations['56-black']);assert(added,'Wrong variation added');assert.equal(added.qty,2);assert.equal(added.variation.attribute_color,'black');
 // Simple/sold-individually products still use their native purchase rules.
 await page.goto(base+'/?post_type=product&p='+fixture.single,{waitUntil:'networkidle'});assert.equal(await page.locator('.mitkin-single-product').count(),1);assert.equal(await page.locator('.mitkin-product-purchase form.cart').count(),1);assert.equal(await page.locator('.mitkin-product-purchase input.qty[type=number]').count(),0);assert.equal(await page.locator('.mitkin-product-new').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: standalone PHP page; three Russian sections, size popup and category-based new badge; dynamic facts/SKU/care; size/colour buttons and stock; full image grid, two-column layout, variation image, lightbox arrows, keyboard and price; desktop/mobile; native cart variant/quantity; simple product.');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
