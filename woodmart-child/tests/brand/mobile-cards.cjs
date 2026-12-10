const assert=require('node:assert/strict');const{chromium}=require('playwright');
(async()=>{let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});let p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.context().addCookies([{name:'beget',value:'begetok',domain:'wpdevstudio.store',path:'/'}]);let cdp=await p.context().newCDPSession(p);
for(let route of ['/','/shop/']){
 await p.goto('https://wpdevstudio.store'+route,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.mitkinMobileCardSwipe);
 let card=p.locator('.mk-state-card').filter({has:p.locator('form.variations_form')}).first();await card.locator('.mk-card-open').waitFor();await card.scrollIntoViewIfNeeded();
 let bag=card.locator('.mk-card-open');await bag.tap();assert(await card.evaluate(e=>e.classList.contains('mk-card-expanded')),'One tap must open sizes');assert.equal(await card.locator('.mk-gallery-arrow:visible').count(),0,'Bag tap must not reveal arrows');
 await card.locator('.mk-overlay-close').tap();
 let colour=card.locator('.mk-card-colors .mk-color').first();if(await colour.count()){await colour.tap();assert.equal(await card.locator('.mk-gallery-arrow:visible').count(),0,'Colour tap must not reveal arrows');}

 let alignment=await card.evaluate(e=>{let b=e.querySelector('.mk-card-open').getBoundingClientRect(),r=e.querySelector('.mk-card-price-row').getBoundingClientRect(),price=e.querySelector('.mitkin-card-price,.mk-card-price-row>.price').getBoundingClientRect();return{right:r.right-b.right,center:Math.abs((b.top+b.bottom-price.top-price.bottom)/2)};});assert(alignment.right<3&&alignment.center<3,JSON.stringify(alignment));
 let galleryCard=p.locator('.mk-state-card').filter({has:p.locator('.mk-gallery-next')}).first();await galleryCard.locator('.mk-gallery-next').waitFor({state:'attached'});await galleryCard.scrollIntoViewIfNeeded();let media=galleryCard.locator('.mk-state-media');let rect=await media.boundingBox();let y=rect.y+rect.height*.5;let startX=rect.x+rect.width*.8,endX=rect.x+rect.width*.2;
 let initial=await galleryCard.getAttribute('data-mk-gallery-index');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:startX,y}]});for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:startX+(endX-startX)*i/5,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(100);
 assert.notEqual(await galleryCard.getAttribute('data-mk-gallery-index'),initial,'Swipe must change photo');assert.equal(new URL(p.url()).pathname,route,'Swipe must not navigate');assert.equal(await galleryCard.locator('.mk-gallery-arrow:visible').count(),0);
 await p.waitForTimeout(650);let link=await galleryCard.locator('.product-image-link,.mitkin-card-image a').first().getAttribute('href');await media.tap();await p.waitForURL(link);console.log('PASS',route,'one-tap sizes, bag aligns with price, swipe changes photo, no arrows, one-tap product navigation');
}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
