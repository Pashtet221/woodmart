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
 await go('/shop/');await page.locator('.mk-card-price-row .mk-card-colors').first().waitFor({state:'attached'});assert(Math.abs((await rect('.mk-state-media')).x-15)<1);
 const alignment=await page.locator('.mk-card-price-row').first().evaluate(e=>{let p=e.querySelector('.price').getBoundingClientRect(),c=e.querySelector('.mk-card-colors').getBoundingClientRect();return{gap:c.x-p.right,centres:Math.abs(c.y+c.height/2-p.y-p.height/2)};});assert(alignment.gap>=0&&alignment.gap<=16&&alignment.centres<3);
 await page.evaluate(()=>scrollTo(0,900));await page.waitForTimeout(500);let sticky=await page.locator('.elementor-element-dd8911d').evaluate(e=>({position:getComputedStyle(e).position,y:e.getBoundingClientRect().y,top:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mitkin-sticky-top'))}));assert.equal(sticky.position,'sticky');assert(Math.abs(sticky.y-sticky.top)<2,'Toolbar does not sit below visible header');
 const beforeFilter=page.url();await page.locator('.elementor-element-f7f3eeb .wd-off-canvas-btn a').click();const panel=page.locator('.elementor-element-61436ac');await page.locator('.elementor-element-61436ac.wd-opened').waitFor();await panel.locator('a.pf-value').first().click();assert.equal(page.url(),beforeFilter);assert(await panel.evaluate(e=>e.classList.contains('wd-opened')),'Draft filter closed before Show');await panel.locator('.close-side-widget a').click();
 await go('/gotovye-obrazy/');assert(Math.abs((await rect('.ml-grid')).x-15)<1,'Outfit page has excessive outer gutters');assert.notEqual(await page.locator('.ml-card-media').first().evaluate(e=>getComputedStyle(e).display),'contents','Outfit page still uses the reverted layout');
 const mobile=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true});const touch=await mobile.newPage();await touch.goto(base+'/shop/',{waitUntil:'domcontentloaded'});
 const card=touch.locator('.mk-state-card:has(.mk-gallery-arrow)').first();await card.waitFor();await card.scrollIntoViewIfNeeded();
 const media=await card.locator('.mk-state-media').evaluate(e=>({w:e.offsetWidth,h:e.offsetHeight}));assert(Math.abs(media.w/media.h-.6)<.02,'Mobile aspect ratio changed');
 const arrows=card.locator('.mk-gallery-arrow');assert.equal(await arrows.first().evaluate(e=>getComputedStyle(e).visibility),'hidden');const url=touch.url();await card.locator('.product-image-link,.mitkin-card-image a').first().tap();assert.equal(touch.url(),url,'First gallery tap navigated instead of showing controls');await touch.waitForFunction(()=>document.querySelector('.mk-gallery-awake')!==null);assert.equal(await arrows.first().evaluate(e=>getComputedStyle(e).visibility),'visible');await card.locator('.mk-gallery-next').tap();assert.equal(await card.getAttribute('data-mk-gallery-index'),'1');await touch.waitForFunction(()=>!document.querySelector('.mk-gallery-awake'),{},{timeout:4500});assert.equal(await arrows.first().evaluate(e=>getComputedStyle(e).visibility),'hidden');
 await browser.close();console.log('PASS: white/graphite storefront, lighter/smaller logo, full-screen hero, full-width about banner, Journal gutters, portrait product cards and plugin-owned outfit layout, price-colour row, sticky toolbar and transient touch gallery arrows.');
})().catch(e=>{console.error(e);process.exit(1)});
