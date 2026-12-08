/* Read-only storefront checks. Does not submit orders or change WordPress content. */
const assert=require('node:assert/strict');const{chromium}=require('playwright');
const base=process.env.STOREFRONT_TEST_URL||'https://wpdevstudio.store';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1440,height:1000}});const page=await context.newPage();
 async function go(path){await page.goto(base+path,{waitUntil:'domcontentloaded'});await page.waitForTimeout(1000);}
 const rect=async selector=>page.locator(selector).first().evaluate(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};});
 await go('/');await page.locator('#collection .mk-card-price-row .mk-card-colors').first().waitFor({state:'attached'});
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 255, 255)');
 assert((await rect('.site-logo img')).w<=200);
 const hero=await rect('.elementor-element-0000007'),width=await page.evaluate(()=>document.body.getBoundingClientRect().width);assert(Math.abs(hero.x)<1&&Math.abs(hero.w-width)<1);assert(Math.abs(hero.y+hero.h-1000)<2,'Hero is not the first screen');
 const collection=await rect('#collection .mk-state-media');assert(Math.abs(collection.x-15)<1);assert(Math.abs(collection.w/collection.h-.75)<.01);
 assert.notEqual(await page.locator('.elementor-element-0000027 .ml-card-media').first().evaluate(e=>getComputedStyle(e).display),'contents','Shared brand styles still override the outfit plugin layout');
 const about=await rect('.elementor-element-000002e');assert(Math.abs(about.x)<1&&Math.abs(about.w-width)<1);
 await page.locator('.whb-header .mitkin-mega-parent .mitkin-menu-photo').nth(9).waitFor({state:'attached'});
 const look=page.locator('.ml-card').first();await look.scrollIntoViewIfNeeded();
 const fonts=await page.evaluate(()=>[document.querySelector('#collection .mitkin-card-title .elementor-heading-title'),document.querySelector('.ml-card-heading>h3'),document.querySelector('#collection .price'),document.querySelector('.ml-card-price')].map(e=>getComputedStyle(e).font));assert.equal(fonts[0],fonts[1]);assert.equal(fonts[2],fonts[3]);
 await look.locator('.mitkin-look-title').click();assert.equal(await look.locator('dialog').getAttribute('open'),'');assert(await look.locator('.ml-add').isDisabled());assert.equal(await look.locator('.ml-totals').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 255, 255)');
 for(const row of await look.locator('.ml-row').all()){const sizes=row.locator('.ml-size-option:has(input:not([disabled]))');if(await sizes.count())await sizes.first().click();}assert(await look.locator('.ml-add').isEnabled());await look.locator('.ml-close').click();
 await look.locator('.ml-cover').hover();await look.locator('.mitkin-look-arrow-next').first().click();assert.equal(await look.locator('.ml-slide:not([hidden])').count(),1);await look.locator('.ml-slide:not([hidden])').click();assert.equal(await look.locator('dialog').getAttribute('open'),'');assert.equal(await look.locator('.ml-look-photo .mitkin-look-arrow').count(),2);await look.locator('.ml-close').click();
 await page.locator('a[href="#mitkin-about-details"]').click();assert.equal(await page.locator('#mitkin-about-details').getAttribute('open'),'');await page.locator('.mitkin-info-close').click();
 await go('/shop/');await page.locator('.mk-card-price-row .mk-card-colors').first().waitFor({state:'attached'});assert(Math.abs((await rect('.mk-state-media')).x-15)<1);
 const alignment=await page.locator('.mk-card-price-row').first().evaluate(e=>{let p=e.querySelector('.price').getBoundingClientRect(),c=e.querySelector('.mk-card-colors').getBoundingClientRect();return{gap:c.x-p.right,centres:Math.abs(c.y+c.height/2-p.y-p.height/2)};});assert(alignment.gap>=0&&alignment.gap<=16&&alignment.centres<3);
 await page.evaluate(()=>scrollTo(0,900));await page.waitForTimeout(500);let sticky=await page.locator('.elementor-element-dd8911d').evaluate(e=>({position:getComputedStyle(e).position,y:e.getBoundingClientRect().y,top:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mitkin-sticky-top'))}));assert.equal(sticky.position,'sticky');assert(Math.abs(sticky.y-sticky.top)<2,'Toolbar does not sit below visible header');
 const beforeFilter=page.url();await page.locator('.elementor-element-f7f3eeb .wd-off-canvas-btn a').click();const panel=page.locator('.elementor-element-61436ac');await page.locator('.elementor-element-61436ac.wd-opened').waitFor();await panel.locator('a.pf-value').first().click();assert.equal(page.url(),beforeFilter);assert(await panel.evaluate(e=>e.classList.contains('wd-opened')),'Draft filter closed before Show');await panel.locator('.close-side-widget a').click();
 await go('/gotovye-obrazy/');assert(Math.abs((await rect('.ml-grid')).x-15)<1,'Outfit page has excessive outer gutters');assert.notEqual(await page.locator('.ml-card-media').first().evaluate(e=>getComputedStyle(e).display),'contents','Outfit page still uses the reverted layout');
 const mobile=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true});const touch=await mobile.newPage();await touch.goto(base+'/shop/',{waitUntil:'domcontentloaded'});
 const card=touch.locator('.mk-state-card:has(.mk-gallery-arrow)').first();await card.waitFor();await card.scrollIntoViewIfNeeded();
 const media=await card.locator('.mk-state-media').evaluate(e=>({w:e.offsetWidth,h:e.offsetHeight}));assert(Math.abs(media.w/media.h-.6)<.02,'Mobile aspect ratio changed');
 const arrows=card.locator('.mk-gallery-arrow');assert.equal(await arrows.first().evaluate(e=>getComputedStyle(e).visibility),'hidden');
 await card.locator('.mk-card-open').tap();assert(await card.evaluate(e=>e.classList.contains('mk-card-expanded')),'One bag tap must open size selection');
 assert.equal(await arrows.first().evaluate(e=>getComputedStyle(e).visibility),'visible');
 const centred=await arrows.first().evaluate(e=>{const a=e.getBoundingClientRect(),m=e.closest('.mk-state-media').getBoundingClientRect();return Math.abs(a.y+a.height/2-m.y-m.height/2);});assert(centred<2,'Gallery arrows are not centred');
 await card.locator('.mk-gallery-next').tap();assert.equal(await card.getAttribute('data-mk-gallery-index'),'1');await card.locator('.mk-overlay-close').tap();
 await touch.waitForFunction(()=>!document.querySelector('.mk-gallery-awake'),{},{timeout:4500});
 const link=card.locator('.product-image-link,.mitkin-card-image a').first(),target=await link.getAttribute('href');await link.tap();await touch.waitForURL(new URL(target,base).href);
 await touch.goto(base+'/',{waitUntil:'domcontentloaded'});await touch.locator('.wd-header-mobile-nav a').click();
 assert.equal(await touch.locator('.mobile-nav .menu-item-compare').isVisible(),false);assert.equal(await touch.locator('.mobile-categories-title').isVisible(),false);

 await browser.close();console.log('PASS: white/graphite storefront, lighter/smaller logo, full-screen hero, full-width about banner, Journal gutters, portrait product cards and plugin-owned outfit layout, price-colour row, sticky toolbar and centred touch arrows, first-tap product/bag actions and simplified mobile navigation.');
})().catch(e=>{console.error(e);process.exit(1)});
