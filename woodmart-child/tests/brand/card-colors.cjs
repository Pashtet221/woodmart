const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage();let requests=0;
 await page.route('https://mitkin.test/**',async route=>{
  if(route.request().url().includes('/wp-json/')){requests++;await new Promise(r=>setTimeout(r,80));return route.fulfill({json:['beige','brown'].map(color=>({parent:437,name:color,is_in_stock:true,permalink:'https://mitkin.test/product/?attribute_pa_color='+color,images:[{src:'https://mitkin.test/'+color+'.jpg'}]}))});}
  return route.fulfill({body:'<!doctype html><div class="mk-state-card" data-mk-product="437"><div class="mk-state-media"></div><div class="mk-card-colors"><button class="mk-color" data-value="beige">Beige</button><button class="mk-color" data-value="brown">Brown</button></div><form class="variations_form"><select name="attribute_pa_size"><option value="">Size</option></select><input name="variation_id" value="0"></form></div>',contentType:'text/html'});
 });
 await page.goto('https://mitkin.test/');
 await page.addScriptTag({path:path.resolve(__dirname,'../../assets/js/card-color-preview.js')});
 await page.locator('[data-value=beige]').click();await page.locator('[data-value=brown]').click();
 await page.waitForFunction(()=>document.querySelector('.mk-gallery-image')?.src.endsWith('/brown.jpg'));
 assert.equal(requests,1,'Shared pending request should be reused');
 assert.equal(await page.locator('[name=variation_id]').inputValue(),'0','Preview must not select a cart variation');
 await page.locator('[data-value=beige]').click();await page.waitForFunction(()=>document.querySelector('.mk-gallery-image').src.endsWith('/beige.jpg'));
 assert.equal(requests,1,'Repeat colour selection should use cached variations');
 assert.equal(await page.locator('[data-value=beige]').getAttribute('aria-pressed'),'true');
 console.log('PASS colour preview without size, latest click wins, cache reuse, native cart state unchanged');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
