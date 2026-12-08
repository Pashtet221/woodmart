/* Read-only navigation regression: page links must bypass delegated AJAX handlers. */
const {chromium}=require('playwright');const assert=require('node:assert/strict');
const base=process.env.STOREFRONT_TEST_URL||'https://wpdevstudio.store';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1440,height:1000}});
 await page.goto(base+'/shop/',{waitUntil:'domcontentloaded'});
 for(const selector of ['#menu-item-2158>a','#menu-item-2159>a','#menu-item-2160>a','#menu-item-2162>a','#menu-item-2161>a','.whb-header .site-logo a']){
  assert.equal(await page.evaluate(()=>window.mitkinMenuNavigation),2,'Updated native navigation is not installed');
  // Model an AJAX listener that would cancel ordinary navigation if it received the click.
  await page.evaluate(()=>document.addEventListener('click',function block(event){if(event.target.closest('.whb-header .wd-nav a,.whb-header .site-logo a'))event.preventDefault();},true));
  const link=page.locator(selector).first(),target=new URL(await link.getAttribute('href'),base);target.hash='';
  const pending=page.waitForResponse(r=>r.request().isNavigationRequest()&&r.url()===target.href);
  await link.click();const response=await pending;await page.waitForLoadState('domcontentloaded');
  assert.equal(response.status(),200);assert(!/критическ|critical error/i.test(await page.locator('body').innerText()));
  console.log('PASS native top-menu navigation',target.pathname);
 }
 for(let i=0;i<5;i++){
  await page.locator('#menu-item-2158').hover();const link=page.locator('#menu-item-2158 .wd-sub-menu a').nth(i),target=await link.getAttribute('href');
  const pending=page.waitForResponse(r=>r.request().isNavigationRequest()&&r.url()===target);await link.click();assert.equal((await pending).status(),200);await page.waitForLoadState('domcontentloaded');assert(!/критическ|critical error/i.test(await page.locator('body').innerText()));
 }
 await browser.close();console.log('PASS: all top-menu routes, logo and five submenu routes use document navigation.');
})().catch(error=>{console.error(error);process.exit(1)});
