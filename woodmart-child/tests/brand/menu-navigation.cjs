/* Read-only navigation regression: click-only menus and native document transitions. */
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base=process.env.STOREFRONT_TEST_URL||'https://wpdevstudio.store';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1000}});
 await page.goto(base+'/shop/',{waitUntil:'domcontentloaded'});
 const news=page.locator('#menu-item-2158'),clothes=page.locator('#menu-item-2159');
 await page.waitForFunction(()=>window.mitkinClickMenus&&document.querySelector('#menu-item-2158>a').getAttribute('href')==='#');
 await news.hover();assert.equal(await news.locator('.wd-dropdown-menu').isVisible(),false,'Hover must not open the menu');
 const before=page.url();await news.locator(':scope>a').click();assert.equal(page.url(),before);assert(await news.locator('.wd-dropdown-menu').isVisible());assert.equal(await news.locator('img').count(),0);
 await news.locator('.wd-sub-menu').hover();assert(await news.locator('.wd-dropdown-menu').isVisible(),'Menu closes while moving to its links');
 await page.screenshot({path:'/tmp/mitkin-click-menu.png'});
 await clothes.locator(':scope>a').click();assert.equal(await news.locator('.wd-dropdown-menu').isVisible(),false);assert(await clothes.locator('.wd-dropdown-menu').isVisible());
 await page.keyboard.press('Escape');assert.equal(await clothes.locator('.wd-dropdown-menu').isVisible(),false);
 await news.locator(':scope>a').click();await news.locator(':scope>a').click();assert.equal(await news.locator('.wd-dropdown-menu').isVisible(),false);
 await news.locator(':scope>a').click();await page.mouse.click(1100,100);assert.equal(await news.locator('.wd-dropdown-menu').isVisible(),false);
 async function nativeClick(link){const target=new URL(await link.getAttribute('href'),base);target.hash='';const pending=page.waitForResponse(r=>r.request().isNavigationRequest()&&r.url()===target.href);await link.click();assert.equal((await pending).status(),200);await page.waitForLoadState('domcontentloaded');assert(!/критическ|critical error/i.test(await page.locator('body').innerText()));}
 for(let i=0;i<5;i++){await page.locator('#menu-item-2158>a').click();await nativeClick(page.locator('#menu-item-2158 .mitkin-mega-category>a').nth(i));}
 await page.locator('#menu-item-2159>a').click();await nativeClick(page.locator('#menu-item-2159 .mitkin-menu-all>a'));
 for(const selector of ['#menu-item-2160>a','#menu-item-2162>a','#menu-item-2161>a','.whb-header .site-logo a'])await nativeClick(page.locator(selector).first());
 await browser.close();console.log('PASS: no hover/images, click toggle, pointer access, mutually exclusive menus, Escape/outside closing, all five categories and native page navigation.');
})().catch(error=>{console.error(error);process.exit(1)});
