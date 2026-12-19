(function () {
    'use strict';
    if (window.mitkinBrandRefresh) return;
    window.mitkinBrandRefresh = true;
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
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
/* Text-only hover menus with clickable parent links. Page links always use full document navigation. */
(function(){
    'use strict';
    if(window.mitkinClickMenus)return;window.mitkinClickMenus=true;window.mitkinMenuNavigation=3;
    var headers='.whb-header,.whb-clone,.whb-sticky-header';
    function closeMenus(except){document.querySelectorAll('.mitkin-mega-parent.mitkin-menu-open').forEach(function(item){if(item!==except){item.classList.remove('mitkin-menu-open');var a=item.querySelector(':scope>a');if(a)a.setAttribute('aria-expanded','false');}});}
    function init(){
        document.querySelectorAll('.mitkin-mega-parent').forEach(function(item){
            if(!item.closest(headers))return;
            item.classList.remove('wd-event-hover','wd-event-click','wd-opened');item.classList.add('mitkin-click-menu');
            item.querySelectorAll('.wd-dropdown-menu img').forEach(function(img){img.remove();});
            var a=item.querySelector(':scope>a'),menu=item.querySelector(':scope>.wd-dropdown-menu');if(!a||!menu)return;
            if(!a.dataset.mitkinCatalogHref){a.dataset.mitkinCatalogHref=a.href;a.setAttribute('aria-haspopup','true');a.setAttribute('aria-expanded','false');}if(a.getAttribute('href')!==a.dataset.mitkinCatalogHref)a.href=a.dataset.mitkinCatalogHref;a.removeAttribute('role');
            if(!item.dataset.mitkinHoverBound){
                item.dataset.mitkinHoverBound='1';
                function open(){clearTimeout(item.mitkinCloseTimer);closeMenus(item);item.classList.add('mitkin-menu-open');a.setAttribute('aria-expanded','true');}
                function close(){item.classList.remove('mitkin-menu-open');a.setAttribute('aria-expanded','false');}
                item.addEventListener('mouseenter',function(){if(matchMedia('(min-width:1025px) and (hover:hover)').matches)open();});
                item.addEventListener('mouseleave',function(){if(matchMedia('(min-width:1025px) and (hover:hover)').matches)item.mitkinCloseTimer=setTimeout(close,180);});
                item.addEventListener('focusin',open);
                item.addEventListener('focusout',function(e){if(!item.contains(e.relatedTarget))close();});
            }
            var list=menu.querySelector('.wd-sub-menu');
            if(list)list.querySelectorAll('.mitkin-menu-all').forEach(function(item){item.remove();});
        });
        document.querySelectorAll('.mobile-nav .mobile-pages-menu>li').forEach(function(item){
            var menu=item.querySelector(':scope>.wd-sub-menu'),link=item.querySelector(':scope>a');if(!menu||!link)return;
            item.classList.add('mitkin-mobile-parent');
            if(!item.querySelector(':scope>.mitkin-mobile-toggle')){
                var button=document.createElement('button');button.type='button';button.className='mitkin-mobile-toggle';button.textContent='⌄';
                button.setAttribute('aria-label','Разделы: '+link.textContent.trim());button.setAttribute('aria-expanded','false');
                menu.id=menu.id||'mitkin-submenu-'+item.id;button.setAttribute('aria-controls',menu.id);link.after(button);
            }
        });
    }
    function boot(){init();var queued=false;new MutationObserver(function(){if(!queued){queued=true;requestAnimationFrame(function(){queued=false;init();});}}).observe(document.body,{childList:true,subtree:true});}
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
    window.addEventListener('click',function(event){
        if(!(event.target instanceof Element))return;
        var mobileToggle=event.target.closest('.mitkin-mobile-toggle');
        if(mobileToggle){event.preventDefault();event.stopImmediatePropagation();var parent=mobileToggle.parentElement,expanded=!parent.classList.contains('mitkin-mobile-open');parent.classList.toggle('mitkin-mobile-open',expanded);mobileToggle.setAttribute('aria-expanded',String(expanded));return;}
        var link=event.target.closest('a');
        if(!event.target.closest('.mitkin-mega-parent'))closeMenus();
        if(!link||!link.matches('.wd-nav a,.site-logo a,.mobile-nav .mobile-pages-menu a')||(!link.closest(headers)&&!link.closest('.mobile-nav'))||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
        var href=link.getAttribute('href');if(!href||href==='#')return;
        var target=new URL(href,location.href);if(!/^https?:$/.test(target.protocol))return;
        event.preventDefault();event.stopImmediatePropagation();
        if(target.origin===location.origin&&target.pathname===location.pathname&&target.search===location.search&&target.hash){location.hash=target.hash;return;}
        location.assign(target.href);
    },true);
    window.addEventListener('keydown',function(event){if(event.key==='Escape'){var a=document.querySelector('.mitkin-menu-open>a');closeMenus();if(a)a.focus();}if(event.key===' '&&event.target.matches('.mitkin-mega-parent>a')){event.preventDefault();event.target.click();}},true);
})();
/* Touch cards: swipe photographs, tap once to open the product or its size selector. */
(function(){
    'use strict';
    if(window.mitkinMobileCardSwipe)return;window.mitkinMobileCardSwipe=true;
    function mobile(){return matchMedia('(max-width:767px), (hover:none) and (pointer:coarse)').matches;}
    function photo(target){
        if(target.closest('button,input,select,label,.mk-card-overlay,.mk-card-colors,.wd-wishlist-btn,.wd-quick-view-btn'))return null;
        return target.closest('.product-image-link,.mitkin-card-image,.mk-gallery-image');
    }
    var gesture=null;
    // Legacy theme scripts must not turn a tap on a control into a gallery-hover state.
    window.addEventListener('pointerdown',function(event){
        if(!mobile()||!(event.target instanceof Element))return;
        var card=event.target.closest('.mk-state-card');if(!card)return;
        card.mkRevealClick=false;card.classList.remove('mk-gallery-awake');
        event.stopPropagation();
    },true);
    window.addEventListener('touchstart',function(event){
        gesture=null;if(!mobile()||event.touches.length!==1||!photo(event.target))return;
        var card=event.target.closest('.mk-state-card');if(!card||!card.querySelector('.mk-gallery-next'))return;
        gesture={card:card,x:event.touches[0].clientX,y:event.touches[0].clientY,dx:0,dy:0,swiping:false};
    },{capture:true,passive:true});
    window.addEventListener('touchmove',function(event){
        if(!gesture||event.touches.length!==1)return;
        gesture.dx=event.touches[0].clientX-gesture.x;gesture.dy=event.touches[0].clientY-gesture.y;
        if(Math.abs(gesture.dy)>Math.abs(gesture.dx)&&!gesture.swiping){gesture=null;return;}
        if(Math.abs(gesture.dx)>12&&Math.abs(gesture.dx)>Math.abs(gesture.dy)){gesture.swiping=true;event.preventDefault();}
    },{capture:true,passive:false});
    window.addEventListener('touchend',function(){
        if(!gesture)return;var g=gesture;gesture=null;
        if(!g.swiping||Math.abs(g.dx)<35)return;
        g.card.mkSwipedAt=Date.now();
        var arrow=g.card.querySelector(g.dx<0?'.mk-gallery-next':'.mk-gallery-prev');
        if(arrow)arrow.click();
    },{capture:true,passive:true});
    window.addEventListener('touchcancel',function(){gesture=null;},{passive:true});
    window.addEventListener('click',function(event){
        if(!mobile()||!(event.target instanceof Element))return;
        var card=event.target.closest('.mk-state-card');if(!card)return;
        card.mkRevealClick=false;
        if(!photo(event.target))return;
        event.preventDefault();event.stopImmediatePropagation();
        if(Date.now()-(card.mkSwipedAt||0)<600)return;
        var link=card.querySelector('.product-image-link,.mitkin-card-image a');
        if(link&&link.href)location.assign(link.href);
    },true);
})();
/* Gallery indicators use the existing gallery state, without extra product requests. */
(function(){
    'use strict';
    if(window.mitkinCardGalleryDots)return;window.mitkinCardGalleryDots=true;
    function boot(){
        var queued=false;
        function sync(){
            queued=false;
            document.querySelectorAll('body.home .mk-state-card,.elementor-1396 .mk-state-card').forEach(function(card){
                var count=Number(card.dataset.mkGalleryCount)||0,media=card.querySelector('.mk-state-media');
                if(!media)return;
                var dots=media.querySelector('.mk-gallery-pagination');
                if(count<2){if(dots)dots.remove();return;}
                if(!dots){dots=document.createElement('div');dots.className='mk-gallery-pagination';dots.setAttribute('role','img');media.appendChild(dots);}
                if(dots.children.length!==count){
                    dots.replaceChildren();dots.removeAttribute('data-active');
                    for(var i=0;i<count;i++){var dot=document.createElement('span');dot.className='mk-gallery-dot';dot.setAttribute('aria-hidden','true');dots.appendChild(dot);}
                }
                var index=((Number(card.dataset.mkGalleryIndex)||0)%count+count)%count;
                if(dots.dataset.active===String(index))return;
                dots.dataset.active=String(index);
                dots.setAttribute('aria-label','Фото '+(index+1)+' из '+count);
                Array.from(dots.children).forEach(function(dot,i){dot.classList.toggle('mk-gallery-dot-active',i===index);});
            });
        }
        function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
        new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-mk-gallery-count','data-mk-gallery-index']});
        sync();
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
/* Mobile product cards show a colour count instead of swatches. */
(function () {
    if (window.mitkinMobileColourCount) return;
    window.mitkinMobileColourCount = true;
    function boot() {
        function sync() {
            document.querySelectorAll('.mk-state-card').forEach(function (card) {
                var colours = card.querySelector('.mk-card-colors'), row = card.querySelector('.mk-card-price-row');
                if (!colours || !row) return;
                var count = new Set(Array.from(colours.querySelectorAll('.mk-color')).map(function (swatch) {return swatch.dataset.value || swatch.title || swatch.getAttribute('aria-label');})).size;
                var label = card.querySelector('.mk-mobile-colour-count');
                if (count < 2) {if (label) label.remove(); return;}
                var ending = count % 100 >= 11 && count % 100 <= 14 ? 'цветов' : count % 10 === 1 ? 'цвет' : count % 10 >= 2 && count % 10 <= 4 ? 'цвета' : 'цветов';
                var text = count + ' ' + ending;
                var productLink = card.querySelector('.product-image-link,.mitkin-card-image a,.wd-entities-title a,.mitkin-card-title a');
                if (!productLink) return;
                if (!label) {label = document.createElement('a'); label.className = 'mk-mobile-colour-count'; row.after(label);}
                if (label.getAttribute('href') !== productLink.getAttribute('href')) label.href = productLink.href;
                if (label.textContent !== text) label.textContent = text;
            });
        }
        var frame;
        new MutationObserver(function () {cancelAnimationFrame(frame); frame = requestAnimationFrame(sync);}).observe(document.body, {childList:true, subtree:true});
        sync();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
(function () {
    if (window.mitkinLooksIntroWrap) return;
    window.mitkinLooksIntroWrap = true;
    function setup() {
        var intro = document.querySelector('.elementor-2185 .elementor-element-mlsubtl p');
        if (!intro || intro.querySelector('.mitkin-looks-intro-line') || intro.textContent.trim() !== 'Продуманные сочетания для любого случая') return;
        var first = document.createElement('span'), second = document.createElement('span');
        first.className = second.className = 'mitkin-looks-intro-line';
        first.textContent = 'Продуманные сочетания'; second.textContent = 'для любого случая';
        intro.replaceChildren(first, document.createTextNode(' '), second);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();
})();
