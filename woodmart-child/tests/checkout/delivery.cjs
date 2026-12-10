const assert=require('node:assert/strict');const {chromium}=require('playwright');
const base=process.env.CHECKOUT_TEST_URL||'http://127.0.0.1:8787';assert(['localhost','127.0.0.1'].includes(new URL(base).hostname));
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});const page=await browser.newPage();
await page.route('**/*wc-ajax=mitkin_checkout_cities*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({success:true,data:[{city:'Воронеж',label:'Воронеж, Воронежская область, Россия',region:'Воронежская область'}]})}));
await page.goto(base+'/?mitkin_edit_cart=normal');await page.locator('#billing_city').waitFor();await page.waitForTimeout(1300);
let officeResets=0;await page.evaluate(()=>window.cdek={saver:'/?wc-ajax=official_cdek_save-office'});page.on('request',r=>{if(r.url().includes('official_cdek_save-office'))officeResets++;});
let requests=0;page.on('request',r=>{if(r.url().includes('wc-ajax=update_order_review'))requests++;});
await page.locator('#billing_city').fill('');await page.locator('#billing_city').pressSequentially('Воро',{delay:50});await page.locator('#billing_city-suggestions button').waitFor();
const response=page.waitForResponse(r=>r.url().includes('wc-ajax=update_order_review'));await page.locator('#billing_city-suggestions button').click();await response;await page.waitForTimeout(1500);
assert.equal(await page.locator('#billing_city').inputValue(),'Воронеж');assert.equal(requests,1,'City choice should make one native checkout request');assert.equal(officeResets,0,'City change must not wait for a separate office reset request');

await page.evaluate(()=>{let b=document.createElement('div');b.className='open-pvz-btn';b.dataset.city='Воронеж';let s=document.createElement('script');s.type='application/cdek-offices';s.textContent=JSON.stringify([{location:{longitude:39.2,latitude:51.67}}]);let a=document.createElement('a');a.textContent='fixture map';b.append(s,a);document.body.append(b);});
await page.locator('.open-pvz-btn').last().click();assert.deepEqual(await page.locator('.open-pvz-btn').last().evaluate(e=>jQuery(e).data('city')),[39.2,51.67]);
// A stale map must never open Moscow while the new destination is still loading.
let staleRequests=0;await page.route('**/*wc-ajax=update_order_review*',r=>{staleRequests++;return r.abort();});
await page.locator('.open-pvz-btn').last().evaluate(e=>e.dataset.city='Москва');
await page.evaluate(()=>{window.mapOpened=false;jQuery(document.body).on('click.fixture','.open-pvz-btn',()=>window.mapOpened=true);});
await page.locator('.open-pvz-btn').last().click();await page.waitForTimeout(100);
assert.equal(await page.evaluate(()=>window.mapOpened),false,'Stale map must not open');
await page.waitForTimeout(300);assert(staleRequests>0,'Stale city requests fresh native rates');
console.log('PASS: city suggestions, one native refresh, chosen-city map coordinates.');await browser.close();})().catch(e=>{console.error(e);process.exit(1);});
