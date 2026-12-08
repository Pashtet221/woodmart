(function () {
    'use strict';
    if (window.mitkinBrandRefresh === 2) return;
    window.mitkinBrandRefresh = 2;
    function boot() {
        var queued=false;
        function top() {
            var bar=document.getElementById('wpadminbar'), offset=bar ? Math.max(0,bar.getBoundingClientRect().bottom) : 0;
            document.querySelectorAll('.whb-header,.whb-main-header,.whb-sticky-header,.whb-clone.whb-sticked').forEach(function(h){var r=h.getBoundingClientRect();if(r.height&&r.top<=offset+4&&r.bottom>offset)offset=r.bottom;});
            document.documentElement.style.setProperty('--mitkin-sticky-top',Math.round(offset)+'px');
            var toolbar=document.querySelector('.elementor-1396 .elementor-element-dd8911d');
            if(toolbar)toolbar.classList.toggle('mk-toolbar-stuck',scrollY>100&&toolbar.getBoundingClientRect().top<=offset+2);
        }
        function sync() {
            queued=false;
            document.querySelectorAll('.mk-state-card').forEach(function(card){
                var row=card.querySelector('.mk-card-price-row'), colours=card.querySelector('.mk-card-colors');
                if(row&&colours&&colours.parentElement!==row)row.insertBefore(colours,row.querySelector('.mk-card-open'));
            });
            top();
        }
        function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
        new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
        window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
        document.querySelectorAll('.whb-header,.whb-clone').forEach(function(h){new MutationObserver(schedule).observe(h,{attributes:true,subtree:true,attributeFilter:['class','style']});});
        document.addEventListener('transitionend',schedule,true);sync();
        function wake(card){
            document.querySelectorAll('.mk-gallery-awake').forEach(function(other){if(other!==card)other.classList.remove('mk-gallery-awake');});
            card.classList.add('mk-gallery-awake');clearTimeout(card.mkGallerySleep);
            card.mkGallerySleep=setTimeout(function(){card.classList.remove('mk-gallery-awake');},3000);
        }
        document.addEventListener('pointerdown',function(e){
            if(!matchMedia('(hover:none),(pointer:coarse)').matches)return;
            var card=e.target.closest('.mk-state-card');
            if(!card){document.querySelectorAll('.mk-gallery-awake').forEach(function(c){c.classList.remove('mk-gallery-awake');});return;}
            card.mkRevealClick=false;
            // Taps on product links and bag buttons keep their native first-click action.
            wake(card);
        },{passive:true});
        window.addEventListener('scroll',function(){document.querySelectorAll('.mk-gallery-awake').forEach(function(c){c.classList.remove('mk-gallery-awake');});},{passive:true});
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
/* Presentation adapters for the independent MITKIN looks plugin. */
(function(){
    'use strict';
    if(window.mitkinLookPresentation)return;window.mitkinLookPresentation=true;
    function enhance(){
        document.querySelectorAll('.ml-card').forEach(function(card){
            if(card.dataset.mitkinEnhanced)return;card.dataset.mitkinEnhanced='1';
            var open=card.querySelector('.ml-open'),dialog=card.querySelector('.ml-dialog'),cover=card.querySelector('.ml-cover');
            if(!open||!dialog)return;
            var title=card.querySelector('.ml-card-heading>h3,.ml-card-body>h3');
            if(title&&!title.querySelector('button')){var titleButton=document.createElement('button');titleButton.type='button';titleButton.className='mitkin-look-title';titleButton.textContent=title.textContent;titleButton.setAttribute('aria-haspopup','dialog');titleButton.setAttribute('aria-controls',dialog.id);title.replaceChildren(titleButton);titleButton.addEventListener('click',function(){open.click();});}
            if(cover){
                cover.addEventListener('click',function(e){if(!e.target.closest('button,a'))open.click();});
                var slides=Array.from(cover.querySelectorAll('.ml-slide')),dots=Array.from(cover.querySelectorAll('.ml-cover-dot'));
                if(slides.length>1&&dots.length===slides.length){
                    arrows(cover,function(step){var current=slides.findIndex(function(s){return !s.hidden;});dots[(Math.max(0,current)+step+slides.length)%slides.length].click();});
                    var photo=dialog.querySelector('.ml-look-photo'),current=0;
                    if(photo){
                        var original=photo.querySelector('img');
                        var images=slides.map(function(s){return s.querySelector('img');}).filter(Boolean);
                        if(original&&images.length>1){arrows(photo,function(step){current=(current+step+images.length)%images.length;var next=images[current].cloneNode();next.removeAttribute('hidden');original.replaceWith(next);original=next;});}
                    }
                }
            }
            var form=dialog.querySelector('.ml-form'),add=form&&form.querySelector('.ml-add');
            if(form&&add){
                function missing(){return Array.from(form.querySelectorAll('.ml-row')).some(function(row){var included=row.querySelector('.ml-select'),sizes=row.querySelector('.ml-size');return included&&included.checked&&sizes&&!sizes.querySelector('.ml-choice:checked');});}
                function readiness(){if(missing()&&!add.disabled)add.disabled=true;}
                form.addEventListener('change',function(){queueMicrotask(readiness);});
                open.addEventListener('click',function(){queueMicrotask(readiness);});
                new MutationObserver(readiness).observe(add,{attributes:true,attributeFilter:['disabled']});readiness();
            }
        });
        document.querySelectorAll('.cart-widget-side .checkout,.wd-dropdown-cart .checkout').forEach(function(a){if(a.textContent.trim()!=='Оформить заказ')a.textContent='Оформить заказ';});
        document.querySelectorAll('.woocommerce-ordering select.orderby').forEach(function(s){var o=s.querySelector('option[value="menu_order"]');if(o&&o.textContent!=='Сортировать')o.textContent='Сортировать';s.setAttribute('aria-label','Сортировать товары');});
        document.querySelectorAll('.wd-wishlist-head>h4.title,.wd-wishlist-title').forEach(function(e){if(e.textContent.trim()!=='Ваш список желаний')e.textContent='Ваш список желаний';});
        document.querySelectorAll('.whb-header .mitkin-mega-category>a>img').forEach(function(img){img.classList.add('mitkin-menu-photo');});
        if(window.mkResetDraftFilters&&!window.mkResetDraftFilters.mitkinContext){var reset=window.mkResetDraftFilters;window.mkResetDraftFilters=function(){reset();var f=document.querySelector('.elementor-1396 form.wd-product-filters');if(f)f.action=location.origin+location.pathname.replace(/\/page\/\d+\/?$/,'/');};window.mkResetDraftFilters.mitkinContext=true;}
        var mobile=document.querySelector('.mobile-nav');
        if(mobile){mobile.querySelectorAll('.mobile-nav-tabs,.wd-nav-mob-tab').forEach(function(e){e.hidden=true;});var pages=mobile.querySelector('.mobile-pages-menu');if(pages){pages.classList.add('wd-active');pages.hidden=false;}}
    }
    function arrows(host,move){[-1,1].forEach(function(step){var b=document.createElement('button');b.type='button';b.className='mitkin-look-arrow mitkin-look-arrow-'+(step<0?'prev':'next');b.textContent=step<0?'‹':'›';b.setAttribute('aria-label',step<0?'Предыдущее фото':'Следующее фото');b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();move(step);});host.append(b);});}
    function infoDialog(id,title,paragraphs){var d=document.createElement('dialog');d.id=id;d.className='mitkin-info-dialog';var b=document.createElement('button');b.type='button';b.className='mitkin-info-close';b.textContent='×';b.setAttribute('aria-label','Закрыть');b.onclick=function(){d.close();};d.append(b);var h=document.createElement('h2');h.id=id+'-title';h.textContent=title;d.setAttribute('aria-labelledby',h.id);d.append(h);paragraphs.forEach(function(text){var p=document.createElement('p');p.textContent=text;d.append(p);});d.addEventListener('click',function(e){if(e.target===d)d.close();});document.body.append(d);return d;}
    function boot(){
        var queued=false;function schedule(){if(!queued){queued=true;requestAnimationFrame(function(){queued=false;enhance();});}}
        new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});enhance();
        document.addEventListener('click',function(e){var link=e.target.closest('a[href="#mitkin-about-details"]');if(link){e.preventDefault();var d=document.getElementById('mitkin-about-details')||infoDialog('mitkin-about-details','О MITKIN',['Характер в деталях.','MITKIN — современная мужская классика, вдохновлённая английскими традициями.','Мы создаём одежду для мужчин, которые ценят свободу, уверенность и характер в деталях.','Продуманные силуэты и вещи, которые легко сочетать, — для города и загородной жизни.']);d.showModal();}});
        // Category photos use the category's media, never invented product assignments.
        var loading=false;
        document.querySelectorAll('.whb-header .mitkin-mega-parent').forEach(function(parent){function photos(){if(loading||Array.from(document.querySelectorAll('.whb-header .mitkin-mega-category>a')).every(function(a){return a.querySelector('img');}))return;loading=true;fetch('/wp-json/wc/store/v1/products/categories?per_page=100&hide_empty=false',{credentials:'same-origin'}).then(function(r){if(!r.ok)throw Error();return r.json();}).then(function(cats){document.querySelectorAll('.whb-header .mitkin-mega-parent a').forEach(function(a){var cat=cats.find(function(c){return c.permalink===a.href;});if(cat&&cat.image&&!a.querySelector('img')){var img=document.createElement('img');img.className='mitkin-menu-photo';img.src=cat.image.src;img.alt='';img.loading='lazy';a.prepend(img);}});}).catch(function(){loading=false;});}parent.addEventListener('mouseenter',photos,{once:true});parent.addEventListener('focusin',photos,{once:true});setTimeout(photos,400);});
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
/* Header/menu page links never enter delegated AJAX/PJAX navigation. */
(function(){
    'use strict';
    if(window.mitkinMenuNavigation===2)return;window.mitkinMenuNavigation=2;
    window.addEventListener('click',function(event){
        if(!(event.target instanceof Element))return;
        var link=event.target.closest('.whb-header .wd-nav a,.whb-clone .wd-nav a,.whb-sticky-header .wd-nav a,.whb-header .site-logo a,.whb-clone .site-logo a,.whb-sticky-header .site-logo a,.mobile-nav .mobile-pages-menu a');
        if(!link||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
        var href=link.getAttribute('href');
        if(!href||href==='#')return;
        var target=new URL(href,location.href);
        if(!/^https?:$/.test(target.protocol))return;
        event.preventDefault();event.stopImmediatePropagation();
        if(target.origin===location.origin&&target.pathname===location.pathname&&target.search===location.search&&target.hash){location.hash=target.hash;return;}
        location.assign(target.href);
    },true);
})();
