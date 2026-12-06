/* Native card, horizontal scroll and browser-private history checks; local WP only. */
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('node:fs');
const base=process.env.CHECKOUT_TEST_URL||'http://127.0.0.1:8787';assert(['127.0.0.1','localhost','[::1]'].includes(new URL(base).hostname));
const f=JSON.parse(fs.readFileSync(process.env.PRODUCT_TEST_FIXTURE||'/tmp/mitkin-single-product-fixture.json'));
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const context=await browser.newContext({viewport:{width:1440,height:950}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url=id=>base+'/?post_type=product&p='+id;
 const ids=async kind=>page.locator(`[data-kind=${kind}] .wd-product`).evaluateAll(es=>es.map(e=>Number(e.className.match(/\bpost-(\d+)\b/)[1])));
 await page.goto(url(f.variable),{waitUntil:'networkidle'});assert.equal(await page.locator('[data-kind=recent]').isVisible(),false);assert(!(await ids('related')).includes(f.variable));
 const related=page.locator('[data-kind=related]');assert((await ids('related')).length>4,'Fixture requires five related products');
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:950});await page.locator('[data-kind=related] .mitkin-slider-track').evaluate(e=>e.scrollLeft=0);
  const geometry=await page.locator('[data-kind=related] .mitkin-slider-track').evaluate(e=>({track:e.clientWidth,card:e.querySelector('.wd-product').getBoundingClientRect().width,page:document.documentElement.scrollWidth,screen:innerWidth}));
  assert(geometry.page<=geometry.screen+1,'Carousel overflows page');assert(Math.abs(geometry.track/geometry.card-(width===1440?4:2))<.4,'Wrong visible card count');
  await related.locator('[data-direction="1"]').click();await page.waitForFunction(()=>document.querySelector('[data-kind=related] .mitkin-slider-track').scrollLeft>10);
 }
 await page.goto(url(f.simple),{waitUntil:'networkidle'});await page.locator('[data-kind=recent]:not([hidden])').waitFor();assert.deepEqual(await ids('recent'),[f.variable]);
 await page.goto(url(f.single),{waitUntil:'networkidle'});await page.locator('[data-kind=recent]:not([hidden])').waitFor();assert.deepEqual(await ids('recent'),[f.simple,f.variable]);
 await page.goto(url(f.variable),{waitUntil:'networkidle'});await page.locator('[data-kind=recent]:not([hidden])').waitFor();assert.deepEqual(await ids('recent'),[f.single,f.simple]);
 const response=await page.request.post(base+'/?wc-ajax=mitkin_recent_products',{form:{ids:[f.variable,f.simple,f.simple,f.variations['54-black'],99999999].join(','),current:String(f.variable)}});assert.deepEqual((await response.json()).data.ids,[f.simple]);
 const clean=await browser.newContext();const other=await clean.newPage();await other.goto(url(f.simple),{waitUntil:'networkidle'});assert.equal(await other.locator('[data-kind=recent]').isVisible(),false,'History leaked between visitors');await clean.close();
 assert.deepEqual(errors,[]);await browser.close();console.log('PASS: native cards; current/duplicate/invalid/variation exclusions; four/two columns; scrolling; reverse history order; revisit deduplication; separate visitors; public endpoint.');
})().catch(e=>{console.error(e);process.exit(1)});
