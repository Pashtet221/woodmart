/* Read-only navigation regression: hover dropdowns and clickable parent links. */
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base=process.env.STOREFRONT_TEST_URL||'https://wpdevstudio.store';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1000}});
 if(new URL(base).hostname==='wpdevstudio.store')await page.context().addCookies([{name:'beget',value:'begetok',domain:'wpdevstudio.store',path:'/'}]);
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.mitkinClickMenus&&document.querySelector('#menu-item-2158>a').getAttribute('href')!=='#');
 for(const id of ['2158','2159']){
  const item=page.locator('#menu-item-'+id),link=item.locator(':scope>a');
  await item.hover();await page.waitForTimeout(200);assert(await item.locator('.wd-dropdown-menu').isVisible());
  assert.equal(await link.getAttribute('role'),null);assert.equal(await item.locator('img').count(),0);
  const href=await link.getAttribute('href');assert(href&&href!=='#');
  assert.equal(new URL(await item.locator('.mitkin-menu-all>a').getAttribute('href'),base).href,new URL(href,base).href);
  const response=page.waitForResponse(r=>r.request().isNavigationRequest()&&r.url()===new URL(href,base).href);
  await link.click();assert.equal((await response).status(),200);await page.waitForLoadState('domcontentloaded');
  assert(!/критическ|critical error/i.test(await page.locator('body').innerText()));
 }
 await page.setViewportSize({width:390,height:844});await page.waitForLoadState('load');
 await page.locator('.wd-header-mobile-nav a').first().click();
 const item=page.locator('.mobile-nav .mobile-pages-menu>li.mitkin-mobile-parent').first();
 await item.locator(':scope>.mitkin-mobile-toggle').click();assert.equal(await item.locator(':scope>.mitkin-mobile-toggle').getAttribute('aria-expanded'),'true');
 const link=item.locator(':scope>a');assert((await link.getAttribute('href'))!=='#');
 console.log('PASS desktop hover dropdowns and parent document navigation, mobile separate submenu toggle and parent href');await browser.close();
})().catch(error=>{console.error(error);process.exit(1)});
